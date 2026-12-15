// 自社サイトで公開する体験版用。広告なし、外部との通信なし、保存はこのブラウザの中だけ。
(function () {
  const KEY = 'garagedrop.demo.v1';
  window.Platform = {
    ads: false,
    firstFrame() {}, ready() {}, score() {}, error() {},
    async load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
    save(data) { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} },
    async language() { return navigator.language || 'en'; },
    audioOn() { return true; },
    listen({ pause, resume }) { document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume()); },
    async rewarded() { return 'unavailable'; },
    async interstitial() { return false; }
  };
})();
