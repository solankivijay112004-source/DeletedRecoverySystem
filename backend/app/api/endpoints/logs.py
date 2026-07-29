from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import os
from typing import List

from database.connection import get_db
from database.models import AuditLog
from app.api.endpoints.auth import get_current_user
from app.schemas import LogResponse
from app.core.config import settings

router = APIRouter()

@router.get("/list", response_model=List[LogResponse])
def list_logs(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    return db.query(AuditLog).order_by(AuditLog.timestamp.desc()).all()

@router.get("/file")
def read_log_file(current_user = Depends(get_current_user)):
    log_file_path = os.path.join(settings.LOGS_DIR, "app.log")
    if not os.path.exists(log_file_path):
        return {"content": "Log file not found"}
        
    try:
        # Return last 200 lines of log file
        with open(log_file_path, "r", encoding="utf-8") as f:
            lines = f.readlines()
            last_lines = lines[-200:]
            return {"content": "".join(last_lines)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to read log file: {e}")
