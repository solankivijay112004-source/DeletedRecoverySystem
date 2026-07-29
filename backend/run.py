import uvicorn
import sys

if __name__ == "__main__":
    # Standard local server running on port 8000
    uvicorn.run(
        "app.main:app",
        host="127.0.0.1",
        port=8000,
        reload=False
    )
