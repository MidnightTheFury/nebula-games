// Offline stand-in for the Poki SDK (no ads, no network calls, no tracking).
// Every call the game makes is answered immediately so the game can start anywhere.
// Anything not listed below (customEvent, roundStart, getLeaderboard, ...) is accepted and ignored instead of
// throwing, because one missing function used to freeze the game's menus after the first race.
(function () {
  var ok = function () { return Promise.resolve(); };
  var noop = function () {};
  var base = {
    init: function () { return Promise.resolve(); },
    initWithVideoHB: function () { return Promise.resolve(); },
    commercialBreak: ok,
    rewardedBreak: function () { return Promise.resolve(false); },
    displayAd: noop, destroyAd: noop,
    gameLoadingStart: noop, gameLoadingFinished: noop, gameLoadingProgress: noop,
    gameplayStart: noop, gameplayStop: noop, happyTime: noop,
    gameInteractive: noop, roundStart: noop, roundEnd: noop, customEvent: noop,
    disableProgrammatic: noop,
    setDebug: noop, setDebugTouchOverlayController: noop, setPlayerAge: noop,
    togglePlayerAdvertisingConsent: noop, logError: noop, sendHighscore: noop,
    captureError: noop, muteAd: noop, enableEventTracking: noop, measure: noop,
    getLeaderboard: ok,
    getURLParam: function () { return ''; },
    shareableURL: function () { return Promise.resolve(''); },
    getSharableURL: function () { return Promise.reject(); },
    getLanguage: function () { return 'en'; },
    isAdBlocked: function () { return false; }
  };
  window.PokiSDK = (typeof Proxy === 'function')
    ? new Proxy(base, { get: function (t, k) { return (k in t || typeof k === 'symbol') ? t[k] : ok; } })
    : base;
})();

/* Offline mode: online services (leaderboards, analytics, ads) always fail instantly and the same way,
   so the game never waits on (or half-processes) a reply and the menus stay usable. */
(function () {
  var BLOCK = /(^|\.)(playfabapi\.com|unity3d\.com|unity\.com|poki\.com|poki-cdn\.com|google-analytics\.com|googletagmanager\.com|doubleclick\.net|sentry\.io)(:\d+)?$/i;
  function blocked(u) {
    try { return BLOCK.test(new URL(String(u), location.href).hostname); } catch (e) { return false; }
  }
  try {
    var _open = XMLHttpRequest.prototype.open, _send = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (m, u) {
      try { this.__nbBlocked = blocked(u); } catch (e) {}
      return _open.apply(this, arguments);
    };
    XMLHttpRequest.prototype.send = function () {
      if (this.__nbBlocked) {
        var x = this;
        setTimeout(function () {
          try {
            ['readyState', 'status', 'responseText', 'response', 'statusText'].forEach(function (k) {
              Object.defineProperty(x, k, { configurable: true, value: k === 'readyState' ? 4 : (k === 'status' ? 0 : '') });
            });
          } catch (e) {}
          ['readystatechange', 'error', 'loadend'].forEach(function (t) {
            try { x.dispatchEvent(new Event(t)); } catch (e) {}
          });
        }, 0);
        return;
      }
      return _send.apply(this, arguments);
    };
  } catch (e) {}
  try {
    var _fetch = window.fetch;
    if (_fetch) window.fetch = function (r) {
      var u = (r && r.url) || r;
      if (blocked(u)) return Promise.reject(new TypeError('Failed to fetch'));
      return _fetch.apply(this, arguments);
    };
  } catch (e) {}
})();
