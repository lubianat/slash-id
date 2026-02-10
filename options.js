const STORAGE_KEY = "orcid";
const DEFAULT_ORCID = "0000-0000-0000-0000";
const ORCID_BASE_URL = "https://orcid.org/";

const orcidInput = document.getElementById("orcid");
const saveButton = document.getElementById("save");
const status = document.getElementById("status");

function setStatus(text) {
  status.textContent = text;
  setTimeout(() => {
    if (status.textContent === text) status.textContent = "";
  }, 1200);
}

function normalizeOrcidId(value) {
  if (typeof value !== "string") return null;

  const match = value.toUpperCase().match(/(\d{4}-?\d{4}-?\d{4}-?\d{3}[\dX])/);
  if (!match) return null;

  const compact = match[1].replace(/-/g, "");
  return `${compact.slice(0, 4)}-${compact.slice(4, 8)}-${compact.slice(8, 12)}-${compact.slice(12)}`;
}

async function readStoredValue() {
  const localData = await browser.storage.local.get(STORAGE_KEY);
  if (localData[STORAGE_KEY]) return localData[STORAGE_KEY];

  try {
    const syncData = await browser.storage.sync.get(STORAGE_KEY);
    return syncData[STORAGE_KEY];
  } catch {
    return null;
  }
}

async function load() {
  const stored = await readStoredValue();
  const normalized = normalizeOrcidId(stored || DEFAULT_ORCID) || DEFAULT_ORCID;
  orcidInput.value = ORCID_BASE_URL + normalized;
}

async function save() {
  const normalized = normalizeOrcidId(orcidInput.value);
  if (!normalized) {
    setStatus("Invalid ORCID.");
    return;
  }
  await browser.storage.local.set({ [STORAGE_KEY]: normalized });
  try {
    await browser.storage.sync.set({ [STORAGE_KEY]: normalized });
  } catch {
    // Ignore sync storage failures; local storage is enough.
  }
  orcidInput.value = ORCID_BASE_URL + normalized;
  setStatus("Saved.");
}

saveButton.addEventListener("click", save);
orcidInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") save();
});

load();
