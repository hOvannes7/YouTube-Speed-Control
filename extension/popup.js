'use strict';

const LANG_KEY = 'youtubeSpeedLanguage';
const STRINGS_KEY = 'youtubeSpeedStrings';
const SUPPORTED_LANGS = ['en', 'ru', 'zh_CN', 'zh_TW'];
// Messages the content script (player buttons) needs; shared through storage
// because content scripts cannot read extension files directly.
const CONTENT_KEYS = ['playerGroup', 'playerDecrease', 'playerIncrease', 'speedTitle', 'speedAria'];

// null = follow the browser language (chrome.i18n); otherwise a loaded messages.json.
let overrideMessages = null;

function msg(key) {
  const override = overrideMessages && overrideMessages[key];
  return override ? override.message : chrome.i18n.getMessage(key);
}

async function loadMessages(lang) {
  const response = await fetch(chrome.runtime.getURL(`_locales/${lang}/messages.json`));
  return response.json();
}

// Localize static markup: data-i18n -> textContent, data-i18n-aria -> aria-label.
function localizePage() {
  document.documentElement.lang = overrideMessages ? languageSelect.value.replace('_', '-') : chrome.i18n.getUILanguage();
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const text = msg(el.dataset.i18n);
    if (text) el.textContent = text;
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const text = msg(el.dataset.i18nAria);
    if (text) el.setAttribute('aria-label', text);
  });
}

async function setLanguage(lang) {
  try {
    if (SUPPORTED_LANGS.includes(lang)) {
      overrideMessages = await loadMessages(lang);
      const strings = {};
      for (const key of CONTENT_KEYS) {
        const entry = overrideMessages[key];
        let text = entry.message;
        for (const [name, placeholder] of Object.entries(entry.placeholders || {})) {
          text = text.replace(new RegExp(`\\$${name}\\$`, 'gi'), placeholder.content);
        }
        strings[key] = text;
      }
      await chrome.storage.local.set({ [LANG_KEY]: lang, [STRINGS_KEY]: strings });
    } else {
      overrideMessages = null;
      await chrome.storage.local.remove(STRINGS_KEY);
      await chrome.storage.local.set({ [LANG_KEY]: 'auto' });
    }
  } catch (_) {
    overrideMessages = null;
  }
  localizePage();
}

const speedValue = document.getElementById('speedValue');
const speedCaption = document.getElementById('speedCaption');
const decreaseButton = document.getElementById('decrease');
const increaseButton = document.getElementById('increase');
const languageSelect = document.getElementById('language');
const layoutButtons = Array.from(document.querySelectorAll('[data-layout]'));

const STORAGE_KEY = 'youtubeSpeedLayout';
const DEFAULT_LAYOUT = 'controls';

let activeTabId = null;
let hasVideo = false;
let currentSpeed = 1;
let currentLayout = DEFAULT_LAYOUT;

function formatSpeed(value) {
  return `${Number(value).toFixed(2)}×`;
}

function setSpeedControlsEnabled(enabled) {
  decreaseButton.disabled = !enabled;
  increaseButton.disabled = !enabled;
}

function render() {
  speedValue.textContent = formatSpeed(currentSpeed);
  setSpeedControlsEnabled(hasVideo);

  layoutButtons.forEach((button) => {
    const selected = button.dataset.layout === currentLayout;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}

async function sendToPlayer(message) {
  if (activeTabId === null) throw new Error('YouTube tab is not available');
  return chrome.tabs.sendMessage(activeTabId, message);
}

async function loadLayout() {
  try {
    const result = await chrome.storage.local.get({ [STORAGE_KEY]: DEFAULT_LAYOUT });
    currentLayout = result[STORAGE_KEY] === 'corner' ? 'corner' : DEFAULT_LAYOUT;
  } catch (_) {
    currentLayout = DEFAULT_LAYOUT;
  }
  render();
}

async function setLayout(layout) {
  if (layout !== 'controls' && layout !== 'corner') return;

  currentLayout = layout;
  render();

  try {
    await chrome.storage.local.set({ [STORAGE_KEY]: layout });
    if (activeTabId !== null) {
      try {
        await sendToPlayer({ type: 'SET_LAYOUT', layout });
      } catch (_) {
        // The preference remains saved for the next YouTube page load.
      }
    }
  } catch (_) {
    // Keep the popup quiet; a storage failure should not create a red warning.
  }
}

async function refresh() {
  hasVideo = false;
  render();

  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab || typeof tab.id !== 'number') return;

    activeTabId = tab.id;
    const response = await sendToPlayer({ type: 'GET_SPEED' });
    if (!response?.ok) return;

    currentSpeed = Number(response.speed) || 1;
    // Presence of a video element is independent of playback state. A paused
    // YouTube video remains controllable and must not trigger a warning state.
    hasVideo = Boolean(response.hasVideo);
  } catch (_) {
    // On non-YouTube tabs the controls simply remain disabled; no warning UI.
  }

  render();
}

async function setPlayerSpeed(speed) {
  if (!hasVideo) return;
  try {
    const response = await sendToPlayer({ type: 'SET_SPEED', speed });
    if (!response?.ok) return;
    currentSpeed = Number(response.speed) || 1;
    render();
  } catch (_) {
    // Ignore tabs where the content script is not available.
  }
}

async function changePlayerSpeed(delta) {
  if (!hasVideo) return;
  await setPlayerSpeed(Math.min(16, Math.max(0.25, currentSpeed + delta)));
}

decreaseButton.addEventListener('click', () => changePlayerSpeed(-0.25));
increaseButton.addEventListener('click', () => changePlayerSpeed(0.25));
layoutButtons.forEach((button) => {
  button.addEventListener('click', () => setLayout(button.dataset.layout));
});

languageSelect.addEventListener('change', () => setLanguage(languageSelect.value));

async function initLanguage() {
  try {
    const result = await chrome.storage.local.get({ [LANG_KEY]: 'auto' });
    const lang = result[LANG_KEY];
    languageSelect.value = SUPPORTED_LANGS.includes(lang) ? lang : 'auto';
    if (SUPPORTED_LANGS.includes(lang)) overrideMessages = await loadMessages(lang);
  } catch (_) {
    overrideMessages = null;
  }
  localizePage();
}

setSpeedControlsEnabled(false);
initLanguage();
loadLayout();
refresh();
