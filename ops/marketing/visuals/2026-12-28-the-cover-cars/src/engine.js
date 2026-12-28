// The engine's voice, made on the spot: firing pulses through a rough throat, or a soft electric rise.
export function engine() {
  let ctx = null,
    run = null;
  const wake = () => {
    try {
      ctx ??= new (window.AudioContext ?? window.webkitAudioContext)();
      ctx.resume();
    } catch {
      ctx = null;
    }
  };
  const curve = Float32Array.from({ length: 257 }, (_, i) =>
    Math.tanh(((i - 128) / 128) * 2.4),
  );
  return {
    wake,
    start(v) {
      wake();
      if (!ctx) return;
      this.stop();
      const t = ctx.currentTime,
        out = ctx.createGain(),
        nodes = [];
      out.gain.value = 0;
      out.connect(ctx.destination);
      if (!v) {
        out.gain.setTargetAtTime(0.05, t, 0.6);
        for (const [f, g] of [
          [110, 1],
          [165, 0.5],
          [331, 0.18],
        ]) {
          const o = ctx.createOscillator(),
            a = ctx.createGain();
          o.frequency.setValueAtTime(f * 0.5, t);
          o.frequency.exponentialRampToValueAtTime(f, t + 1.6);
          a.gain.value = g;
          o.connect(a).connect(out);
          o.start();
          nodes.push(o);
        }
      } else {
        const [f, n] = v,
          low = ctx.createBiquadFilter(),
          sh = ctx.createWaveShaper();
        sh.curve = curve;
        low.type = "lowpass";
        low.Q.value = 1.2;
        const freq = (p, k) => {
          p.setValueAtTime(f * k * 0.4, t);
          p.linearRampToValueAtTime(f * k * 0.45, t + 0.35);
          p.linearRampToValueAtTime(f * k * 3.1, t + 0.85);
          p.setTargetAtTime(f * k, t + 1, 0.42);
        };
        low.frequency.setValueAtTime(260, t);
        low.frequency.linearRampToValueAtTime(2100, t + 0.85);
        low.frequency.setTargetAtTime(420, t + 1, 0.4);
        out.gain.setValueAtTime(0.0001, t);
        out.gain.linearRampToValueAtTime(0.07, t + 0.3);
        out.gain.linearRampToValueAtTime(0.26, t + 0.85);
        out.gain.setTargetAtTime(0.1, t + 1, 0.4);
        sh.connect(low).connect(out);
        for (const [k, g, type] of [
          [1, 0.6, "sawtooth"],
          [n / 2, 0.45, "sawtooth"],
          [0.5, 0.5, "triangle"],
          [n, 0.16, "square"],
        ]) {
          const o = ctx.createOscillator(),
            a = ctx.createGain();
          o.type = type;
          o.detune.value = (k * 7) % 11;
          freq(o.frequency, k);
          a.gain.value = g;
          o.connect(a).connect(sh);
          o.start();
          nodes.push(o);
        }
        const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate),
          d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const s = ctx.createBufferSource(),
          a = ctx.createGain(),
          m = ctx.createOscillator(),
          mg = ctx.createGain();
        s.buffer = b;
        s.loop = true;
        a.gain.value = 0.1;
        m.frequency.value = f / 2;
        mg.gain.value = 0.1;
        m.connect(mg).connect(a.gain);
        s.connect(a).connect(sh);
        s.start();
        m.start();
        nodes.push(s, m);
      }
      run = { out, nodes };
    },
    stop() {
      if (!run) return;
      const { out, nodes } = run,
        t = ctx.currentTime;
      run = null;
      out.gain.cancelScheduledValues(t);
      out.gain.setTargetAtTime(0, t, 0.14);
      for (const o of nodes) o.stop(t + 0.9);
    },
  };
}
