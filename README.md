# 8star Links

A lightweight, fully self-hosted bookmark manager with nested folders, drag-and-drop sorting, automatic page titles, Firefox import, and locally cached website icons.

Built with Node.js, Express, and SQLite.

![8star Links with expanded folders and locally cached website icons](docs/screenshots/expanded-folders.jpg)

## Features

- Unlimited nested folders
- Drag-and-drop sorting for bookmarks and folders, only while **Edit layout** is switched on
- Add a bookmark directly to any folder with its **+** button
- Collapsible folders and instant search
- Custom folder colours
- Automatic HTTPS prefix and page titles when entering a web address
- Automatic website icons with a letter fallback
- Website icons cached locally as PNG files
- Firefox/Netscape HTML import and export
- Duplicate detection during import
- JSON backup and restore
- Persistent SQLite storage
- Responsive desktop and mobile interface
- Docker and Portainer support
- No external database required
- Browser extension for Chrome, Firefox and Firefox for Android

## Screenshots

| Bookmark overview | Add a bookmark |
| --- | --- |
| ![Bookmark overview](docs/screenshots/overview.jpg) | ![Add a bookmark using its web address, automatic title and destination folder](docs/screenshots/edit-bookmark.jpg) |

### Adding bookmarks

1. Select **+ Bookmark**.
2. Enter the **Web address** first. Both `example.com` and `https://example.com` are accepted.
3. 8star Links automatically adds `https://` when needed and retrieves the website title.
4. Edit the suggested **Title** if desired, choose the destination folder, and select **Save**.

Generic privacy-gate and cookie-consent page titles are ignored when possible.

To add a bookmark straight into a folder, select the **+** button on the right of that folder. The form opens with that folder already selected as the destination; you can still choose a different folder. The **+ Bookmark** button in the header adds to the top level.

### Reordering with Edit layout

To prevent accidental moves while scrolling (especially on phones and tablets), drag-and-drop is disabled by default.

1. Open the settings menu (⚙) and switch on **Edit layout**.
2. Drag handles (⠿) appear and folders and bookmarks can be dragged into place.
3. Select **Done** in the bar at the bottom of the screen (or press Esc) when finished.

Edit layout always switches off again when the page is reloaded. Items can be moved at any time via **••• → Edit / move**, regardless of this setting.

### Import, export and backups

![Settings menu with import, export and backup options](docs/screenshots/settings-menu.jpg)

## Browser extension

Save the current page or any link to your server from the toolbar or the right-click menu. The [`extension/`](extension/) folder contains one extension for **Chrome/Edge/Brave**, **Firefox** and **Firefox for Android**. It has nested folder selection, duplicate detection, a default folder and an English and Dutch interface.

| Popup | Settings |
| --- | --- |
| ![Browser extension popup](docs/screenshots/extension-popup.jpg) | ![Browser extension settings](docs/screenshots/extension-settings.jpg) |

Download the zip from the latest [release](https://github.com/TimoM84/8star-links/releases). See [extension/README.md](extension/README.md) for installation and Firefox signing.

## Quick start

Create a `compose.yml` file:

```yaml
services:
  8star-links:
    image: ghcr.io/timom84/8star-links:latest
    container_name: 8star-links
    restart: unless-stopped
    environment:
      TZ: Europe/Amsterdam
      PORT: 3000
      DATA_DIR: /app/data
    volumes:
      - 8star-links-data:/app/data
    ports:
      - "3080:3000"
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL

volumes:
  8star-links-data:
```

Start the application:

```bash
docker compose up -d
```

Open `http://YOUR-SERVER-IP:3080`.

## Portainer

1. Open **Stacks** and select **Add stack**.
2. Paste the Compose configuration from the Quick start section.
3. Select **Deploy the stack**.
4. Open `http://YOUR-SERVER-IP:3080`.

The named volume `8star-links-data` keeps the database and cached website icons persistent when the container is replaced or updated.

## Build from source

```bash
git clone https://github.com/TimoM84/8star-links.git
cd 8star-links
docker compose up -d --build
```

## Import from Firefox

1. Export your Firefox bookmarks as an HTML file.
2. Open the settings menu in the upper-left corner of 8star Links.
3. Select **Import from Firefox**.
4. Choose the exported HTML file.

The folder structure is preserved, existing bookmarks are skipped, and duplicate URLs are removed.

## Data and backups

Application data is stored in `/app/data` inside the container:

- `links.sqlite` contains bookmarks, folders, colours, and ordering.
- `favicons/` contains locally cached PNG website icons.

The web interface can download and restore a JSON backup. Creating a backup before major updates is recommended.

Do not remove the Docker volume if you want to keep your data.

## Updating

```bash
docker compose pull
docker compose up -d
```

## Security

8star Links intentionally does not include user accounts or authentication. Do not expose it directly to the public internet without protection such as a VPN, an authenticated reverse proxy, Authentik, Authelia, or an access list.

## License

8star Links is available under the [MIT License](LICENSE).
