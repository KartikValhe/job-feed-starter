# job-feed-starter (practice repo for a hiring task)

A small Python job feed. `jobfeed/feed.py` cleans `data/jobs.json` (325 fictional posts) into a fresher-only feed.
Tests: `tests/test_feed.py` uses a relative import (`from ..jobfeed.feed import ...`), so `pytest -q` fails at collection in this layout.
The 3 tests pass when the repo is run as a package (a valid folder name with `__init__.py` in the root and in `tests/`). See `ISSUE.md`.

## Run locally

```
pip install -r requirements.txt
uvicorn app:app --reload
```

Then open http://127.0.0.1:8000/jobs?city=Pune&q=analyst (interactive docs at `/docs`).

- `GET /` health check.
- `GET /jobs` query params: `city`, `q` (title contains), `fresher_only` (default `true`).
  Returns `{"count": n, "jobs": [...]}`, newest first.
