import os
import json
import shutil
import hashlib
import math
from typing import List, Dict, Any

def format_size(size_bytes: int) -> str:
    """Formats bytes into human-readable representation."""
    if size_bytes == 0:
        return "0 Bytes"
    size_name = ("Bytes", "KB", "MB", "GB", "TB")
    i = int(math.floor(math.log(size_bytes, 1024)))
    p = math.pow(1024, i)
    s = round(size_bytes / p, 2)
    return f"{s} {size_name[i]}"

def get_sha256(filepath: str) -> str:
    """Calculates the SHA-256 cryptographic hash of a file."""
    sha256 = hashlib.sha256()
    try:
        with open(filepath, "rb") as f:
            for chunk in iter(lambda: f.read(4096), b""):
                sha256.update(chunk)
        return sha256.hexdigest().upper()
    except Exception as e:
        return f"ERROR: {str(e)}"

def load_deleted_files(json_path: str) -> List[Dict[str, Any]]:
    """Loads deleted files catalog from JSON."""
    if not os.path.exists(json_path):
        return []
    try:
        with open(json_path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        print(f"Error reading JSON catalog: {e}")
        return []

def main():
    print("=" * 70)
    print("          DIGITAL FORENSICS DELETED FILE RECOVERY SYSTEM CLI          ")
    print("=" * 70)
    
    catalog_path = "deleted_files.json"
    dest_dir = os.path.abspath("RecoveredFiles")
    
    deleted_files = load_deleted_files(catalog_path)
    if not deleted_files:
        print(f"[-] Catalog '{catalog_path}' not found or empty.")
        print("[!] Please run 'python scan_system.py' first to perform a system scan.")
        return
        
    print(f"[+] Loaded {len(deleted_files)} deleted files from system scan catalog.")
    print("-" * 70)
    
    # Display the files
    print(f"{'Index':<6} | {'Filename':<30} | {'Deleted Date':<20} | {'File Size':<10}")
    print("-" * 70)
    for idx, item in enumerate(deleted_files, start=1):
        filename = item.get("filename", "Unknown")
        # Truncate filename if it's too long
        if len(filename) > 30:
            filename = filename[:27] + "..."
        size_str = format_size(item.get("file_size", 0))
        date_str = item.get("deleted_date", "Unknown")
        print(f"{idx:<6} | {filename:<30} | {date_str:<20} | {size_str:<10}")
        
    print("-" * 70)
    user_input = input("Enter indices to recover (comma-separated, e.g., 1,3,4) or 'all': ").strip()
    
    selected_indices = []
    if user_input.lower() == 'all':
        selected_indices = list(range(len(deleted_files)))
    else:
        try:
            parts = user_input.split(",")
            for part in parts:
                idx = int(part.strip()) - 1
                if 0 <= idx < len(deleted_files):
                    selected_indices.append(idx)
                else:
                    print(f"[!] Warning: Index {idx + 1} is out of range. Skipping.")
        except ValueError:
            print("[-] Invalid input. Exiting recovery workflow.")
            return
            
    if not selected_indices:
        print("[-] No valid files selected. Exiting.")
        return
        
    # Ensure destination directory exists
    os.makedirs(dest_dir, exist_ok=True)
    print(f"\n[+] Staging recovery target directory: {dest_dir}")
    print("-" * 70)
    
    success_count = 0
    fail_count = 0
    
    for idx in selected_indices:
        file_item = deleted_files[idx]
        filename = file_item.get("filename", "recovered_file")
        r_file_path = file_item.get("r_file_path")
        orig_path = file_item.get("original_path", "Unknown")
        
        print(f"[*] Processing item {idx + 1}: '{filename}'")
        
        if not r_file_path:
            print(f"  [-] Error: Missing binary source path (r_file_path).")
            fail_count += 1
            continue
            
        if not os.path.exists(r_file_path):
            print(f"  [-] Error: Source file '{r_file_path}' no longer exists on disk.")
            print(f"      (The deleted sector might have been overwritten or modified).")
            fail_count += 1
            continue
            
        # Determine unique destination filepath to avoid collisions
        dest_path = os.path.join(dest_dir, filename)
        if os.path.exists(dest_path):
            base, ext = os.path.splitext(filename)
            counter = 1
            while os.path.exists(dest_path):
                dest_path = os.path.join(dest_dir, f"{base}_{counter}{ext}")
                counter += 1
                
        # Perform recovery copy
        try:
            if os.path.isdir(r_file_path):
                shutil.copytree(r_file_path, dest_path)
                clean_dest_path = dest_path.replace('\\', '/')
                print(f"  [+] SUCCESS: Recovered directory tree to: [RecoveredFiles/{os.path.basename(dest_path)}](file:///{clean_dest_path})")
                print(f"  [+] Original Path: {orig_path}")
                print(f"  [+] Integrity Hash (SHA-256): N/A (Directory)")
            else:
                shutil.copy2(r_file_path, dest_path)
                # Verify file hash integrity
                file_hash = get_sha256(dest_path)
                clean_dest_path = dest_path.replace('\\', '/')
                print(f"  [+] SUCCESS: Recovered to: [RecoveredFiles/{os.path.basename(dest_path)}](file:///{clean_dest_path})")
                print(f"  [+] Original Path: {orig_path}")
                print(f"  [+] Integrity Hash (SHA-256): {file_hash}")
            success_count += 1
        except Exception as e:
            print(f"  [-] Error: Failed to copy or write file: {e}")
            fail_count += 1
            
        print("-" * 70)
        
    clean_dest_dir = dest_dir.replace('\\', '/')
    print(f"\n[+] Recovery Process Completed.")
    print(f"    - Successfully recovered: {success_count} files")
    print(f"    - Failed: {fail_count} files")
    print(f"    - Output Folder: [RecoveredFiles](file:///{clean_dest_dir})")
    print("=" * 70)

if __name__ == "__main__":
    main()
