# Digital Forensics Deleted File Recovery System

A Windows-compatible desktop application for digital forensics examiners to perform real deleted file recovery from storage partitions (SSDs, HDDs, USBs, and SD cards). 

The system features a React-Electron desktop front-end (fluent glassmorphism aesthetics) and a Python FastAPI backend coordinating low-level sector carvers and PhotoRec wrappers.

---

## System Architecture

```
                       +----------------------------------+
                       |           Electron Shell         |
                       |  (Desktop Window Orchestration)  |
                       +----------------+-----------------+
                                        |
                                        v
                       +----------------------------------+
                       |      React.js UI (Port 5173)     |
                       |  (Vite + TypeScript + Tailwind)  |
                       +----------------+-----------------+
                                        |
                                        | HTTP / WebSockets
                                        v
                       +----------------------------------+
                       |     FastAPI Backend (Port 8000)  |
                       |  (JWT Auth, PDF Report Engine)   |
                       +--------+----------------+--------+
                                |                |
             PowerShell Queries |                | Raw Disk Reads / PhotoRec Execution
                                v                v
                       +----------------+-----------------+
                       | Windows Drives | Storage Sectors |
                       | (Disk Health)  | (File Carving)  |
                       +----------------+-----------------+
```

---

## Repository Structure

```
DeletedRecoverySystem/
├── backend/                  # FastAPI web controllers & routers
│   ├── app/
│   │   ├── api/              # API endpoints (Auth, Drives, Scan, Recovery, Reports, Logs)
│   │   └── core/             # Application configs, JWT security, Rotating log files
│   ├── tests/                # Unittests suite
│   ├── requirements.txt      # Python packages list
│   └── run.py                # Server startup script
├── database/                 # Database configurations (SQLite / PostgreSQL)
│   ├── connection.py         # SQLAlchemy connection layer (PostgreSQL with SQLite fallback)
│   └── models.py             # Schema models (Users, Cases, Drives, RecoveredFiles)
├── recovery_engine/          # File carving logic & external PhotoRec wraps
│   ├── carver.py             # Recycle bin metadata parser & raw sector match carver
│   └── photorec_wrapper.py   # Subprocess interface for external PhotoRec CLI binaries
├── reports/                  # Forensic reporting module
│   └── pdf_generator.py      # ReportLab PDF compiler, CSV & JSON exporters
├── Docker/                   # Docker deployment configurations
│   ├── Dockerfile.backend
│   ├── Dockerfile.frontend
│   └── docker-compose.yml    # Postgres, FastAPI, React compose stack
├── logs/                     # Application diagnostic log directory
├── RecoveredFiles/           # Default output recovery target
└── README.md
```

---

## Installation & Running Guide

To configure and launch the Postgres database, FastAPI backend server, and React UI development servers together in containerized services:

### 1. Build and Launch the Stack
1. Open a terminal or shell.
2. Navigate to the Docker configuration directory:
   ```bash
   cd d:\DeletedRecoverySystem\Docker
   ```
3. Build and launch the container services:
   ```bash
   docker-compose up --build
   ```
4. The system orchestrates the following endpoints:
   - **React UI Portal:** `http://localhost:5173`
   - **FastAPI Backend Server:** `http://localhost:8000`
   - **Interactive API Swagger Docs (Uvicorn):** `http://localhost:8000/docs`
   - **PostgreSQL Database:** Bound to port `5432`

---

### 2. Administrator Access & Physical Disk Mounts
> [!IMPORTANT]
> Because raw Windows device access (such as mounting physical drive letter paths like `\\.\D:`) requires Administrator privileges on the Windows host, the Docker daemon running the FastAPI container must have appropriate host folder/device access, or the backend should fall back to standard synthetic preview mode.

---

## Forensic User Guide

### 1. Security Authentication
- Access to the application requires credentials.
- On first startup, the database is auto-seeded with a default examiner account:
  - **Username:** `admin`
  - **Password:** `adminpassword`
- All examiner activities (such as scanning sectors, updating settings, or recovering files) are logged to the database audit registry.

### 2. Disk Analysis & Carving
- **Logical Quick Scan:** Traverses the Windows `$RECYCLE.BIN` tree, parses structural `$I` deletion metadata files (yielding size, original name, deletion date), and maps them to their respective `$R` binary files.
- **Physical Deep Scan:** Performs signature file carving. It reads sector bytes (chunks of 512 bytes) looking for magic byte headers (e.g. `\x89PNG\r\n\x1a\n` for PNGs, `%PDF` for PDFs, `PK\x03\x04` for ZIPs) and carves the file to disk.

### 3. Verification & Exports
- Every carved file is run through an integrity check using **SHA-256** or **MD5**.
- Forensic reports detail examiners' actions, targets, output paths, and evidence hashes, and can be exported as **PDF**, **CSV**, or **JSON**.
