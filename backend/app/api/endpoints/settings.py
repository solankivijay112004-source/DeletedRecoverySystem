from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from database.connection import get_db
from database.models import SystemSetting, AuditLog
from app.api.endpoints.auth import get_current_user
from app.schemas import SettingUpdate, SettingResponse

router = APIRouter()

@router.get("/get", response_model=List[SettingResponse])
def get_settings(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    return db.query(SystemSetting).all()

@router.post("/update", response_model=SettingResponse)
def update_setting(set_in: SettingUpdate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    setting = db.query(SystemSetting).filter(SystemSetting.key == set_in.key).first()
    if not setting:
        setting = SystemSetting(key=set_in.key, value=set_in.value)
        db.add(setting)
    else:
        setting.value = set_in.value
        
    db.commit()
    db.refresh(setting)
    
    # Audit log
    log = AuditLog(
        username=current_user.username,
        action="Update System Setting",
        details=f"Updated setting '{set_in.key}' to '{set_in.value}'."
    )
    db.add(log)
    db.commit()
    
    return setting
