(function() {
  'use strict';

  var CONFIG = {
    appName: 'Web Apps Hub',
    storageKey: 'mdg_web_apps_hub',
    catalogUrl: 'catalog.json',
    api: {
      baseUrl: 'https://api.example.com',
      cacheDuration: 5 * 60 * 1000,
    },
  };

  var state = {
    currentScreen: 'hub',
    screenHistory: [],
    isLoading: false,
    error: null,
    data: {},
    cache: {},
    selectedCatalogEntry: null,
    catalogLoaded: false,
  };

  var screens = {};

  var motionListening = false;
  var orientationListening = false;
  var watchId = null;
  var simulateOn = false;
  var simulateRaf = null;

  function collectScreens() {
    document.querySelectorAll('.screen').forEach(function(s) {
      if (s.id) screens[s.id] = s;
    });
  }

  function screenLeave(screenId) {
    if (screenId === 'demo') {
      stopMotionSensors();
      stopLocationWatch();
      stopSimulate();
    }
  }

  function navigateTo(screenId, options) {
    options = options || {};
    var addToHistory = options.addToHistory !== false;

    screenLeave(state.currentScreen);

    if (addToHistory && state.currentScreen) {
      state.screenHistory.push(state.currentScreen);
    }

    Object.values(screens).forEach(function(s) { s.classList.add('hidden'); });
    if (screens[screenId]) {
      screens[screenId].classList.remove('hidden');
      state.currentScreen = screenId;
      onScreenEnter(screenId);
      focusFirst(screens[screenId]);
    }
  }

  function navigateBack() {
    if (state.screenHistory.length > 0) {
      navigateTo(state.screenHistory.pop(), { addToHistory: false });
    }
  }

  function focusFirst(container) {
    var el = container.querySelector('.focusable:not([disabled]):not(.hidden)');
    if (el) el.focus();
  }

  function moveFocus(direction) {
    var container = screens[state.currentScreen];
    if (!container) return;

    var focusables = Array.from(
      container.querySelectorAll('.focusable:not([disabled]):not(.hidden)')
    );
    if (focusables.length === 0) return;

    var current = document.activeElement;
    var idx = focusables.indexOf(current);

    if (idx === -1) {
      focusFirst(container);
      return;
    }

    var nextIdx;
    if (direction === 'up' || direction === 'left') {
      nextIdx = idx > 0 ? idx - 1 : focusables.length - 1;
    } else {
      nextIdx = idx < focusables.length - 1 ? idx + 1 : 0;
    }
    focusables[nextIdx].focus();

    var scrollParent = focusables[nextIdx].closest('.content, .list-container');
    if (scrollParent) {
      focusables[nextIdx].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  function apiGet(url, options) {
    options = options || {};
    var cacheKey = options.cacheKey || url;
    var cacheDuration = options.cacheDuration || CONFIG.api.cacheDuration;

    if (!options.noCache && state.cache[cacheKey]) {
      var cached = state.cache[cacheKey];
      if (Date.now() - cached.timestamp < cacheDuration) {
        return Promise.resolve(cached.data);
      }
    }

    setLoading(true);
    clearError();

    return fetch(url)
      .then(function(res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function(data) {
        state.cache[cacheKey] = { data: data, timestamp: Date.now() };
        setLoading(false);
        return data;
      })
      .catch(function(err) {
        setLoading(false);
        setError(err.message || 'Failed to load data');
        throw err;
      });
  }

  function setLoading(isLoading) {
    state.isLoading = isLoading;
    var spinner = document.getElementById('loading');
    if (spinner) {
      spinner.classList.toggle('hidden', !isLoading);
    }
  }

  function setError(message) {
    state.error = message;
    var errorEl = document.getElementById('error');
    if (errorEl) {
      errorEl.classList.remove('hidden');
      var msgEl = errorEl.querySelector('.error-message');
      if (msgEl) msgEl.textContent = message;
    }
  }

  function clearError() {
    state.error = null;
    var errorEl = document.getElementById('error');
    if (errorEl) errorEl.classList.add('hidden');
  }

  function showToast(message, type) {
    var toast = document.getElementById('toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'toast';
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.className = 'toast' + (type ? ' ' + type : '');
    toast.offsetHeight;
    toast.classList.add('visible');
    setTimeout(function() { toast.classList.remove('visible'); }, 2500);
  }

  function loadData() {
    try {
      var saved = localStorage.getItem(CONFIG.storageKey);
      if (saved) {
        var data = JSON.parse(saved);
        Object.assign(state.data, data);
      }
    } catch (e) {
      console.error('[Storage] Load error:', e);
    }
  }

  function saveData() {
    try {
      localStorage.setItem(CONFIG.storageKey, JSON.stringify(state.data));
    } catch (e) {
      console.error('[Storage] Save error:', e);
    }
  }

  function updateDisplayStats() {
    var el = document.getElementById('display-readout');
    if (!el) return;
    var dpr = window.devicePixelRatio || 1;
    el.textContent =
      Math.round(window.innerWidth) + '×' + Math.round(window.innerHeight) +
      ' · dpr ' + dpr.toFixed(2);
  }

  function onDeviceMotion(e) {
    var a = e.accelerationIncludingGravity;
    if (!a || a.x == null) return;
    var ax = a.x;
    var ay = a.y;
    var az = a.z;
    var mag = Math.sqrt(ax * ax + ay * ay + az * az);
    var magEl = document.getElementById('sensor-mag');
    if (magEl) magEl.textContent = mag.toFixed(2);
  }

  function onDeviceOrientation(e) {
    var heading = e.alpha;
    var tilt = e.beta;
    var roll = e.gamma;

    var triple = document.getElementById('orient-triple');
    if (triple && heading != null && tilt != null && roll != null) {
      triple.textContent =
        Math.round(heading) + '° ' +
        Math.round(tilt) + '° ' +
        Math.round(roll) + '°';
    }

    var headingEl = document.getElementById('compass-heading');
    if (headingEl && heading != null && !isNaN(heading)) {
      headingEl.textContent = Math.round(heading) + '°';
    }
    var needle = document.getElementById('compass-needle');
    if (needle && heading != null && !isNaN(heading)) {
      needle.style.transform = 'rotate(' + (-heading) + 'deg)';
    }

    var bubble = document.getElementById('level-bubble');
    var reading = document.getElementById('level-reading');
    if (bubble && tilt != null && roll != null) {
      var bubbleX = Math.max(-36, Math.min(36, roll * 0.45));
      var bubbleY = Math.max(-36, Math.min(36, tilt * 0.45));
      bubble.style.transform = 'translate(calc(-50% + ' + bubbleX + 'px), calc(-50% + ' + bubbleY + 'px))';
    }
    if (reading && tilt != null && roll != null) {
      var angle = Math.sqrt(tilt * tilt + roll * roll);
      reading.textContent = angle.toFixed(1) + '°';
    }
  }

  function setSensorMeta(on, label) {
    var el = document.getElementById('sensor-live-label');
    if (!el) return;
    el.textContent = label || (on ? 'Live' : 'Off');
  }

  async function startMotionSensors() {
    stopSimulate();
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' &&
          typeof DeviceOrientationEvent.requestPermission === 'function') {
        var perm = await DeviceOrientationEvent.requestPermission();
        if (perm !== 'granted') {
          showToast('Motion permission denied', 'error');
          return;
        }
      }
    } catch (err) {
      console.warn('[Sensors] Permission', err);
    }

    if (!motionListening) {
      window.addEventListener('devicemotion', onDeviceMotion);
      motionListening = true;
    }
    if (!orientationListening) {
      window.addEventListener('deviceorientation', onDeviceOrientation);
      orientationListening = true;
    }
    setSensorMeta(true, 'Live');
    showToast('IMU listeners on', 'success');
    updateDisplayStats();
  }

  function stopMotionSensors() {
    if (motionListening) {
      window.removeEventListener('devicemotion', onDeviceMotion);
      motionListening = false;
    }
    if (orientationListening) {
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      orientationListening = false;
    }
    setSensorMeta(false, 'Off');
  }

  function stopLocationWatch() {
    if (watchId !== null && navigator.geolocation && navigator.geolocation.clearWatch) {
      navigator.geolocation.clearWatch(watchId);
      watchId = null;
    }
  }

  function refreshLocationOnce() {
    if (!navigator.geolocation) {
      showToast('Geolocation not available', 'error');
      return;
    }
    var out = document.getElementById('geo-readout');
    if (out) out.textContent = 'Fixing…';
    navigator.geolocation.getCurrentPosition(
      function(position) {
        var c = position.coords;
        var text = c.latitude.toFixed(4) + ', ' + c.longitude.toFixed(4) +
          ' (±' + Math.round(c.accuracy) + 'm)';
        if (out) out.textContent = text;
        showToast('GPS updated', 'success');
      },
      function(error) {
        if (out) out.textContent = 'Unavailable';
        showToast('GPS: ' + error.message, 'error');
      },
      { timeout: 15000, maximumAge: 10000 }
    );
  }

  function stopSimulate() {
    simulateOn = false;
    if (simulateRaf != null) {
      cancelAnimationFrame(simulateRaf);
      simulateRaf = null;
    }
  }

  function tickSimulate(time) {
    if (!simulateOn || state.currentScreen !== 'demo') return;
    var t = time * 0.001;
    var fakeHeading = (t * 40) % 360;
    var tilt = Math.sin(t * 0.9) * 25;
    var roll = Math.cos(t * 0.7) * 20;
    var ax = Math.sin(t) * 3;
    var ay = Math.cos(t * 1.1) * 3;
    var az = 9.8 + Math.sin(t * 0.5);
    var mag = Math.sqrt(ax * ax + ay * ay + az * az);

    var magEl = document.getElementById('sensor-mag');
    if (magEl) magEl.textContent = mag.toFixed(2);

    var triple = document.getElementById('orient-triple');
    if (triple) {
      triple.textContent =
        Math.round(fakeHeading) + '° ' +
        Math.round(tilt) + '° ' +
        Math.round(roll) + '°';
    }
    var headingEl = document.getElementById('compass-heading');
    if (headingEl) headingEl.textContent = Math.round(fakeHeading) + '°';
    var needle = document.getElementById('compass-needle');
    if (needle) needle.style.transform = 'rotate(' + (-fakeHeading) + 'deg)';

    var bubble = document.getElementById('level-bubble');
    var bubbleX = Math.max(-36, Math.min(36, roll * 0.45));
    var bubbleY = Math.max(-36, Math.min(36, tilt * 0.45));
    if (bubble) {
      bubble.style.transform =
        'translate(calc(-50% + ' + bubbleX + 'px), calc(-50% + ' + bubbleY + 'px))';
    }
    var reading = document.getElementById('level-reading');
    if (reading) {
      reading.textContent =
        Math.sqrt(tilt * tilt + roll * roll).toFixed(1) + '°';
    }

    simulateRaf = requestAnimationFrame(tickSimulate);
  }

  function toggleSimulate() {
    if (simulateOn) {
      stopSimulate();
      showToast('Simulation off');
      setSensorMeta(motionListening || orientationListening, null);
      return;
    }
    stopMotionSensors();
    simulateOn = true;
    setSensorMeta(true, 'Simulated');
    showToast('Desktop simulation on');
    simulateRaf = requestAnimationFrame(tickSimulate);
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderCatalog(data) {
    var titleEl = document.getElementById('hub-title');
    var statusEl = document.getElementById('hub-status');
    var listEl = document.getElementById('catalog-list');
    if (!listEl) return;

    if (titleEl && data.hubName) titleEl.textContent = data.hubName;

    listEl.innerHTML = '';
    var apps = data.apps || [];

    apps.forEach(function(entry, index) {
      var launchLine = catalogListLaunchLine(entry);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'list-item focusable';
      btn.setAttribute('data-action', 'pick-catalog');
      btn.setAttribute('data-index', String(index));
      btn.innerHTML =
        '<span class="list-item-icon">' +
        (entry.kind === 'external' ? '&#8679;' : '&#9679;') +
        '</span>' +
        '<span class="list-item-content">' +
        '<span class="list-item-title">' + escapeHtml(entry.name) + '</span>' +
        '<span class="list-item-meta">' + escapeHtml(entry.description || '') + '</span>' +
        '<span class="list-item-launch">' + escapeHtml(launchLine) + '</span>' +
        '</span>';
      listEl.appendChild(btn);
    });

    if (statusEl) {
      statusEl.textContent = apps.length ? apps.length + ' entries' : 'Empty catalog';
    }
    state.catalogLoaded = true;
  }

  function loadCatalog() {
    var statusEl = document.getElementById('hub-status');
    if (statusEl) statusEl.textContent = 'Loading…';

    apiGet(CONFIG.catalogUrl, { cacheKey: 'catalog', cacheDuration: 60 * 1000 })
      .then(function(data) {
        state.data.catalog = data;
        saveData();
        renderCatalog(data);
      })
      .catch(function() {
        if (statusEl) statusEl.textContent = 'Catalog error';
      });
  }

  function goToHubRoot() {
    state.screenHistory = [];
    navigateTo('hub', { addToHistory: false });
  }

  function catalogListLaunchLine(entry) {
    if (entry.launchHint && String(entry.launchHint).trim()) {
      return String(entry.launchHint).trim();
    }
    if (entry.kind === 'internal') {
      return 'Launch: Enter · runs inside hub';
    }
    var n = entry.name || 'App';
    return 'Launch: Meta AI → Web apps → ' + n;
  }

  function resolvePublishedUrl(entry) {
    if (entry.url && /^https:\/\//i.test(String(entry.url).trim())) {
      return String(entry.url).trim();
    }
    if (entry.path) {
      var p = String(entry.path).trim();
      if (!p.startsWith('/')) p = '/' + p;
      var leaf = p.split('/').pop();
      var looksLikeFile = /\.[a-z0-9]{2,12}$/i.test(leaf);
      if (!looksLikeFile && !p.endsWith('/')) {
        p += '/';
      }
      var origin = window.location.origin;
      if (origin && origin.indexOf('http') === 0) {
        return origin + p;
      }
      return 'http://localhost:8765' + p;
    }
    return entry.url ? String(entry.url) : '—';
  }

  function openCatalogEntry(index) {
    var catalog = state.data.catalog;
    if (!catalog || !catalog.apps || !catalog.apps[index]) return;
    var entry = catalog.apps[index];
    state.selectedCatalogEntry = entry;

    if (entry.kind === 'internal' && entry.internalScreen) {
      navigateTo(entry.internalScreen);
      return;
    }

    var title = document.getElementById('catalog-detail-title');
    var desc = document.getElementById('catalog-detail-desc');
    var urlEl = document.getElementById('catalog-detail-url');
    if (title) title.textContent = entry.name || 'App';
    if (desc) desc.textContent = entry.description || '';
    var setupEl = document.getElementById('catalog-detail-setup');
    var launchEl = document.getElementById('catalog-detail-launch');
    if (setupEl) {
      setupEl.textContent = entry.setupNote ||
        'Meta AI → glasses → Web apps → Add → paste URL below.';
    }
    if (launchEl) {
      launchEl.textContent = entry.launchDetail ||
        ('Then: Meta AI → Web apps → “' +
          (entry.name || 'App') +
          '”. Hub cannot open other apps.');
    }
    if (urlEl) urlEl.textContent = resolvePublishedUrl(entry);
    var openLink = document.getElementById('catalog-detail-open');
    if (openLink) {
      openLink.href = resolvePublishedUrl(entry);
    }
    navigateTo('catalog-detail');
  }

  function replayVisualLabAnimations() {
    ['.cube', '.orbit-arm', '.prism-solid', '.viz-wire-svg'].forEach(function(sel) {
      document.querySelectorAll('#visual-lab ' + sel).forEach(function(el) {
        el.style.animation = 'none';
        void el.offsetHeight;
        el.style.animation = '';
      });
    });
  }

  function handleAction(action, element) {
    switch (action) {
      case 'back':
        navigateBack();
        break;
      case 'refresh':
      case 'refresh-catalog':
        delete state.cache.catalog;
        state.catalogLoaded = false;
        loadCatalog();
        break;
      default:
        handleAppAction(action, element);
        break;
    }
  }

  function handleAppAction(action, element) {
    switch (action) {
      case 'pick-catalog':
        if (element && element.dataset.index !== undefined) {
          openCatalogEntry(parseInt(element.dataset.index, 10));
        }
        break;
      case 'open-starter-detail':
        navigateTo('starter-detail');
        break;
      case 'open-hub-root':
        goToHubRoot();
        break;
      case 'start-sensors':
        startMotionSensors();
        break;
      case 'stop-sensors':
        stopMotionSensors();
        stopSimulate();
        break;
      case 'refresh-location':
        refreshLocationOnce();
        break;
      case 'toggle-simulate':
        toggleSimulate();
        break;
      case 'replay-visual-loaders':
        replayVisualLabAnimations();
        if (element && element.tagName === 'BUTTON') {
          showToast('Motion replayed', 'success');
        }
        break;
      default:
        console.log('[Action]', action);
    }
  }

  function onScreenEnter(screenId) {
    if (screenId === 'hub') {
      if (!state.catalogLoaded && state.data.catalog && state.data.catalog.apps) {
        renderCatalog(state.data.catalog);
      } else if (!state.catalogLoaded) {
        loadCatalog();
      }
    }
    if (screenId === 'demo') {
      updateDisplayStats();
      var geoEl = document.getElementById('geo-readout');
      if (geoEl && geoEl.textContent === 'Tap refresh') {
        /* leave hint until user requests GPS */
      }
    }
  }

  function setupEvents() {
    document.addEventListener('click', function(e) {
      var actionEl = e.target.closest('[data-action]');
      if (actionEl) handleAction(actionEl.dataset.action, actionEl);
    });

    document.addEventListener('keydown', function(e) {
      var isInput = document.activeElement &&
        (document.activeElement.tagName === 'INPUT' ||
         document.activeElement.tagName === 'TEXTAREA');
      if (isInput && !['Escape', 'Enter'].includes(e.key)) {
        return;
      }

      switch (e.key) {
        case 'ArrowUp':
          moveFocus('up');
          e.preventDefault();
          break;
        case 'ArrowDown':
          moveFocus('down');
          e.preventDefault();
          break;
        case 'ArrowLeft':
          moveFocus('left');
          e.preventDefault();
          break;
        case 'ArrowRight':
          moveFocus('right');
          e.preventDefault();
          break;
        case 'Enter':
          if (isInput) {
            var submitAction = document.activeElement.dataset.submitAction;
            if (submitAction) handleAction(submitAction, document.activeElement);
          } else if (document.activeElement &&
                     document.activeElement.classList.contains('focusable')) {
            document.activeElement.click();
          }
          e.preventDefault();
          break;
        case 'Escape':
          navigateBack();
          e.preventDefault();
          break;
      }
    });

    window.addEventListener('resize', function() {
      if (state.currentScreen === 'demo') updateDisplayStats();
    });
  }

  function init() {
    collectScreens();
    setupEvents();
    loadData();

    setTimeout(function() {
      navigateTo('hub', { addToHistory: false });
    }, 100);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
