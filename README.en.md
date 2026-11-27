<div align="center">

<img src="extension/icons/icon128.png" alt="" width="96" height="96">

# YouTube Speed Control

**Playback-speed buttons right inside the YouTube player**

[![Version](https://img.shields.io/badge/version-1.3.0-2d7ff9?style=flat-square)](CHANGELOG.md)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-34a853?style=flat-square)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![License: MIT](https://img.shields.io/github/license/hOvannes7/YouTube-Speed-Control?style=flat-square&color=lightgrey)](LICENSE)
[![Languages](https://img.shields.io/badge/UI-EN%20%C2%B7%20RU%20%C2%B7%20%E7%AE%80%20%C2%B7%20%E7%B9%81-orange?style=flat-square)](#-features)

**English** · [Русский](README.md)

<br>

<img src="docs/screenshot-popup.png" alt="Extension popup: current speed, button placement and language selector" width="320">

</div>

<br>

## ✨ Features

- **`−` / speed / `+` buttons** right in the player. `0.25×` step, `0.25×`–`16×` range.
- **Two placements**, switchable in the extension popup:
  - *In the player bar* — right side of YouTube's bottom control bar;
  - *In the top-right corner* — a compact translucent panel that hides together with YouTube's controls.
- **Speed is remembered** — it persists across videos and page reloads.
- **4 UI languages** — English, Russian, Chinese (Simplified and Traditional). Follows the browser language or can be set manually in the popup.
- **Works in embedded** YouTube players on third-party sites.

## ⌨️ Controls

| Action | How |
|:--|:--|
| Faster / slower | `+` / `−` or the player buttons |
| Reset to `1×` | `*` or click the current speed |
| Change with the wheel | `Shift` + mouse wheel over the player |

Hotkeys are ignored while a text field (search, comments) has focus.

## 📦 Installation

Works in Chrome, Edge, Brave and other Chromium-based browsers.

1. Download the project: **Code → Download ZIP** and unzip it (or `git clone`).
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the **`extension`** folder — the one containing `manifest.json`.

## 🔒 Privacy

The extension collects and transmits nothing. The `storage` permission is used only to keep your speed, button placement and language locally. It runs exclusively on `youtube.com` and `youtube-nocookie.com`.

## 🤝 Contributing

Found a bug or want to add a translation? Open an [issue](../../issues) or a pull request. Details are in [CONTRIBUTING.md](CONTRIBUTING.md).

<br>

<div align="center">

[MIT](LICENSE) · [Changelog](CHANGELOG.md)

Made with ♥ by [hOvannes7](https://github.com/hOvannes7)

</div>
