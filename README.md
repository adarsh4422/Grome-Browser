# 🌐 Grome Browser

A sleek, modern Chromium-based desktop browser built with Electron.js.

![Dark Theme](https://img.shields.io/badge/theme-dark-0a0a14?style=for-the-badge)
![Electron](https://img.shields.io/badge/Electron-33-47848f?style=for-the-badge&logo=electron)
![Platform](https://img.shields.io/badge/platform-Windows-blue?style=for-the-badge&logo=windows)

## ✨ Features

- **Smart URL Bar** — Auto-detects URLs vs search queries
  - `youtube.com` → prepends `https://`
  - `hello world` → Google search
  - `https://github.com` → navigates directly
- **Multi-Tab Browsing** — Create, close, and switch tabs
- **Dark Theme UI** — Deep dark palette with purple accent glow
- **Keyboard Shortcuts** — Ctrl+T, Ctrl+W, Ctrl+L, F5, Alt+←/→
- **Secure** — contextIsolation enabled, no Node.js in renderer

## 📥 Download

Go to [**Releases**](https://github.com/adarsh4422/Grome-Browser/releases) and download the latest `.exe`.

> Just double-click — no installation needed!

## 🛠️ Build From Source

```bash
# Clone the repo
git clone https://github.com/adarsh4422/Grome-Browser.git
cd Grome-Browser

# Install dependencies
npm install

# Run in development
npm start

# Build portable .exe
npm run build:win
```

## 📁 Project Structure

```
├── main.js          # Electron main process
├── preload.js       # Secure IPC bridge
├── index.html       # Browser UI shell
├── index.css        # Dark theme styles
├── renderer.js      # Tab management & smart URL bar
├── package.json     # Dependencies & build config
└── assets/
    └── icon.png     # App icon
```

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+T` | New tab |
| `Ctrl+W` | Close tab |
| `Ctrl+L` | Focus URL bar |
| `Ctrl+Tab` | Next tab |
| `F5` / `Ctrl+R` | Reload |
| `Alt+←` | Back |
| `Alt+→` | Forward |

## 📄 License

MIT
