const DEFAULT_ORCID_ID = "0000-0000-0000-0000";
const TRIGGER = "/orcid";
const STORAGE_KEY = "orcid";
const ORCID_BASE_URL = "https://orcid.org/";

let currentOrcidUrl = ORCID_BASE_URL + DEFAULT_ORCID_ID;

function normalizeOrcidId(value) {
  if (typeof value !== "string") return null;

  const match = value.toUpperCase().match(/(\d{4}-?\d{4}-?\d{4}-?\d{3}[\dX])/);
  if (!match) return null;

  const compact = match[1].replace(/-/g, "");
  return `${compact.slice(0, 4)}-${compact.slice(4, 8)}-${compact.slice(8, 12)}-${compact.slice(12)}`;
}

function buildOrcidUrl(value) {
  const id = normalizeOrcidId(value);
  return id ? ORCID_BASE_URL + id : ORCID_BASE_URL + DEFAULT_ORCID_ID;
}

async function loadOrcid() {
  const localData = await browser.storage.local.get(STORAGE_KEY);
  if (localData[STORAGE_KEY]) {
    currentOrcidUrl = buildOrcidUrl(localData[STORAGE_KEY]);
    return;
  }

  try {
    const syncData = await browser.storage.sync.get(STORAGE_KEY);
    if (syncData[STORAGE_KEY]) currentOrcidUrl = buildOrcidUrl(syncData[STORAGE_KEY]);
  } catch {
    // Ignore sync storage failures; local storage is enough.
  }
}

loadOrcid();

browser.storage.onChanged.addListener((changes) => {
  if (!changes[STORAGE_KEY]) return;
  currentOrcidUrl = buildOrcidUrl(changes[STORAGE_KEY].newValue);
});

function expandOrcidInField(field) {
  if (field.selectionStart !== field.selectionEnd) return;

  const cursor = field.selectionStart;
  const before = field.value.slice(0, cursor);
  if (!before.endsWith(TRIGGER)) return;

  const after = field.value.slice(cursor);
  const nextValue = before.slice(0, -TRIGGER.length) + currentOrcidUrl + after;
  const nextCursor = cursor - TRIGGER.length + currentOrcidUrl.length;

  field.value = nextValue;
  field.setSelectionRange(nextCursor, nextCursor);
  field.dispatchEvent(new Event("input", { bubbles: true }));
}

document.addEventListener("input", (event) => {
  const field = event.target;
  if (field instanceof HTMLInputElement) {
    if (field.type === "password") return;
    expandOrcidInField(field);
    return;
  }

  if (field instanceof HTMLTextAreaElement) {
    expandOrcidInField(field);
  }
}, true);
