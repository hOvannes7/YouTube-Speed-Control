(() => {
  'use strict';

  const STEP = 0.25;
  const MIN_SPEED = 0.25;
  const MAX_SPEED = 16;
  const CONTROL_GROUP_SELECTOR = '.youtube-speed-control-group';
  const LAYOUT_STORAGE_KEY = 'youtubeSpeedLayout';
  const DEFAULT_LAYOUT = 'controls';
  const SPEED_STORAGE_KEY = 'youtubeSpeedValue';
  const STRINGS_STORAGE_KEY = 'youtubeSpeedStrings';
  const PLAYER_SELECTOR = '.html5-video-player';
  // While a new video is loading, the browser/YouTube may reset the rate to 1×.
  // Within this window such resets are reverted instead of being treated as a
  // deliberate user choice.
  const LOAD_GUARD_MS = 2000;

  // Manual language override chosen in the popup (null = follow browser language).
  let stringOverrides = null;

  const t = (key, ...subs) => {
    if (stringOverrides && stringOverrides[key]) {
      return String(stringOverrides[key]).replace(/\$(\d)/g, (_, n) => subs[Number(n) - 1] ?? '');
    }
    try {
      return chrome.i18n.getMessage(key, subs) || key;
    } catch (_) {
      return key;
    }
  };

  function relabelControls() {
    const label = (el, text) => {
      if (!el) return;
      el.title = text;
      el.setAttribute('aria-label', text);
    };
    document.querySelectorAll(CONTROL_GROUP_SELECTOR).forEach((group) => {
      group.setAttribute('aria-label', t('playerGroup'));
      label(group.querySelector('.youtube-speed-control-decrease'), t('playerDecrease'));
      label(group.querySelector('.youtube-speed-control-increase'), t('playerIncrease'));
      const value = group.querySelector('.youtube-speed-control-value');
      if (value) {
        const speed = formatSpeed(currentSpeed);
        value.title = t('speedTitle', speed);
        value.setAttribute('aria-label', t('speedAria', speed));
      }
    });
  }

  let currentSpeed = 1;
  let currentLayout = DEFAULT_LAYOUT;
  let scanScheduled = false;
  let settingsLoaded = false;
  let persistTimer = null;

  const initializedVideos = new WeakSet();
  const loadGuardUntil = new WeakMap();
  const playerClassObservers = new WeakMap();

  const MINUS_ICON = `
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M19 13H5v-2h14v2z"></path>
    </svg>`;

  const PLUS_ICON = `
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"></path>
    </svg>`;

  function getVideos() {
    return Array.from(document.querySelectorAll('video'));
  }

  function normalizeSpeed(value) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return 1;
    return Math.min(MAX_SPEED, Math.max(MIN_SPEED, Math.round(parsed * 100) / 100));
  }

  function formatSpeed(value) {
    return `${Number(value).toFixed(2)}×`;
  }

  function renderSpeed() {
    const label = formatSpeed(currentSpeed);
    document.querySelectorAll(`${CONTROL_GROUP_SELECTOR} .youtube-speed-control-value`).forEach((button) => {
      if (button.textContent === label) return;
      button.textContent = label;
      button.title = t('speedTitle', label);
      button.setAttribute('aria-label', t('speedAria', label));
    });
  }

  function setSpeed(value) {
    const videos = getVideos();
    if (videos.length === 0) return { ok: false, reason: 'no-video' };

    currentSpeed = normalizeSpeed(value);
    videos.forEach(applySpeed);

    renderSpeed();
    persistSpeed();
    return { ok: true, speed: currentSpeed };
  }

  // Sets both playbackRate and defaultPlaybackRate. Per the HTML spec, loading a
  // new source resets playbackRate to defaultPlaybackRate, so setting the
  // default keeps the chosen speed when YouTube switches to the next video.
  function applySpeed(video) {
    try {
      video.defaultPlaybackRate = currentSpeed;
      if (video.playbackRate !== currentSpeed) video.playbackRate = currentSpeed;
    } catch (_) {
      // YouTube can replace a video while its player is updating.
    }
  }

  function persistSpeed() {
    clearTimeout(persistTimer);
    persistTimer = setTimeout(() => {
      try {
        chrome.storage.local.set({ [SPEED_STORAGE_KEY]: currentSpeed });
      } catch (_) {
        // Extension context may be invalidated after an extension update.
      }
    }, 300);
  }

  function changeSpeed(delta) {
    return setSpeed(currentSpeed + delta);
  }

  function createControlButton({ className, label, content, width, onClick }) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `ytp-button ${className}`;
    button.title = label;
    button.setAttribute('aria-label', label);
    button.style.cssText = [
      `width:${width}px`,
      `min-width:${width}px`,
      'height:40px',
      'padding:0',
      'display:inline-flex',
      'align-items:center',
      'justify-content:center',
      'vertical-align:top',
      'border:0',
      'border-radius:50%',
      'background:transparent',
      'color:#fff',
      'cursor:pointer',
      'font-family:Roboto,Arial,sans-serif',
      'box-sizing:border-box',
      'flex:none'
    ].join(';');
    button.innerHTML = content;

    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      onClick();
    });
    button.addEventListener('dblclick', (event) => event.stopPropagation());

    // Register the floating-panel hover behavior. The active layout is
    // checked at event time so switching modes does not leave stale styling.
    const setHoverState = (active) => {
      const group = button.closest(CONTROL_GROUP_SELECTOR);
      const isCorner = Boolean(group && group.dataset.layout === 'corner');

      if (!isCorner) {
        // Keep the native YouTube hover layer, but give its + / − buttons a
        // circular shape. Do not paint a second background over YouTube's own.
        button.style.borderRadius = '50%';
        button.style.removeProperty('background-color');
        button.style.removeProperty('box-shadow');
        return;
      }

      // In the floating panel the narrow buttons are circular, while the
      // wider speed label gets a rounded-rectangle hover instead of a
      // horizontally stretched ellipse.
      const isValueButton = button.classList.contains('youtube-speed-control-value');
      button.style.borderRadius = isValueButton ? '10px' : '50%';
      button.style.backgroundColor = active ? 'rgba(255,255,255,.18)' : 'transparent';
      button.style.boxShadow = isValueButton && active
        ? 'inset 0 0 0 1px rgba(255,255,255,.10)'
        : 'none';
    };
    button.addEventListener('pointerenter', () => setHoverState(true));
    button.addEventListener('pointerleave', () => setHoverState(false));
    button.addEventListener('focus', () => setHoverState(true));
    button.addEventListener('blur', () => setHoverState(false));
    button.style.transition = 'background-color 120ms ease, box-shadow 120ms ease';

    return button;
  }

  function createPlayerControls() {
    const group = document.createElement('div');
    group.className = 'youtube-speed-control-group';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', t('playerGroup'));
    group.style.cssText = [
      'display:inline-flex',
      'align-items:center',
      'justify-content:center',
      'height:100%',
      'flex:none',
      'white-space:nowrap'
    ].join(';');

    const decrease = createControlButton({
      className: 'youtube-speed-control-decrease',
      label: t('playerDecrease'),
      content: MINUS_ICON,
      width: 40,
      onClick: () => changeSpeed(-STEP)
    });

    const value = createControlButton({
      className: 'youtube-speed-control-value',
      label: t('speedAria', formatSpeed(currentSpeed)),
      content: formatSpeed(currentSpeed),
      width: 58,
      onClick: () => setSpeed(1)
    });
    value.style.fontSize = '12px';
    value.style.fontWeight = '500';
    value.style.fontVariantNumeric = 'tabular-nums';
    value.style.letterSpacing = '0.1px';
    value.style.textShadow = '0 1px 2px rgba(0, 0, 0, 0.9), 0 0 3px rgba(0, 0, 0, 0.45)';

    const increase = createControlButton({
      className: 'youtube-speed-control-increase',
      label: t('playerIncrease'),
      content: PLUS_ICON,
      width: 40,
      onClick: () => changeSpeed(STEP)
    });

    group.append(decrease, value, increase);
    return group;
  }

  function styleControlsInToolbar(group) {
    group.dataset.layout = 'controls';
    const buttons = Array.from(group.querySelectorAll('button'));
    buttons.forEach((button, index) => {
      const width = index === 1 ? 58 : 40;
      button.style.width = `${width}px`;
      button.style.minWidth = `${width}px`;
      button.style.height = '40px';
      // Keep native YouTube hover rendering, while rounding the hover shape
      // on our + / − controls to match their circular hit areas.
      button.style.borderRadius = '50%';
      button.style.removeProperty('background-color');
      button.style.removeProperty('box-shadow');
      button.style.fontSize = index === 1 ? '12px' : '';
      const icon = button.querySelector('svg');
      if (icon) {
        icon.setAttribute('width', '20');
        icon.setAttribute('height', '20');
        icon.style.width = '20px';
        icon.style.height = '20px';
      }
    });

    group.style.cssText = [
      'position:static',
      'top:auto',
      'right:auto',
      'z-index:auto',
      'display:inline-flex',
      'align-items:center',
      'justify-content:center',
      'height:100%',
      'padding:0',
      'flex:none',
      'white-space:nowrap',
      'background:transparent',
      'border-radius:0',
      'box-shadow:none',
      'backdrop-filter:none'
    ].join(';');
  }

  function styleControlsInCorner(group) {
    group.dataset.layout = 'corner';
    const buttons = Array.from(group.querySelectorAll('button'));
    buttons.forEach((button, index) => {
      const width = index === 1 ? 50 : 32;
      button.style.width = `${width}px`;
      button.style.minWidth = `${width}px`;
      button.style.height = '32px';
      button.style.margin = '0';
      button.style.boxSizing = 'border-box';
      const isValueButton = index === 1;
      const isHovered = button.matches(':hover, :focus');
      button.style.borderRadius = isValueButton ? '10px' : '50%';
      button.style.backgroundColor = isHovered ? 'rgba(255,255,255,.18)' : 'transparent';
      button.style.boxShadow = isValueButton && isHovered
        ? 'inset 0 0 0 1px rgba(255,255,255,.10)'
        : 'none';
      button.style.fontSize = index === 1 ? '11px' : '';
      const icon = button.querySelector('svg');
      if (icon) {
        icon.setAttribute('width', '18');
        icon.setAttribute('height', '18');
        icon.style.width = '18px';
        icon.style.height = '18px';
      }
    });

    // Keep the floating group completely outside the player's layout flow.
    // A fixed border-box size and layout containment prevent the appearance
    // of the controls from changing the video/player geometry. Avoid
    // backdrop-filter here: it can trigger compositor repaint jitter over
    // the moving video on some GPU/browser combinations.
    group.style.cssText = [
      'position:absolute',
      'top:12px',
      'right:12px',
      'z-index:60',
      'display:inline-flex',
      'align-items:center',
      'justify-content:center',
      'box-sizing:border-box',
      'width:122px',
      'min-width:122px',
      'max-width:122px',
      'height:38px',
      'min-height:38px',
      'margin:0',
      'padding:2px 3px',
      'gap:0',
      'flex:none',
      'white-space:nowrap',
      'overflow:visible',
      'contain:layout style',
      'isolation:isolate',
      'transform:translate3d(0,0,0)',
      'backface-visibility:hidden',
      'will-change:opacity',
      'background:rgba(28,28,28,.66)',
      'border:1px solid rgba(255,255,255,.12)',
      'border-radius:20px',
      'box-shadow:0 2px 10px rgba(0,0,0,.32)',
      'transition:opacity 150ms ease, visibility 0s linear 150ms'
    ].join(';');
  }

  function syncCornerVisibility(player, group) {
    if (!player || !group || currentLayout !== 'corner') return;

    // YouTube adds ytp-autohide after its own control bar fades away.
    // Mirror that state so the floating speed control disappears with it.
    const hidden = player.classList.contains('ytp-autohide') ||
      player.classList.contains('ytp-user-inactive');
    group.style.opacity = hidden ? '0' : '1';
    group.style.visibility = hidden ? 'hidden' : 'visible';
    group.style.pointerEvents = hidden ? 'none' : 'auto';
  }

  function observePlayerClass(player) {
    if (playerClassObservers.has(player)) return;

    const observer = new MutationObserver(() => {
      const group = player.querySelector(CONTROL_GROUP_SELECTOR);
      if (group) syncCornerVisibility(player, group);
    });
    observer.observe(player, { attributes: true, attributeFilter: ['class'] });
    playerClassObservers.set(player, observer);
  }

  function ensurePlayerControls(player) {
    if (!(player instanceof Element)) return;

    const toolbar = player.querySelector('.ytp-right-controls');
    let group = player.querySelector(CONTROL_GROUP_SELECTOR);
    const created = !group;

    if (!group) group = createPlayerControls();

    observePlayerClass(player);

    // Styles are applied only when the group is new, was moved, or the layout
    // changed. Re-applying them on every DOM mutation caused needless style
    // rewrites (and flicker) while the player was updating.
    if (currentLayout === 'corner') {
      const moved = group.parentElement !== player;
      if (moved) player.append(group);
      if (created || moved || group.dataset.layout !== 'corner') styleControlsInCorner(group);
      syncCornerVisibility(player, group);
    } else {
      if (!toolbar) return;
      const moved = group.parentElement !== toolbar;
      if (moved) toolbar.prepend(group);
      if (created || moved || group.dataset.layout !== 'controls') styleControlsInToolbar(group);
    }

    renderSpeed();
  }

  function setLayoutMode(layout) {
    currentLayout = layout === 'corner' ? 'corner' : DEFAULT_LAYOUT;
    document.querySelectorAll(PLAYER_SELECTOR).forEach(ensurePlayerControls);
    return { ok: true, layout: currentLayout };
  }

  function initializeVideo(video) {
    if (!(video instanceof HTMLVideoElement) || initializedVideos.has(video)) return;
    initializedVideos.add(video);

    // Treat a freshly discovered video as "loading": YouTube may still reset
    // its rate right after the page or player is initialised.
    loadGuardUntil.set(video, Date.now() + LOAD_GUARD_MS);
    if (settingsLoaded) applySpeed(video);

    const startLoadGuard = () => loadGuardUntil.set(video, Date.now() + LOAD_GUARD_MS);
    video.addEventListener('emptied', startLoadGuard);
    video.addEventListener('loadstart', startLoadGuard);

    video.addEventListener('ratechange', () => {
      if (!settingsLoaded) return;

      const rate = Number(video.playbackRate);
      if (!Number.isFinite(rate) || rate <= 0) return;

      const guarded = Date.now() < (loadGuardUntil.get(video) || 0);
      if (guarded && Math.abs(rate - currentSpeed) > 0.001) {
        // The rate was reset while a new video was loading: restore ours.
        applySpeed(video);
        return;
      }

      currentSpeed = normalizeSpeed(rate);
      renderSpeed();
      persistSpeed();
    });

    video.addEventListener('loadedmetadata', () => applySpeed(video));
  }

  function scanDocument() {
    document.querySelectorAll(PLAYER_SELECTOR).forEach(ensurePlayerControls);
    getVideos().forEach(initializeVideo);
  }

  function scheduleScan() {
    if (scanScheduled) return;
    scanScheduled = true;
    setTimeout(() => {
      scanScheduled = false;
      scanDocument();
    }, 100);
  }

  function nodeContainsPlayerContent(node) {
    if (!(node instanceof Element)) return false;
    return node.matches(`${PLAYER_SELECTOR}, .ytp-right-controls, video`) ||
      Boolean(node.querySelector(`${PLAYER_SELECTOR}, .ytp-right-controls, video`));
  }

  function isEditableTarget(event) {
    // composedPath()[0] sees through shadow DOM, where event.target would be
    // retargeted to the outer host element.
    const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
    const target = path[0] || event.target;
    if (!(target instanceof Element)) return false;
    if (target.isContentEditable) return true;
    return Boolean(target.closest(
      'input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"]'
    ));
  }

  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || isEditableTarget(event)) return;

    const key = event.key;
    const code = event.code;
    const keyCode = event.which || event.keyCode;

    const increase = key === '+' || key === '=' || code === 'NumpadAdd' || keyCode === 107 || keyCode === 187;
    const decrease = key === '-' || key === '_' || code === 'NumpadSubtract' || keyCode === 109 || keyCode === 189;
    const reset = key === '*' || code === 'NumpadMultiply' || keyCode === 106;

    let result;
    if (increase) {
      result = changeSpeed(STEP);
    } else if (decrease) {
      result = changeSpeed(-STEP);
    } else if (reset) {
      result = setSpeed(1);
    } else {
      return;
    }

    // Swallow the key only if we actually handled it (i.e. a video exists).
    if (result.ok) event.preventDefault();
  }, true);

  document.addEventListener('wheel', (event) => {
    if (!event.shiftKey || isEditableTarget(event)) return;

    // Only react while the pointer is over the player, so Shift + wheel
    // elsewhere on the page doesn't silently change the speed.
    const target = event.target;
    if (!(target instanceof Element) || !target.closest(PLAYER_SELECTOR)) return;

    const delta = event.deltaY || event.deltaX;
    if (delta < 0) changeSpeed(STEP);
    else if (delta > 0) changeSpeed(-STEP);
  }, { passive: true });

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || typeof message.type !== 'string') return false;

    if (message.type === 'GET_SPEED') {
      sendResponse({ ok: true, speed: currentSpeed, hasVideo: getVideos().length > 0 });
      return false;
    }

    if (message.type === 'SET_LAYOUT') {
      sendResponse(setLayoutMode(message.layout));
      return false;
    }

    if (message.type === 'SET_SPEED') {
      sendResponse(setSpeed(message.speed));
      return false;
    }

    if (message.type === 'CHANGE_SPEED') {
      sendResponse(changeSpeed(Number(message.delta) || 0));
      return false;
    }

    return false;
  });

  // Read saved settings on every YouTube frame/page load.
  chrome.storage.local.get({
    [LAYOUT_STORAGE_KEY]: DEFAULT_LAYOUT,
    [SPEED_STORAGE_KEY]: null,
    [STRINGS_STORAGE_KEY]: null
  }, (settings) => {
    stringOverrides = settings[STRINGS_STORAGE_KEY] || null;
    // Controls may already exist (created before settings arrived): relabel them.
    if (stringOverrides) relabelControls();
    currentLayout = settings[LAYOUT_STORAGE_KEY] === 'corner' ? 'corner' : DEFAULT_LAYOUT;

    const saved = settings[SPEED_STORAGE_KEY];
    if (saved !== null && saved !== undefined) {
      currentSpeed = normalizeSpeed(saved);
      settingsLoaded = true;
      getVideos().forEach(applySpeed);
    } else {
      // Nothing saved yet: adopt whatever rate the page is already using.
      settingsLoaded = true;
      const video = getVideos()[0];
      if (video) currentSpeed = normalizeSpeed(video.playbackRate);
    }

    scanDocument();
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local') return;
    if (changes[STRINGS_STORAGE_KEY]) {
      stringOverrides = changes[STRINGS_STORAGE_KEY].newValue || null;
      relabelControls();
    }
    if (changes[LAYOUT_STORAGE_KEY]) setLayoutMode(changes[LAYOUT_STORAGE_KEY].newValue);
  });

  scanDocument();

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      const target = mutation.target;
      const changedInsidePlayer = target instanceof Element && Boolean(target.closest('.html5-video-player'));
      if (changedInsidePlayer || Array.from(mutation.addedNodes).some(nodeContainsPlayerContent)) {
        scheduleScan();
        return;
      }
    }
  });

  if (document.documentElement) {
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  window.addEventListener('yt-navigate-finish', scheduleScan);
  window.addEventListener('popstate', scheduleScan);
})();
