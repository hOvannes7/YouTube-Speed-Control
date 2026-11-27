# Contributing / Участие в проекте

## Development / Разработка

No build step — plain JavaScript. Load the `extension/` folder via `chrome://extensions` (Developer mode → Load unpacked). After editing, click **Reload** on the extension and refresh the YouTube tab.

Сборка не нужна — это чистый JavaScript. Загрузи папку `extension/` через `chrome://extensions` (Режим разработчика → Загрузить распакованное). После правок нажми «Обновить» у расширения и перезагрузи вкладку YouTube.

## Adding a language / Добавить язык

1. Copy `extension/_locales/en/messages.json` to `extension/_locales/<code>/messages.json` and translate the `message` values (keep the keys).
2. Add the language to the `<select id="language">` list in `extension/popup.html`.
3. Add its code to `SUPPORTED_LANGS` in `extension/popup.js`.

Те же шаги по-русски: скопируй `en/messages.json` в `_locales/<код>/`, переведи значения `message` (ключи не меняй), добавь язык в список в `popup.html` и в `SUPPORTED_LANGS` в `popup.js`.

## Release archive / Архив для релиза

```bash
cd extension && zip -r ../youtube-speed-control.zip . -x "*.DS_Store"
```

## Pull requests

Keep changes focused, describe what and why, and add a line to [CHANGELOG.md](CHANGELOG.md).
Старайся делать небольшие, целенаправленные изменения и добавляй строку в [CHANGELOG.md](CHANGELOG.md).
