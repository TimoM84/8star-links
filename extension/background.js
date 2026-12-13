import { ext, t, getSettings, hasPermission, saveBookmark, fetchTitle, isSavableUrl } from "./common.js";

const MENU_PAGE = "8star-save-page";
const MENU_LINK = "8star-save-link";

// Firefox for Android has no context menus; there only the popup is used.
const menus = ext.contextMenus ?? ext.menus;

async function createMenus() {
  if (!menus) return;
  await menus.removeAll();
  menus.create({ id: MENU_PAGE, title: t("menuSavePage"), contexts: ["page"], documentUrlPatterns: ["http://*/*", "https://*/*"] });
  menus.create({ id: MENU_LINK, title: t("menuSaveLink"), contexts: ["link"], targetUrlPatterns: ["http://*/*", "https://*/*"] });
}

ext.runtime.onInstalled.addListener(details => {
  createMenus();
  if (details.reason === "install") ext.runtime.openOptionsPage();
});
ext.runtime.onStartup.addListener(createMenus);

// Short ✓ or ! on the toolbar icon as feedback.
async function flash(text, color, tabId) {
  if (!ext.action.setBadgeText) return;
  const opts = tabId ? { tabId } : {};
  await ext.action.setBadgeBackgroundColor({ color, ...opts });
  await ext.action.setBadgeText({ text, ...opts });
  setTimeout(() => ext.action.setBadgeText({ text: "", ...opts }), 2500);
}

menus?.onClicked.addListener(async (info, tab) => {
  const s = await getSettings();
  if (!s.serverUrl || !(await hasPermission(s.serverUrl))) {
    ext.runtime.openOptionsPage();
    return;
  }

  const isLink = info.menuItemId === MENU_LINK;
  const url = isLink ? info.linkUrl : (tab?.url || info.pageUrl);
  if (!isSavableUrl(url)) return flash("!", "#a9332a", tab?.id);

  // Chrome doesn't pass the link text, so let the server look up the title.
  let title = isLink ? (info.linkText || "").trim() : (tab?.title || "").trim();
  if (!title || title === url) title = (await fetchTitle(url)) || new URL(url).hostname;

  try {
    await saveBookmark({ title, url, parentId: s.defaultFolderId });
    await ext.action.setTitle?.({ title: t("actionSaved", title), tabId: tab?.id });
    flash("✓", "#2e7d32", tab?.id);
  } catch (e) {
    await ext.action.setTitle?.({ title: t("actionFailed", e.message), tabId: tab?.id });
    flash("!", "#a9332a", tab?.id);
  }
});
