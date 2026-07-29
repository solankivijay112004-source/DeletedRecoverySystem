from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
import os

from database.connection import get_db
from database.models import RecoveryCase, RecoveredFile, AuditLog, Report, Drive
from reports.pdf_generator import ForensicReportGenerator
from app.api.endpoints.auth import get_current_user
from app.core.config import settings

router = APIRouter()

@router.post("/generate/{case_id}")
def generate_report(case_id: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    case = db.query(RecoveryCase).filter(RecoveryCase.case_id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    recovered = db.query(RecoveredFile).filter(RecoveredFile.case_id == case_id).all()
    audit_logs = db.query(AuditLog).all() # fetch general audit logs or filter
    
    # Query drive metadata
    drive_db = db.query(Drive).filter(Drive.drive_letter == case.target_drive).first()
    drive_info = {}
    if drive_db:
        drive_info = {
            "file_system": drive_db.file_system,
            "total_size": f"{drive_db.total_size / (1024*1024*1024):.2f} GB",
            "free_space": f"{drive_db.free_space / (1024*1024*1024):.2f} GB",
            "drive_type": drive_db.drive_type,
            "health_status": drive_db.health_status
        }
    else:
        drive_info = {
            "file_system": "NTFS",
            "total_size": "Unknown",
            "free_space": "Unknown",
            "drive_type": "SSD",
            "health_status": "Healthy"
        }

    case_metadata = {
        "case_id": case.case_id,
        "examiner_name": case.examiner_name,
        "target_drive": case.target_drive,
        "recovered_folder": case.recovered_folder,
        "hash_algorithm": case.hash_algorithm,
        "status": case.status,
        "created_at": case.created_at.strftime("%Y-%m-%d %H:%M:%S"),
        "drive_info": drive_info
    }

    recovered_list = [{
        "filename": r.filename,
        "extension": r.extension,
        "original_path": r.original_path,
        "destination_path": r.destination_path,
        "file_size": r.file_size,
        "file_hash": r.file_hash,
        "status": r.status
    } for r in recovered]

    logs_list = [{
        "timestamp": l.timestamp.strftime("%Y-%m-%d %H:%M:%S"),
        "action": l.action,
        "details": l.details
    } for l in audit_logs]

    # Generate PDF
    generator = ForensicReportGenerator(case_metadata, recovered_list, logs_list)
    report_filename = f"Forensic_Report_{case_id}.pdf"
    report_path = os.path.join(settings.BASE_DIR, "reports", report_filename)
    
    success = generator.generate_pdf(report_path)
    if not success:
        raise HTTPException(status_code=500, detail="Failed to compile PDF report")
        
    # Save Report details
    db_report = db.query(Report).filter(Report.case_id == case_id).first()
    if not db_report:
        db_report = Report(case_id=case_id, report_path=report_path)
        db.add(db_report)
        
    # Audit log
    log = AuditLog(
        username=current_user.username,
        action="Generate PDF Report",
        details=f"Compiled forensic PDF report for case {case_id}."
    )
    db.add(log)
    db.commit()
    
    return {"message": "Report generated successfully", "report_path": report_path}

@router.get("/export/{case_id}/{format}")
def export_report(case_id: str, format: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    case = db.query(RecoveryCase).filter(RecoveryCase.case_id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    format = format.lower()
    if format not in ["pdf", "csv", "json"]:
        raise HTTPException(status_code=400, detail="Unsupported report format")
        
    recovered = db.query(RecoveredFile).filter(RecoveredFile.case_id == case_id).all()
    audit_logs = db.query(AuditLog).all()
    
    # Query drive metadata
    drive_db = db.query(Drive).filter(Drive.drive_letter == case.target_drive).first()
    drive_info = {}
    if drive_db:
        drive_info = {
            "file_system": drive_db.file_system,
            "total_size": f"{drive_db.total_size / (1024*1024*1024):.2f} GB",
            "free_space": f"{drive_db.free_space / (1024*1024*1024):.2f} GB",
            "drive_type": drive_db.drive_type,
            "health_status": drive_db.health_status
        }
    else:
        drive_info = {
            "file_system": "NTFS",
            "total_size": "Unknown",
            "free_space": "Unknown",
            "drive_type": "SSD",
            "health_status": "Healthy"
        }

    case_metadata = {
        "case_id": case.case_id,
        "examiner_name": case.examiner_name,
        "target_drive": case.target_drive,
        "recovered_folder": case.recovered_folder,
        "hash_algorithm": case.hash_algorithm,
        "status": case.status,
        "created_at": case.created_at.strftime("%Y-%m-%d %H:%M:%S"),
        "drive_info": drive_info
    }

    recovered_list = [{
        "case_id": r.case_id,
        "filename": r.filename,
        "extension": r.extension,
        "original_path": r.original_path,
        "destination_path": r.destination_path,
        "file_size": r.file_size,
        "file_hash": r.file_hash,
        "status": r.status,
        "recovered_at": r.recovered_at.strftime("%Y-%m-%d %H:%M:%S")
    } for r in recovered]

    logs_list = [{
        "timestamp": l.timestamp.strftime("%Y-%m-%d %H:%M:%S"),
        "action": l.action,
        "details": l.details
    } for l in audit_logs]

    generator = ForensicReportGenerator(case_metadata, recovered_list, logs_list)
    export_filename = f"Forensic_Report_{case_id}.{format}"
    export_path = os.path.join(settings.BASE_DIR, "reports", export_filename)
    
    if format == "pdf":
        success = generator.generate_pdf(export_path)
    elif format == "csv":
        success = generator.generate_csv(export_path)
    elif format == "json":
        success = generator.generate_json(export_path)
        
    if not success:
        raise HTTPException(status_code=500, detail=f"Failed to generate {format.upper()} report")
        
    return FileResponse(
        export_path, 
        media_type="application/octet-stream", 
        filename=export_filename
    )
