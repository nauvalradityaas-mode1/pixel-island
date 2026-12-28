// Semua suara dibuat langsung oleh browser (tanpa file audio).
(function () {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;

  // nada = jarak semiton dari nada dasar
  const BUDAYA = {
    jepang:    { dasar: 293.66, nada: [0, 2, 3, 7, 8, 12, 14, 15], alat: "koto",    jeda: 1.1 },
    indonesia: { dasar: 261.63, nada: [0, 2.4, 4.8, 7.2, 9.6, 12, 14.4], alat: "gamelan", jeda: 0.95},
    cina:      { dasar: 293.66, nada: [0, 2, 4, 7, 9, 12, 14, 16], alat: "guzheng", jeda: 1.0},
    arab:      { dasar: 220.00, nada: [0, 1, 4, 5, 7, 8, 10, 12], alat: "oud",      jeda: 0.9 },
    brasil:    { dasar: 261.63, nada: [0, 4, 7, 9, 11, 14, 16],   alat: "gitar",    jeda: 0.7},
    swiss:     { dasar: 196.00, nada: [0, 4, 7, 12, 16, 19],      alat: "alphorn",  jeda: 1.6}
  };

  let ctx, utama, musik, derau, lapis = {}, langkah = 0, posisi = 3, berikut = 0;
  let hidup = true;
  try { hidup = localStorage.getItem("suara") !== "0"; } catch (e) {}

  const tombol = document.createElement("button");
  tombol.className = "pj";
  tombol.style.right = document.fullscreenEnabled ? "56px" : "8px";
  const label = () => {
    tombol.innerHTML = window.IK(hidup ? "sound" : "mute");
    tombol.title = hidup ? "Matikan suara" : "Hidupkan suara";
    tombol.setAttribute("aria-label", tombol.title);
  };
  label();
  document.body.appendChild(tombol);
  tombol.onclick = () => {
    hidup = !hidup; label(); tombol.blur(); mulai();
    try { localStorage.setItem("suara", hidup ? "1" : "0"); } catch (e) {}
  };

  function gain(v, ke) { const g = ctx.createGain(); g.gain.value = v; g.connect(ke); return g; }

  // lapisan suara alam dari derau yang disaring
  function alam(tipe, frek, q) {
    const s = ctx.createBufferSource(); s.buffer = derau; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = tipe; f.frequency.value = frek; f.Q.value = q;
    const g = gain(0, utama);
    s.connect(f); f.connect(g); s.start(0, Math.random() * 2);
    return { g, f };
  }

  function nada(f, t, lama, vol, bentuk, ke, serang = 0.01, tekuk = 0) {
    const o = ctx.createOscillator(), g = gain(0, ke);
    o.type = bentuk; o.frequency.setValueAtTime(f, t);
    if (tekuk) o.frequency.linearRampToValueAtTime(f * tekuk, t + lama * 0.4);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + serang);
    g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
    o.connect(g); o.start(t); o.stop(t + lama + 0.05);
  }

  function ketuk(t, frek, vol, lama) {
    const s = ctx.createBufferSource(); s.buffer = derau;
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = frek;
    const g = gain(vol, musik);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
    s.connect(f); f.connect(g); s.start(t, Math.random()); s.stop(t + lama);
  }

  // akord lembut yang muncul dan hilang perlahan, jadi alas musik
  function alas(b, t) {
    const lama = b.jeda * 9;
    const akar = [1, 0.75, 0.8909, 0.6674][(langkah / 8 | 0) % 4];
    const jarak = b.alat === "oud" ? [0, 7, 12] : [0, 7, 16];
    jarak.forEach(n => nada(b.dasar / 2 * akar * Math.pow(2, n / 12), t, lama, 0.035, "sine", musik, lama * 0.35));
  }

  function mainkan(b, t) {
    const i = langkah++;
    if (i % 8 === 0) alas(b, t);
    // sering diberi jeda supaya terasa santai
    if (i % 16 > 11 || (i % 2 && Math.random() < 0.45)) return;
    posisi = Math.max(0, Math.min(b.nada.length - 1, posisi + Math.floor(Math.random() * 3) - 1));
    const f = b.dasar * Math.pow(2, b.nada[posisi] / 12);
    if (b.alat === "koto") nada(f, t, 3, 0.11, "triangle", musik, 0.03);
    if (b.alat === "guzheng") nada(f, t, 3.2, 0.1, "triangle", musik, 0.03, i % 8 === 0 ? 1.03 : 0);
    if (b.alat === "gamelan") {
      nada(f, t, 3, 0.09, "sine", musik, 0.03); nada(f * 2.76, t, 0.8, 0.012, "sine", musik, 0.03);
      if (i % 16 === 0) nada(b.dasar / 4, t, 7, 0.18, "sine", musik, 0.2);
    }
    if (b.alat === "oud") {
      nada(f, t, 2, 0.1, "triangle", musik, 0.04);
      if (i % 8 === 0) ketuk(t, 110, 0.4, 0.4);
    }
    if (b.alat === "gitar") {
      nada(f, t, 1.8, 0.09, "triangle", musik, 0.02);
      if (i % 4 === 2) [1, 1.26, 1.5, 1.89].forEach((k, n) => nada(b.dasar * k, t + n * 0.04, 2, 0.035, "sine", musik, 0.04));
    }
    if (b.alat === "alphorn") {
      nada(f, t, 4, 0.08, "sine", musik, 0.8);
      if (i % 8 === 3) nada(820, t + 0.8, 1.2, 0.012, "sine", musik);
    }
  }

  function atur() {
    if (!ctx) return;
    const g = window.GS || { isl: "jepang", time: 1, weather: 0 };
    const [sungai, laut] = window.AIR || [0, 0.3];
    const t = ctx.currentTime;
    const ubah = (p, v) => p.setTargetAtTime(v, t, 0.8);
    ubah(utama.gain, hidup ? 0.8 : 0);
    ubah(lapis.angin.g.gain, g.weather === 3 ? 0.35 : 0.05);
    ubah(lapis.angin.f.frequency, 250 + 200 * Math.random());
    ubah(lapis.hujan.g.gain, g.weather === 1 ? 0.25 : 0);
    ubah(lapis.sungai.g.gain, Math.min(0.3, sungai * 6));
    ubah(lapis.ombak.g.gain, laut * (0.08 + 0.07 * Math.sin(t / 1.6)));
    if (!hidup) return;
    if (g.time === 3 && g.weather !== 1 && Math.random() < 0.6)
      for (let k = 0; k < 4; k++) nada(4300, t + k * 0.06, 0.04, 0.025, "sine", utama);
    if (g.time < 2 && g.weather === 0 && Math.random() < 0.07) {
      const f = 2200 + Math.random() * 1200;
      for (let k = 0; k < 3; k++) nada(f, t + k * 0.13, 0.1, 0.03, "sine", utama, 0.02, 1.3);
    }
  }

  function jadwal() {
    if (!ctx || !hidup || ctx.state !== "running") return;
    const b = BUDAYA[(window.GS || {}).isl] || BUDAYA.jepang;
    if (berikut < ctx.currentTime) berikut = ctx.currentTime + 0.1;
    while (berikut < ctx.currentTime + 0.4) { mainkan(b, berikut); berikut += b.jeda; }
  }

  // browser baru mengizinkan suara setelah pemain menyentuh layar
  function mulai() {
    if (ctx) { ctx.resume(); return; }
    ctx = new AC();
    utama = gain(0, ctx.destination);
    const redam = ctx.createBiquadFilter(); redam.type = "lowpass"; redam.frequency.value = 2200; redam.connect(utama);
    musik = gain(0.7, redam);
    const gema = ctx.createDelay(1); gema.delayTime.value = 0.42;
    const ulang = gain(0.38, gema);
    musik.connect(gema); gema.connect(ulang); gema.connect(redam);
    derau = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const d = derau.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    lapis = { angin: alam("lowpass", 350, 0.5), hujan: alam("highpass", 1800, 0.3), sungai: alam("bandpass", 900, 0.8), ombak: alam("lowpass", 600, 0.5) };
    setInterval(atur, 500); setInterval(jadwal, 100); atur();
  }
  addEventListener("pointerdown", mulai);
  addEventListener("keydown", mulai);
  document.addEventListener("visibilitychange", () => { if (ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
})();
