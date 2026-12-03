(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const screens = { start: $('#start'), home: $('#home'), viewer: $('#viewer') };
  const stage = $('#stage'), photo = $('#photo'), video = $('#video'), bg = $('#bg');
  const label = $('#label'), playBadge = $('#playBadge');
  const swatch = $('#swatch'), ex = $('#ex');

  let data = null;      // conteúdo carregado
  let list = [];        // itens da categoria atual
  let idx = 0;
  let autoVideo = false;

  // ---------- Preferências ----------
  const prefs = Object.assign({ speak: true, night: false },
    JSON.parse(localStorage.getItem('prefs') || '{}'));
  const optSpeak = $('#optSpeak'), optNight = $('#optNight');
  optSpeak.checked = prefs.speak; optNight.checked = prefs.night;
  const savePrefs = () => {
    prefs.speak = optSpeak.checked; prefs.night = optNight.checked;
    localStorage.setItem('prefs', JSON.stringify(prefs));
    document.body.classList.toggle('night', prefs.night);
  };
  optSpeak.onchange = optNight.onchange = savePrefs;
  document.body.classList.toggle('night', prefs.night);

  // ---------- Dicas por plataforma ----------
  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia('(display-mode: standalone)').matches ||
                     window.matchMedia('(display-mode: fullscreen)').matches || navigator.standalone;
  if (isIOS && !standalone) $('#iosHint').hidden = false;
  if (isIOS && standalone) { $('#iosHint').hidden = false; $('#iosHint').innerHTML = 'Para a criança não sair do app, use o <b>Acesso Guiado</b> (Ajustes → Acessibilidade → Acesso Guiado; depois clique 3× no botão lateral).'; }
  if (/Android/.test(ua)) $('#androidHint').hidden = false;

  // ---------- Bloqueios para mãozinhas ----------
  ['contextmenu', 'gesturestart', 'gesturechange', 'dblclick', 'selectstart', 'dragstart']
    .forEach((ev) => document.addEventListener(ev, (e) => e.preventDefault(), { passive: false }));
  document.addEventListener('touchmove', (e) => { if (!screens.start.classList.contains('active')) e.preventDefault(); }, { passive: false });
  document.addEventListener('touchstart', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  // Botão/gesto "voltar" do Android: fica no app
  const trapBack = () => history.pushState({ trap: 1 }, '');
  window.addEventListener('popstate', () => { if (!screens.start.classList.contains('active')) trapBack(); });

  // ---------- Tela cheia + tela sempre acesa ----------
  function goFullscreen() {
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (req && !document.fullscreenElement && !document.webkitFullscreenElement) {
      try { const p = req.call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (_) {}
    }
    try { screen.orientation && screen.orientation.lock && screen.orientation.lock('portrait').catch(() => {}); } catch (_) {}
  }
  let wakeLock = null;
  async function keepAwake() {
    try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (_) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !screens.start.classList.contains('active')) keepAwake(); });

  // ---------- Voz ----------
  let voice = null;
  function pickVoice() {
    const vs = speechSynthesis.getVoices();
    voice = vs.find((v) => v.lang === 'pt-BR' && /Luciana|Google|Francisca|Thalita/i.test(v.name)) ||
            vs.find((v) => v.lang === 'pt-BR') || vs.find((v) => /^pt/i.test(v.lang)) || null;
  }
  if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function speak(text) {
    if (!prefs.speak || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'pt-BR'; if (voice) u.voice = voice;
    u.rate = 0.85; u.pitch = 1.15;
    speechSynthesis.speak(u);
  }

  // ---------- Navegação entre telas ----------
  function show(name) {
    Object.entries(screens).forEach(([k, el]) => el.classList.toggle('active', k === name));
    if (name !== 'viewer') stopVideo();
  }

  $('#go').addEventListener('click', () => {
    savePrefs(); goFullscreen(); keepAwake(); trapBack();
    speak('Vamos brincar!');
    show('home');
  });

  // Botões que precisam ser segurados (para a criança não sair sem querer)
  document.querySelectorAll('.hold-btn').forEach((btn) => {
    let t0 = 0, raf = 0;
    const HOLD = 1000;
    const reset = () => { cancelAnimationFrame(raf); btn.style.setProperty('--p', 0); };
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / HOLD);
      btn.style.setProperty('--p', p);
      if (p >= 1) { reset(); act(btn.dataset.action); return; }
      raf = requestAnimationFrame(tick);
    };
    btn.addEventListener('pointerdown', (e) => { e.preventDefault(); t0 = performance.now(); raf = requestAnimationFrame(tick); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, reset));
  });
  function act(a) {
    if (a === 'home') show('home');
    if (a === 'start') { show('start'); if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); }
  }

  // ---------- Categorias ----------
  function buildHome() {
    const cats = $('#cats');
    const all = data.categories.slice();
    const vids = [];
    data.categories.forEach((c) => c.items.forEach((it) => { if (it.video) vids.push(Object.assign({ cat: c.id }, it)); }));
    if (vids.length) all.push({ id: 'videos', name: 'Vídeos', emoji: '🎬', color: '#8338ec', items: vids, videos: true });
    all.forEach((c) => {
      c.items.forEach((it) => { it.cat = it.cat || c.id; });
      const b = document.createElement('button');
      b.className = 'cat';
      const cover = c.cover || c.items[0];
      b.style.backgroundColor = c.color;
      b.style.backgroundImage = c.type === 'color'
        ? 'linear-gradient(135deg,#e63946,#fb8500,#ffd60a,#2a9d4f,#1d6fe0,#7b2cbf)'
        : `url("img/${cover.cat}/${cover.id}.jpg")`;
      b.innerHTML = `<span class="emo">${c.emoji}</span><span class="nm">${c.name}</span>`;
      b.addEventListener('click', () => openCategory(c));
      cats.appendChild(b);
    });
  }

  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function openCategory(c) {
    goFullscreen(); keepAwake();
    list = c.type === 'color' ? c.items.slice() : shuffle(c.items); idx = 0; autoVideo = !!c.videos;
    show('viewer'); render(true);
  }

  // ---------- Visualizador ----------
  const imgUrl = (it) => `img/${it.cat}/${it.id}.jpg`;
  function render(announce) {
    stopVideo();
    const it = list[idx];
    stage.classList.toggle('color', !!it.hex);
    photo.classList.remove('in', 'bounce'); void photo.offsetWidth;
    if (it.hex) {
      swatch.style.background = it.hex; ex.textContent = it.ex || '';
      label.style.color = ''; photo.removeAttribute('src'); bg.style.backgroundImage = 'none';
      swatch.classList.remove('in'); void swatch.offsetWidth; swatch.classList.add('in');
    } else {
      const url = imgUrl(it);
      photo.src = url; photo.classList.add('in');
      bg.style.backgroundImage = `url("${url}")`;
    }
    label.textContent = it.name;
    playBadge.classList.toggle('show', !!it.video);
    // pré-carrega vizinhos
    [idx + 1, idx - 1].forEach((j) => { const n = list[(j + list.length) % list.length]; if (n && !n.hex) new Image().src = imgUrl(n); });
    if (autoVideo && it.video) playVideo();
    else if (announce) speak(it.name);
  }
  function go(d) { idx = (idx + d + list.length) % list.length; render(true); }

  function tapItem() {
    const it = list[idx];
    const el = it.hex ? ex : photo;
    el.classList.remove('bounce'); label.classList.remove('wiggle'); void el.offsetWidth;
    el.classList.add('bounce'); label.classList.add('wiggle');
    speak(`${it.name}! ${it.say || ''}`);
  }

  function playVideo() {
    const it = list[idx];
    if (!it.video) return;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    video.src = it.video; video.currentTime = 0;
    stage.classList.add('playing');
    video.play().catch(() => stage.classList.remove('playing'));
  }
  function stopVideo() {
    stage.classList.remove('playing');
    if (!video.paused) video.pause();
    video.removeAttribute('src'); video.load();
  }
  video.addEventListener('ended', () => { stopVideo(); speak(list[idx].name); });
  playBadge.addEventListener('click', (e) => { e.stopPropagation(); playVideo(); });
  $('#prev').addEventListener('click', () => go(-1));
  $('#next').addEventListener('click', () => go(1));

  // Toque = fala o nome; arrastar para o lado = próximo/anterior
  let sx = 0, sy = 0, st = 0, tracking = false;
  stage.addEventListener('pointerdown', (e) => {
    if (e.target === playBadge) return;
    tracking = true; sx = e.clientX; sy = e.clientY; st = performance.now();
  });
  stage.addEventListener('pointerup', (e) => {
    if (!tracking) return; tracking = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    else if (Math.abs(dx) < 15 && Math.abs(dy) < 15 && !stage.classList.contains('playing')) tapItem();
  });
  stage.addEventListener('pointercancel', () => { tracking = false; });

  // Teclado (útil no computador)
  document.addEventListener('keydown', (e) => {
    if (!screens.viewer.classList.contains('active')) return;
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key === ' ') tapItem();
    if (e.key === 'Escape') show('home');
  });

  // ---------- Início ----------
  fetch('content.json').then((r) => r.json()).then((d) => { data = d; buildHome(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
