# 8star Links browser extension

Save the current page or any link to your own 8star Links server, straight from the browser.

One code base works in **Chrome, Edge and Brave**, **Firefox 128+** and **Firefox for Android 128+** (Manifest V3). The interface follows the browser language. It ships in English and Dutch.

| Popup | Settings |
| --- | --- |
| ![Popup with title, web address and destination folder](../docs/screenshots/extension-popup.jpg) | ![Settings page with server URL, default folder and optional authentication](../docs/screenshots/extension-settings.jpg) |

## Features

- **Toolbar popup**: the title and address of the current tab are filled in. Pick a folder from the nested tree and select **Save**.
- **Duplicate warning**: if the link is already stored, the popup shows the folder it is in. The extension uses the same URL normalisation as the server.
- **Right-click menu** (desktop only): *Save page to 8star Links* and *Save link to 8star Links* save straight to the default folder. A green ✓ on the toolbar icon confirms the save.
- **Automatic titles**: when the browser doesn't supply a link's title, the server looks it up through `/api/title`.
- **Default folder**: set one in the settings. The popup can also remember the last folder you used.
- **Keyboard shortcut**: **Alt+Shift+L** opens the popup. You can change it in the browser's shortcut settings.
- **Reverse proxy support**: optional Basic auth credentials, for example for an Nginx Proxy Manager access list. Cookies are sent along for Authentik and Authelia.
- **Minimal permissions**: the extension only asks for access to the one server you configure.

## Installation

### Chrome, Edge and Brave

1. Download `8star-links-extension-<version>.zip` from the latest [release](https://github.com/TimoM84/8star-links/releases) and unzip it.
2. Open `chrome://extensions` and switch on **Developer mode**.
3. Select **Load unpacked** and choose the unzipped folder.
4. The settings page opens. Enter your server URL, select **Save & test** and allow access.

Chrome warns that `browser_specific_settings` and `background.scripts` are unrecognised. Those keys are for Firefox and are harmless.

### Firefox (desktop)

Firefox only installs signed add-ons.

- **To try it out:** open `about:debugging#/runtime/this-firefox`, select **Load Temporary Add-on** and choose `manifest.json`. A temporary add-on is removed when Firefox closes.
- **To install it permanently:**
  1. Upload the zip at [addons.mozilla.org/developers](https://addons.mozilla.org/developers/) and choose **On your own** (unlisted). Select both Firefox and Firefox for Android.
  2. Answer **No** to the question about code generators, minifiers or bundlers. The extension is plain source code.
  3. After the automatic review, usually a few minutes, download the signed `.xpi` from the version page.
  4. Open the `.xpi` in Firefox. If that doesn't work, go to `about:addons`, select ⚙ and then **Install Add-on From File…**.

### Firefox for Android

1. Put the signed `.xpi` on your phone.
2. In Firefox, go to **Settings → About Firefox** and tap the Firefox logo five times to enable the debug menu.
3. Go back to **Settings**, select **Install extension from file** and choose the `.xpi`.
4. Open **⋮ → Extensions → 8star Links → Settings** and enter your server URL.

On Android you use the popup. The right-click menu and keyboard shortcut don't exist there and are skipped.

## Updating

1. Increase `version` in `manifest.json`. AMO rejects a version number it has seen before.
2. In the Developer Hub, open **My Add-ons → 8star Links → Upload New Version**. Choose **On your own** again and upload the new zip.
3. Open the new signed `.xpi` in Firefox. It installs over the old version and keeps your settings.

Self-distributed add-ons don't update automatically unless the manifest has an `update_url`.

## Server address

Both HTTP and HTTPS work. If you enter only a host name, such as `links.example.com`, the extension adds `https://`. For a LAN address, include the scheme, for example `http://192.168.1.10:3080`.

## API used

| Action | Endpoint |
| --- | --- |
| Test the connection | `GET /api/health` |
| Load folders and detect duplicates | `GET /api/nodes` |
| Save a bookmark | `POST /api/nodes` |
| Look up a title (right-click on a link) | `POST /api/title` |

The server needs no changes. The extension has host permission for your server, so CORS doesn't apply.

## Development

There is no build step. The files in this folder are the extension.

- `manifest.json`: extension manifest. Chrome uses `background.service_worker` and Firefox uses `background.scripts`.
- `common.js`: settings, API client, folder tree and translations. It is shared by all pages.
- `popup.html` and `popup.js`: the toolbar popup.
- `options.html` and `options.js`: the settings page.
- `background.js`: the right-click menu and toolbar badge.
- `_locales/en` and `_locales/nl`: UI strings. To add a language, copy `en/messages.json` to a new folder named after the locale and translate the `message` values.

To build a zip locally:

```bash
cd extension && zip -r ../8star-links-extension.zip . -x '.*'
```

When a GitHub release is published, a workflow attaches the zip to the release automatically.
