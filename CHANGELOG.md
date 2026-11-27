# Changelog

## 1.3.0
### Fixed
- Speed was reset to `1×` when YouTube switched to the next video (while the label still showed the old value). The chosen speed is now preserved.
- `Shift` + wheel changed the speed anywhere on the page; it now works only over the player.
- Hotkeys no longer fire inside text fields that live in shadow DOM, and keys are no longer swallowed when there is no video on the page.
- Controls were re-styled on every DOM mutation inside the player (possible flicker/extra load). Styles are now applied only when needed.

### Added
- Localization: English (default), Russian, Simplified Chinese (`zh_CN`), Traditional Chinese (`zh_TW`). The language follows the browser UI language; unsupported languages fall back to English.
- Language selector in the popup (Auto / English / Русский / 简体中文 / 繁體中文) to override the browser language manually; applies instantly to open YouTube tabs.
- The selected speed is saved and restored on page reload.

### Changed
- Content script no longer runs in the YouTube live chat frame; match patterns simplified (HTTPS only).

## 1.2.4
- Player-bar mode: rounded `+` / `−` buttons restored; no custom hover background over YouTube's native hover.
- Corner mode: `+` / `−` stay circular, speed label gets a rounded-rectangle hover.
