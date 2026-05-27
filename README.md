<div align="center">

# WhatsApp Linux

A secure, native-feeling WhatsApp Web desktop client for Linux built with Electron.

<img src="assets/logo.png" width="128" />

<br>

![Linux](https://img.shields.io/badge/Linux-supported-brightgreen?style=for-the-badge&logo=linux)
![Electron](https://img.shields.io/badge/Electron-29-blue?style=for-the-badge&logo=electron)
![License](https://img.shields.io/badge/license-MIT-green?style=for-the-badge)
![Wayland](https://img.shields.io/badge/Wayland-supported-purple?style=for-the-badge)

<br>

Supports:

KDE Plasma • GNOME • Hyprland • X11 • Wayland

</div>

---

# Features

- Persistent login/session
- Native KDE / GNOME notifications
- Wayland + X11 support
- PipeWire camera and microphone support
- Video calls and voice calls
- Native Linux launcher integration
- Global command (`whatsapp-linux`)
- Secure Electron configuration
- Downloads and uploads supported
- Minimal and lightweight
- No telemetry
- No analytics
- No third-party servers

---

# Privacy

This application does NOT:

- read your messages
- inject ads
- use bots
- automate WhatsApp
- use unofficial APIs
- send data to external servers

It is simply a native Electron wrapper around:

https://web.whatsapp.com

All communication happens directly between your device and WhatsApp servers.

---

# English

## Installation

### Arch Linux / EndeavourOS / Manjaro

Install dependencies:

```bash
sudo pacman -S nodejs npm git fuse2
````

---

## Quick Start

```bash
git clone https://github.com/YOUR_USERNAME/whatsapp-linux.git

cd whatsapp-linux

npm install

npm run build

npm run dist
```

---

## System-Wide Installation

After building:

```bash
sudo mkdir -p /opt/whatsapp-linux

sudo cp -r release/linux-unpacked/* /opt/whatsapp-linux/
```

Create global launcher:

```bash
sudo ln -s /opt/whatsapp-linux/whatsapp-linux /usr/local/bin/whatsapp-linux
```

Now you can run:

```bash
whatsapp-linux
```

from any terminal.

---

## Session Data

Sessions are stored in:

```bash
~/.config/whatsapp-linux
```

This keeps:

* cookies
* IndexedDB
* localStorage
* WhatsApp login session

between restarts.

---

## Technologies

* Electron 29
* TypeScript
* Vite
* Chromium
* PipeWire
* Wayland/X11

---

## Supported Features

| Feature          | Supported |
| ---------------- | --------- |
| Persistent login | Yes       |
| Notifications    | Yes       |
| Video calls      | Yes       |
| Voice calls      | Yes       |
| Downloads        | Yes       |
| Uploads          | Yes       |
| Wayland          | Yes       |
| KDE Plasma       | Yes       |
| GNOME            | Yes       |
| Hyprland         | Yes       |

---

## Known Issues

### AppImage on Arch Linux

You may need:

```bash
sudo pacman -S fuse2
```

---

## Roadmap

* AUR package
* Flatpak package
* Snap package
* Auto updater
* ARM64 support
* Tray unread badge
* Launch on startup

---

## License

MIT License.

This project is NOT affiliated with WhatsApp Inc. or Meta.

WhatsApp is a registered trademark of WhatsApp Inc.

---

# Español

## Instalación

### Arch Linux / EndeavourOS / Manjaro

Instalar dependencias:

```bash
sudo pacman -S nodejs npm git fuse2
```

---

## Inicio rápido

```bash
git clone https://github.com/TU_USUARIO/whatsapp-linux.git

cd whatsapp-linux

npm install

npm run build

npm run dist
```

---

## Instalación global

Después de compilar:

```bash
sudo mkdir -p /opt/whatsapp-linux

sudo cp -r release/linux-unpacked/* /opt/whatsapp-linux/
```

Crear comando global:

```bash
sudo ln -s /opt/whatsapp-linux/whatsapp-linux /usr/local/bin/whatsapp-linux
```

Ahora puedes ejecutar:

```bash
whatsapp-linux
```

desde cualquier terminal.

---

## Datos de sesión

Las sesiones se almacenan en:

```bash
~/.config/whatsapp-linux
```

Esto conserva:

* cookies
* IndexedDB
* localStorage
* sesión de WhatsApp

entre reinicios.

---

## Tecnologías

* Electron 29
* TypeScript
* Vite
* Chromium
* PipeWire
* Wayland/X11

---

## Funciones soportadas

| Función             | Soportado |
| ------------------- | --------- |
| Sesión persistente  | Sí        |
| Notificaciones      | Sí        |
| Videollamadas       | Sí        |
| Llamadas de voz     | Sí        |
| Descargas           | Sí        |
| Subidas de archivos | Sí        |
| Wayland             | Sí        |
| KDE Plasma          | Sí        |
| GNOME               | Sí        |
| Hyprland            | Sí        |

---

## Problemas conocidos

### AppImage en Arch Linux

Puede requerir:

```bash
sudo pacman -S fuse2
```

---

## Roadmap

* Paquete AUR
* Paquete Flatpak
* Paquete Snap
* Actualizador automático
* Soporte ARM64
* Badge de mensajes no leídos
* Inicio automático con el sistema

---

## Licencia

Licencia MIT.

Este proyecto NO está afiliado con WhatsApp Inc. o Meta.

WhatsApp es una marca registrada de WhatsApp Inc.


