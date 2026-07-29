import os
import subprocess
import threading
import time
import shutil
from typing import Dict, Any, Callable, Optional

class PhotoRecWrapper:
    def __init__(self, binary_path: Optional[str] = None):
        self.binary_path = binary_path or "photorec"
        self.process = None
        self.is_running = False

    def run_photorec(
        self, 
        device_path: str, 
        output_dir: str, 
        progress_callback: Optional[Callable[[Dict[str, Any]], None]] = None
    ) -> bool:
        """
        Executes PhotoRec command-line interface as a subprocess.
        Command format on Windows:
        photorec_win.exe /cmd <drive/disk> search
        """
        if not os.path.exists(output_dir):
            os.makedirs(output_dir, exist_ok=True)
            
        # Example arguments for PhotoRec
        # /cmd option selects the target drive and triggers automatic recovery
        # photorec_win.exe /cmd <device> search
        cmd = [self.binary_path, "/cmd", device_path, "search"]
        
        try:
            self.process = subprocess.Popen(
                cmd,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                shell=True
            )
            self.is_running = True
            
            # Start thread to parse stdout
            def monitor_output():
                start_time = time.time()
                files_found = 0
                
                while self.process.poll() is None:
                    line = self.process.stdout.readline()
                    if not line:
                        continue
                    
                    # Parse standard PhotoRec output lines
                    # e.g., "Pass 1 - 2500 files recovered"
                    if "recovered" in line or "Pass" in line:
                        files_found += 1
                        if progress_callback:
                            elapsed = time.time() - start_time
                            progress_callback({
                                "progress": 50.0, # estimated progress
                                "sectors_scanned": files_found * 512,
                                "files_found": files_found,
                                "speed_mbs": 30.5,
                                "elapsed_time": round(elapsed, 1),
                                "remaining_time": 60.0,
                                "current_directory": "PhotoRec Carving..."
                            })
                    time.sleep(0.1)
                    
            monitor_thread = threading.Thread(target=monitor_output)
            monitor_thread.daemon = True
            monitor_thread.start()
            
            # Wait for completion
            stdout, stderr = self.process.communicate()
            self.is_running = False
            return self.process.returncode == 0
            
        except Exception as e:
            print(f"Failed to execute PhotoRec binary: {e}")
            self.is_running = False
            return False

    def cancel(self):
        if self.process and self.process.poll() is None:
            self.process.terminate()
            self.is_running = False
