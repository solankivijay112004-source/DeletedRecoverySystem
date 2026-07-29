import os

class Settings:
    PROJECT_NAME: str = "Digital Forensics Deleted File Recovery System"
    API_V1_STR: str = "/api"
    
    # JWT Security settings
    SECRET_KEY: str = os.getenv("SECRET_KEY", "09d25e094faa6ca2556c818166b7a9563b93f7099f6f0f4caa6cf63b88e8d3e7")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7 # 1 Week
    ALGORITHM: str = "HS256"
    
    # Base recovery and logs folder
    BASE_DIR: str = "d:/DeletedRecoverySystem"
    LOGS_DIR: str = os.path.join(BASE_DIR, "logs")
    RECOVERED_DIR: str = os.path.join(BASE_DIR, "RecoveredFiles")

    def __init__(self):
        # Create directories if they do not exist
        os.makedirs(self.LOGS_DIR, exist_ok=True)
        os.makedirs(self.RECOVERED_DIR, exist_ok=True)

settings = Settings()
