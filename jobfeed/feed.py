"""Tiny job feed for freshers. Read data/jobs.json, clean it, and filter it."""
import json, re

CITY_ALIASES = {"bangalore": "Bengaluru", "gurgaon": "Gurugram", "delhi": "New Delhi", "navi mumbai": "Mumbai"}

def load(path="data/jobs.json"):
    with open(path) as f:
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

def fresher_feed(jobs):
    # Filter first, then dedupe: otherwise a non-fresher copy seen first would hide a fresher one.
    freshers = [j for j in jobs if is_fresher(j)]
    return [dict(j, city=normalize_city(j.get("city"))) for j in dedupe(freshers)]
