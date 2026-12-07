# job-feed-starter (practice repo for a hiring task)

A small Python job feed. `jobfeed/feed.py` cleans `data/jobs.json` (325 fictional posts) into a fresher-only feed.
Run the tests: `pip install pytest && pytest -q`. See `ISSUE.md`.

## Run locally

```
pip install -r requirements.txt
uvicorn app:app --reload
```

Then open http://127.0.0.1:8000/jobs?city=Pune&q=analyst (interactive docs at `/docs`).

- `GET /` health check.
- `GET /jobs` query params: `city`, `q` (title contains), `fresher_only` (default `true`).
  Returns `{"count": n, "jobs": [...]}`, newest first.
