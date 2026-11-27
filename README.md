<div align="center">

<img src="extension/icons/icon128.png" alt="" width="96" height="96">

# YouTube Speed Control

**Кнопки скорости воспроизведения прямо в плеере YouTube**

[![Version](https://img.shields.io/badge/version-1.3.0-2d7ff9?style=flat-square)](CHANGELOG.md)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-34a853?style=flat-square)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![License: MIT](https://img.shields.io/github/license/hOvannes7/YouTube-Speed-Control?style=flat-square&color=lightgrey)](LICENSE)
[![Languages](https://img.shields.io/badge/UI-EN%20%C2%B7%20RU%20%C2%B7%20%E7%AE%80%20%C2%B7%20%E7%B9%81-orange?style=flat-square)](#-возможности)

[English](README.en.md) · **Русский**

<br>

<img src="docs/screenshot-popup.png" alt="Окно расширения: текущая скорость, расположение кнопок и выбор языка" width="320">

</div>

<br>

## ✨ Возможности

- **Кнопки `−` / скорость / `+`** прямо в плеере. Шаг `0,25×`, диапазон `0,25×`–`16×`.
- **Два варианта расположения** — переключаются в окне расширения:
  - *В панели плеера* — справа в нижней панели YouTube;
  - *В правом углу* — компактная полупрозрачная панель, скрывается вместе с элементами управления YouTube.
- **Скорость запоминается** — сохраняется при переходе на следующее видео и после перезагрузки страницы.
- **4 языка интерфейса** — английский, русский, китайский (упрощённый и традиционный). Язык берётся из браузера или выбирается вручную в окне расширения.
- **Работает во встроенных плеерах** YouTube на сторонних сайтах.

## ⌨️ Управление

| Действие | Как |
|:--|:--|
| Быстрее / медленнее | `+` / `−` или кнопки в плеере |
| Сбросить на `1×` | `*` или клик по текущей скорости |
| Изменить колёсиком | `Shift` + колёсико мыши над плеером |

Горячие клавиши не срабатывают, пока курсор стоит в текстовом поле (поиск, комментарии).

## 📦 Установка

Подходит для Chrome, Edge, Brave и других браузеров на Chromium.

1. Скачай проект: **Code → Download ZIP** и распакуй (или `git clone`).
2. Открой `chrome://extensions` и включи **«Режим разработчика»**.
3. Нажми **«Загрузить распакованное расширение»** и выбери папку **`extension`** — ту, где лежит `manifest.json`.

## 🔒 Приватность

Расширение ничего не собирает и не передаёт. Разрешение `storage` нужно только для локального хранения скорости, расположения кнопок и языка. Работает исключительно на `youtube.com` и `youtube-nocookie.com`.

## 🤝 Участие в проекте

Нашёл ошибку или хочешь добавить перевод? Открой [issue](../../issues) или pull request. Подробности — в [CONTRIBUTING.md](CONTRIBUTING.md).

<br>

<div align="center">

[MIT](LICENSE) · [История изменений](CHANGELOG.md)

Сделано с ♥ — [hOvannes7](https://github.com/hOvannes7)

</div>
