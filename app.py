"""Small HTTP API over the job feed. Run: uvicorn app:app --reload"""
from pathlib import Path
from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from jobfeed.feed import load, search

# Path is relative to this file, so it works from any working directory.
DATA_PATH = Path(__file__).resolve().parent / "data" / "jobs.json"
JOBS = load(DATA_PATH)  # loaded once at startup

app = FastAPI(title="Job feed")

# Open CORS so a frontend hosted elsewhere can call the API.
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["GET"], allow_headers=["*"])


@app.api_route("/", methods=["GET", "HEAD"])  # HEAD too: some health checkers use it
def health():
    return {"status": "ok", "jobs_loaded": len(JOBS)}


@app.get("/jobs")
def jobs(city: Optional[str] = None, q: Optional[str] = None, fresher_only: bool = True):
    # q maps to role_contains; results are already sorted newest first.
    found = search(JOBS, city=city, role_contains=q, fresher_only=fresher_only)
    return {"count": len(found), "jobs": found}
