import os
import logging
from logging.handlers import RotatingFileHandler
from app.core.config import settings

def setup_logger():
    logger = logging.getLogger("ForensicsApp")
    logger.setLevel(logging.INFO)
    
    # Avoid duplicate handlers
    if not logger.handlers:
        # File handler
        log_file = os.path.join(settings.LOGS_DIR, "app.log")
        file_handler = RotatingFileHandler(
            log_file, maxBytes=5 * 1024 * 1024, backupCount=5
        )
        file_format = logging.Formatter(
            '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
        )
        file_handler.setFormatter(file_format)
        logger.addHandler(file_handler)
        
        # Console handler
        console_handler = logging.StreamHandler()
        console_format = logging.Formatter(
            '%(levelname)s:     %(message)s'
        )
        console_handler.setFormatter(console_format)
        logger.addHandler(console_handler)
        
    return logger

app_logger = setup_logger()
