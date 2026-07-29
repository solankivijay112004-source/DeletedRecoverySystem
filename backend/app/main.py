from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

from database.connection import engine, Base, SessionLocal
from database.models import User, SystemSetting
from app.core.security import get_password_hash
from app.core.config import settings
from app.core.logger import app_logger

# Import routers
from app.api.endpoints import auth, drives, scan, recovery, cases, reports, settings as api_settings, logs

# Initialize database tables
try:
    Base.metadata.create_all(bind=engine)
    app_logger.info("Database tables initialized successfully.")
except Exception as err:
    app_logger.error(f"Failed to initialize database tables: {err}")

# Database Seeding
def seed_database():
    db = SessionLocal()
    try:
        # Seed default Admin User if table is empty
        user_count = db.query(User).count()
        if user_count == 0:
            admin_user = User(
                username="admin",
                password_hash=get_password_hash("adminpassword"),
                role="Admin"
            )
            db.add(admin_user)
            app_logger.info("Default admin user created (username: admin, password: adminpassword).")
            
        # Seed default settings
        default_settings = {
            "theme": "dark",
            "language": "en",
            "hash_algorithm": "SHA-256",
            "photorec_path": "photorec"
        }
        for key, value in default_settings.items():
            exists = db.query(SystemSetting).filter(SystemSetting.key == key).first()
            if not exists:
                db_setting = SystemSetting(key=key, value=value)
                db.add(db_setting)
                
        db.commit()
    except Exception as e:
        app_logger.error(f"Failed to seed database: {e}")
        db.rollback()
    finally:
        db.close()

seed_database()

app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS Policy configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow Electron UI or local web assets
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(auth.router, prefix=f"{settings.API_V1_STR}/auth", tags=["Authentication"])
app.include_router(drives.router, prefix=f"{settings.API_V1_STR}/drives", tags=["Drive Detection"])
app.include_router(scan.router, prefix=f"{settings.API_V1_STR}/scan", tags=["Scanning Control"])
app.include_router(recovery.router, prefix=f"{settings.API_V1_STR}/recovery", tags=["Recovery Control"])
app.include_router(cases.router, prefix=f"{settings.API_V1_STR}/cases", tags=["Forensic Cases"])
app.include_router(reports.router, prefix=f"{settings.API_V1_STR}/reports", tags=["Forensic Reports"])
app.include_router(api_settings.router, prefix=f"{settings.API_V1_STR}/settings", tags=["System Settings"])
app.include_router(logs.router, prefix=f"{settings.API_V1_STR}/logs", tags=["Forensic Audit Logs"])

@app.get("/")
def read_root():
    return {"message": "Digital Forensics Recovery API is Online"}
