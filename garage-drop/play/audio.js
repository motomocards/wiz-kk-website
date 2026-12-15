// BGMと効果音。最初のタップまで音は出さない。
(function () {
  const { music: LEN, pad: PAD } = window.GD_DATA;
  const VOL = { Yard: .44, Run: .30, Fever: .30, Result: .23 };
  const clips = {}, wanted = {};
  let ctx, musicBus, fxBus, track = null, source = null, gain = null;
  let allowed = true, halted = false, musicOn = true, fxOn = true;
  const last = { Metal: -1, Rubber: -1 };

  function load(name) {
    return wanted[name] ||= fetch(`snd/${name}.mp3`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); })
      .then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).then(c => clips[name] = c).catch(() => { delete wanted[name]; });
  }
  function state() {
    if (!ctx) return;
    const on = allowed && !halted;
    if (on && ctx.state !== 'running') ctx.resume().catch(() => {});
    if (!on && ctx.state === 'running') ctx.suspend().catch(() => {});
    musicBus.gain.value = musicOn ? 1 : 0; fxBus.gain.value = fxOn ? 1 : 0;
  }
  function startTrack() {
    if (source) { try { source.stop(); } catch (e) {} source = null; }
    if (!ctx || !track) return;
    const name = track;
    load(name).then(() => {
      if (track !== name || source || !clips[name]) return;
      source = ctx.createBufferSource(); gain = ctx.createGain();
      source.buffer = clips[name]; source.loop = true;
      source.loopStart = PAD; source.loopEnd = PAD + LEN[name];
      gain.gain.setValueAtTime(0, ctx.currentTime); gain.gain.linearRampToValueAtTime(VOL[name], ctx.currentTime + .24);
      source.connect(gain).connect(musicBus); source.start(0, PAD);
    });
  }
  function play(name, volume, rate = 1) {
    if (!ctx || !clips[name] || !fxOn || halted || !allowed) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = clips[name]; s.playbackRate.value = rate; g.gain.value = volume;
    s.connect(g).connect(fxBus); s.start();
  }
  window.Sound = {
    unlock() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC(); musicBus = ctx.createGain(); fxBus = ctx.createGain();
        musicBus.connect(ctx.destination); fxBus.connect(ctx.destination);
        ['Metal', 'Rubber', 'Built', 'Combo', 'Triple', 'Spill', 'Ratchet', 'Lift', 'Case', 'Arc', 'Bonus'].forEach(load);
        startTrack();
      }
      state();
    },
    track(name) { if (name !== track) { track = name; startTrack(); } },
    set(m, f) { musicOn = m; fxOn = f; state(); },
    allow(v) { allowed = v; state(); },
    halt(v) { halted = v; state(); },
    play,
    hit(rubber, force) {
      const n = rubber ? 'Rubber' : 'Metal';
      if (!ctx || ctx.currentTime - last[n] < .12) return;
      last[n] = ctx.currentTime;
      play(n, Math.min(.88, .14 + Math.sqrt(force) * .16), .88 + Math.random() * .22);
    },
    complete() {
      play('Built', .82);
      if (!gain) return;
      const t = ctx.currentTime, v = VOL[track];
      gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(v, t);
      gain.gain.linearRampToValueAtTime(.12, t + .06); gain.gain.setValueAtTime(.12, t + 1.22); gain.gain.linearRampToValueAtTime(v, t + 1.58);
    }
  };
})();
