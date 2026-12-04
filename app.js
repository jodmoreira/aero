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

  // ---------- Textos (pt-BR / de-AT) ----------
  const T = {
    pt: {
      go: 'Começar', sound: 'Sons (bichos, mar, floresta…)', night: 'Modo noite (tela mais escura)',
      ios: '<b>iPhone:</b> para tela cheia de verdade, toque em <b>Compartilhar</b> ⬆️ → <b>Adicionar à Tela de Início</b> e abra pelo ícone.',
      iosGuided: 'Para a criança não sair do app, use o <b>Acesso Guiado</b> (Ajustes → Acessibilidade → Acesso Guiado; depois clique 3× no botão lateral).',
      android: '<b>Android:</b> no menu ⋮ do navegador, use <b>Instalar app</b> / <b>Adicionar à tela inicial</b>. Para a criança não sair do app, ative a <b>Fixação de app</b> (Configurações → Segurança → Fixar app).',
      hold: 'Para voltar ao menu: <b>segure</b> o botão 🏠 por 1 segundo. Para ligar/desligar o som: segure o 🔊.',
      credits: 'Créditos das fotos, sons e vídeos', videos: 'Vídeos',
    },
    de: {
      go: 'Los geht’s', sound: 'Geräusche (Tiere, Meer, Wald …)', night: 'Nachtmodus (dunklerer Bildschirm)',
      ios: '<b>iPhone:</b> Für echten Vollbildmodus auf <b>Teilen</b> ⬆️ → <b>Zum Home-Bildschirm</b> tippen und die App über das Symbol öffnen.',
      iosGuided: 'Damit das Kind die App nicht verlassen kann: <b>Geführter Zugriff</b> (Einstellungen → Bedienungshilfen → Geführter Zugriff; dann 3× die Seitentaste drücken).',
      android: '<b>Android:</b> im Browser-Menü ⋮ <b>App installieren</b> / <b>Zum Startbildschirm hinzufügen</b>. Damit das Kind die App nicht verlassen kann: <b>App anpinnen</b> (Einstellungen → Sicherheit → App anpinnen).',
      hold: 'Zurück zum Menü: den 🏠-Knopf 1 Sekunde lang <b>gedrückt halten</b>. Ton ein/aus: den 🔊-Knopf gedrückt halten.',
      credits: 'Nachweise für Fotos, Geräusche und Videos', videos: 'Videos',
    },
  };

  // ---------- Preferências / Einstellungen ----------
  const defLang = /^de/i.test(navigator.language) ? 'de' : 'pt';
  const prefs = Object.assign({ sound: true, night: false, lang: defLang },
    JSON.parse(localStorage.getItem('prefs') || '{}'));
  const optSound = $('#optSound'), optNight = $('#optNight');
  optSound.checked = prefs.sound; optNight.checked = prefs.night;
  const savePrefs = () => {
    prefs.sound = optSound.checked; prefs.night = optNight.checked;
    localStorage.setItem('prefs', JSON.stringify(prefs));
    document.body.classList.toggle('night', prefs.night);
  };
  const sndIcons = () => document.querySelectorAll('.snd-btn span').forEach((el) => { el.textContent = prefs.sound ? '🔊' : '🔇'; });
  optSound.onchange = optNight.onchange = () => { savePrefs(); sndIcons(); };
  sndIcons();
  document.body.classList.toggle('night', prefs.night);

  // idioma da interface: em "ambos", textos de ajuda aparecem nos dois
  const langs = () => (prefs.lang === 'both' ? ['pt', 'de'] : [prefs.lang]);
  function applyLang() {
    document.documentElement.lang = prefs.lang === 'de' ? 'de-AT' : 'pt-BR';
    document.querySelectorAll('[data-t]').forEach((el) => {
      const k = el.dataset.t;
      el.innerHTML = k === 'go' || k === 'sound' || k === 'night' || k === 'credits'
        ? langs().map((l) => T[l][k]).join(' · ') + (k === 'go' ? ' ▶' : '')
        : langs().map((l) => T[l][k]).join('<br><br>');
    });
    document.querySelectorAll('.langs button').forEach((b) => b.classList.toggle('on', b.dataset.lang === prefs.lang));
    if (data) buildHome();
  }
  document.querySelectorAll('.langs button').forEach((b) => b.addEventListener('click', () => {
    prefs.lang = b.dataset.lang; savePrefs(); applyLang();
  }));

  // ---------- Dicas por plataforma ----------
  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia('(display-mode: standalone)').matches ||
                     window.matchMedia('(display-mode: fullscreen)').matches || navigator.standalone;
  if (isIOS && !standalone) $('#iosHint').hidden = false;
  if (isIOS) $('#iosGuided').hidden = false;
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

  // ---------- Sons / Geräusche ----------
  // Sons gravados de verdade (animais, mar, floresta, veículos) — nada de voz sintetizada.
  // Itens sem gravação tocam um "plim" suave gerado na hora.
  const audio = new Audio();
  audio.preload = 'auto';
  let actx = null;
  function unlockAudio() {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      audio.src = 'snd/silence.mp3';
      audio.play().catch(() => {});
    } catch (_) {}
  }
  function stopSound() { try { audio.pause(); } catch (_) {} }
  function chime(it) {
    if (!actx) return;
    // tom diferente para cada item, sempre suave (pentatônica)
    const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];
    let h = 0; for (const ch of it.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const f = notes[h % notes.length], t = actx.currentTime;
    [1, 2].forEach((mult, k) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = 'sine'; o.frequency.value = f * mult;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(k ? 0.04 : 0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 1.3);
    });
  }
  function playSound(it) {
    if (!prefs.sound) return;
    stopSound();
    if (it.sound) {
      audio.src = it.sound; audio.currentTime = 0; audio.volume = 0.85;
      audio.play().catch(() => chime(it));
    } else chime(it);
  }

  // ---------- Navegação entre telas ----------
  function show(name) {
    Object.entries(screens).forEach(([k, el]) => el.classList.toggle('active', k === name));
    if (name !== 'viewer') { stopVideo(); stopSound(); }
  }

  $('#go').addEventListener('click', () => {
    savePrefs(); goFullscreen(); keepAwake(); trapBack(); unlockAudio();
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
    if (a === 'sound') {
      prefs.sound = !prefs.sound; optSound.checked = prefs.sound; savePrefs(); sndIcons();
      if (!prefs.sound) stopSound();
    }
    if (a === 'start') { show('start'); if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {}); }
  }

  // ---------- Categorias ----------
  function buildHome() {
    const cats = $('#cats');
    cats.innerHTML = '';
    const all = data.categories.slice();
    const vids = [];
    data.categories.forEach((c) => c.items.forEach((it) => { if (it.video) vids.push(Object.assign({ cat: c.id }, it)); }));
    if (vids.length) all.push({ id: 'videos', name: T.pt.videos, name_de: T.de.videos, emoji: '🎬', color: '#8338ec', items: vids, videos: true });
    all.forEach((c) => {
      c.items.forEach((it) => { it.cat = it.cat || c.id; });
      const b = document.createElement('button');
      b.className = 'cat';
      const cover = c.cover || c.items[Math.floor(Math.random() * c.items.length)];
      b.style.backgroundColor = c.color;
      b.style.backgroundImage = c.type === 'color'
        ? 'linear-gradient(135deg,#e63946,#fb8500,#ffd60a,#2a9d4f,#1d6fe0,#7b2cbf)'
        : `url("img/${cover.cat}/${cover.id}.jpg")`;
      b.innerHTML = `<span class="emo">${c.emoji}</span><span class="nm">${langs().map((l) => (l === 'de' ? c.name_de : c.name)).join('<br>')}</span>`;
      b.addEventListener('click', () => openCategory(c));
      cats.appendChild(b);
    });
  }

  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  function openCategory(c) {
    goFullscreen(); keepAwake();
    list = shuffle(c.items); idx = 0; autoVideo = !!c.videos;
    show('viewer'); render(true);
  }

  // ---------- Visualizador ----------
  const imgUrl = (it) => `img/${it.cat}/${it.id}.jpg`;
  function render(announce) {
    stopVideo(); stopSound();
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
    label.innerHTML = prefs.lang === 'both' ? `${it.name}<span class="de">${it.name_de}</span>` : (prefs.lang === 'de' ? it.name_de : it.name);
    playBadge.classList.toggle('show', !!it.video);
    // pré-carrega vizinhos
    [idx + 1, idx - 1].forEach((j) => { const n = list[(j + list.length) % list.length]; if (n && !n.hex) new Image().src = imgUrl(n); });
    if (autoVideo && it.video) playVideo();
    else if (announce) playSound(it);
  }
  function go(d) {
    // ao dar a volta completa, embaralha de novo (sem repetir o que acabou de aparecer)
    if (d > 0 && idx === list.length - 1 && list.length > 2) {
      const last = list[idx]; list = shuffle(list);
      if (list[0] === last) list.push(list.shift());
      idx = 0;
    } else idx = (idx + d + list.length) % list.length;
    render(true);
  }

  function tapItem() {
    const it = list[idx];
    const el = it.hex ? ex : photo;
    el.classList.remove('bounce'); label.classList.remove('wiggle'); void el.offsetWidth;
    el.classList.add('bounce'); label.classList.add('wiggle');
    playSound(it);
  }

  function playVideo() {
    const it = list[idx];
    if (!it.video) return;
    stopSound();
    video.src = it.video; video.currentTime = 0;
    stage.classList.add('playing');
    video.play().catch(() => stage.classList.remove('playing'));
  }
  function stopVideo() {
    stage.classList.remove('playing');
    if (!video.paused) video.pause();
    video.removeAttribute('src'); video.load();
  }
  video.addEventListener('ended', () => { stopVideo(); });
  playBadge.addEventListener('click', (e) => { e.stopPropagation(); playVideo(); });
  $('#prev').addEventListener('click', () => go(-1));
  $('#next').addEventListener('click', () => go(1));

  // Toque = toca o som; arrastar para o lado = próximo/anterior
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
  applyLang();
  fetch('content.json').then((r) => r.json()).then((d) => { data = d; buildHome(); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
