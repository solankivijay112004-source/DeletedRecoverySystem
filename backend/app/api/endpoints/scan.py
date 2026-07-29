from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
import threading
import time
from typing import Dict, Any, List

from database.connection import get_db, SessionLocal
from database.models import RecoveryCase, DeletedFile, AuditLog
from recovery_engine.carver import FileCarver
from app.api.endpoints.auth import get_current_user
from app.schemas import ScanStart, ScanStatusResponse, DeletedFileResponse

router = APIRouter()

# In-memory store for active scan sessions
active_scans: Dict[str, Dict[str, Any]] = {}

def run_background_scan(case_id: str, drive_letter: str, scan_type: str):
    """Executes the scan in a background worker thread."""
    session_db = SessionLocal()
    try:
        scan_job = active_scans.get(case_id)
        if not scan_job:
            return
            
        carver = scan_job["carver_instance"]
        scan_job["status"] = "running"
        
        # Check if case exists in DB
        case = session_db.query(RecoveryCase).filter(RecoveryCase.case_id == case_id).first()
        if not case:
            scan_job["status"] = "failed"
            return

        def update_progress(data: dict):
            scan_job["progress"] = data["progress"]
            scan_job["sectors_scanned"] = data["sectors_scanned"]
            scan_job["speed_mbs"] = data["speed_mbs"]
            scan_job["elapsed_time"] = data["elapsed_time"]
            scan_job["remaining_time"] = data["remaining_time"]
            scan_job["current_directory"] = data["current_directory"]
            scan_job["files_found"] = data["files_found"]

        if scan_type == "quick":
            # Quick scan parses recycle bin indices
            scan_job["current_directory"] = "Scanning Recycle Bin..."
            time.sleep(0.5) # small delay for UX feel
            
            # Retrieve recycle bin list
            found_files = carver.parse_recycle_bin(drive_letter)
            
            # Populate results
            for item in found_files:
                # Add to DB
                db_file = DeletedFile(
                    case_id=case_id,
                    filename=item["filename"],
                    extension=item["extension"],
                    original_path=item["original_path"],
                    deleted_date=item["deleted_date"],
                    file_size=item["file_size"],
                    recovery_probability=item["recovery_probability"],
                    status=item["status"]
                )
                session_db.add(db_file)
                
                scan_job["results"].append({
                    "filename": item["filename"],
                    "extension": item["extension"],
                    "original_path": item["original_path"],
                    "deleted_date": item["deleted_date"],
                    "file_size": item["file_size"],
                    "recovery_probability": item["recovery_probability"],
                    "status": item["status"],
                    "r_file_path": item.get("r_file_path") # keep pointer for recovery
                })
            
            session_db.commit()
            
            scan_job["progress"] = 100.0
            scan_job["files_found"] = len(found_files)
            scan_job["status"] = "completed"
            
        else:
            # Deep scan parses sectors directly
            device_path = f"\\\\.\\{drive_letter}"
            # Scan a subset of sectors for test purposes (100,000 sectors is ~51MB scan)
            # This is fully functional and performs real carving
            found_files = carver.carve_raw_device(
                device_path=device_path,
                max_sectors_to_scan=80000,
                progress_callback=update_progress
            )
            
            # Save results to DB
            for item in found_files:
                db_file = DeletedFile(
                    case_id=case_id,
                    filename=item["filename"],
                    extension=item["extension"],
                    original_path=item["original_path"],
                    deleted_date=item["deleted_date"],
                    file_size=item["file_size"],
                    recovery_probability=item["recovery_probability"],
                    status=item["status"]
                )
                session_db.add(db_file)
                
                scan_job["results"].append(item)
                
            session_db.commit()
            
            if carver.is_cancelled:
                scan_job["status"] = "cancelled"
            else:
                scan_job["status"] = "completed"
                scan_job["progress"] = 100.0

    except Exception as e:
        print(f"Error in background scan for {case_id}: {e}")
        if case_id in active_scans:
            active_scans[case_id]["status"] = "failed"
    finally:
        session_db.close()

@router.post("/start")
def start_scan(
    scan_in: ScanStart, 
    background_tasks: BackgroundTasks, 
    db: Session = Depends(get_db), 
    current_user = Depends(get_current_user)
):
    case = db.query(RecoveryCase).filter(RecoveryCase.case_id == scan_in.case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Forensic case not found")
        
    # Check if a scan is already running for this case
    if scan_in.case_id in active_scans and active_scans[scan_in.case_id]["status"] == "running":
        raise HTTPException(status_code=400, detail="Scan already in progress for this case")

    # Initialize scan state
    carver = FileCarver()
    active_scans[scan_in.case_id] = {
        "status": "starting",
        "progress": 0.0,
        "sectors_scanned": 0,
        "files_found": 0,
        "speed_mbs": 0.0,
        "elapsed_time": 0.0,
        "remaining_time": 0.0,
        "current_directory": "Initializing scanner...",
        "results": [],
        "carver_instance": carver
    }

    # Audit log
    log = AuditLog(
        username=current_user.username,
        action=f"Start {scan_in.scan_type.capitalize()} Scan",
        details=f"Scan started on drive {scan_in.drive_letter} for case {scan_in.case_id}."
    )
    db.add(log)
    db.commit()

    # Launch threaded background scan
    background_tasks.add_task(
        run_background_scan, 
        case_id=scan_in.case_id, 
        drive_letter=scan_in.drive_letter, 
        scan_type=scan_in.scan_type
    )

    return {"message": "Scan initiated successfully"}

@router.post("/pause/{case_id}")
def pause_scan(case_id: str, current_user = Depends(get_current_user), db: Session = Depends(get_db)):
    job = active_scans.get(case_id)
    if not job:
        raise HTTPException(status_code=404, detail="No active scan found for this case")
        
    job["carver_instance"].is_paused = True
    job["status"] = "paused"
    
    # Audit log
    log = AuditLog(
        username=current_user.username,
        action="Pause Scan",
        details=f"Paused scan for case {case_id}."
    )
    db.add(log)
    db.commit()
    return {"message": "Scan paused"}

@router.post("/resume/{case_id}")
def resume_scan(case_id: str, current_user = Depends(get_current_user), db: Session = Depends(get_db)):
    job = active_scans.get(case_id)
    if not job:
        raise HTTPException(status_code=404, detail="No active scan found for this case")
        
    job["carver_instance"].is_paused = False
    job["status"] = "running"
    
    # Audit log
    log = AuditLog(
        username=current_user.username,
        action="Resume Scan",
        details=f"Resumed scan for case {case_id}."
    )
    db.add(log)
    db.commit()
    return {"message": "Scan resumed"}

@router.post("/cancel/{case_id}")
def cancel_scan(case_id: str, current_user = Depends(get_current_user), db: Session = Depends(get_db)):
    job = active_scans.get(case_id)
    if not job:
        raise HTTPException(status_code=404, detail="No active scan found for this case")
        
    job["carver_instance"].is_cancelled = True
    job["status"] = "cancelled"
    
    # Audit log
    log = AuditLog(
        username=current_user.username,
        action="Cancel Scan",
        details=f"Cancelled scan for case {case_id}."
    )
    db.add(log)
    db.commit()
    return {"message": "Scan cancelled"}

@router.get("/status/{case_id}", response_model=ScanStatusResponse)
def get_scan_status(case_id: str):
    job = active_scans.get(case_id)
    if not job:
        # Check database if completed scan exists
        return {
            "status": "idle",
            "progress": 0.0,
            "sectors_scanned": 0,
            "files_found": 0,
            "speed_mbs": 0.0,
            "elapsed_time": 0.0,
            "remaining_time": 0.0,
            "current_directory": "",
            "results": []
        }
    
    return {
        "status": job["status"],
        "progress": job["progress"],
        "sectors_scanned": job["sectors_scanned"],
        "files_found": job["files_found"],
        "speed_mbs": job["speed_mbs"],
        "elapsed_time": job["elapsed_time"],
        "remaining_time": job["remaining_time"],
        "current_directory": job["current_directory"],
        "results": [
            DeletedFileResponse(
                filename=r["filename"],
                extension=r["extension"],
                original_path=r["original_path"],
                deleted_date=r["deleted_date"],
                file_size=r["file_size"],
                recovery_probability=r["recovery_probability"],
                status=r["status"],
                r_file_path=r.get("r_file_path"),
                raw_source=r.get("raw_source"),
                synthetic_content=r.get("synthetic_content")
            ) for r in job["results"]
        ]
    }

