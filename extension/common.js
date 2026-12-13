// Shared code for the popup, options page and background script (Chrome and Firefox).
export const ext = globalThis.browser ?? globalThis.chrome;

// Translated string from _locales/<lang>/messages.json; falls back to the key.
export const t = (key, ...subs) => ext.i18n.getMessage(key, subs.map(String)) || key;

// Fills every element with data-i18n="key" with its translation.
export function localizePage() {
  document.documentElement.lang = ext.i18n.getUILanguage();
  for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
}

const DEFAULTS = {
  serverUrl: "",
  defaultFolderId: null,
  rememberLastFolder: true,
  lastFolderId: null, // null = nothing remembered, "" = top level, "12" = folder 12
  authUser: "",
  authPass: ""
};

export async function getSettings() {
  const stored = await ext.storage.local.get(Object.keys(DEFAULTS));
  return { ...DEFAULTS, ...stored };
}

export function setSettings(values) {
  return ext.storage.local.set(values);
}

// "links.example.com" -> "https://links.example.com", without a trailing slash.
export function normalizeServerUrl(raw) {
  let value = String(raw || "").trim();
  if (!value) return "";
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
  const u = new URL(value);
  return `${u.origin}${u.pathname.replace(/\/+$/, "")}`;
}

export function originPattern(serverUrl) {
  return `${new URL(serverUrl).origin}/*`;
}

export async function hasPermission(serverUrl) {
  if (!serverUrl) return false;
  return ext.permissions.contains({ origins: [originPattern(serverUrl)] });
}

export class ApiError extends Error {}

export async function api(path, { method = "GET", body } = {}) {
  const s = await getSettings();
  if (!s.serverUrl) throw new ApiError(t("errNoServer"));
  const headers = { accept: "application/json" };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (s.authUser) headers.authorization = "Basic " + btoa(unescape(encodeURIComponent(`${s.authUser}:${s.authPass}`)));

  let res;
  try {
    res = await fetch(`${s.serverUrl}${path}`, {
      method,
      headers,
      credentials: "include",
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch {
    if (!(await hasPermission(s.serverUrl))) throw new ApiError(t("errNoPermission"));
    throw new ApiError(t("errUnreachable", s.serverUrl));
  }

  if (res.status === 401 || res.status === 403) throw new ApiError(t("errDenied"));
  const type = res.headers.get("content-type") || "";
  if (!type.includes("application/json")) throw new ApiError(t("errNotJson"));
  const data = await res.json();
  if (!res.ok) throw new ApiError(data.error || t("errStatus", res.status));
  return data;
}

export async function getNodes() {
  return (await api("/api/nodes")).nodes || [];
}

export function saveBookmark({ title, url, parentId }) {
  return api("/api/nodes", {
    method: "POST",
    body: { kind: "bookmark", title, url, parentId: parentId ?? null, position: Date.now() }
  });
}

export async function fetchTitle(url) {
  try {
    return (await api("/api/title", { method: "POST", body: { url } })).title || "";
  } catch {
    return "";
  }
}

// Same normalisation server.js uses to detect duplicate links.
export function canonical(raw) {
  try {
    const u = new URL(raw);
    u.hash = "";
    if (u.pathname !== "/") u.pathname = u.pathname.replace(/\/$/, "");
    return u.toString();
  } catch {
    return String(raw).trim();
  }
}

const byPosition = (a, b) => a.position - b.position || a.id - b.id;

// Folders in tree order: [{ id, title, depth, path }]
export function folderTree(nodes) {
  const folders = nodes.filter(n => n.kind === "folder");
  const out = [];
  const walk = (parentId, depth, trail) => {
    for (const f of folders.filter(n => (n.parentId ?? null) === parentId).sort(byPosition)) {
      const path = [...trail, f.title];
      out.push({ id: f.id, title: f.title, depth, path: path.join(" › ") });
      walk(f.id, depth + 1, path);
    }
  };
  walk(null, 0, []);
  return out;
}

export function folderPath(nodes, folderId) {
  if (folderId == null) return t("topLevel");
  const map = new Map(nodes.map(n => [n.id, n]));
  const parts = [];
  let cur = map.get(folderId);
  while (cur) {
    parts.unshift(cur.title);
    cur = cur.parentId == null ? null : map.get(cur.parentId);
  }
  return parts.join(" › ") || t("topLevel");
}

export function fillFolderSelect(select, nodes, selectedId) {
  select.replaceChildren();
  select.add(new Option(t("topLevel"), ""));
  for (const f of folderTree(nodes)) {
    const opt = new Option(`${"   ".repeat(f.depth)}${f.depth ? "└ " : ""}${f.title}`, String(f.id));
    opt.title = f.path;
    select.add(opt);
  }
  const wanted = selectedId == null ? "" : String(selectedId);
  select.value = [...select.options].some(o => o.value === wanted) ? wanted : "";
}

export const isSavableUrl = url => /^https?:\/\//i.test(url || "");
