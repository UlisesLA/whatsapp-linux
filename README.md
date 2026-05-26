# WhatsApp Linux Desktop

A **secure, minimal, native-feeling** WhatsApp Web desktop client for Linux.  
Built with Electron 29 + React 18 + TypeScript + Vite.

> **This is NOT a WhatsApp client.** It is a hardened container that loads
> `https://web.whatsapp.com` and nothing else. No APIs, no bots, no scraping,
> no message automation. Just a clean native wrapper.

---

## Features

| Feature | Details |
|---------|---------|
| 🔒 Security | contextIsolation, sandbox, no nodeIntegration, URL allowlist, CSP |
| 💾 Persistent session | Stays logged in after restart (cookies + IndexedDB + localStorage) |
| 🔔 Native notifications | Linux desktop notifications via D-Bus (GNOME, KDE, Hyprland, XFCE…) |
| 🎵 Notification sounds | Web Audio API – no external audio files required |
| 📥 Downloads | Auto-saves to configured folder; path persists between sessions |
| 📷 Camera / mic / video | Full WebRTC support (PipeWire + PulseAudio, Wayland + X11) |
| 🖥 HiDPI / Wayland / X11 | Ozone platform auto-detection |
| 🗂 System tray | Minimise to tray, badge count, mute toggle, quick-quit |
| 📦 Distribution | AppImage · .deb · .rpm |

---

## Requirements

### Runtime dependencies

```bash
# Arch Linux / EndeavourOS / Manjaro
sudo pacman -S libnotify nss xdg-utils at-spi2-core

# Ubuntu / Debian (for running the .deb)
# (dependencies declared in electron-builder.yml)

# Fedora (for running the .rpm)
# (dependencies declared in electron-builder.yml)
```

### Build dependencies

- **Node.js ≥ 20** (LTS recommended)
- **npm ≥ 10**
- **git**

```bash
# Arch
sudo pacman -S nodejs npm git

# Ubuntu
sudo apt install nodejs npm git

# Fedora
sudo dnf install nodejs npm git
```

---

## Quick Start (Development)

```bash
# 1. Clone and install
git clone https://github.com/yourname/whatsapp-linux.git
cd whatsapp-linux
npm install

# 2. Start in dev mode (hot reload for React renderer)
npm run dev
```

---

## Building for Production

```bash
# Build all targets (AppImage + .deb + .rpm)
npm run dist:linux

# Build only AppImage (fastest, most portable)
npm run dist:appimage

# Build only .deb (for Ubuntu/Debian-based)
npm run dist:deb

# Build only .rpm (for Fedora/RHEL-based)
npm run dist:rpm
```

Output lands in the `dist/` directory.

### Install AppImage

```bash
chmod +x "dist/WhatsApp Linux-1.0.0-x64.AppImage"
./dist/"WhatsApp Linux-1.0.0-x64.AppImage"

# Optional: integrate with the system launcher
# Install appimagelauncher from AUR:
yay -S appimagelauncher
```

---

## App Icon (required before building)

electron-builder expects icon files in `resources/`:

```
resources/
├── icon.png      # 512×512 – used for AppImage, .deb, .rpm and tray
└── tray.png      # 22×22 – tray icon (white/transparent for dark panels)
```

Generate them from any 512×512 source:

```bash
# Resize with ImageMagick
convert source.png -resize 512x512 resources/icon.png
convert source.png -resize 22x22 resources/tray.png

# Or use Inkscape for SVG sources:
inkscape --export-png=resources/icon.png --export-width=512 source.svg
```

A simple green WhatsApp-style icon works well. The tray icon should be
monochrome white so it's visible on both dark and light panels.

---

## Wayland Configuration

The app auto-detects Wayland when `$WAYLAND_DISPLAY` is set.  
If you need to force Wayland mode:

```bash
# Run with explicit Ozone platform
WAYLAND_DISPLAY=wayland-0 ./WhatsApp-Linux.AppImage --ozone-platform=wayland
```

For Hyprland, add to your config:

```ini
# ~/.config/hypr/hyprland.conf
windowrulev2 = float, class:whatsapp-linux
windowrulev2 = size 1280 800, class:whatsapp-linux
```

---

## PipeWire / PulseAudio (Camera & Microphone)

The app uses Chromium's WebRTC implementation which supports both PipeWire
and PulseAudio automatically on modern Linux.

If camera/microphone doesn't work:

```bash
# Ensure PipeWire is running
systemctl --user status pipewire pipewire-pulse

# Arch: install WebRTC PipeWire integration
sudo pacman -S pipewire-pulse wireplumber

# Check permissions
pactl info | grep "Server Name"
```

---

## Project Structure

```
whatsapp-linux/
├── electron.vite.config.ts   # Build config (main + preload + renderer)
├── electron-builder.yml      # Packaging for AppImage / deb / rpm
├── package.json
├── tsconfig*.json
│
├── resources/                # App icons (you supply these)
│   ├── icon.png              # 512×512 app icon
│   └── tray.png              # 22×22 tray icon
│
└── src/
    ├── shared/               # Code shared by all three processes
    │   ├── constants.ts      # ← single source of truth (URLs, IPC channels…)
    │   └── types.ts          # ← shared TypeScript interfaces
    │
    ├── main/                 # Electron main process (Node.js)
    │   ├── index.ts          # Entry: app lifecycle, single-instance, flags
    │   ├── window.ts         # BrowserWindow creation + bounds persistence
    │   ├── security.ts       # URL allowlist, webview hardening, CSP
    │   ├── session.ts        # Persistent partition, user-agent, cert verification
    │   ├── permissions.ts    # Camera / mic / notification permissions
    │   ├── downloads.ts      # File download handler + path settings
    │   ├── tray.ts           # System tray icon + context menu
    │   ├── notifications.ts  # Native Linux notifications + deduplication
    │   └── ipc.ts            # All IPC handler registrations
    │
    ├── preload/              # Runs in renderer context but with Node access
    │   ├── index.ts          # Main-window preload: exposes electronAPI
    │   └── webview.ts        # WebView preload: intercepts Notification + badge
    │
    └── renderer/             # React app (pure browser environment)
        ├── index.html        # Entry HTML with strict CSP
        └── src/
            ├── main.tsx      # React root
            ├── App.tsx       # Main component: webview + loading + IPC
            ├── components/
            │   ├── LoadingScreen.tsx      # Animated splash
            │   └── ConnectionIndicator.tsx # Offline banner
            ├── styles/
            │   └── global.css
            └── types/
                └── electron.d.ts   # window.electronAPI + JSX <webview>
```

---

## Security Architecture

### Threat model

| Threat | Mitigation |
|--------|-----------|
| WhatsApp injects malicious script | contextIsolation prevents our preload from being accessed |
| Renderer navigates to phishing site | `will-navigate` + URL allowlist blocks it; opens system browser |
| Compromised renderer requests arbitrary preload | `will-attach-webview` rejects and replaces with our trusted preload |
| Malicious download executes automatically | Downloads land in a user folder; never auto-executed |
| Popup/new-window attack | `setWindowOpenHandler` denies all; allowed links open in system browser |
| Certificate spoofing | `setCertificateVerifyProc` rejects non-zero error codes |
| Node.js APIs in renderer | `nodeIntegration: false`, `sandbox: true` |

### What IS exposed to the renderer

Only the `window.electronAPI` object (declared in `src/shared/types.ts`),
which provides:
- Window controls (minimize, maximize, close)
- Badge count updates
- Native notification requests (validated before use)
- Download path management
- Mute toggle

No filesystem access, no shell, no raw IPC channel names.

---

## Allowed Domains

Defined in `src/shared/constants.ts`:

```typescript
export const ALLOWED_DOMAINS = [
  'web.whatsapp.com',
  'whatsapp.com',
  'whatsapp.net',     // media CDN (mmg, static, media…)
  'fbcdn.net',        // Facebook CDN (avatars, stickers)
  'facebook.com',     // login/account flow
  'wa.me'             // short links
]
```

Any navigation attempt to a URL outside these domains is blocked.
Intentional user clicks on external links open in the system browser.

---

## Known Issues & Limitations

### WhatsApp may stop working after updates

WhatsApp occasionally checks the user-agent string or blocks older Chrome
versions. If the app stops loading:

1. Open `src/shared/constants.ts`
2. Update `USER_AGENT` to the latest Chrome version string
3. Rebuild: `npm run dist:appimage`

### Screen sharing on Wayland

Chromium's screen-capture under Wayland requires a portal implementation
(xdg-desktop-portal). On KDE/GNOME this works out of the box. On bare
Wayland compositors (Hyprland, Sway) you may need:

```bash
sudo pacman -S xdg-desktop-portal xdg-desktop-portal-wlr
```

### Virtual keyboard (touch screens)

Not supported. This is a desktop app.

---

## Maintenance

### Updating Electron

```bash
npm install electron@latest --save-dev
```

Then test thoroughly – Electron major versions sometimes change security
defaults. Check the [Electron breaking changes](https://www.electronjs.org/docs/latest/breaking-changes)
document for each major release.

### Updating WhatsApp compatibility

- Check [WhatsApp Web changelog](https://web.whatsapp.com/check-update) (undocumented, open devtools)
- If WhatsApp blocks the UA, update `USER_AGENT` in `constants.ts`
- If new permissions are required, add them to `ALLOWED_PERMISSIONS` in `permissions.ts`

### Session data location

```bash
~/.config/WhatsApp Linux/   # userData (settings, download path)
~/.config/WhatsApp Linux/whatsapp-session/  # cookies, cache, IndexedDB
```

To reset / log out:
```bash
rm -rf ~/.config/WhatsApp\ Linux/whatsapp-session/
```

---

## PKGBUILD (Arch User Repository)

A minimal PKGBUILD for installing the AppImage system-wide:

```bash
# pkgbuild/PKGBUILD
pkgname=whatsapp-linux
pkgver=1.0.0
pkgrel=1
pkgdesc="WhatsApp Web desktop client for Linux"
arch=('x86_64')
url="https://github.com/yourname/whatsapp-linux"
license=('MIT')
depends=('libnotify' 'nss' 'xdg-utils' 'at-spi2-core')
source=("${pkgname}-${pkgver}.AppImage")
sha256sums=('SKIP')

package() {
    install -Dm755 "${srcdir}/${pkgname}-${pkgver}.AppImage" \
        "${pkgdir}/usr/bin/whatsapp-linux"
}
```

---

## License

MIT — see LICENSE for details.

This project is not affiliated with or endorsed by WhatsApp Inc. or Meta.
WhatsApp is a trademark of WhatsApp Inc.
