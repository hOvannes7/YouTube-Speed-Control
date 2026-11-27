# YouTube Speed Control

**English** · [Русский](README.md)

A lightweight Chrome (Manifest V3) extension that adds playback-speed controls to the YouTube player and embedded YouTube players.

<p align="center">
  <img src="docs/screenshot-popup.png" alt="Extension popup: current speed, button placement and language selector" width="320">
</p>

## Features

- `−` / current speed / `+` buttons in the player. `0.25×` step, `0.25×`–`16×` range.
- Two button placements (switch in the extension popup):
  - **In the player bar** — right side of YouTube's bottom control bar;
  - **In the top-right corner** — a compact translucent panel that hides together with YouTube's controls.
- Click the current speed to reset it to `1×`.
- Speed and placement are remembered: they persist across videos and page reloads.
- UI in English, Russian, Simplified and Traditional Chinese. The language follows the browser (falls back to English if unsupported) and can be set manually in the popup.

## Controls

| Action | How |
|---|---|
| Faster / slower | `+` / `−` or the player buttons |
| Reset to `1×` | `*` or click the current speed |
| Change with the wheel | `Shift` + mouse wheel over the player |

Hotkeys are ignored while a text field (search, comments) has focus.

## Install

Works in Chrome, Edge, Brave and other Chromium-based browsers.

1. Download the repo: `Code → Download ZIP` (and unzip) or `git clone`.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the **`extension/`** folder — the one that contains `manifest.json`.

## Privacy

The extension collects and transmits no data. The `storage` permission is used only to keep your speed, button placement and language locally. It runs only on `youtube.com` and `youtube-nocookie.com`.

## Project structure

```
extension/
├── manifest.json
├── content.js      # logic on the YouTube page
├── popup.html/js/css
├── _locales/       # en, ru, zh_CN, zh_TW
└── icons/
docs/               # README screenshots
```

## Development

No build step — plain JavaScript. After editing, click **Reload** on the extension at `chrome://extensions` and refresh the YouTube tab.

Release archive:

```bash
cd extension && zip -r ../youtube-speed-control.zip . -x "*.DS_Store"
```

Adding a language: copy `extension/_locales/en/messages.json` to `extension/_locales/<code>/messages.json` and translate the `message` values (keep the keys). Then add the language to the list in `extension/popup.html` and to `SUPPORTED_LANGS` in `extension/popup.js`.

## License

[MIT](LICENSE). Release notes are in [CHANGELOG.md](CHANGELOG.md).
