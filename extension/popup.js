import {
  ext, t, localizePage, getSettings, setSettings, hasPermission, getNodes, saveBookmark,
  fillFolderSelect, folderPath, canonical, isSavableUrl
} from "./common.js";

const $ = id => document.getElementById(id);
const form = $("form"), status = $("status"), dupe = $("dupe"), saveBtn = $("save");
let nodes = [];

const show = (el, text, kind) => {
  el.textContent = text;
  el.className = `msg ${kind}`;
};

function showSetup(text) {
  $("setupText").textContent = text;
  $("setup").classList.remove("hidden");
  form.classList.add("hidden");
}

function checkDuplicate() {
  const target = canonical($("url").value.trim());
  const hits = nodes.filter(n => n.kind === "bookmark" && n.url && canonical(n.url) === target);
  if (!hits.length) return dupe.classList.add("hidden");
  const where = [...new Set(hits.map(h => folderPath(nodes, h.parentId ?? null)))].join(", ");
  show(dupe, t("duplicate", where), "warn");
}

// Desktop: the active tab. Android: the popup can open as a tab of its own,
// so fall back to the most recently viewed regular web page.
async function currentTab() {
  const isExtension = tab => /^(moz|chrome)-extension:/i.test(tab?.url || "");
  const [active] = await ext.tabs.query({ active: true, currentWindow: true });
  if (active && !isExtension(active)) return active;
  const pages = (await ext.tabs.query({})).filter(tab => /^https?:\/\//i.test(tab.url || ""));
  return pages.sort((a, b) => (b.lastAccessed || 0) - (a.lastAccessed || 0))[0] || active;
}

async function init() {
  localizePage();
  const s = await getSettings();
  $("openApp").disabled = !s.serverUrl;
  if (!s.serverUrl) return showSetup(t("setupNeeded"));
  if (!(await hasPermission(s.serverUrl))) return showSetup(t("setupNoPermission"));

  const tab = await currentTab();
  $("title").value = tab?.title || "";
  $("url").value = tab?.url || "";
  form.classList.remove("hidden");

  if (!isSavableUrl(tab?.url)) {
    show(status, t("notWebPage"), "err");
    saveBtn.disabled = true;
  }

  try {
    nodes = await getNodes();
  } catch (e) {
    show(status, e.message, "err");
    saveBtn.disabled = true;
    return;
  }
  const preferred = s.rememberLastFolder && s.lastFolderId != null
    ? (s.lastFolderId === "" ? null : Number(s.lastFolderId))
    : s.defaultFolderId;
  fillFolderSelect($("folder"), nodes, preferred);
  checkDuplicate();
  $("title").select();
}

form.addEventListener("submit", async e => {
  e.preventDefault();
  const title = $("title").value.trim() || $("url").value.trim();
  let url = $("url").value.trim();
  if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;
  if (!isSavableUrl(url)) return show(status, t("invalidUrl"), "err");
  const parentId = $("folder").value === "" ? null : Number($("folder").value);

  saveBtn.disabled = true;
  show(status, t("saving"), "warn");
  try {
    await saveBookmark({ title, url, parentId });
    await setSettings({ lastFolderId: parentId === null ? "" : String(parentId) });
    show(status, t("savedIn", folderPath(nodes, parentId)), "ok");
    setTimeout(() => window.close(), 900);
  } catch (err) {
    show(status, err.message, "err");
    saveBtn.disabled = false;
  }
});

$("url").addEventListener("input", checkDuplicate);
$("openOptions").addEventListener("click", () => ext.runtime.openOptionsPage());
$("settings").addEventListener("click", () => ext.runtime.openOptionsPage());
$("openApp").addEventListener("click", async () => {
  const { serverUrl } = await getSettings();
  if (serverUrl) ext.tabs.create({ url: serverUrl });
  window.close();
});

init();
