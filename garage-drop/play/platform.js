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
  // URLの最後に #debug を付けたときだけ、画面の寸法を表示する（端末ごとの表示の調査用）。
  if (location.hash === '#debug') {
    const box = document.createElement('pre');
    box.style.cssText = 'position:fixed;left:50%;top:45%;transform:translate(-50%,-50%);z-index:99;margin:0;padding:10px;background:#000c;color:#7f7;font:13px/1.5 monospace;pointer-events:none';
    document.body.append(box);
    setInterval(() => {
      const v = window.visualViewport, n = x => Math.round(x * 100) / 100, g = document.getElementById('game').getBoundingClientRect();
      box.textContent = `inner  ${innerWidth} x ${innerHeight}\nscreen ${screen.width} x ${screen.height} @${devicePixelRatio}\nvisual ${n(v.width)} x ${n(v.height)}\noffset ${n(v.offsetLeft)}, ${n(v.offsetTop)}\nscale  ${n(v.scale)}  scroll ${scrollY}\ngame   ${n(g.top)} - ${n(g.bottom)}`;
    }, 300);
  }
})();
