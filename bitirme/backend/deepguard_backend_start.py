"""
deepguard_backend_start.py
──────────────────────────
PyInstaller entry point for the DeepGuard FastAPI backend.
This file is what PyInstaller actually bundles as the .exe.

When run as a standalone executable it:
  1. Changes the working directory to the folder containing the .exe
     (so relative paths like "uploads/" and "deepguard.db" work correctly).
  2. Starts uvicorn programmatically on port 8000.

To build:
    cd backend
    .\\venv\\Scripts\\pyinstaller.exe deepguard_backend.spec
"""

import sys
import os

# ── Fix working directory ────────────────────────────────────────────────────
# When frozen by PyInstaller, sys.executable points to the .exe itself.
# We want CWD to be the folder containing the .exe so that "uploads/" and
# the SQLite database are created next to the executable.
if getattr(sys, 'frozen', False):
    # Running as a PyInstaller bundle
    app_dir = os.path.dirname(sys.executable)
else:
    # Running as a plain Python script during development
    app_dir = os.path.dirname(os.path.abspath(__file__))

os.chdir(app_dir)

# Ensure uploads directory exists next to the exe
os.makedirs(os.path.join(app_dir, "uploads"), exist_ok=True)

# ── Start uvicorn ────────────────────────────────────────────────────────────
import uvicorn

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="127.0.0.1",
        port=8000,
        log_level="info",
        # Don't use reload in production
        reload=False,
    )
