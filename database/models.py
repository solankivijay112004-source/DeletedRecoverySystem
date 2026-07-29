import datetime
from sqlalchemy import Column, Integer, String, BigInteger, Float, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from database.connection import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), default="Examiner") # Admin, Examiner
    created_at = Column(DateTime, default=datetime.datetime.utcnow)


class Drive(Base):
    __tablename__ = "drives"
    
    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(String(255), nullable=False) # e.g. \\.\PhysicalDrive0 or PhysicalDrive0
    drive_letter = Column(String(10), nullable=True) # e.g. C:
    volume_name = Column(String(255), nullable=True)
    file_system = Column(String(50), nullable=True) # NTFS, FAT32, etc.
    total_size = Column(BigInteger, nullable=False)
    free_space = Column(BigInteger, nullable=False)
    drive_type = Column(String(50), nullable=True) # SSD, HDD, USB, etc.
    health_status = Column(String(50), default="Healthy")
    status = Column(String(50), default="Active")
    detected_at = Column(DateTime, default=datetime.datetime.utcnow)


class RecoveryCase(Base):
    __tablename__ = "recovery_cases"
    
    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(String(100), unique=True, index=True, nullable=False) # e.g. CASE-001
    examiner_name = Column(String(255), nullable=False)
    target_drive = Column(String(255), nullable=False) # C:, D:, or physical disk path
    recovered_folder = Column(String(512), nullable=False)
    hash_algorithm = Column(String(20), default="SHA-256")
    status = Column(String(50), default="In Progress") # In Progress, Completed, Failed
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    deleted_files = relationship("DeletedFile", back_populates="case", cascade="all, delete-orphan")
    recovered_files = relationship("RecoveredFile", back_populates="case", cascade="all, delete-orphan")
    reports = relationship("Report", back_populates="case", cascade="all, delete-orphan")


class DeletedFile(Base):
    __tablename__ = "deleted_files"
    
    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(String(100), ForeignKey("recovery_cases.case_id"), nullable=False)
    filename = Column(String(512), nullable=False)
    extension = Column(String(50), nullable=True)
    original_path = Column(Text, nullable=True)
    deleted_date = Column(String(100), nullable=True)
    file_size = Column(BigInteger, nullable=True)
    recovery_probability = Column(Float, default=100.0) # 0 to 100 percentage
    status = Column(String(100), default="Recoverable") # Recoverable, Damaged, Overwritten
    
    case = relationship("RecoveryCase", back_populates="deleted_files")


class RecoveredFile(Base):
    __tablename__ = "recovered_files"
    
    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(String(100), ForeignKey("recovery_cases.case_id"), nullable=False)
    filename = Column(String(512), nullable=False)
    extension = Column(String(50), nullable=True)
    original_path = Column(Text, nullable=True)
    destination_path = Column(Text, nullable=False)
    file_size = Column(BigInteger, nullable=False)
    file_hash = Column(String(128), nullable=True) # SHA-256/MD5 hash
    status = Column(String(50), default="Recovered") # Recovered, Failed
    error_message = Column(Text, nullable=True)
    recovered_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    case = relationship("RecoveryCase", back_populates="recovered_files")


class Report(Base):
    __tablename__ = "reports"
    
    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(String(100), ForeignKey("recovery_cases.case_id"), nullable=False)
    report_path = Column(String(512), nullable=False)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    case = relationship("RecoveryCase", back_populates="reports")


class AuditLog(Base):
    __tablename__ = "audit_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), nullable=False)
    action = Column(String(255), nullable=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    details = Column(Text, nullable=True)


class SystemSetting(Base):
    __tablename__ = "system_settings"
    
    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(100), unique=True, index=True, nullable=False)
    value = Column(Text, nullable=True)
