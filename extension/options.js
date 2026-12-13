import {
  ext, t, localizePage, getSettings, setSettings, normalizeServerUrl, originPattern,
  hasPermission, api, getNodes, fillFolderSelect
} from "./common.js";

const $ = id => document.getElementById(id);
const show = (id, text, kind) => {
  const el = $(id);
  el.textContent = text;
  el.className = `msg ${kind}`;
};

async function loadFolders() {
  const s = await getSettings();
  const select = $("defaultFolder");
  if (!s.serverUrl || !(await hasPermission(s.serverUrl))) {
    select.disabled = true;
    fillFolderSelect(select, [], null);
    return;
  }
  try {
    const nodes = await getNodes();
    fillFolderSelect(select, nodes, s.defaultFolderId);
    select.disabled = false;
    $("folderStatus").classList.add("hidden");
  } catch (e) {
    select.disabled = true;
    show("folderStatus", e.message, "err");
  }
}

async function testServer() {
  try {
    const health = await api("/api/health");
    if (!health.ok) throw new Error(t("unexpectedHealth"));
    show("serverStatus", t("connected", health.version ? ` v${health.version}` : ""), "ok");
    return true;
  } catch (e) {
    show("serverStatus", e.message, "err");
    return false;
  }
}

$("serverForm").addEventListener("submit", e => {
  e.preventDefault();
  let serverUrl;
  try {
    serverUrl = normalizeServerUrl($("serverUrl").value);
  } catch {
    show("serverStatus", t("invalidAddress"), "err");
    return;
  }
  if (!serverUrl) return;
  $("serverUrl").value = serverUrl;

  // Firefox requires permissions.request() to run directly in the user's event handler, before any await.
  ext.permissions.request({ origins: [originPattern(serverUrl)] }).then(async granted => {
    if (!granted) {
      show("serverStatus", t("permissionRefused"), "err");
      return;
    }
    const old = await getSettings();
    if (old.serverUrl && old.serverUrl !== serverUrl) {
      const oldPattern = originPattern(old.serverUrl);
      if (oldPattern !== originPattern(serverUrl)) await ext.permissions.remove({ origins: [oldPattern] }).catch(() => {});
      await setSettings({ defaultFolderId: null, lastFolderId: null });
    }
    await setSettings({ serverUrl });
    show("serverStatus", t("testing"), "warn");
    if (await testServer()) await loadFolders();
  }, err => show("serverStatus", err.message, "err"));
});

$("defaultFolder").addEventListener("change", async () => {
  const v = $("defaultFolder").value;
  await setSettings({ defaultFolderId: v === "" ? null : Number(v), lastFolderId: null });
  show("folderStatus", t("folderSaved"), "ok");
});

$("reloadFolders").addEventListener("click", loadFolders);

$("rememberLast").addEventListener("change", async () => {
  await setSettings({ rememberLastFolder: $("rememberLast").checked, lastFolderId: null });
});

$("authForm").addEventListener("submit", async e => {
  e.preventDefault();
  await setSettings({ authUser: $("authUser").value.trim(), authPass: $("authPass").value });
  show("authStatus", t("savedOk"), "ok");
  const { serverUrl } = await getSettings();
  if (serverUrl && (await hasPermission(serverUrl)) && (await testServer())) await loadFolders();
});

(async () => {
  localizePage();
  document.title = t("optionsTitle");
  const s = await getSettings();
  $("serverUrl").value = s.serverUrl;
  $("rememberLast").checked = s.rememberLastFolder;
  $("authUser").value = s.authUser;
  $("authPass").value = s.authPass;
  if (s.serverUrl) {
    if (await hasPermission(s.serverUrl)) {
      if (await testServer()) await loadFolders();
    } else {
      show("serverStatus", t("permissionMissing"), "warn");
    }
  }
})();
