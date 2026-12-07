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

## Frontend

A static page in `frontend/` (plain HTML, CSS and JS: no build step). It calls the API's `GET /jobs`.

- **Run locally:** start the API (`uvicorn app:app`, port 8000), then in another terminal run `python -m http.server 5500 --directory frontend` and open http://localhost:5500. On localhost the page uses `http://127.0.0.1:8000` automatically.
- **Deploy on Vercel:** first deploy the API (for example on Render) and put its URL in `API_BASE` at the top of `frontend/app.js`. Then import the repo in Vercel with **Root Directory** set to `frontend`, **Framework Preset** "Other", and no build command (or run `vercel --prod` inside `frontend/`).
- The API already allows any origin (CORS), so no backend change is needed. On a free host the first request can take up to a minute while the server wakes up.
