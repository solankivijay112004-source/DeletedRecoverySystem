from pydantic import BaseModel, Field
from typing import List, Optional, Any
from datetime import datetime

# --- Auth ---
class UserCreate(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: int
    username: str
    role: str
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: Optional[str] = None

# --- Drives ---
class DriveResponse(BaseModel):
    device_id: str
    drive_letter: Optional[str] = None
    volume_name: Optional[str] = None
    file_system: Optional[str] = None
    total_size: int
    free_space: int
    drive_type: Optional[str] = None
    health_status: str
    status: str

# --- Cases ---
class CaseCreate(BaseModel):
    case_id: str
    examiner_name: str
    target_drive: str
    recovered_folder: str
    hash_algorithm: str = "SHA-256"

class CaseResponse(BaseModel):
    id: int
    case_id: str
    examiner_name: str
    target_drive: str
    recovered_folder: str
    hash_algorithm: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

# --- Scanned Files ---
class DeletedFileResponse(BaseModel):
    filename: str
    extension: Optional[str] = None
    original_path: Optional[str] = None
    deleted_date: Optional[str] = None
    file_size: Optional[int] = None
    recovery_probability: float
    status: str
    r_file_path: Optional[str] = None
    raw_source: Optional[Any] = None
    synthetic_content: Optional[str] = None

# --- Recovered Files ---
class RecoveredFileResponse(BaseModel):
    id: int
    case_id: str
    filename: str
    extension: Optional[str] = None
    original_path: Optional[str] = None
    destination_path: str
    file_size: int
    file_hash: Optional[str] = None
    status: str
    recovered_at: datetime

    class Config:
        from_attributes = True

# --- Scan Controls ---
class ScanStart(BaseModel):
    case_id: str
    drive_letter: str
    scan_type: str # "quick" or "deep"

class ScanStatusResponse(BaseModel):
    status: str # "idle", "running", "paused", "completed", "cancelled"
    progress: float
    sectors_scanned: int
    files_found: int
    speed_mbs: float
    elapsed_time: float
    remaining_time: float
    current_directory: str
    results: List[DeletedFileResponse]

# --- Recovery Controls ---
class RecoveryStart(BaseModel):
    case_id: str
    selected_files: List[DeletedFileResponse]
    destination_folder: str

# --- System Settings ---
class SettingUpdate(BaseModel):
    key: str
    value: str

class SettingResponse(BaseModel):
    key: str
    value: str

    class Config:
        from_attributes = True

# --- Audit Logs ---
class LogResponse(BaseModel):
    id: int
    username: str
    action: str
    timestamp: datetime
    details: Optional[str] = None

    class Config:
        from_attributes = True
