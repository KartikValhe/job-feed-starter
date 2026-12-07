"""Tiny job feed for freshers. Read data/jobs.json, clean it, and filter it."""
import json, re
from pathlib import Path

CITY_ALIASES = {"bangalore": "Bengaluru", "gurgaon": "Gurugram", "delhi": "New Delhi", "navi mumbai": "Mumbai"}

# Default data file, resolved from this file's location so load() works from any folder.
DEFAULT_DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "jobs.json"

def load(path=DEFAULT_DATA_PATH):
    with open(path, encoding="utf-8") as f:
        return json.load(f)

def _clean(text):
    """Trim and collapse repeated spaces; None/missing becomes ''."""
    return " ".join((text or "").split())

def normalize_city(city):
    c = _clean(city)
    # Aliases are stored lowercase, so look them up lowercase ("Bangalore" == "bangalore").
    return CITY_ALIASES.get(c.lower(), c.title())

def min_years(experience):
    """Smallest number of years a post accepts. 'Fresher'/'Internship' = 0."""
    e = (experience or "").lower()
    if "fresher" in e or "intern" in e:
        return 0
    nums = re.findall(r"\d+", e)
    # Ranges read low-to-high ("0-2", "1-3"), so the first number is the minimum.
    return int(nums[0]) if nums else None

def is_fresher(job):
    """A post is for freshers if it accepts 0 or 1 years."""
    y = min_years(job.get("experience"))
    return y is not None and y <= 1

def dedupe(jobs):
    """Remove the same post listed twice (same company + title + city, ignoring case)."""
    seen, out = set(), []
    for j in jobs:
        k = (_clean(j.get("company")).lower(),
             _clean(j.get("title")).lower(),
             normalize_city(j.get("city")).lower())
        if k not in seen:
            seen.add(k)
            out.append(j)
    return out

def _feed(jobs, fresher_only):
    """Shared cleaning step: optional fresher filter, then dedupe, then normalize the city."""
    # Filter first, then dedupe: otherwise a non-fresher copy seen first would hide a fresher one.
    if fresher_only:
        jobs = [j for j in jobs if is_fresher(j)]
    # dict(j, ...) makes a copy, so the caller's list and dicts are never modified.
    return [dict(j, city=normalize_city(j.get("city"))) for j in dedupe(jobs)]

def fresher_feed(jobs):
    return _feed(jobs, fresher_only=True)

def search(jobs, city=None, role_contains=None, fresher_only=True):
    """Clean feed filtered by city and title text, newest first."""
    out = _feed(jobs, fresher_only)
    # Cities are already normalized in `out`, so normalize the query the same way.
    # None, "" or whitespace means no city filter. "Remote" is just another city value.
    wanted = normalize_city(city)
    if wanted:
        out = [j for j in out if j["city"].lower() == wanted.lower()]
    # Case-insensitive substring match on the title; None or "" means no filter.
    needle = _clean(role_contains).lower()
    if needle:
        out = [j for j in out if needle in _clean(j.get("title")).lower()]
    # ISO dates (YYYY-MM-DD) sort correctly as text; a missing date goes last.
    # id breaks ties on the same date, so same-date posts always come back in a fixed order.
    return sorted(out, key=lambda j: (j.get("posted_on") or "", j.get("id") or ""), reverse=True)
