"use strict";

// Set this to your deployed API (e.g. on Render). Used everywhere except localhost.
const API_BASE = "https://job-feed-starter-awtq.onrender.com";

// On localhost (or when opened as a file) talk to the local uvicorn server instead.
const IS_LOCAL = ["localhost", "127.0.0.1", ""].includes(location.hostname);
const BASE_URL = IS_LOCAL ? "http://127.0.0.1:8000" : API_BASE;

const DEBOUNCE_MS = 300;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const cityEl = document.getElementById("city");
const queryEl = document.getElementById("q");
const formEl = document.getElementById("filters");
const countEl = document.getElementById("count");
const stateEl = document.getElementById("state");
const listEl = document.getElementById("jobs");

let controller = null;       // AbortController of the newest request
let debounceTimer = null;    // pending search-box debounce
let citiesLoaded = false;    // dropdown is built once from API data
let citiesRequested = false; // a quiet city-only request is in flight
let hasLoadedOnce = false;   // first load gets the long "server is waking up" message

// ---------- helpers ----------

// Create an element with text set via textContent (never innerHTML), so API data can't inject markup.
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// "2026-11-13" -> "13 Nov 2026". Parsed by hand to avoid timezone shifts; bad input is shown as-is.
function formatDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
  if (!m) return iso || "";
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}

// Only allow http(s) links, so a bad URL in the data can't become a javascript: link.
function safeUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

function buildUrl(city, q) {
  const params = new URLSearchParams();
  if (city) params.set("city", city);
  if (q) params.set("q", q);
  const qs = params.toString();
  return `${BASE_URL}/jobs${qs ? "?" + qs : ""}`;
}

// ---------- rendering ----------

function showState(message, { error = false, retry = false } = {}) {
  stateEl.replaceChildren(el("p", "", message));
  stateEl.classList.toggle("is-error", error);
  if (retry) {
    const btn = el("button", "", "Retry");
    btn.type = "button";
    btn.addEventListener("click", refresh);
    stateEl.append(btn);
  }
  stateEl.hidden = false;
}

function hideState() {
  stateEl.hidden = true;
  stateEl.replaceChildren();
}

function renderCard(job) {
  const card = el("li", "card");
  card.append(el("h2", "", job.title || "Untitled role"));
  card.append(el("p", "company", job.company || ""));

  const meta = el("ul", "meta");
  if (job.city) meta.append(el("li", "", job.city));
  if (job.experience) meta.append(el("li", "", job.experience));
  card.append(meta);

  card.append(el("p", "posted", "Posted " + formatDate(job.posted_on)));

  const href = safeUrl(job.url);
  if (href) {
    const a = el("a", "apply", "Apply");
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener"; // the new tab must not get access to this page
    a.setAttribute("aria-label", `Apply to ${job.title} at ${job.company}`);
    card.append(a);
  }
  return card;
}

// Fill the dropdown once, from the first response: no hardcoded city list.
function populateCities(jobs) {
  const cities = [...new Set(jobs.map((j) => j.city).filter(Boolean))].sort();
  for (const c of cities) {
    const opt = el("option", "", c);
    opt.value = c;
    cityEl.append(opt);
  }
  citiesLoaded = true;
}

function render(data, city, q) {
  const jobs = Array.isArray(data.jobs) ? data.jobs : [];
  if (!citiesLoaded && !city && !q) populateCities(jobs);

  listEl.classList.remove("is-loading");
  listEl.replaceChildren(...jobs.map(renderCard));
  countEl.textContent = `${jobs.length} fresher ${jobs.length === 1 ? "job" : "jobs"}`;

  if (jobs.length === 0) {
    showState("No jobs found. Try another city or search.");
  } else {
    hideState();
  }
}

// ---------- data loading ----------

async function refresh() {
  const city = cityEl.value;
  const q = queryEl.value.trim();

  // A newer request makes the older one obsolete: abort it so its result is never shown.
  if (controller) controller.abort();
  const mine = new AbortController();
  controller = mine;

  if (!hasLoadedOnce) {
    // Nothing to show yet; the free host may need a minute to wake up.
    listEl.replaceChildren();
    countEl.textContent = "";
    showState("Loading jobs… the first load can take up to a minute while the server wakes up.");
  } else {
    // Keep the old cards (dimmed) so the page doesn't jump while searching.
    hideState();
    listEl.classList.add("is-loading");
    countEl.textContent = "Loading jobs…";
  }

  try {
    const res = await fetch(buildUrl(city, q), { signal: mine.signal });
    if (!res.ok) throw new Error(`API returned ${res.status}`);
    const data = await res.json();
    if (controller !== mine) return; // a newer request started meanwhile
    hasLoadedOnce = true;
    render(data, city, q);
    // The dropdown needs an unfiltered response. If the user filtered before one arrived, fetch it quietly.
    if (!citiesLoaded) loadCitiesOnly();
  } catch (err) {
    if (err.name === "AbortError" || controller !== mine) return; // superseded, not a real error
    console.error(err);
    listEl.classList.remove("is-loading");
    listEl.replaceChildren();
    countEl.textContent = "";
    const notSet = !IS_LOCAL && API_BASE.includes("YOUR-APP");
    showState(
      notSet
        ? "The API address isn't set yet. Edit API_BASE at the top of app.js."
        : "Couldn't load jobs. Check your connection and try again.",
      { error: true, retry: true }
    );
  }
}

// Rare case: build the city dropdown from an unfiltered response without touching the list.
async function loadCitiesOnly() {
  if (citiesRequested) return; // one quiet request at a time
  citiesRequested = true;
  try {
    const res = await fetch(buildUrl("", ""));
    if (!res.ok) return;
    const data = await res.json();
    if (!citiesLoaded && Array.isArray(data.jobs)) populateCities(data.jobs);
  } catch (err) {
    console.error(err); // dropdown stays on "All cities"; the list itself still works
  } finally {
    citiesRequested = false; // allow a later retry if it failed
  }
}

// ---------- events ----------

// City changes apply immediately and cancel any pending search debounce.
cityEl.addEventListener("change", () => {
  clearTimeout(debounceTimer);
  refresh();
});

// Typing waits ~300 ms after the last keystroke before hitting the API.
queryEl.addEventListener("input", () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(refresh, DEBOUNCE_MS);
});

// Enter searches right away instead of submitting the form.
formEl.addEventListener("submit", (event) => {
  event.preventDefault();
  clearTimeout(debounceTimer);
  refresh();
});

refresh();
