// Parte de Gemini Vibes — módulo agrupado por funcionalidad a partir del content.js original.
// El guard `if (location.hostname !== 'gemini.google.com') return;` del original se omite aquí
// (no es válido `return` a nivel top de script); el manifest.json ya restringe la inyección a
// https://gemini.google.com/* con "matches", así que el efecto es idéntico.
// Todos los módulos de esta extensión se ejecutan en el MISMO mundo aislado y en el orden exacto
// del manifest, así que las `const`/`let`/`function` de nivel superior de un módulo anterior son
// visibles aquí, y las de este módulo lo serán para los que carguen después.

// ============================================================================================
// EDITOR DE MÚSICA — recorte/edición de audio (mp3 -> wav, waveform)
// ============================================================================================

// ============================================================================================
  // EDITOR DE MÚSICA DE BIENVENIDA (Personalizar > Música de bienvenida > Editar)
  // - Ondas con una rayita fija en el centro (triángulo hacia abajo): ahí EMPIEZA a sonar la canción. Arrastra las ondas para moverla.
  //   Las ondas de la izquierda (lo que se salta) se hacen más pequeñas y transparentes cuanto más lejos, con transición de rebote suave.
  // - Línea de arriba: punto = posición actual, con el minuto encima (m:ss). También se puede arrastrar.
  // - Fade (entrada y salida) y Duración (desde el punto de inicio; al máximo = hasta que termine la canción).
  // - Guardar = se renderiza una COPIA recortada (WAV con el fade aplicado) y reemplaza la música guardada. Así funciona igual en la
  //   extensión y en la app Flutter (Dart reproduce el archivo ya recortado, no hace falta tocar Dart).
  // ============================================================================================
  const EDM_SEG = 0.25;                     // segundos que representa cada barrita
  const EDM_BAR = 4, EDM_STEP = 8;          // ancho de la barrita y separación entre centros (px)
  const EDM_N = 64;                         // barritas reutilizadas (cubren hasta ~512 px)
  const EDM_ALTO = 64;                      // alto máximo de una barrita (px)
  let musicaCache = null;                   // data URL de la canción recién elegida/guardada (evita leer storage antes de que termine de escribir)
  function fmtTiempo(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function dataUrlABuffer(u) {
    const b = atob(u.slice(u.indexOf(',') + 1)), x = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) x[i] = b.charCodeAt(i);
    return x.buffer;
  }
  function bufferAWav(b) {
    const ch = b.numberOfChannels, n = b.length, sr = b.sampleRate, ab = new ArrayBuffer(44 + n * ch * 2), v = new DataView(ab);
    const e = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    e(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); e(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
    v.setUint16(22, ch, true); v.setUint32(24, sr, true); v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true);
    v.setUint16(34, 16, true); e(36, 'data'); v.setUint32(40, n * ch * 2, true);
    const d = []; for (let c = 0; c < ch; c++) d.push(b.getChannelData(c));
    let o = 44;
    for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const x = Math.max(-1, Math.min(1, d[c][i])); v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true); o += 2; }
    return ab;
  }
  // devuelve una Promise<ArrayBuffer WAV> con la copia recortada (desde ini, dur segundos) y con el fade aplicado
  function renderizarRecorte(buf, ini, dur, fade) {
    const ch = Math.min(2, buf.numberOfChannels), rate = buf.sampleRate;
    const oc = new OfflineAudioContext(ch, Math.max(1, Math.ceil(dur * rate)), rate);
    const s = oc.createBufferSource(), g = oc.createGain();
    s.buffer = buf; s.connect(g); g.connect(oc.destination);
    if (fade > 0) {
      g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(1, fade);
      g.gain.setValueAtTime(1, Math.max(fade, dur - fade)); g.gain.linearRampToValueAtTime(0, dur);
    }
    s.start(0, ini, dur);
    return oc.startRendering().then(bufferAWav);
  }
  // MP3 SIN RECOMPRIMIR: copia solo los frames del tramo elegido (mismo bitrate y calidad que el original). Devuelve ArrayBuffer o null si no es un MP3 válido.
  function cortarMp3(ab, ini, dur) {
    const u = new Uint8Array(ab), n = u.length;
    const BR1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
    const SR = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
    let p = 0;
    if (n > 10 && u[0] === 0x49 && u[1] === 0x44 && u[2] === 0x33) p = 10 + ((u[6] & 127) << 21 | (u[7] & 127) << 14 | (u[8] & 127) << 7 | (u[9] & 127));
    const trozos = []; let t = 0, frames = 0;
    while (p + 4 <= n) {
      if (u[p] !== 0xff || (u[p + 1] & 0xe0) !== 0xe0) { p++; continue; }
      const ver = (u[p + 1] >> 3) & 3, capa = (u[p + 1] >> 1) & 3, bi = u[p + 2] >> 4, si = (u[p + 2] >> 2) & 3, pad = (u[p + 2] >> 1) & 1;
      if (ver === 1 || capa !== 1 || bi === 0 || bi === 15 || si === 3) { p++; continue; }
      const br = (ver === 3 ? BR1 : BR2)[bi] * 1000, sr = SR[ver][si];
      const len = ver === 3 ? Math.floor(144 * br / sr) + pad : Math.floor(72 * br / sr) + pad, dt = (ver === 3 ? 1152 : 576) / sr;
      if (len < 24 || p + len > n) break;
      if (t + dt > ini && t < ini + dur) trozos.push(u.subarray(p, p + len));
      t += dt; frames++; p += len;
      if (t >= ini + dur) break;
    }
    if (frames < 10 || !trozos.length) return null;
    let tot = 0; trozos.forEach((x) => { tot += x.length; });
    const o = new Uint8Array(tot); let q = 0; trozos.forEach((x) => { o.set(x, q); q += x.length; });
    return o.buffer;
  }
  let musicaOrig;                           // undefined = leer de las preferencias; objeto {url, nombre, edicion} = valor vigente (url '' = no hay original guardado aparte)
  function leerEdicion(s) { try { const o = JSON.parse(s); return (o && typeof o === 'object') ? o : null; } catch (e) { return null; } }
  function borrarOriginalMusica() {
    musicaOrig = { url: '', nombre: '', edicion: null };
    prefsBorrar(['geminiAudioBienvenidaOriginal', 'geminiAudioBienvenidaOriginalNombre', 'geminiAudioBienvenidaEdicion']);
  }
  // Devuelve SIEMPRE la canción ORIGINAL (sin recortar) + los ajustes de la última edición, para poder recortar también lo que ya se cortó.
  //  - Si ya hay original guardado aparte: ese.
  //  - Si la canción por defecto fue editada (edicion.orig === 'defecto'): se vuelve a leer la de la extensión.
  //  - Si la canción es propia y aún no se había editado: la propia es el original (se guardará aparte en la primera edición).
  function obtenerAudioParaEditar(cb) {
    const deUrl = (u, nombre, ed, info) => { fetch(u).then((x) => x.arrayBuffer()).then((ab) => cb(ab, nombre, ed, info)).catch(() => cb(null)); };
    const deDatos = (c, nombre, ed, info) => {
      if (/^data:/.test(c)) { try { cb(dataUrlABuffer(c), nombre, ed, info); } catch (e) { cb(null); } } else deUrl(c, nombre, ed, info);
    };
    prefsLeer(['geminiAudioBienvenida', 'geminiAudioBienvenidaNombre', 'geminiAudioBienvenidaOriginal', 'geminiAudioBienvenidaOriginalNombre', 'geminiAudioBienvenidaEdicion'], (r) => {
      const s = (k) => (typeof r[k] === 'string' ? r[k] : '');
      const actual = musicaCache || s('geminiAudioBienvenida');
      const nombreActual = s('geminiAudioBienvenidaNombre') || 'Canción';
      const o = musicaOrig !== undefined ? musicaOrig : { url: s('geminiAudioBienvenidaOriginal'), nombre: s('geminiAudioBienvenidaOriginalNombre'), edicion: leerEdicion(s('geminiAudioBienvenidaEdicion')) };
      const urlDef = ES_APP_FLUTTER ? '' : urlAudioBienvenida();
      if (o.url) { deDatos(o.url, o.nombre || nombreActual, o.edicion, { orig: 'propia', origUrl: o.url, guardado: true }); return; }
      if (!actual || (o.edicion && o.edicion.orig === 'defecto' && urlDef)) {
        if (urlDef) deUrl(urlDef, BIENVENIDA_AUDIO_ARCHIVO, actual ? o.edicion : null, { orig: 'defecto' }); else cb(null);
        return;
      }
      deDatos(actual, nombreActual, null, { orig: 'propia', origUrl: actual, guardado: false });
    });
  }
  function abrirEditorMusica(alGuardar) {
    if (document.getElementById('tg-edm')) return;
    if (!document.getElementById('tg-edm-style')) {
      const st = document.createElement('style'); st.id = 'tg-edm-style';
      st.textContent = `
        #tg-edm { --edm-ac: #1a73e8; --edm-tx: #fff; --edm-inv: #f0b429; --edm-card: #0f0805; position: fixed; inset: 0; z-index: 2147483647; display: flex; align-items: center; justify-content: center; padding: 14px; box-sizing: border-box;
          background: rgba(0,0,0,0.55); font-family: 'Google Sans', 'Segoe UI', system-ui, -apple-system, sans-serif; color: #fff; }
        #tg-edm * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
        .tg-edm-card { width: 100%; max-width: 460px; background: var(--edm-card); border-radius: 28px; padding: 18px 18px 16px; box-shadow: 0 10px 40px rgba(0,0,0,0.6); user-select: none; -webkit-user-select: none; }
        .tg-edm-top { display: flex; align-items: center; gap: 10px; }
        .tg-edm-tit { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
        .tg-edm-tit b { font-size: 18px; font-weight: 600; }
        .tg-edm-tit span { font-size: 13px; opacity: 0.6; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .tg-edm-ic { flex: none; width: 40px; height: 40px; border-radius: 50%; border: 0; background: transparent; color: #fff; display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }
        .tg-edm-ic svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
        .tg-edm-ic.tg-edm-play { width: 44px; height: 44px; background: var(--edm-ac); color: var(--edm-tx); }
        .tg-edm-ic.tg-edm-play svg { fill: currentColor; stroke: none; width: 22px; height: 22px; }
        .tg-edm-ic[disabled] { opacity: 0.4; pointer-events: none; }
        .tg-edm-fila { display: flex; align-items: flex-end; gap: 14px; margin-top: 10px; }
        .tg-edm-pista { position: relative; flex: 1 1 auto; height: 44px; touch-action: none; cursor: pointer; margin-right: 6px; }
        .tg-edm-pista::before { content: ''; position: absolute; left: 0; right: 0; top: 30px; height: 4px; border-radius: 2px; background: rgba(255,255,255,0.22); }
        .tg-edm-tramo { position: absolute; top: 30px; height: 4px; border-radius: 2px; background: rgba(255,255,255,0.75); }
        .tg-edm-punto { position: absolute; top: 32px; width: 16px; height: 16px; margin: -8px 0 0 -8px; border-radius: 50%; background: var(--edm-ac); box-shadow: 0 0 0 3px color-mix(in srgb, var(--edm-ac) 30%, transparent); }
        .tg-edm-fin { position: absolute; top: 32px; width: 10px; height: 10px; margin: -5px 0 0 -5px; border-radius: 50%; background: rgba(255,255,255,0.8); }
        .tg-edm-hora { position: absolute; top: 0; transform: translateX(-50%); font-size: 13px; font-weight: 600; padding: 2px 8px; border-radius: 999px; background: rgba(255,255,255,0.14); white-space: nowrap; }
        .tg-edm-onda { position: relative; height: ${EDM_ALTO + 46}px; margin-top: 14px; overflow: hidden; touch-action: none; cursor: grab; }
        .tg-edm-onda:active { cursor: grabbing; }
        /* la barrita se rellena de izquierda a derecha con --f (0 a 100 %): el color de relleno es el complementario del énfasis (--edm-inv) */
        .tg-edm-b { position: absolute; left: 0; top: calc(50% + 8px); width: ${EDM_BAR}px; height: 10px; border-radius: 2px; opacity: 0;
          background: linear-gradient(90deg, var(--edm-inv) calc(var(--f, 0) * 1%), #fff calc(var(--f, 0) * 1%));
          transform-origin: 50% 50%; will-change: translate, scale, opacity;
          transition: scale 0.55s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.45s ease; }
        /* marcas de corte: solo se mueven si el usuario las agarra (zona táctil de 44 px) */
        .tg-edm-linea { position: absolute; left: 0; top: 0; bottom: 0; width: 44px; margin-left: -22px; z-index: 2; cursor: ew-resize; touch-action: none; will-change: translate; }
        .tg-edm-linea::after { content: ''; position: absolute; left: 50%; top: 16px; bottom: 0; width: 3px; margin-left: -1.5px; border-radius: 2px; background: var(--edm-ac); }
        .tg-edm-linea::before { content: ''; position: absolute; left: 50%; top: 4px; margin-left: -7px; border: 7px solid transparent; border-top: 11px solid var(--edm-ac); border-bottom: 0; }
        .tg-edm-seek { position: absolute; left: 0; top: 0; bottom: 0; width: 40px; margin-left: -20px; z-index: 3; display: none; cursor: ew-resize; touch-action: none; will-change: translate; background: transparent; }
        .tg-edm-seek.on { display: block; }
        .tg-edm-lfin { z-index: 1; }
        .tg-edm-lfin::after { background: rgba(255,255,255,0.85); }
        .tg-edm-lfin::before { border-top-color: rgba(255,255,255,0.85); }
        .tg-edm-onda:not(.tg-edm-lista) .tg-edm-linea { visibility: hidden; }
        .tg-edm-aj { display: flex; flex-direction: column; gap: 12px; margin-top: 14px; }
        .tg-edm-aj label { display: grid; grid-template-columns: 74px 1fr 82px; align-items: center; gap: 10px; font-size: 14px; }
        .tg-edm-aj label em { font-style: normal; font-size: 13px; opacity: 0.75; text-align: right; }
        .tg-edm-aj input[type=range] { width: 100%; accent-color: var(--edm-ac); margin: 0; }
        .tg-edm-msg { min-height: 18px; margin-top: 10px; font-size: 12.5px; opacity: 0.7; text-align: center; }
      @media (prefers-reduced-motion: reduce) { .tg-edm-b { transition: none; } }
      
      
      `;
      (document.head || document.documentElement).appendChild(st);
    }
    // ---------- estado ----------
    let buf = null, total = 0, picos = null, nB = 0;
    let ini = 0;              // punto de inicio elegido (s), sobre la canción ORIGINAL completa
    let centro = 0;           // tiempo (s) que se ve en el centro de las ondas: solo es la vista, NO mueve el corte
    let durFija = null;       // null = hasta el final de la canción
    let fade = 2;             // s (entrada y salida)
    let nombre = 'Canción';
    let infoOrig = { orig: 'propia' };   // de dónde sale el original (ver obtenerAudioParaEditar)
    let reproPos = null;      // segundos reproducidos desde el inicio del corte (null = nada que mostrar). Se queda al pausar como referencia.
    let o0 = 0, t0r = 0, seguir = true;
    let marcaAbs = null;      // posición (s, sobre la canción completa) donde quedó el marcador al pausar: se conserva mientras mueves el inicio o el final
    let inicioMovido = false; // true si moviste la rayita de inicio: el siguiente play arranca desde el inicio; si no, solo reanuda
    let ctx = null, fuente = null, gan = null, raf = 0, sonando = false, guardando = false, cw = 0, crudo = null;
    const EDM_MAX_DUR = 90;   // duración máxima del corte: 1:30 (evita que la app se caiga con canciones largas)
    const durEf = () => Math.max(1, Math.min(durFija == null ? Infinity : durFija, total - ini, EDM_MAX_DUR));
    const fadeEf = () => Math.min(fade, durEf() / 2);
    const vistaPos = () => reproPos == null ? ini : Math.min(total, ini + reproPos);

    // ---------- DOM ----------
    const svg = (d, extra) => hs('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, hs('path', Object.assign({ d }, extra || {})));
    const bX = h('button', { class: 'tg-edm-ic', type: 'button', 'aria-label': 'Cerrar' }, svg('M6 6l12 12M18 6L6 18'));
    const bOk = h('button', { class: 'tg-edm-ic', type: 'button', 'aria-label': 'Guardar', disabled: true }, svg('M5 12.5l4.5 4.5L19 7.5'));
    const bPlay = h('button', { class: 'tg-edm-ic tg-edm-play', type: 'button', 'aria-label': 'Escuchar', disabled: true });
    const tSub = h('span', null, 'Cargando…');
    const hora = h('span', { class: 'tg-edm-hora' }, '0:00');
    const punto = h('span', { class: 'tg-edm-punto' });
    const fin = h('span', { class: 'tg-edm-fin' });
    const tramo = h('span', { class: 'tg-edm-tramo' });
    const pista = h('div', { class: 'tg-edm-pista' }, tramo, fin, punto, hora);
    const linea = h('span', { class: 'tg-edm-linea', 'aria-label': 'Inicio del corte' });
    const lineaFin = h('span', { class: 'tg-edm-linea tg-edm-lfin', 'aria-label': 'Final del corte' });
    const onda = h('div', { class: 'tg-edm-onda' });
    const rFade = h('input', { type: 'range', min: '0', max: '8', step: '0.5', value: String(fade) });
    const rDur = h('input', { type: 'range', min: '1', max: '60', step: '1', value: '60' });
    const vFade = h('em', null, '');
    const vDur = h('em', null, '');
    const msg = h('div', { class: 'tg-edm-msg' }, '');
    const pool = [];
    for (let k = 0; k < EDM_N; k++) { const b = h('span', { class: 'tg-edm-b' }); b._j = null; b._f = -1; pool.push(b); onda.appendChild(b); }
    const seek = h('span', { class: 'tg-edm-seek', 'aria-label': 'Mover la reproducción' });
    onda.appendChild(lineaFin); onda.appendChild(linea); onda.appendChild(seek);
    const velo = h('div', { id: 'tg-edm' },
      h('div', { class: 'tg-edm-card', role: 'dialog', 'aria-label': 'Editar música de bienvenida' },
        h('div', { class: 'tg-edm-top' }, h('div', { class: 'tg-edm-tit' }, h('b', null, 'Editar música'), tSub), bX, bOk),
        h('div', { class: 'tg-edm-fila' }, bPlay, pista),
        onda,
        h('div', { class: 'tg-edm-aj' },
          h('label', null, 'Fade', rFade, vFade),
          h('label', null, 'Duración', rDur, vDur)),
        msg));
    // paleta de la burbuja: énfasis, texto, fondo de la tarjeta (mismo tono, muy oscuro) y color de relleno (complementario del énfasis)
    try {
      const b = burbuja;
      velo.style.setProperty('--edm-ac', burbujaCSS(b, false));
      velo.style.setProperty('--edm-tx', burbujaTexto(b));
      velo.style.setProperty('--edm-card', 'hsl(' + b.h + ', ' + Math.min(40, b.s * 0.45).toFixed(0) + '%, 8%)');
      velo.style.setProperty('--edm-inv', 'hsl(' + ((b.h + 180) % 360) + ', ' + Math.max(55, Math.min(100, b.s)) + '%, 62%)');
    } catch (e) { /* quedan los colores por defecto */ }
    document.documentElement.appendChild(velo);

    const iconoPlay = () => { bPlay.textContent = ''; bPlay.appendChild(svg(sonando ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M8 5v14l11-7z')); };
    iconoPlay();

    // ---------- dibujo ----------
    function pintarOnda() {
      if (!picos) return;
      const pi = centro / EDM_SEG, base = Math.floor(pi) - (EDM_N >> 1), cx = cw / 2;
      const piIni = ini / EDM_SEG, piFin = (ini + durEf()) / EDM_SEG;
      const xPlay = reproPos == null ? null : cx + ((ini + reproPos) / EDM_SEG - pi) * EDM_STEP;
      for (let j = base; j < base + EDM_N; j++) {
        const el = pool[((j % EDM_N) + EDM_N) % EDM_N];
        const fuera = j < 0 || j >= nB;
        const cortada = j < piIni - 0.5 || j > piFin - 0.5;      // lo que se corta (antes del inicio o después del final): más pequeño y transparente
        const esc = cortada ? 0.45 : 1;
        let op = cortada ? 0.3 : 1;
        if (fuera) op = 0;
        const x = cx + (j - pi) * EDM_STEP - EDM_BAR / 2;
        if (el._j !== j) { el._j = j; el.style.height = (8 + (EDM_ALTO - 8) * (fuera ? 0 : picos[j])) + 'px'; }
        el.style.translate = x + 'px -50%';
        el.style.scale = '1 ' + esc;
        el.style.opacity = String(op);
        // relleno suave: la barrita se va llenando de izquierda a derecha según por dónde va la reproducción
        let fr = 0;
        if (xPlay !== null && !fuera && !cortada) fr = Math.round(Math.max(0, Math.min(1, (xPlay - x) / EDM_BAR)) * 100);
        if (el._f !== fr) { el._f = fr; el.style.setProperty('--f', String(fr)); }
      }
      if (xPlay === null) seek.classList.remove('on');
      else {
        seek.classList.add('on'); seek.style.translate = xPlay + 'px 0';
        const xi = cx + (piIni - pi) * EDM_STEP, xf = cx + (piFin - pi) * EDM_STEP;
        seek.style.pointerEvents = (Math.abs(xPlay - xi) < 14 || Math.abs(xPlay - xf) < 14) ? 'none' : 'auto';   // junto a las rayitas de corte mandan ellas
      }
      linea.style.translate = (cx + (piIni - pi) * EDM_STEP) + 'px 0';
      lineaFin.style.translate = (cx + (piFin - pi) * EDM_STEP) + 'px 0';
    }
    function pintarPista() {
      const vp = vistaPos(), f = total ? Math.min(1, vp / total) : 0, fe = total ? Math.min(1, (ini + durEf()) / total) : 1;
      punto.style.left = (f * 100) + '%'; hora.style.left = Math.max(7, Math.min(93, f * 100)) + '%';
      hora.textContent = fmtTiempo(vp);
      tramo.style.left = ((total ? ini / total : 0) * 100) + '%'; tramo.style.width = (Math.max(0, fe - (total ? ini / total : 0)) * 100) + '%';
      fin.style.left = (fe * 100) + '%';
    }
    function pintarAjustes() {
      const maxD = Math.max(1, Math.min(EDM_MAX_DUR, Math.floor(total - ini))), minD = Math.min(3, maxD);
      rDur.min = String(minD); rDur.max = String(maxD);
      rDur.value = String(durFija == null ? maxD : Math.min(Math.round(durFija), maxD));
      vDur.textContent = (durFija == null && total - ini <= EDM_MAX_DUR + 0.05) ? 'Hasta el final' : fmtTiempo(durEf());
      rFade.max = String(Math.max(0, Math.min(8, Math.floor(durEf() / 2 * 2) / 2)));
      rFade.value = String(Math.min(fade, parseFloat(rFade.max)));
      vFade.textContent = fade > 0 ? fade.toFixed(1).replace('.0', '') + ' s' : 'Sin fade';
    }
    function pintarTodo() { pintarAjustes(); pintarPista(); pintarOnda(); }

    // ---------- vista previa ----------
    // parar(true): se detiene y se borra el relleno. parar(false): se detiene pero el relleno queda como referencia de por dónde iba.
    function parar(borrar) {
      if (raf) cancelAnimationFrame(raf); raf = 0;
      if (fuente) { try { fuente.onended = null; fuente.stop(); } catch (e) { /* ya parado */ } fuente = null; }
      if (gan) { try { gan.disconnect(); } catch (e) { /* nada */ } gan = null; }
      sonando = false;
      if (borrar) { reproPos = null; marcaAbs = null; }
      iconoPlay(); pintarPista(); pintarOnda();
    }
    function pausar() {
      if (sonando && ctx) reproPos = Math.max(0, Math.min(durEf(), o0 + ctx.currentTime - t0r));
      marcaAbs = null;
      parar(false);
    }
    function reproducir(desde, sinCentrar) {
      if (!buf) return;
      parar(false);
      try {
        if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC(); }
        if (ctx.state === 'suspended') ctx.resume();
        const dur = durEf(), f = fadeEf();
        const o = acotar(desde || 0, 0, Math.max(0, dur - 0.1));   // el botón de reproducir SIEMPRE empieza desde el inicio del corte (solo el arrastre de la barrita usa otra posición)
        const t0 = ctx.currentTime + 0.05;
        o0 = o; t0r = t0; reproPos = o; seguir = true; marcaAbs = null; inicioMovido = false;
        if (!sinCentrar && cw && (cw / 2 + (ini / EDM_SEG - centro / EDM_SEG) * EDM_STEP < 8 || cw / 2 + (ini / EDM_SEG - centro / EDM_SEG) * EDM_STEP > cw * 0.6)) centro = ini + o;
        gan = ctx.createGain(); fuente = ctx.createBufferSource(); fuente.buffer = buf;
        fuente.connect(gan); gan.connect(ctx.destination);
        const g = gan.gain, env = (x) => f > 0 ? Math.max(0, Math.min(1, x / f, (dur - x) / f)) : 1;
        g.setValueAtTime(env(o), t0);
        if (f > 0) {
          if (o < f) g.linearRampToValueAtTime(1, t0 + (f - o));
          if (o < dur - f) g.setValueAtTime(1, t0 + (dur - f - o));
          g.linearRampToValueAtTime(0, t0 + (dur - o));
        }
        const mia = fuente;
        mia.onended = () => { if (fuente === mia) { reproPos = dur; parar(false); } };   // al terminar queda todo relleno
        mia.start(t0, ini + o, dur - o);
        sonando = true; iconoPlay();
        const paso = () => {
          if (!sonando) return;
          reproPos = Math.min(dur, Math.max(0, o + ctx.currentTime - t0));
          // la vista solo se desplaza cuando la reproducción llega al 70 % del ancho (así se ve cómo se va rellenando)
          if (seguir && cw) {
            const xp = cw / 2 + ((ini + reproPos) / EDM_SEG - centro / EDM_SEG) * EDM_STEP, lim = cw * 0.7;
            if (xp > lim) centro = Math.min(total, centro + ((xp - lim) / EDM_STEP) * EDM_SEG);
          }
          pintarPista(); pintarOnda(); raf = requestAnimationFrame(paso);
        };
        raf = requestAnimationFrame(paso);
      } catch (e) { sonando = false; iconoPlay(); msg.textContent = 'No se pudo reproducir la vista previa.'; }
    }

    // ---------- gestos ----------
    const acotar = (v, a, b) => Math.max(a, Math.min(b, v));
    function moverInicio(s) {
      // el marcador (donde se pausó) NO se borra: se queda en su sitio y solo desaparece si el inicio lo pasa por encima
      if (sonando) pausar();
      if (marcaAbs == null && reproPos != null) marcaAbs = ini + reproPos;
      ini = acotar(s, 0, Math.max(0, total - 1)); inicioMovido = true;
      parar(false);
      reproPos = (marcaAbs != null && marcaAbs >= ini && marcaAbs <= ini + durEf()) ? marcaAbs - ini : null;
      pintarTodo();
    }
    function moverFin(t) {
      const maxD = Math.max(1, Math.min(total - ini, EDM_MAX_DUR)), minD = Math.min(3, maxD), d = acotar(t - ini, minD, maxD);
      durFija = d >= total - ini - 0.05 ? null : d;
      if (sonando) pausar(); else parar(false);
      if (reproPos != null && reproPos > durEf()) { reproPos = null; marcaAbs = null; }
      pintarTodo();
    }
    // las ondas SOLO desplazan la vista (no tocan el punto de corte)
    onda.addEventListener('pointerdown', (ev) => {
      if (!buf || (ev.target.closest && ev.target.closest('.tg-edm-linea, .tg-edm-seek'))) return;
      seguir = false;
      const x0 = ev.clientX, c0 = centro;
      try { onda.setPointerCapture(ev.pointerId); } catch (e) { /* sin captura */ }
      const mover = (e) => { centro = acotar(c0 - ((e.clientX - x0) / EDM_STEP) * EDM_SEG, 0, total); pintarOnda(); };
      const soltar = () => { onda.removeEventListener('pointermove', mover); onda.removeEventListener('pointerup', soltar); onda.removeEventListener('pointercancel', soltar); };
      onda.addEventListener('pointermove', mover); onda.addEventListener('pointerup', soltar); onda.addEventListener('pointercancel', soltar);
    });
    // las marcas (inicio de color, final blanca) solo se mueven si las agarras
    function engarzarMarca(el, leer, poner) {
      el.addEventListener('pointerdown', (ev) => {
        if (!buf) return;
        ev.preventDefault(); ev.stopPropagation();
        const x0 = ev.clientX, t0 = leer();
        try { el.setPointerCapture(ev.pointerId); } catch (e) { /* sin captura */ }
        const mover = (e) => poner(t0 + ((e.clientX - x0) / EDM_STEP) * EDM_SEG);
        const soltar = () => { el.removeEventListener('pointermove', mover); el.removeEventListener('pointerup', soltar); el.removeEventListener('pointercancel', soltar); };
        el.addEventListener('pointermove', mover); el.addEventListener('pointerup', soltar); el.addEventListener('pointercancel', soltar);
      });
    }
    // arrastrar la última barrita rellenada (div invisible): adelanta y retrocede la canción como en un reproductor
    seek.addEventListener('pointerdown', (ev) => {
      if (!buf || reproPos == null) return;
      ev.preventDefault(); ev.stopPropagation();
      const estaba = sonando; if (sonando) pausar();
      const x0 = ev.clientX, p0 = reproPos || 0; seguir = false;
      try { seek.setPointerCapture(ev.pointerId); } catch (e) { /* sin captura */ }
      const mover = (e) => { reproPos = acotar(p0 + ((e.clientX - x0) / EDM_STEP) * EDM_SEG, 0, durEf()); marcaAbs = null; pintarPista(); pintarOnda(); };
      const soltar = () => {
        seek.removeEventListener('pointermove', mover); seek.removeEventListener('pointerup', soltar); seek.removeEventListener('pointercancel', soltar);
        if (estaba) reproducir(reproPos, true);
      };
      seek.addEventListener('pointermove', mover); seek.addEventListener('pointerup', soltar); seek.addEventListener('pointercancel', soltar);
    });
    engarzarMarca(linea, () => ini, moverInicio);
    engarzarMarca(lineaFin, () => ini + durEf(), moverFin);
    pista.addEventListener('pointerdown', (ev) => {
      if (!buf) return;
      try { pista.setPointerCapture(ev.pointerId); } catch (e) { /* sin captura */ }
      const poner = (e) => { const r = pista.getBoundingClientRect(); moverInicio(((e.clientX - r.left) / r.width) * total); centro = ini; seguir = false; pintarOnda(); };
      poner(ev);
      const soltar = () => { pista.removeEventListener('pointermove', poner); pista.removeEventListener('pointerup', soltar); pista.removeEventListener('pointercancel', soltar); };
      pista.addEventListener('pointermove', poner); pista.addEventListener('pointerup', soltar); pista.addEventListener('pointercancel', soltar);
    });
    rFade.addEventListener('input', () => { fade = parseFloat(rFade.value) || 0; parar(true); pintarAjustes(); });
    rDur.addEventListener('input', () => {
      const v = parseInt(rDur.value, 10), maxD = parseInt(rDur.max, 10);
      durFija = (v >= maxD && total - ini <= EDM_MAX_DUR + 0.05) ? null : v; parar(true); pintarAjustes(); pintarPista(); pintarOnda();
    });
    bPlay.addEventListener('click', () => {
      if (sonando) { pausar(); return; }
      // si moviste la rayita de inicio (o ya terminó o no hay marcador): desde el inicio; si no, solo reanuda donde se pausó
      if (inicioMovido || reproPos == null || reproPos >= durEf() - 0.1) reproducir(0); else reproducir(reproPos);
    });

    // ---------- cerrar / guardar ----------
    function cerrar() {
      parar(true); document.removeEventListener('keydown', alTeclear, true);
      try { if (ctx) ctx.close(); } catch (e) { /* nada */ }
      velo.remove();
    }
    function alTeclear(e) { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } }
    document.addEventListener('keydown', alTeclear, true);
    bX.addEventListener('click', cerrar);
    velo.addEventListener('pointerdown', (e) => { if (e.target === velo) cerrar(); });
    bOk.addEventListener('click', () => {
      if (!buf || guardando) return;
      guardando = true; parar(true); bOk.disabled = true; bPlay.disabled = true; msg.textContent = 'Guardando tu copia editada…';
      // el corte SIEMPRE sale del original completo. Sin fade y con MP3 de origen: se corta el MP3 tal cual (calidad idéntica). Con fade: WAV a calidad original.
      let mp3 = null; try { if (fadeEf() === 0 && crudo) mp3 = cortarMp3(crudo, ini, durEf()); } catch (e) { mp3 = null; }
      (mp3 ? Promise.resolve({ ab: mp3, ext: 'mp3', tipo: 'audio/mpeg' }) : renderizarRecorte(buf, ini, durEf(), fadeEf()).then((ab) => ({ ab, ext: 'wav', tipo: 'audio/wav' })))
        .then((res) => new Promise((ok, fallo) => {
          const r = new FileReader();
          r.onload = () => ok({ url: r.result, ext: res.ext }); r.onerror = () => fallo(r.error);
          r.readAsDataURL(new Blob([res.ab], { type: res.tipo }));
        })).then((res) => {
          const url = res.url;
          const base = nombre.replace(/\.[^.]+$/, '').replace(/ \(editada\)$/, '');
          const nuevo = base + ' (editada).' + res.ext;
          const ed = { ini, dur: durFija, fade, orig: infoOrig.orig };
          const datos = { geminiAudioBienvenida: url, geminiAudioBienvenidaNombre: nuevo, geminiAudioBienvenidaEdicion: JSON.stringify(ed) };
          // la canción propia original se guarda aparte la primera vez que se edita; la de la extensión se vuelve a leer del archivo
          if (infoOrig.orig === 'propia' && infoOrig.origUrl) { datos.geminiAudioBienvenidaOriginal = infoOrig.origUrl; datos.geminiAudioBienvenidaOriginalNombre = nombre.replace(/ \(editada\)(?=\.[^.]+$)/, ''); }   // SIEMPRE se guarda el original completo junto a la copia editada
          musicaCache = url;
          musicaOrig = { url: infoOrig.orig === 'propia' ? (infoOrig.origUrl || '') : '', nombre, edicion: ed };
          try { PREFS_INICIALES.geminiAudioBienvenidaNombre = nuevo; } catch (e) { /* solo lectura */ }
          prefsGuardar(datos);
          recargarAudioFlutter();
          if (alGuardar) alGuardar(nuevo);
          cerrar();
        }).catch((e) => {
          console.warn('[tg] no se pudo guardar la música editada:', e);
          guardando = false; bOk.disabled = false; bPlay.disabled = false;
          msg.textContent = 'No se pudo guardar la canción editada (puede que el dispositivo se quede sin espacio).';
        });
    });

    // ---------- carga (siempre el ORIGINAL completo) ----------
    obtenerAudioParaEditar((ab, nom, edi, info) => {
      if (!document.getElementById('tg-edm')) return;
      if (!ab) { tSub.textContent = 'Sin canción'; msg.textContent = 'Primero elige una canción con «Elegir» para poder editarla.'; return; }
      nombre = nom || nombre; infoOrig = info || infoOrig; crudo = ab.slice(0); // copia: decodeAudioData consume el original
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!ctx) ctx = new AC();
      const alDecodificar = (b) => {
        if (!document.getElementById('tg-edm')) return;
        buf = b; total = b.duration; nB = Math.ceil(total / EDM_SEG); picos = new Float32Array(nB);
        const d = b.getChannelData(0), sr = b.sampleRate, por = Math.max(1, Math.floor(sr * EDM_SEG));
        let mx = 0.0001;
        for (let i = 0; i < nB; i++) {
          let m = 0; const a = i * por, z = Math.min(d.length, a + por), salto = Math.max(1, Math.floor(por / 200));
          for (let s = a; s < z; s += salto) { const v = Math.abs(d[s]); if (v > m) m = v; }
          picos[i] = m; if (m > mx) mx = m;
        }
        for (let i = 0; i < nB; i++) picos[i] = Math.sqrt(picos[i] / mx);
        // se restauran los ajustes de la última edición (sobre la canción completa)
        if (edi) {
          if (typeof edi.ini === 'number' && isFinite(edi.ini)) ini = acotar(edi.ini, 0, Math.max(0, total - 1));
          durFija = (typeof edi.dur === 'number' && edi.dur > 0) ? edi.dur : null;
          if (typeof edi.fade === 'number' && edi.fade >= 0) fade = edi.fade;
        }
        centro = ini;
        tSub.textContent = nombre; cw = onda.clientWidth || 380;
        onda.classList.add('tg-edm-lista');
        bOk.disabled = false; bPlay.disabled = false; msg.textContent = 'Arrastra la rayita de color (inicio) y la blanca (final). Las ondas solo mueven la vista.';
        pintarTodo();
      };
      const fallo = () => { tSub.textContent = 'No se pudo leer'; msg.textContent = 'No se pudo decodificar esta canción.'; };
      try { const p = ctx.decodeAudioData(ab, alDecodificar, fallo); if (p && p.catch) p.catch(() => { }); } catch (e) { fallo(); }
    });
    window.addEventListener('resize', function alCambiar() {
      if (!document.getElementById('tg-edm')) { window.removeEventListener('resize', alCambiar); return; }
      cw = onda.clientWidth || cw; pintarOnda();
    });
  }
  function crearFilaMusica() {
    if (!document.getElementById('tg-mus-style')) {
      const e = document.createElement('style'); e.id = 'tg-mus-style';
      e.textContent = `
        .tg-mus { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 12px; }
        .tg-mus-txt { display: flex; flex-direction: column; min-width: 0; flex: 1 1 auto; text-align: left; }
        .tg-mus-tit { font-size: 14px; font-weight: 500; }
        .tg-mus-sub { font-size: 12px; opacity: 0.7; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .tg-mus-bt { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 6px; flex: none; }
        .tg-mus-b { font: inherit; font-size: 13px; color: inherit; background: rgba(127,127,127,0.18); border: 1px solid rgba(127,127,127,0.35); border-radius: 999px; padding: 7px 14px; cursor: pointer; }
        .tg-mus-b[hidden] { display: none; }`;
      (document.head || document.documentElement).appendChild(e);
    }
    const sub = h('span', { class: 'tg-mus-sub' }, 'Predeterminada');
    const bElegir = h('button', { class: 'tg-mus-b', type: 'button' }, 'Elegir');
    const bQuitar = h('button', { class: 'tg-mus-b', type: 'button', hidden: true }, 'Quitar');
    const bEditar = h('button', { class: 'tg-mus-b', type: 'button' }, 'Editar');
    const pintar = (n) => { sub.textContent = n || 'Predeterminada'; bQuitar.hidden = !n; bElegir.textContent = n ? 'Cambiar' : 'Elegir'; };
    prefsLeer(['geminiAudioBienvenidaNombre'], (r) => pintar(typeof r.geminiAudioBienvenidaNombre === 'string' ? r.geminiAudioBienvenidaNombre : ''));
    bElegir.addEventListener('click', () => elegirMusicaBienvenida((n) => { pintar(n); abrirEditorMusica(pintar); })); // al elegir una canción nueva se abre el editor
    bEditar.addEventListener('click', () => abrirEditorMusica(pintar));
    bQuitar.addEventListener('click', () => { quitarMusicaBienvenida(); pintar(''); });
    return h('div', { class: 'tg-mus' },
      h('span', { class: 'tg-mus-txt' }, h('span', { class: 'tg-mus-tit' }, 'Música de bienvenida'), sub),
      h('span', { class: 'tg-mus-bt' }, bEditar, bElegir, bQuitar));
  }
