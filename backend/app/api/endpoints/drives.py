from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import subprocess
import json
import psutil
import os
from typing import List

from database.connection import get_db
from database.models import Drive, AuditLog
from app.api.endpoints.auth import get_current_user
from app.schemas import DriveResponse

router = APIRouter()

def get_windows_drives_powershell() -> List[dict]:
    """Runs a local PowerShell query to retrieve structured physical disk details."""
    drives = []
    try:
        # Run PowerShell command to fetch logical disk and partition mappings
        cmd = "powershell -Command \"Get-WmiObject Win32_LogicalDisk | Select-Object DeviceID, VolumeName, FileSystem, Size, FreeSpace, DriveType | ConvertTo-Json\""
        proc = subprocess.run(cmd, capture_output=True, text=True, shell=True)
        if proc.returncode == 0 and proc.stdout.strip():
            raw_data = json.loads(proc.stdout)
            # PowerShell returns a single dict instead of a list if only one drive is present
            raw_list = raw_data if isinstance(raw_data, list) else [raw_data]
            
            # Fetch physical disk properties (like SSD/HDD and Health)
            phy_cmd = "powershell -Command \"Get-PhysicalDisk | Select-Object DeviceId, MediaType, OperationalStatus, HealthStatus | ConvertTo-Json\""
            phy_proc = subprocess.run(phy_cmd, capture_output=True, text=True, shell=True)
            phy_map = {}
            if phy_proc.returncode == 0 and phy_proc.stdout.strip():
                phy_data = json.loads(phy_proc.stdout)
                phy_list = phy_data if isinstance(phy_data, list) else [phy_data]
                for p in phy_list:
                    if p:
                        phy_map[str(p.get("DeviceId"))] = p
            
            for item in raw_list:
                if not item:
                    continue
                dev_id = item.get("DeviceID")
                d_type = "Local Disk"
                # Windows DriveType enums: 2=Removable (USB), 3=Fixed (HDD/SSD), 4=Network, 5=CD-ROM
                win_type = item.get("DriveType")
                media_type = "HDD"
                health_status = "Healthy"
                
                if win_type == 2:
                    d_type = "USB"
                    media_type = "Flash Drive"
                elif win_type == 5:
                    d_type = "CD-ROM"
                    media_type = "Optical"
                else:
                    # Default media mapping
                    d_type = "Fixed HDD/SSD"
                    # Try SSD lookup
                    p_info = phy_map.get("0", {}) # assume primary index 0
                    media_type = p_info.get("MediaType", "HDD")
                    health_status = p_info.get("HealthStatus", "Healthy")

                drives.append({
                    "device_id": f"\\\\.\\{dev_id}",
                    "drive_letter": dev_id,
                    "volume_name": item.get("VolumeName") or "Local Disk",
                    "file_system": item.get("FileSystem") or "NTFS",
                    "total_size": int(item.get("Size") or 0),
                    "free_space": int(item.get("FreeSpace") or 0),
                    "drive_type": media_type if win_type != 2 else "USB",
                    "health_status": health_status,
                    "status": "Active"
                })
        else:
            raise Exception("PowerShell execution failed or returned empty")
    except Exception as e:
        # Fallback to psutil if PowerShell fails or on Docker/non-Windows
        drives = []
        try:
            partitions = psutil.disk_partitions(all=True)
            for part in partitions:
                if 'cdrom' in part.opts or part.fstype == '':
                    continue
                try:
                    usage = psutil.disk_usage(part.mountpoint)
                    drives.append({
                        "device_id": f"\\\\.\\{part.mountpoint.replace(':', '')}",
                        "drive_letter": part.mountpoint.strip("\\"),
                        "volume_name": "Local Volume",
                        "file_system": part.fstype or "NTFS",
                        "total_size": usage.total,
                        "free_space": usage.free,
                        "drive_type": "HDD",
                        "health_status": "Healthy",
                        "status": "Active"
                    })
                except Exception:
                    continue
        except Exception as inner_e:
            print(f"Fallback drive listing failed: {inner_e}")
            
    return drives

@router.get("/list", response_model=List[DriveResponse])
def list_drives(db: Session = Depends(get_db), current_user = Depends(get_current_user)) -> List[dict]:
    detected = get_windows_drives_powershell()
    
    # Store or update in database
    for d in detected:
        existing = db.query(Drive).filter(Drive.device_id == d["device_id"]).first()
        if existing:
            existing.free_space = d["free_space"]
            existing.total_size = d["total_size"]
            existing.file_system = d["file_system"]
            existing.health_status = d["health_status"]
        else:
            db_drive = Drive(**d)
            db.add(db_drive)
            
    db.commit()
    
    # Audit log entry
    log = AuditLog(
        username=current_user.username,
        action="Detect Drives",
        details=f"Detected {len(detected)} storage drives."
    )
    db.add(log)
    db.commit()
    
    return detected

@router.get("/properties/{letter}", response_model=DriveResponse)
def get_properties(letter: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)) -> dict:
    letter = letter.upper()
    if not letter.endswith(":"):
        letter += ":"
        
    detected = get_windows_drives_powershell()
    target = None
    for d in detected:
        if d["drive_letter"] == letter:
            target = d
            break
            
    if not target:
        raise HTTPException(status_code=404, detail=f"Drive {letter} not found")
        
    return target
