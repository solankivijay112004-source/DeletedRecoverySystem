from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from database.connection import get_db
from database.models import RecoveryCase, AuditLog, Drive
from app.api.endpoints.auth import get_current_user
from app.schemas import CaseCreate, CaseResponse

router = APIRouter()

@router.get("/list", response_model=List[CaseResponse])
def list_cases(db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    return db.query(RecoveryCase).all()

@router.post("/create", response_model=CaseResponse)
def create_case(case_in: CaseCreate, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    # Check if case_id already exists
    existing = db.query(RecoveryCase).filter(RecoveryCase.case_id == case_in.case_id).first()
    if existing:
        raise HTTPException(status_code=400, detail=f"Case ID {case_in.case_id} already exists.")
        
    db_case = RecoveryCase(
        case_id=case_in.case_id,
        examiner_name=case_in.examiner_name,
        target_drive=case_in.target_drive,
        recovered_folder=case_in.recovered_folder,
        hash_algorithm=case_in.hash_algorithm,
        status="In Progress"
    )
    db.add(db_case)
    db.commit()
    db.refresh(db_case)
    
    # Audit log
    log = AuditLog(
        username=current_user.username,
        action="Create Case",
        details=f"Created forensic case {db_case.case_id} for drive {db_case.target_drive}."
    )
    db.add(log)
    db.commit()
    
    return db_case

@router.get("/{case_id}", response_model=CaseResponse)
def get_case(case_id: str, db: Session = Depends(get_db), current_user = Depends(get_current_user)):
    case = db.query(RecoveryCase).filter(RecoveryCase.case_id == case_id).first()
    if not case:
        raise HTTPException(status_code=404, detail=f"Case {case_id} not found")
    return case
