// Parte de Gemini Vibes — módulo agrupado por funcionalidad a partir del content.js original.
// El guard `if (location.hostname !== 'gemini.google.com') return;` del original se omite aquí
// (no es válido `return` a nivel top de script); el manifest.json ya restringe la inyección a
// https://gemini.google.com/* con "matches", así que el efecto es idéntico.
// Todos los módulos de esta extensión se ejecutan en el MISMO mundo aislado y en el orden exacto
// del manifest, así que las `const`/`let`/`function` de nivel superior de un módulo anterior son
// visibles aquí, y las de este módulo lo serán para los que carguen después.

// ============================================================================================
// MÚSICA: CACHÉ, REPRODUCTOR Y LETRAS — tgMedios, detector de letras, reproducir lo que menciona Gemini
// ============================================================================================

// VISOR DE TXT: hoja con formato fijo (80% de ancho; 95% en vista angosta) y botones de zoom propios que amplían la hoja entera.
  (function () {
    const CLAVE = 'tg-txt-zoom';
    const MIN = 0.5, MAX = 3, BASE = 1, PASO = 0.25;
    const ANGOSTA = '(max-width: 700px), (orientation: portrait) and (max-width: 959.98px)';
    const acotar = (n) => Math.min(MAX, Math.max(MIN, n));
    let nivel = BASE;
    try { const g = parseFloat(localStorage.getItem(CLAVE)); if (g) nivel = acotar(g); } catch (e) { /* sin almacenamiento */ }

    const HOJA = 'html immersive-panel .drive-viewer .drive-viewer-text-content:not(#_):not(#__)';
    const css = document.createElement('style');
    css.textContent = `
    ${HOJA} { width: var(--tg-txt-px, 80%) !important; max-width: none !important; min-width: 0 !important; box-sizing: border-box !important; margin: calc(135px / var(--tg-txt-z, 1)) auto !important; height: auto !important; text-align: left !important; font-size: 14px !important; left: auto !important; right: auto !important; transform: none !important; zoom: var(--tg-txt-z, 1) !important; flex: none !important; }
    html immersive-panel .drive-viewer [data-tg-txt-caja]:not(#_):not(#__) { display: block !important; overflow: auto !important; touch-action: pan-x pan-y; }
    ${HOJA} .drive-viewer-text-page { font-family: Arial, Helvetica, sans-serif !important; width: 100% !important; max-width: 100% !important; min-width: 0 !important; box-sizing: border-box !important; margin: 0 !important; font-size: 14px !important; white-space: pre-wrap !important; overflow-wrap: anywhere !important; word-break: normal !important; }
    @media (max-width: 700px), (orientation: portrait) and (max-width: 959.98px) {
      ${HOJA} { width: var(--tg-txt-px, 95%) !important; margin-bottom: calc(96px / var(--tg-txt-z, 1)) !important; }
      ${HOJA} .drive-viewer-text-page { padding: 18px 14px !important; }
    }
    /* una sola hoja blanca (Flutter le metía una caja translúcida con relleno detrás de la hoja): el papel es el contenedor y el texto va sin fondo propio */
    ${HOJA} { padding: 0 !important; background: #fff !important; background-color: #fff !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; border: 0 !important; border-radius: 0 !important; box-shadow: 0 8px 22px rgba(0,0,0,.32), 0 2px 8px rgba(0,0,0,.18) !important; outline: 0 !important; }
    ${HOJA} .drive-viewer-text-page { background: transparent !important; background-color: transparent !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; box-shadow: none !important; border: 0 !important; color: #111 !important; padding: 40px 42px !important; }
    @media (max-width: 700px), (orientation: portrait) and (max-width: 959.98px) {
      ${HOJA} .drive-viewer-text-page { padding: 40px 28px !important; }
    }
    html immersive-panel .drive-viewer[data-tg-txt] .drive-viewer-zoom-controls-v3 > [role="button"]:not(#_) { pointer-events: auto !important; opacity: 1 !important; cursor: pointer !important; }
    html immersive-panel .drive-viewer[data-tg-txt] .drive-viewer-zoom-controls-v3 > [role="button"][data-tg-tope]:not(#_) { opacity: .35 !important; cursor: default !important; }
    `;
    (document.head || document.documentElement).appendChild(css);

    // el ancho va en px (la proporción del visor) para que el zoom amplíe hoja, letra y saltos de línea por igual
    function medir(h) {
      const caja = h.parentElement; if (!caja || !caja.clientWidth) return;
      if (!caja.hasAttribute('data-tg-txt-caja')) caja.setAttribute('data-tg-txt-caja', '');
      const px = Math.round(caja.clientWidth * (window.matchMedia(ANGOSTA).matches ? 0.95 : 0.8)) + 'px';
      if (h.style.getPropertyValue('--tg-txt-px') !== px) h.style.setProperty('--tg-txt-px', px);
      if (h.style.getPropertyValue('--tg-txt-z') !== String(nivel)) h.style.setProperty('--tg-txt-z', String(nivel));
    }
    const esTxt = (v) => Array.from(v.querySelectorAll('.drive-viewer-text-content')).some((e) => e.getBoundingClientRect().width > 0);
    function marcar() {
      document.querySelectorAll('immersive-panel .drive-viewer').forEach((v) => {
        const si = esTxt(v);
        if (v.hasAttribute('data-tg-txt') !== si) v.toggleAttribute('data-tg-txt', si);
        if (!si) return;
        v.querySelectorAll('.drive-viewer-text-content').forEach(medir);
        v.querySelectorAll('.drive-viewer-zoom-controls-v3 > [role="button"]').forEach((b) => {
          const tope = b.matches('.drive-viewer-zoom-in-button') ? nivel >= MAX : b.matches('.drive-viewer-zoom-out-button') ? nivel <= MIN : nivel === BASE;
          if (b.hasAttribute('data-tg-tope') !== tope) b.toggleAttribute('data-tg-tope', tope);
        });
      });
    }
    const hojaDe = (v) => Array.from(v.querySelectorAll('.drive-viewer-text-content')).find((e) => e.getBoundingClientRect().width > 0);
    function guardar() { try { localStorage.setItem(CLAVE, String(nivel)); } catch (e) { /* sin almacenamiento */ } }
    function scrollerY(h) {
      for (let p = h.parentElement; p && p !== document.body; p = p.parentElement) {
        if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return p;
      }
      return document.scrollingElement;
    }
    // punto de la hoja (en fracción) que está bajo la posición x,y de la pantalla
    function ancla(h, x, y) {
      const r = h.getBoundingClientRect();
      return { h: h, fx: (x - r.left) / (r.width || 1), fy: (y - r.top) / (r.height || 1) };
    }
    // aplica el nivel y desplaza para que el punto anclado quede en x,y
    function poner(n, a, x, y) {
      nivel = acotar(n);
      marcar();
      if (!a || !a.h.isConnected) return;
      const r = a.h.getBoundingClientRect(), cx = a.h.parentElement, cy = scrollerY(a.h);
      if (cx) cx.scrollLeft += r.left + a.fx * r.width - x;
      if (cy) cy.scrollTop += r.top + a.fy * r.height - y;
    }
    let anim = 0, meta = null;
    function cambiar(destino, v) {
      cancelAnimationFrame(anim);
      destino = meta = acotar(destino);
      const h = v && hojaDe(v); let a = null, x = 0, y = 0;
      if (h) {
        const c = h.parentElement.getBoundingClientRect();
        x = c.left + c.width / 2; y = (Math.max(c.top, 0) + Math.min(c.bottom, window.innerHeight)) / 2;
        a = ancla(h, x, y);
      }
      const desde = nivel, ini = performance.now();
      const paso = () => {
        const t = Math.min(1, (performance.now() - ini) / 320), k = 1 - Math.pow(1 - t, 3);
        poner(desde + (destino - desde) * k, a, x, y);
        if (t < 1) anim = requestAnimationFrame(paso); else { meta = null; guardar(); }
      };
      anim = requestAnimationFrame(paso);
    }
    // DOS DEDOS sobre la hoja: pellizco
    let pz = null;
    const distancia = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const centro = (t) => ({ x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 });
    function visorTxt(e) {
      const v = e.target instanceof Element && e.target.closest('immersive-panel .drive-viewer');
      return v && esTxt(v) ? v : null;
    }
    const frenar = (e) => { if (e.cancelable) e.preventDefault(); e.stopImmediatePropagation(); };
    window.addEventListener('touchstart', (e) => {
      const v = e.touches.length === 2 && visorTxt(e); if (!v) return;
      cancelAnimationFrame(anim); meta = null;
      const c = centro(e.touches);
      pz = { d: distancia(e.touches) || 1, n: nivel, a: ancla(hojaDe(v), c.x, c.y) };
      frenar(e);
    }, { capture: true, passive: false });
    window.addEventListener('touchmove', (e) => {
      if (!pz || e.touches.length < 2) return;
      frenar(e);
      const c = centro(e.touches);
      poner(pz.n * distancia(e.touches) / pz.d, pz.a, c.x, c.y);
    }, { capture: true, passive: false });
    const soltar = (e) => { if (pz && e.touches.length < 2) { pz = null; guardar(); } };
    window.addEventListener('touchend', soltar, true);
    window.addEventListener('touchcancel', soltar, true);
    // pellizco en panel táctil de PC (llega como Ctrl + rueda)
    let tGuardar = 0;
    window.addEventListener('wheel', (e) => {
      const v = e.ctrlKey && visorTxt(e); if (!v) return;
      frenar(e);
      cancelAnimationFrame(anim); meta = null;
      const d = Math.max(-50, Math.min(50, e.deltaY));
      poner(nivel * Math.exp(-d * 0.004), ancla(hojaDe(v), e.clientX, e.clientY), e.clientX, e.clientY);
      clearTimeout(tGuardar); tGuardar = setTimeout(guardar, 300);
    }, { capture: true, passive: false });
    // se interceptan antes que Drive, para que no agrande la letra
    function interceptar(e) {
      const b = e.target instanceof Element && e.target.closest('immersive-panel .drive-viewer-zoom-controls-v3 > [role="button"]');
      if (!b) return;
      const v = b.closest('.drive-viewer');
      if (!v || !esTxt(v)) return;
      const tecla = e.type.indexOf('key') === 0;
      if (tecla && e.key !== 'Enter' && e.key !== ' ') return;
      e.stopImmediatePropagation();
      if (tecla) e.preventDefault();
      if (e.type !== 'click' && e.type !== 'keydown') return;
      if (b.matches('.drive-viewer-zoom-in-button')) cambiar((meta || nivel) + PASO, v);
      else if (b.matches('.drive-viewer-zoom-out-button')) cambiar((meta || nivel) - PASO, v);
      else cambiar(BASE, v);
    }
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'keydown', 'keyup'].forEach((t) => window.addEventListener(t, interceptar, { capture: true, passive: false }));
    window.addEventListener('resize', marcar);
    setInterval(() => { if (!document.hidden) marcar(); }, 300);
  })();
  // ============================================================================================
  // REPRODUCTOR DE AUDIO Y VIDEO EN EL VISOR (Drive no tiene vista previa para estos archivos)
  // - Al subir un audio o video a Gemini (selector de archivos, arrastrar o pegar) se guarda una copia en IndexedDB con su nombre.
  // - Al abrirlo en el immersive panel se busca por nombre y se pone un reproductor propio en el lugar de «Sin vista previa disponible».
  // - Si no está guardado, sale un aviso. Sin límite propio (el tope lo pone el navegador).
  // ============================================================================================
  (function tgMedios() {
    const EXT_A = /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|wma|aiff?|amr|mid|midi)$/i;
    const EXT_V = /\.(mp4|m4v|webm|mov|mkv|avi|3gp|ogv|wmv|mpe?g)$/i;
    const tipoDe = (nombre, mime) => {
      mime = mime || '';
      if (/^video\//.test(mime) || EXT_V.test(nombre)) return 'video';
      if (/^audio\//.test(mime) || EXT_A.test(nombre)) return 'audio';
      return '';
    };

    // ---- almacén (IndexedDB) ----
    let dbP = null;
    function db() {
      if (!dbP) dbP = new Promise((ok, mal) => {
        const r = indexedDB.open('tg-medios', 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('archivos'); };
        r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error);
      });
      return dbP;
    }
    async function guardar(f) {
      try { const d = await db(); d.transaction('archivos', 'readwrite').objectStore('archivos').put({ blob: f, tipo: f.type || '', fecha: Date.now() }, f.name); }
      catch (e) { console.warn('[Gemini Vibes] no se pudo guardar el archivo', f.name, e); }
    }
    async function leer(nombre) {
      try {
        const d = await db();
        return await new Promise((ok) => { const r = d.transaction('archivos').objectStore('archivos').get(nombre); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); });
      } catch (e) { return null; }
    }
    // ---- PORTADA: 1) la que trae el mp3 (etiqueta ID3)  2) si no trae, se busca en iTunes por palabras parecidas al nombre ----
    async function actualizar(nombre, cambios) {
      try {
        const d = await db(), st = d.transaction('archivos', 'readwrite').objectStore('archivos');
        const r = st.get(nombre);
        r.onsuccess = () => { if (r.result) st.put(Object.assign(r.result, cambios), nombre); };
      } catch (e) { /* sin almacén */ }
    }
    // varios artistas en la etiqueta (separados por «/», «;» o caracteres nulos) se muestran siempre como «Artista 1, Artista 2»
    const fmtArtista = (a) => {
      const t = String(a || '').replace(/\u0000+/g, ';').trim();
      if (!t || /^ac\/dc$/i.test(t)) return t;
      return t.split(/\s*[\/;]\s*/).map((x) => x.trim()).filter(Boolean).join(', ');
    };
    const metaCache = new Map(); // nombre -> { titulo, artista } leídos de la etiqueta ID3
    async function leerID3(blob) {
      const out = {};
      try {
        const cab = new Uint8Array(await blob.slice(0, 10).arrayBuffer());
        if (cab[0] !== 0x49 || cab[1] !== 0x44 || cab[2] !== 0x33) return out; // "ID3"
        const ver = cab[3], tam = ((cab[6] & 0x7f) << 21) | ((cab[7] & 0x7f) << 14) | ((cab[8] & 0x7f) << 7) | (cab[9] & 0x7f);
        const b = new Uint8Array(await blob.slice(10, 10 + tam).arrayBuffer());
        const texto = (arr, enc) => {
          try {
            if (enc === 0) return new TextDecoder('latin1').decode(arr);
            if (enc === 1) return new TextDecoder('utf-16').decode(arr);
            if (enc === 2) return new TextDecoder('utf-16be').decode(arr);
            return new TextDecoder('utf-8').decode(arr);
          } catch (e) { return ''; }
        };
        const limpiarT = (s) => s.replace(/\u0000/g, '').trim();
        const fin = (arr, i, enc) => { // fin de una cadena terminada en cero (doble cero en UTF-16)
          if (enc === 1 || enc === 2) { while (i + 1 < arr.length && !(arr[i] === 0 && arr[i + 1] === 0)) i += 2; return i; }
          while (i < arr.length && arr[i] !== 0) i++; return i;
        };
        let i = 0;
        const largoId = ver === 2 ? 3 : 4, largoCab = ver === 2 ? 6 : 10;
        while (i + largoCab <= b.length) {
          const id = String.fromCharCode.apply(null, b.subarray(i, i + largoId));
          if (!/^[A-Z0-9]+$/.test(id)) break;
          let n;
          if (ver === 2) n = (b[i + 3] << 16) | (b[i + 4] << 8) | b[i + 5];
          else if (ver === 4) n = ((b[i + 4] & 0x7f) << 21) | ((b[i + 5] & 0x7f) << 14) | ((b[i + 6] & 0x7f) << 7) | (b[i + 7] & 0x7f);
          else n = ((b[i + 4] << 24) >>> 0) + (b[i + 5] << 16) + (b[i + 6] << 8) + b[i + 7];
          const f = b.subarray(i + largoCab, i + largoCab + n);
          if (n <= 0 || i + largoCab + n > b.length) break;
          if (id === 'TIT2' || id === 'TT2') out.titulo = limpiarT(texto(f.subarray(1), f[0]));
          else if (id === 'TPE1' || id === 'TP1') out.artista = fmtArtista(limpiarT(texto(f.subarray(1), f[0])));
          else if ((id === 'APIC' || id === 'PIC') && !out.img) {
            const enc = f[0]; let j, mime;
            if (id === 'PIC') { mime = 'image/' + String.fromCharCode(f[1], f[2], f[3]).toLowerCase().replace('jpg', 'jpeg'); j = 4; }
            else { const m = fin(f, 1, 0); mime = texto(f.subarray(1, m), 0) || 'image/jpeg'; j = m + 1; }
            j++; // tipo de imagen
            j = fin(f, j, enc) + ((enc === 1 || enc === 2) ? 2 : 1); // descripción
            if (j < f.length) out.img = new Blob([f.subarray(j)], { type: /image\//.test(mime) ? mime : 'image/jpeg' });
          }
          i += largoCab + n;
        }
      } catch (e) { /* etiqueta rota: se sigue sin ella */ }
      return out;
    }
    const normal = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ]+/g, ' ').trim();
    const palabras = (s) => normal(s).split(' ').filter((w) => w.length > 1);
    // qué tanto se parecen dos textos por sus palabras (0 a 1); una palabra cuenta si es igual o una empieza con la otra
    function parecido(a, b) {
      const A = palabras(a), B = palabras(b);
      if (!A.length || !B.length) return 0;
      const igual = (x, y) => x === y || (x.length > 3 && y.length > 3 && (x.startsWith(y) || y.startsWith(x)));
      const enB = A.filter((x) => B.some((y) => igual(x, y))).length, enA = B.filter((y) => A.some((x) => igual(x, y))).length;
      return (enB / A.length + enA / B.length) / 2;
    }
    // precisión: qué parte del nombre de la canción tiene que estar en el nombre del archivo (se cambia con la barra de «Corregir portada»)
    const PREC_LS = 'tg-portada-precision';
    const prec = () => { try { const v = parseFloat(localStorage.getItem(PREC_LS)); return isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.7; } catch (e) { return 0.7; } };
    // las imágenes de iTunes se traen con fetch y se muestran como blob: Gemini no deja cargar <img> de otros dominios
    const imgCache = new Map();
    function imagenLocal(u) {
      if (!u) return Promise.resolve('');
      if (!imgCache.has(u)) imgCache.set(u, fetch(u).then((r) => (r.ok ? r.blob() : null)).then((b) => (b ? URL.createObjectURL(b) : '')).catch(() => ''));
      return imgCache.get(u);
    }
    async function buscarPortada(nombre) {
      const base = nombre.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ');
      // primero con TODO el nombre; si iTunes no da nada, se va soltando lo que suele sobrar (paréntesis, corchetes, palabras sueltas del final)
      const intentos = [base, base.replace(/[\(\[][^\)\]]*[\)\]]/g, ' '), base.replace(/[\(\[][^\)\]]*[\)\]]/g, ' ').replace(/\b(official|video|audio|lyrics?|letra|hd|4k|remaster(ed)?|en vivo|live)\b/gi, ' ')]
        .map((t) => t.replace(/[-–—|·]+/g, ' ').replace(/\s+/g, ' ').trim()).filter((t, k, a) => t && a.indexOf(t) === k);
      // se acepta solo si el NOMBRE DE LA CANCIÓN está en el nombre del archivo (no basta con que coincida el artista)
      const RUIDO = /\b(official|oficial|video|videoclip|audio|lyrics?|letra|visualizer|hd|4k|remaster(ed)?|en vivo|live|spotisaver|mp3)\b/gi;
      const enArchivo = palabras(base.replace(RUIDO, ' '));
      const VACIAS = new Set(['los', 'las', 'el', 'la', 'de', 'del', 'the', 'feat', 'ft', 'and', 'y']);
      const cubre = (txt) => { // fracción de las palabras de txt que aparecen en el nombre del archivo
        const w = palabras(String(txt || '').replace(/[\(\[][^\)\]]*[\)\]]/g, ' ')).filter((x) => !VACIAS.has(x));
        if (!w.length) return 0;
        const igual = (x, y) => x === y || (x.length > 3 && y.length > 3 && (x.startsWith(y) || y.startsWith(x)));
        return w.filter((x) => enArchivo.some((y) => igual(x, y))).length / w.length;
      };
      const vistos = new Map(); // portada -> candidato con su nota
      const limpioBase = base.replace(RUIDO, ' ');
      let estricto = 0;
      for (const t of intentos) {
        try {
          const r = await fetch('https://itunes.apple.com/search?entity=song&limit=50&term=' + encodeURIComponent(t));
          if (!r.ok) continue;
          const j = await r.json();
          (j.results || []).forEach((x) => {
            const portada = (x.artworkUrl100 || '').replace(/\/\d+x\d+bb\./, '/600x600bb.');
            if (!portada) return;
            const ct = cubre(x.trackName), ca = cubre(x.artistName);
            const ok = ct >= prec() && ca >= 0.5; // la canción está en el nombre (según la precisión) y el artista al menos a medias
            const p = (ok ? 1 : 0) + ct * 0.6 + ca * 0.3 + parecido(limpioBase, x.artistName + ' ' + x.trackName) * 0.1;
            if (ok) estricto++;
            const ya = vistos.get(portada);
            if (!ya || ya.nota < p) vistos.set(portada, { portada: portada, titulo: x.trackName, artista: x.artistName, nota: p, ok: ok, ct: ct });
          });
          if (estricto) break;
        } catch (e) { return null; } // sin conexión o bloqueado: queda el disco
      }
      const lista = Array.from(vistos.values()).sort((x, y) => y.nota - x.nota);
      if (!lista.length) return null;
      // la mejor: la que cumple; si ninguna cumple, la que más se parece (puede fallar: por eso sale el aviso y «Corregir portada»)
      const mejor = lista[0].ok || parecido(limpioBase, lista[0].artista + ' ' + lista[0].titulo) >= 0.45 ? lista[0] : null;
      return { portada: mejor ? mejor.portada : '', titulo: mejor ? mejor.titulo : '', artista: mejor ? mejor.artista : '',
        candidatos: lista.slice(0, 24).map((c) => ({ portada: c.portada, titulo: c.titulo, artista: c.artista, ct: c.ct })) };
    }
    // pone la portada, el título y el artista en el reproductor de audio
    // fondo tipo Apple Music en TODO el immersive panel: capa detrás del visor con la portada desenfocada y saturada
    const quitarFondos = (menos) => document.querySelectorAll('.tg-media-fondo').forEach((f) => { if (f !== menos && !f.classList.contains('tg-media-fondo-fuera')) { f.classList.add('tg-media-fondo-fuera'); setTimeout(() => f.remove(), 500); } });
    function fondoPanel(caja, loc) {
      const visor = caja.closest('.drive-viewer');
      let f = loc && visor ? visor.querySelector(':scope > .tg-media-fondo:not(.tg-media-fondo-fuera)') : null;
      quitarFondos(f);
      if (!loc || !visor) return;
      if (!f) { f = el('div', 'tg-media-fondo'); visor.insertBefore(f, visor.firstChild); }
      f.style.setProperty('--tg-amb', 'url("' + loc + '")');
    }
    async function ponerPortada(reg, nombre, disco, tit, art, vivo, caja) {
      // título/artista: los del mp3 (id3*) mandan; los de internet (web*) solo si no hay
      let titulo = reg.id3Titulo || '', artista = reg.id3Artista || '', src = '', url = '', web = false;
      if (reg.revisadoId3 !== 2 || reg.id3Img) {
        const t = await leerID3(reg.blob);
        if (reg.revisadoId3 !== 2) {
          titulo = t.titulo || ''; artista = t.artista || '';
          actualizar(nombre, { revisadoId3: 2, id3Img: !!t.img, id3Titulo: titulo, id3Artista: artista });
        }
        if (t.img) { url = URL.createObjectURL(t.img); src = url; }
      }
      const nombreTit = tit.textContent;
      const pintarTexto = (ti, ar) => { ar = fmtArtista(ar); tit.textContent = ti || nombreTit; art.textContent = ar || ''; art.style.display = ar ? '' : 'none'; };
      const pintarImg = (u) => {
        if (!u) { caja.classList.remove('tg-media-amb'); fondoPanel(caja, ''); disco.classList.remove('tg-media-con-portada'); disco.replaceChildren(icono(I.nota)); return; }
        (u.startsWith('blob:') ? Promise.resolve(u) : imagenLocal(u)).then((loc) => {
          if (!loc || !vivo()) return;
          const img = new Image(); img.alt = ''; img.decoding = 'async';
          img.onload = () => { if (vivo()) { disco.classList.add('tg-media-con-portada'); disco.replaceChildren(img); caja.classList.add('tg-media-amb'); } }; // ambiente tipo Apple Music con la misma portada
          img.src = loc;
        });
      };
      let datos = reg.buscadoV === 4 ? reg : null; // búsqueda guardada (versión con candidatos)
      if (!src && !datos) {
        const w = await buscarPortada(nombre);
        datos = { buscadoV: 4, portada: w ? w.portada : '', webTitulo: w ? w.titulo : '', webArtista: w ? w.artista : '', candidatos: w ? w.candidatos : [] };
        actualizar(nombre, datos);
        Object.assign(reg, datos);
      }
      if (!vivo()) { if (url) URL.revokeObjectURL(url); return ''; }
      if (src) { pintarTexto(titulo, artista); pintarImg(src); return url; } // la del mp3: sin aviso
      if (datos.portada) { web = true; src = datos.portada; }
      pintarTexto(titulo || datos.webTitulo, artista || datos.webArtista);
      pintarImg(src);
      if (!(datos.candidatos || []).length) return url;
      // aviso (cada vez que la portada viene de internet) + botón para corregirla
      const pie = el('div', 'tg-media-pie');
      const corregir = el('button', 'tg-media-corregir', 'Corregir portada'); corregir.type = 'button';
      pie.appendChild(corregir);
      art.after(pie);
      if (web) {
        const aviso = el('div', 'tg-media-burbuja', 'Gemini Vibes busca la portada de la canción por internet (puede cometer errores)');
        disco.after(aviso);
        setTimeout(() => { aviso.classList.add('tg-media-burbuja-fuera'); setTimeout(() => aviso.remove(), 400); }, 6000);
      }
      corregir.addEventListener('click', () => {
        if (caja.querySelector('.tg-media-elegir')) return;
        const panel = el('div', 'tg-media-elegir');
        const cab = el('div', 'tg-media-elegir-cab'); cab.appendChild(el('span', '', 'Elige la portada correcta'));
        const cerrar = el('button', 'tg-media-btn tg-media-elegir-x'); cerrar.type = 'button'; cerrar.setAttribute('aria-label', 'Cerrar'); cerrar.textContent = '×';
        cab.appendChild(cerrar);
        const grid = el('div', 'tg-media-grid');
        const opcion = (c) => {
          const b = el('button', 'tg-media-op' + ((c ? c.portada : '') === (datos.portada || '') ? ' tg-media-op-sel' : '')); b.type = 'button';
          if (c) { const im = new Image(); im.alt = ''; b.appendChild(im); imagenLocal(c.portada.replace('/600x600bb.', '/200x200bb.')).then((loc) => { if (loc) im.src = loc; else im.style.visibility = 'hidden'; }); }
          else { const v = el('div', 'tg-media-op-vacia'); v.appendChild(icono(I.nota)); b.appendChild(v); }
          b.appendChild(el('div', 'tg-media-op-t', c ? c.titulo : 'Sin portada'));
          b.appendChild(el('div', 'tg-media-op-a', c ? c.artista : ''));
          b.addEventListener('click', () => {
            datos.portada = c ? c.portada : ''; datos.webTitulo = c ? c.titulo : ''; datos.webArtista = c ? c.artista : '';
            actualizar(nombre, { portada: datos.portada, webTitulo: datos.webTitulo, webArtista: datos.webArtista });
            pintarTexto(titulo || datos.webTitulo, artista || datos.webArtista); pintarImg(datos.portada);
            panel.remove();
          });
          return b;
        };
        // barra flotante de PRECISIÓN: filtra las portadas según cuánto del nombre de la canción coincide con el archivo
        const barra = el('div', 'tg-media-prec'), rot = el('span', 'tg-media-prec-t');
        const rango = document.createElement('input'); rango.type = 'range'; rango.min = 0; rango.max = 100; rango.step = 5; rango.value = Math.round(prec() * 100); rango.setAttribute('aria-label', 'Precisión');
        barra.append(el('span', 'tg-media-prec-l', 'Precisión'), rango, rot);
        const llenar = () => {
          const v = rango.value / 100;
          rot.textContent = rango.value + '%';
          rango.style.setProperty('--tg-p', rango.value + '%');
          const lista = datos.candidatos.filter((c) => (c.ct == null ? 1 : c.ct) >= v);
          grid.replaceChildren();
          lista.forEach((c) => grid.appendChild(opcion(c)));
          if (!lista.length) grid.appendChild(el('div', 'tg-media-prec-vacio', 'Ninguna portada coincide con esta precisión. Bájala para ver más.'));
          grid.appendChild(opcion(null));
        };
        rango.addEventListener('input', llenar);
        rango.addEventListener('change', () => { try { localStorage.setItem(PREC_LS, String(rango.value / 100)); } catch (e) { /* sin almacenamiento */ } });
        llenar();
        panel.append(cab, grid, barra);
        cerrar.addEventListener('click', () => panel.remove());
        caja.appendChild(panel);
      });
      return url;
    }
    const revisarArchivos = (lista) => { Array.from(lista || []).forEach((f) => { if (f && f.name && tipoDe(f.name, f.type) && !(window.__gvsAudiosCortos && window.__gvsAudiosCortos.has(f.name + '|' + f.size))) guardar(f); }); };
    document.addEventListener('change', (e) => { const t = e.target; if (t && t.tagName === 'INPUT' && t.type === 'file') revisarArchivos(t.files); }, true);
    window.addEventListener('drop', (e) => { if (e.dataTransfer) revisarArchivos(e.dataTransfer.files); }, true);
    window.addEventListener('paste', (e) => { if (e.clipboardData) revisarArchivos(e.clipboardData.files); }, true);

    // ---- estilos ----
    const css = document.createElement('style');
    css.textContent = `
    .tg-media { position: relative; z-index: 5; width: min(460px, calc(100% - 32px)); box-sizing: border-box; padding: 18px; border-radius: 28px; color: #fff; font: 400 14px/1.4 "Google Sans", Roboto, Arial, sans-serif; background: rgba(70, 70, 74, 0.45); -webkit-backdrop-filter: blur(18px) saturate(1.4); backdrop-filter: blur(18px) saturate(1.4); box-shadow: 0 8px 24px rgba(0,0,0,.3); display: flex; flex-direction: column; gap: 14px; pointer-events: auto; visibility: visible !important; opacity: 1 !important; }
    .drive-viewer-carousel-slide:has(> .tg-media) > :not(.tg-media) { display: none !important; } /* fuera el aviso de Drive: el reproductor queda centrado */
    .tg-media.tg-media-video { width: min(900px, calc(100% - 32px)); }
    html.tg-blur-baja .tg-media { -webkit-backdrop-filter: none; backdrop-filter: none; background: rgba(32, 32, 35, 0.95); }
    .tg-media * { visibility: visible !important; box-sizing: border-box; }
    .tg-media-tit { font-weight: 500; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-align: center; }
    .tg-media-disco { width: 120px; height: 120px; margin: 4px auto 0; border-radius: 50%; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,.12); }
    .tg-media-disco svg { width: 56px; height: 56px; fill: #fff; opacity: .9; }
    .tg-media-disco.tg-media-con-portada { width: min(320px, 78vw, 42vh); height: min(320px, 78vw, 42vh); flex-shrink: 0; border-radius: 18px; overflow: hidden; background: transparent; box-shadow: 0 10px 28px rgba(0,0,0,.45); }
    /* ESTILO APPLE MUSIC: la portada desenfocada y saturada de fondo + la portada se disuelve hacia abajo */
    .tg-media.tg-media-amb { background: transparent !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; box-shadow: none !important; }
    .tg-media-fondo { position: absolute; inset: 0; z-index: -1; overflow: hidden; pointer-events: none; animation: tg-media-in .6s ease; transition: opacity .45s ease; }
    .tg-media-fondo::before { content: ''; position: absolute; inset: -80px; background: var(--tg-amb) center / cover no-repeat; filter: blur(60px) saturate(1.9) brightness(0.78); transform: translateZ(0); }
    .tg-media-fondo::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.25) 55%, rgba(0,0,0,0.45) 100%); }
    .tg-media-fondo.tg-media-fondo-fuera { opacity: 0; }
    html.tg-blur-baja .tg-media-fondo::before { filter: blur(28px) saturate(1.7) brightness(0.75); }
    .tg-media-amb .tg-media-disco.tg-media-con-portada { box-shadow: none; overflow: visible; border-radius: 18px 18px 0 0; }
    .tg-media-amb .tg-media-disco img { border-radius: 18px 18px 0 0; -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 52%, rgba(0,0,0,0.55) 78%, transparent 100%); mask-image: linear-gradient(to bottom, #000 0%, #000 52%, rgba(0,0,0,0.55) 78%, transparent 100%); }
    .tg-media-amb .tg-media-tit, .tg-media-amb .tg-media-art, .tg-media-amb .tg-media-t { text-shadow: 0 1px 8px rgba(0,0,0,0.45); }
    .tg-media-disco img { width: 100%; height: 100%; object-fit: cover; display: block; animation: tg-media-in .35s ease; }
    @keyframes tg-media-in { from { opacity: 0; transform: scale(.94); } to { opacity: 1; transform: none; } }
    .tg-media-burbuja { position: relative; align-self: center; max-width: 300px; margin: -4px auto 0; padding: 9px 14px; border-radius: 14px; font-size: 12.5px; line-height: 1.35; text-align: center; color: #fff; background: rgba(20, 20, 24, 0.72); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); box-shadow: 0 6px 18px rgba(0,0,0,.35); animation: tg-media-burbuja .45s cubic-bezier(.22,1,.36,1); transition: opacity .35s ease, transform .35s ease; }
    .tg-media-burbuja::before { content: ''; position: absolute; top: -6px; left: 50%; width: 12px; height: 12px; background: inherit; transform: translateX(-50%) rotate(45deg); border-radius: 2px; }
    .tg-media-burbuja.tg-media-burbuja-fuera { opacity: 0; transform: translateY(-6px) scale(.96); }
    @keyframes tg-media-burbuja { from { opacity: 0; transform: translateY(-8px) scale(.9); } to { opacity: 1; transform: none; } }
    html.tg-blur-baja .tg-media-burbuja { -webkit-backdrop-filter: none; backdrop-filter: none; background: rgba(20, 20, 24, 0.95); }
    .tg-media-pie { display: flex; justify-content: center; margin-top: -6px; }
    .tg-media-corregir { border: 0; border-radius: 999px; padding: 6px 14px; font: 500 12.5px/1 "Google Sans", Roboto, Arial, sans-serif; color: #fff; background: rgba(255,255,255,.14); cursor: pointer; }
    .tg-media-corregir:active { transform: scale(.95); }
    .tg-media-elegir { position: absolute; inset: 0; z-index: 3; border-radius: inherit; padding: 14px; display: flex; flex-direction: column; gap: 10px; background: rgba(28, 28, 32, 0.92); -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px); animation: tg-media-in .25s ease; }
    .tg-media-elegir-cab { display: flex; align-items: center; justify-content: space-between; font-weight: 500; font-size: 15px; padding-left: 4px; }
    .tg-media-elegir-x { width: 34px !important; height: 34px !important; font-size: 20px; }
    .tg-media-grid { flex: 1; overflow-y: auto; display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 10px; align-content: start; align-items: start; scrollbar-width: none; }
    .tg-media-grid::-webkit-scrollbar { display: none; }
    .tg-media-grid { padding-bottom: 64px; }
    .tg-media-prec { position: absolute; left: 14px; right: 14px; bottom: 14px; z-index: 2; display: flex; align-items: center; gap: 10px; padding: 10px 16px; border-radius: 999px; background: rgba(60, 60, 66, 0.6); -webkit-backdrop-filter: blur(18px) saturate(1.4); backdrop-filter: blur(18px) saturate(1.4); box-shadow: 0 8px 22px rgba(0,0,0,.4); font-size: 12.5px; }
    html.tg-blur-baja .tg-media-prec { -webkit-backdrop-filter: none; backdrop-filter: none; background: rgba(40, 40, 44, 0.97); }
    .tg-media-prec-l { font-weight: 500; flex: none; }
    .tg-media-prec-t { flex: none; min-width: 38px; text-align: right; font-variant-numeric: tabular-nums; }
    .tg-media-prec input[type=range] { background: linear-gradient(to right, #fff var(--tg-p, 70%), rgba(255,255,255,.25) var(--tg-p, 70%)); }
    .tg-media-prec-vacio { grid-column: 1 / -1; text-align: center; opacity: .75; padding: 18px 8px; font-size: 13px; }
    .tg-media-op { border: 2px solid transparent; border-radius: 14px; padding: 6px; background: rgba(255,255,255,.06); color: #fff; cursor: pointer; text-align: left; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
    .tg-media-op-sel { border-color: #fff; }
    .tg-media-op img, .tg-media-op-vacia { width: 100%; aspect-ratio: 1; border-radius: 10px; object-fit: cover; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,.1); }
    .tg-media-op-vacia svg { width: 36px; height: 36px; fill: #fff; opacity: .8; }
    .tg-media-op-t, .tg-media-op-a { font-size: 11.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tg-media-op-a { opacity: .65; }
    .tg-media-art { text-align: center; font-size: 13px; opacity: .75; margin-top: -13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tg-media video { width: 100%; max-height: calc(100vh - 320px); border-radius: 16px; background: #000; display: block; }
    .tg-media-barra { display: flex; align-items: center; gap: 10px; }
    .tg-media-t { font-variant-numeric: tabular-nums; font-size: 12px; opacity: .85; min-width: 40px; text-align: center; }
    .tg-media input[type=range] { -webkit-appearance: none; appearance: none; flex: 1; height: 4px; border-radius: 4px; background: rgba(255,255,255,.25); outline: none; cursor: pointer; margin: 0; touch-action: none; }
    .tg-media input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; border-radius: 50%; background: #fff; border: 0; }
    .tg-media input[type=range]::-moz-range-thumb { width: 14px; height: 14px; border-radius: 50%; background: #fff; border: 0; }
    .tg-media-ctl { display: flex; align-items: center; justify-content: center; gap: 14px; }
    .tg-media-btn { flex: none; width: 44px; height: 44px; border: 0; border-radius: 50%; padding: 0; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,.12); color: #fff; cursor: pointer; }
    .tg-media-btn.tg-media-play { width: 58px; height: 58px; background: #fff; }
    .tg-media-btn.tg-media-play svg { fill: #111; }
    .tg-media-btn svg { width: 24px; height: 24px; fill: #fff; }
    .tg-media-btn:active { transform: scale(.92); }
    .tg-media-vol { display: flex; align-items: center; gap: 8px; max-width: 160px; margin-left: 8px; flex: 1; }
    .tg-media-aviso { text-align: center; padding: 10px 6px; font-size: 15px; opacity: .95; }
    .tg-media-descargar { display: block; margin: 8px auto 2px; padding: 11px 24px; border: 0; border-radius: 22px; background: rgba(255, 255, 255, 0.2); color: inherit; font: inherit; font-weight: 600; cursor: pointer; }
    .tg-media-descargar:disabled { opacity: .5; cursor: default; }
    .tg-mini { display: flex; align-items: center; gap: 10px; margin: 6px 8px; padding: 8px 10px; border-radius: 18px; background: rgba(128, 128, 128, 0.22); color: inherit; font: 500 13px/1.2 system-ui, sans-serif; box-sizing: border-box; }
    .tg-mini-art { flex: none; width: 38px; height: 38px; border-radius: 10px; background: rgba(128, 128, 128, 0.3); display: grid; place-items: center; overflow: hidden; }
    .tg-mini-art img { width: 100%; height: 100%; object-fit: cover; }
    .tg-mini-art svg { width: 20px; height: 20px; fill: currentColor; }
    .tg-mini-info { flex: 1; min-width: 0; }
    .tg-mini-tit { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tg-mini-barra { margin-top: 7px; height: 5px; border-radius: 3px; background: rgba(128, 128, 128, 0.35); cursor: pointer; }
    .tg-mini-prog { height: 100%; width: 0; border-radius: 3px; background: currentColor; pointer-events: none; }
    .tg-mini-btn { flex: none; width: 34px; height: 34px; border: 0; border-radius: 50%; background: transparent; color: inherit; display: grid; place-items: center; cursor: pointer; padding: 0; font-size: 20px; line-height: 1; }
    .tg-mini-btn:hover { background: rgba(128, 128, 128, 0.25); }
    .tg-mini-btn svg { width: 22px; height: 22px; fill: currentColor; }
    `;
    (document.head || document.documentElement).appendChild(css);

    const NS = 'http://www.w3.org/2000/svg';
    const icono = (d) => {
      if (d === 'R10' || d === 'F10') { // flecha circular con el 10 en medio (retroceder / adelantar 10 s)
        const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'), t = document.createElementNS(NS, 'text');
        s.setAttribute('viewBox', '0 0 24 24');
        p.setAttribute('d', d === 'R10' ? 'M12 4.5V1.5L7.5 5.5 12 9.5V6.5a6.5 6.5 0 1 1-6.5 6.5h-2a8.5 8.5 0 1 0 8.5-8.5z' : 'M12 4.5V1.5l4.5 4-4.5 4V6.5a6.5 6.5 0 1 0 6.5 6.5h2a8.5 8.5 0 1 1-8.5-8.5z');
        t.setAttribute('x', '12'); t.setAttribute('y', '16.1'); t.setAttribute('text-anchor', 'middle');
        t.setAttribute('font-size', '7.2'); t.setAttribute('font-weight', '700'); t.setAttribute('font-family', 'Arial, sans-serif');
        t.textContent = '10'; s.append(p, t); return s;
      }
const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); p.setAttribute('d', d); s.appendChild(p); return s; };
    const I = {
      play: 'M8 5v14l11-7z', pausa: 'M6 5h4v14H6zm8 0h4v14h-4z',
      atras: 'R10', adelante: 'F10',
      vol: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.47 4.47 0 0 0 2.5-4z', mudo: 'M16.5 12A4.5 4.5 0 0 0 14 8v2.18l2.45 2.45c.03-.2.05-.41.05-.63zM19 12c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z',
      nota: 'M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z'
    };
    const reloj = (s) => { if (!isFinite(s) || s < 0) s = 0; s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
    const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

    // ---- AUDIO ÚNICO: un solo <audio> para toda la página. Lo comparten el reproductor del visor, el mini del menú lateral,
    //      el mini flotante sobre el documento y las cápsulas de letras: suena una sola canción y se controla desde cualquiera ----
    const unico = { media: null, nombre: '', titulo: '', artista: '', url: '', urlPortada: '' };
    const oyentes = new Set(); // repintores de los minis: se avisan en cada evento del audio
    function audioUnico() {
      if (unico.media) return unico.media;
      const a = document.createElement('audio'); a.id = 'tg-audio-unico'; a.preload = 'auto';
      let casa = document.getElementById('tg-mini-audio'); // el <audio> debe seguir dentro del documento para no pausarse
      if (!casa) { casa = el('div'); casa.id = 'tg-mini-audio'; casa.style.display = 'none'; document.body.appendChild(casa); }
      casa.appendChild(a);
      ['play', 'pause', 'timeupdate', 'durationchange', 'loadedmetadata', 'ended', 'emptied'].forEach((t) => a.addEventListener(t, () => oyentes.forEach((f) => { try { f(t); } catch (e) { /* mini roto */ } })));
      unico.media = a; return a;
    }
    function liberarUrls() {
      if (unico.url) URL.revokeObjectURL(unico.url);
      if (unico.urlPortada) URL.revokeObjectURL(unico.urlPortada);
      unico.url = ''; unico.urlPortada = '';
    }
    function cargarAudio(nombre, blob) { // la misma canción no se toca (sigue donde iba); otra reemplaza a la que sonaba
      const m = audioUnico();
      if (unico.nombre === nombre && m.getAttribute('src')) return false;
      try { m.pause(); } catch (e) { /* nada */ }
      liberarUrls();
      unico.nombre = nombre; unico.titulo = nombre.replace(/\.[^.]+$/, ''); unico.artista = '';
      unico.url = URL.createObjectURL(blob); m.src = unico.url;
      return true;
    }
    function vaciarAudio() { // descarga la canción por completo
      const m = unico.media;
      if (m) { try { m.pause(); m.removeAttribute('src'); m.load(); } catch (e) { /* nada */ } }
      liberarUrls(); unico.nombre = ''; unico.titulo = ''; unico.artista = ''; cola = null;
    }

    let actual = null; // { nombre, slide, caja, media, url, tipo, ac }
    function quitar() {
      if (!actual) return;
      const a = actual; actual = null;
      if (a.ac) a.ac.abort();
      if (a.tipo === 'audio') {
        if (unico.nombre === a.nombre) {
          const tit = a.caja && a.caja.querySelector('.tg-media-tit'), art = a.caja && a.caja.querySelector('.tg-media-art');
          if (tit && tit.textContent) unico.titulo = tit.textContent;
          unico.artista = (art && art.style.display !== 'none' && art.textContent) || '';
          if (a.urlPortada) { if (unico.urlPortada && unico.urlPortada !== a.urlPortada) URL.revokeObjectURL(unico.urlPortada); unico.urlPortada = a.urlPortada; a.urlPortada = ''; }
          if (unico.media && !unico.media.paused && !unico.media.ended) pasarAFondo(); // sonando: sigue en los minis
          else vaciarAudio();
        }
        if (a.urlPortada) URL.revokeObjectURL(a.urlPortada);
      } else {
        try { if (a.media) { a.media.pause(); a.media.removeAttribute('src'); a.media.load(); } } catch (e) { /* ya no existe */ }
        if (a.url) URL.revokeObjectURL(a.url);
        if (a.urlPortada) URL.revokeObjectURL(a.urlPortada);
      }
      quitarFondos(null);
      if (a.caja && a.caja.isConnected) a.caja.remove();
    }

    function reproductor(caja, reg, nombre, tipo) {
      const esAudio = tipo === 'audio';
      let url = '', media;
      if (esAudio) media = audioUnico(); // el mismo <audio> de toda la página: se carga con esta canción al pulsar play, mover o adelantar
      else { url = URL.createObjectURL(reg.blob); media = document.createElement('video'); media.src = url; media.preload = 'metadata'; media.playsInline = true; media.setAttribute('playsinline', ''); }
      const ctlr = new AbortController(), sig = { signal: ctlr.signal };
      const propio = () => !esAudio || unico.nombre === nombre; // ¿el <audio> tiene ahora ESTA canción?
      const asegurar = () => { if (esAudio && unico.nombre !== nombre) { quitarMini(); cargarAudio(nombre, reg.blob); } };
      const tit = el('div', 'tg-media-tit', nombre.replace(/\.[^.]+$/, ''));
      if (tipo === 'video') { caja.appendChild(media); caja.appendChild(tit); }
      else {
        const d = el('div', 'tg-media-disco'), art = el('div', 'tg-media-art'); art.style.display = 'none';
        d.appendChild(icono(I.nota)); caja.append(d, tit, art);
        ponerPortada(reg, nombre, d, tit, art, () => caja.isConnected || (actual && actual.caja === caja), caja)
          .then((u) => { if (u) { if (actual && actual.caja === caja) actual.urlPortada = u; else URL.revokeObjectURL(u); } }).catch(() => {});
      }
      const barra = el('div', 'tg-media-barra'), t1 = el('span', 'tg-media-t', '0:00'), t2 = el('span', 'tg-media-t', '0:00');
      const pos = document.createElement('input'); pos.type = 'range'; pos.min = 0; pos.max = 1000; pos.step = 1; pos.value = 0; pos.setAttribute('aria-label', 'Posición');
      barra.append(t1, pos, t2);
      const ctl = el('div', 'tg-media-ctl');
      const boton = (d, label, cls) => { const b = el('button', 'tg-media-btn' + (cls ? ' ' + cls : '')); b.type = 'button'; b.setAttribute('aria-label', label); b.appendChild(icono(d)); return b; };
      const bAtras = boton(I.atras, 'Retroceder 10 segundos'), bPlay = boton(I.play, 'Reproducir', 'tg-media-play'), bAdel = boton(I.adelante, 'Adelantar 10 segundos');
      const volBox = el('div', 'tg-media-vol'), bVol = boton(I.vol, 'Silenciar');
      const vol = document.createElement('input'); vol.type = 'range'; vol.min = 0; vol.max = 100; vol.value = 100; vol.setAttribute('aria-label', 'Volumen');
      volBox.append(bVol, vol);
      ctl.append(bAtras, bPlay, bAdel); // sin control de volumen
      caja.append(barra, ctl);
      const cambiarIcono = (b, d) => { b.replaceChildren(icono(d)); };
      let arrastrando = false, durSonda = 0; // durSonda: duración de esta canción mientras el <audio> tiene otra
      const pintar = () => {
        if (!propio()) { t1.textContent = '0:00'; t2.textContent = reloj(durSonda); if (!arrastrando) pos.value = 0; return; }
        const d = media.duration;
        t1.textContent = reloj(media.currentTime); t2.textContent = reloj(d);
        if (!arrastrando && isFinite(d) && d > 0) pos.value = Math.round(media.currentTime / d * 1000);
      };
      const pintarPlay = () => { const suena = propio() && !media.paused && !media.ended; cambiarIcono(bPlay, suena ? I.pausa : I.play); bPlay.setAttribute('aria-label', suena ? 'Pausar' : 'Reproducir'); };
      ['timeupdate', 'loadedmetadata', 'durationchange', 'emptied'].forEach((t) => media.addEventListener(t, pintar, sig));
      ['play', 'pause', 'emptied', 'ended'].forEach((t) => media.addEventListener(t, pintarPlay, sig));
      media.addEventListener('volumechange', () => { cambiarIcono(bVol, media.muted || media.volume === 0 ? I.mudo : I.vol); if (!media.muted) vol.value = Math.round(media.volume * 100); }, sig);
      if (esAudio && !propio()) { // otra canción ocupa el <audio>: la duración de esta se lee aparte, sin cortar la que suena
        const u = URL.createObjectURL(reg.blob), s = new Audio();
        const fin = () => { try { s.removeAttribute('src'); } catch (e) { /* nada */ } URL.revokeObjectURL(u); };
        s.preload = 'metadata';
        s.addEventListener('loadedmetadata', () => { durSonda = s.duration; fin(); pintar(); });
        s.addEventListener('error', fin);
        s.src = u;
      }
      pintar(); pintarPlay();
      const parar = (e) => e.stopPropagation(); // que los toques no lleguen al visor (no esconden controles ni pasan de archivo)
      ['click', 'pointerdown', 'mousedown', 'touchstart', 'keydown'].forEach((t) => caja.addEventListener(t, parar));
      bPlay.addEventListener('click', () => { if (!propio()) { asegurar(); media.play().catch(() => {}); return; } if (media.paused) media.play().catch(() => {}); else media.pause(); });
      if (tipo === 'video') media.addEventListener('click', () => bPlay.click());
      bAtras.addEventListener('click', () => { asegurar(); media.currentTime = Math.max(0, media.currentTime - 10); });
      bAdel.addEventListener('click', () => { asegurar(); const d = media.duration; media.currentTime = isFinite(d) ? Math.min(d, media.currentTime + 10) : media.currentTime + 10; });
      pos.addEventListener('input', () => { arrastrando = true; const d = propio() ? media.duration : durSonda; if (isFinite(d)) t1.textContent = reloj(pos.value / 1000 * d); });
      pos.addEventListener('change', () => { const d = propio() ? media.duration : durSonda, f = pos.value / 1000; asegurar(); if (isFinite(d) && d > 0) media.currentTime = f * d; arrastrando = false; });
      vol.addEventListener('input', () => { media.volume = vol.value / 100; media.muted = vol.value == 0; });
      bVol.addEventListener('click', () => { media.muted = !media.muted; if (!media.muted && media.volume === 0) { media.volume = 1; vol.value = 100; } });
      return { media: media, url: url, ac: ctlr };
    }

    // ---- MINIS DEL AUDIO ÚNICO: el del menú lateral (encima del perfil) y el flotante sobre el documento. Solo aparecen si algo suena en segundo plano ----
    let pista = null; // { nombre, media, mini, flot, rep }
    // ---- COLA DE CANCIONES DEL TXT: las canciones de una nota, en el orden en que aparecen en el texto (la arma la cápsula que se pulsa) ----
    const opcion = (k) => { try { return localStorage.getItem(k) === '1'; } catch (e) { return false; } }; // interruptores de Personalizar > Música
    let cola = null, saltando = false, rearmando = false, origenAnim = null, entradaDir = '', entradaT0 = 0; // cola: { lista: [{ nombre, etiqueta }], i } · entradaDir: por qué lado entra el reproductor nuevo
    const enCola = () => !!(cola && unico.nombre && cola.lista[cola.i] && cola.lista[cola.i].nombre === unico.nombre);
    const colaSig = () => enCola() && cola.i < cola.lista.length - 1;
    const colaAnt = () => enCola() && cola.i > 0;
    async function saltarCola(dir) { // dir = 1 siguiente · -1 anterior; las que ya no están en la caché se saltan
      if (!enCola()) return false;
      const c = cola; let j = c.i + dir; saltando = true;
      try {
        while (j >= 0 && j < c.lista.length) {
          entradaDir = dir > 0 ? 'der' : 'izq'; entradaT0 = 0;
          const ok = await sonar(c.lista[j].nombre, c.lista[j].etiqueta, false);
          if (cola !== c) return ok; // mientras cargaba se cerró la música o se armó otra cola
          if (ok) { c.i = j; return true; }
          j += dir;
        }
      } finally { saltando = false; }
      entradaDir = '';
      return false;
    }
    function quitarMini() { // quita los minis sin cortar el audio (lo usa el visor cuando toma el mando)
      if (!pista) return;
      const p = pista; pista = null;
      oyentes.delete(p.rep);
      if (p.mini) p.mini.remove();
      if (p.flot) p.flot.remove();
      if (p.modal) p.modal.remove();
    }
    function cerrarPista() { quitarMini(); vaciarAudio(); } // cierra la música por completo
    // ---- ENTRADA DESDE LA CÁPSULA (solo si el reproductor no estaba abierto): 0,8 s seguidos. Nace del tamaño y el lugar de la cápsula (de escala 0, blur 5 px en nivel alto),
    //      baja a su sitio con rebote elástico hacia abajo mientras el blur sube a 20 px, y al llegar baja a escala 0,85 y vuelve a 1 con rebote; al llegar a 1 el blur queda en 0.
    //      Se anima el contenedor interno (.tg-rp-in); si el reproductor se rearma a mitad (llegan los metadatos), el nuevo continúa la animación en el mismo punto. ----
    function animarEntrada(raiz, r, ms) { // la secuencia vive en CSS (@keyframes tg-rp-capsula / tg-rp-capsula-blur); aquí solo se pasan el origen y el punto de inicio
      const fin = () => { raiz.style.transition = ''; };
      const dentro = raiz.querySelector('.tg-rp-in');
      if (!dentro || raiz.hidden || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) { fin(); origenAnim = null; return; }
      const b = dentro.getBoundingClientRect();
      if (!b.width || !b.height) { fin(); origenAnim = null; return; }
      const tx = Math.round((r.left + r.width / 2) - (b.left + b.width / 2)), ty = Math.round((r.top + r.height / 2) - (b.top + b.height / 2));
      const sx = Math.max(0.05, Math.min(1, r.width / b.width)), sy = Math.max(0.05, Math.min(1, r.height / b.height));
      dentro.style.setProperty('--tg-c-tx', tx + 'px'); dentro.style.setProperty('--tg-c-ty', ty + 'px');
      dentro.style.setProperty('--tg-c-sx', String(sx)); dentro.style.setProperty('--tg-c-sy', String(sy));
      dentro.style.animationDelay = ms > 0 ? (-ms) + 'ms' : '';
      const aviso = raiz.querySelector('.tg-rp-aviso'); if (aviso) aviso.style.visibility = 'hidden'; // el aviso espera a que termine
      dentro.classList.add('tg-rp-capsula');
      dentro.addEventListener('animationend', function f(e) {
        if (e.target !== dentro || !/^tg-rp-capsula/.test(e.animationName)) return;
        dentro.removeEventListener('animationend', f);
        dentro.classList.remove('tg-rp-capsula'); dentro.style.animationDelay = '';
        fin(); if (aviso) aviso.style.visibility = ''; origenAnim = null;
      });
    }
    I.cerrar = 'M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z';
    function portadaEn(cont) {
      if (unico.urlPortada) { const im = document.createElement('img'); im.alt = ''; im.src = unico.urlPortada; cont.appendChild(im); } else cont.appendChild(icono(I.nota));
    }
    // mini flotante: mismo estilo que la caja flotante de «Preguntar a Gemini»; sus controles se adaptan al ancho de la ventana (container queries)
    function crearFlotante(m) {
      const raiz = el('div', 'tg-rp'); raiz.hidden = true; raiz.setAttribute('role', 'region'); raiz.setAttribute('aria-label', 'Reproductor flotante');
      const dentro = el('div', 'tg-rp-in'), fila = el('div', 'tg-rp-fila'), art = el('div', 'tg-rp-art');
      portadaEn(art);
      const info = el('div', 'tg-rp-info'), tit = el('div', 'tg-rp-tit', unico.titulo), sub = el('div', 'tg-rp-sub', unico.artista || '');
      if (!unico.artista) sub.hidden = true;
      info.append(tit, sub);
      const boton = (d, label, cls) => { const b = el('button', 'tg-rp-btn' + (cls ? ' ' + cls : '')); b.type = 'button'; b.setAttribute('aria-label', label); b.appendChild(icono(d)); return b; };
      const bAtras = boton(I.atras, 'Retroceder 10 segundos', 'tg-rp-skip'), bPlay = boton(I.play, 'Reproducir', 'tg-rp-play'), bAdel = boton(I.adelante, 'Adelantar 10 segundos', 'tg-rp-skip');
      const ctl = el('div', 'tg-rp-ctl'); ctl.append(bAtras, bPlay, bAdel);
      fila.append(art, info, ctl);
      const fila2 = el('div', 'tg-rp-fila2'), t1 = el('span', 'tg-rp-t', '0:00'), barra = el('div', 'tg-rp-barra'), prog = el('div', 'tg-rp-prog'), t2 = el('span', 'tg-rp-t tg-rp-t2', '0:00');
      barra.appendChild(prog); fila2.append(t1, barra, t2);
      dentro.append(fila, fila2); raiz.appendChild(dentro);
      if (rearmando) raiz.classList.add('tg-rp-sinentra'); // reemplaza a otro flotante (otra canción o metadatos que llegan): sin animación de aparecer, no sube ni baja
      let vieneDe = ''; // si llegó por deslizar / por cola: entra por el lado (un rearmado enseguida, por los metadatos, sigue la misma animación en vez de repetirla)
      if (entradaDir) {
        if (!entradaT0) entradaT0 = performance.now();
        const ms = performance.now() - entradaT0;
        if (ms < 280) { vieneDe = entradaDir; raiz.classList.add('tg-rp-sinentra'); dentro.classList.add('tg-rp-entra-' + entradaDir); dentro.style.animationDelay = (-ms) + 'ms'; }
        else { entradaDir = ''; entradaT0 = 0; }
      }
      let arrastre = false, suenaAntes = null;
      const rep = () => {
        const suena = !m.paused && !m.ended;
        if (suena !== suenaAntes) { suenaAntes = suena; bPlay.replaceChildren(icono(suena ? I.pausa : I.play)); bPlay.setAttribute('aria-label', suena ? 'Pausar' : 'Reproducir'); }
        const d = m.duration, ok = isFinite(d) && d > 0;
        if (!arrastre) prog.style.width = (ok ? Math.min(100, m.currentTime / d * 100) : 0) + '%';
        t1.textContent = reloj(m.currentTime); t2.textContent = reloj(d);
      };
      const frac = (e) => { const r = barra.getBoundingClientRect(); return r.width ? Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) : 0; };
      barra.addEventListener('pointerdown', (e) => { arrastre = true; try { barra.setPointerCapture(e.pointerId); } catch (x) { /* sin captura */ } prog.style.width = frac(e) * 100 + '%'; });
      barra.addEventListener('pointermove', (e) => { if (arrastre) { prog.style.width = frac(e) * 100 + '%'; const d = m.duration; if (isFinite(d)) t1.textContent = reloj(frac(e) * d); } });
      barra.addEventListener('pointerup', (e) => { if (!arrastre) return; arrastre = false; const d = m.duration; if (isFinite(d) && d > 0) m.currentTime = frac(e) * d; rep(); });
      barra.addEventListener('pointercancel', () => { arrastre = false; rep(); });
      bPlay.addEventListener('click', () => { if (m.paused) m.play().catch(() => {}); else m.pause(); });
      bAtras.addEventListener('click', () => { m.currentTime = Math.max(0, m.currentTime - 10); });
      bAdel.addEventListener('click', () => { const d = m.duration; m.currentTime = isFinite(d) ? Math.min(d, m.currentTime + 10) : m.currentTime + 10; });
      // DESLIZAR: hacia ABAJO lo oculta (vuelve con el disco de abajo de los tres puntitos) · a la IZQUIERDA = canción siguiente · a la DERECHA = canción anterior (según el orden del TXT)
      let x0 = null, y0 = null, dx = 0, dy = 0, idP = null, eje = '';
      const hayEn = (d) => (d < 0 ? colaSig() : colaAnt()); // izquierda (dx < 0) = siguiente
      raiz.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button, .tg-rp-barra')) return;
        x0 = e.clientX; y0 = e.clientY; dx = 0; dy = 0; eje = ''; idP = e.pointerId; raiz.classList.add('tg-rp-arrastra');
        try { raiz.setPointerCapture(e.pointerId); } catch (x) { /* sin captura */ }
      });
      raiz.addEventListener('pointermove', (e) => {
        if (y0 == null || e.pointerId !== idP) return;
        const rx = e.clientX - x0, ry = e.clientY - y0;
        if (!eje && Math.hypot(rx, ry) > 8) eje = Math.abs(rx) > Math.abs(ry) ? 'x' : 'y'; // el primer gesto decide si es de lado o hacia abajo
        if (eje === 'x') { dx = rx; dentro.style.setProperty('--tg-rp-dx', Math.round(dx * (hayEn(dx) ? 1 : 0.22)) + 'px'); } // sin canción en ese lado: casi no se mueve
        else if (eje === 'y') { dy = Math.max(-12, ry); raiz.style.setProperty('--tg-rp-dy', dy + 'px'); } // hacia arriba casi no se mueve
      });
      const soltar = () => {
        if (y0 == null) return;
        const modo = eje; x0 = null; y0 = null; eje = ''; raiz.classList.remove('tg-rp-arrastra');
        if (modo === 'x') {
          dentro.style.removeProperty('--tg-rp-dx');
          if (Math.abs(dx) > Math.max(56, raiz.offsetWidth * 0.18) && hayEn(dx)) {
            const dir = dx < 0 ? 1 : -1; // izquierda: siguiente · derecha: anterior
            raiz.classList.add(dir > 0 ? 'tg-rp-sale-izq' : 'tg-rp-sale-der'); // sale por el lado; el nuevo entra por el contrario
            setTimeout(() => { saltarCola(dir).then((ok) => { if (!ok) raiz.classList.remove('tg-rp-sale-izq', 'tg-rp-sale-der'); }).catch(() => raiz.classList.remove('tg-rp-sale-izq', 'tg-rp-sale-der')); }, 170);
          }
          return;
        }
        if (dy > 50) {
          const rdd = rectDisco(), b0 = dentro.getBoundingClientRect();
          if (rdd && b0.width && dentro.animate && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
            // viaja hasta el círculo (se encoge y se ilumina un poco) y allí el círculo aparece con rebote y destello
            const tx = Math.round((rdd.left + rdd.width / 2) - (b0.left + b0.width / 2)), ty = Math.round((rdd.top + rdd.height / 2) - (b0.top + b0.height / 2));
            const sx = Math.max(0.05, rdd.width / b0.width), sy = Math.max(0.05, rdd.height / b0.height);
            const an = dentro.animate([
              { transform: 'translate(0,0) scale(1,1)', opacity: 1, filter: 'brightness(1)', offset: 0 },
              { transform: 'translate(' + Math.round(tx * 0.55) + 'px,' + Math.round(ty * 0.4) + 'px) scale(' + Math.max(sx, 0.5).toFixed(3) + ',' + Math.max(sy, 0.5).toFixed(3) + ')', opacity: 0.9, filter: 'brightness(1.4)', offset: 0.55 },
              { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(' + sx.toFixed(3) + ',' + sy.toFixed(3) + ')', opacity: 0.15, filter: 'brightness(2)', offset: 1 }
            ], { duration: 360, easing: 'cubic-bezier(.5,0,.8,.45)', fill: 'forwards' });
            const fin = () => {
              try { an.cancel(); } catch (x) { /* ya cancelada */ }
              raiz.style.removeProperty('--tg-rp-dy');
              if (pista) { pista.flotOculto = true; ubicarFlot(); }
              if (disco) { disco.classList.remove('tg-rp-disco-rebote'); void disco.offsetWidth; disco.classList.add('tg-rp-disco-rebote'); disco.addEventListener('animationend', function g(ev) { if (!/rebote/.test(ev.animationName)) return; disco.removeEventListener('animationend', g); disco.classList.remove('tg-rp-disco-rebote'); }); }
            };
            an.onfinish = fin; an.oncancel = () => {};
          } else {
            raiz.classList.add('tg-rp-sale');
            setTimeout(() => { raiz.classList.remove('tg-rp-sale'); raiz.style.removeProperty('--tg-rp-dy'); if (pista) { pista.flotOculto = true; ubicarFlot(); } }, 260);
          }
        } else raiz.style.removeProperty('--tg-rp-dy');
      };
      raiz.addEventListener('pointerup', soltar); raiz.addEventListener('pointercancel', soltar);
      const aviso = el('div', 'tg-rp-aviso', cola && cola.lista.length > 1 ? 'Desliza ← siguiente · → anterior · ↓ ocultar' : 'Desliza hacia abajo para ocultar'); raiz.insertBefore(aviso, dentro);
      if (vieneDe || rearmando) aviso.hidden = true; // al cambiar de canción no se repite el aviso
      setTimeout(() => aviso.classList.add('tg-rp-aviso-fuera'), 4000);
      ['click', 'pointerdown', 'mousedown', 'touchstart'].forEach((t) => raiz.addEventListener(t, (e) => e.stopPropagation())); // que el visor no lo tome como toque
      return { raiz: raiz, rep: rep };
    }
    // ---- REPRODUCTOR GRANDE: al tocar el mini del menú lateral se abre una ventana en el CENTRO de la pantalla (fuera del menú) con la portada en medio,
    //      título, artista, barra con tiempos y controles. Se cierra con la flechita, tocando fuera, o con Esc. Transición de entrada y salida.
    //      Calidad de blur (igual que el resto de la extensión):
    //      · ALTA : la ventana lleva blur + fondo teñido semitransparente + marco, Y el fondo de atrás (la página) también se difumina. Sin oscurecerlo.
    //      · MEDIA: solo la ventana (marco con fondo teñido y semitransparente + su blur); la página de atrás queda nítida.
    //      · BAJA : ventana sólida, sin ningún blur. ----
    I.abajo = 'M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z';
    function abrirMini(p, v) {
      p.abierto = !!v;
      if (!p.modal) return;
      p.modal.classList.toggle('tg-mm-abierto', p.abierto);
      p.modal.setAttribute('aria-hidden', p.abierto ? 'false' : 'true');
      if (p.abierto) { const b = p.modal.querySelector('.tg-mm-play'); if (b) { try { b.focus({ preventScroll: true }); } catch (e) { /* nada */ } } }
    }
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && pista && pista.abierto) { e.stopPropagation(); abrirMini(pista, false); } }, true);
    function crearModal(m, p) {
      const raiz = el('div', 'tg-mm'); raiz.setAttribute('aria-hidden', 'true');
      const card = el('div', 'tg-mm-card'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-label', 'Reproductor de música');
      raiz.appendChild(card);
      const boton = (d, label, cls) => { const b = el('button', 'tg-mm-btn' + (cls ? ' ' + cls : '')); b.type = 'button'; b.setAttribute('aria-label', label); b.appendChild(icono(d)); return b; };
      const bAbajo = boton(I.abajo, 'Cerrar ventana', 'tg-mm-chico'), bX = boton(I.cerrar, 'Detener y cerrar la música', 'tg-mm-chico');
      const top = el('div', 'tg-mm-top'); top.append(bAbajo, el('span', 'tg-mm-lbl', 'Sonando'), bX);
      const art = el('div', 'tg-mm-art'); portadaEn(art); art.dataset.f = unico.urlPortada || 'nota';
      const tit = el('div', 'tg-mm-tit', unico.titulo), sub = el('div', 'tg-mm-sub', unico.artista || '');
      const barra = el('div', 'tg-mm-barra'), prog = el('div', 'tg-mm-prog'); barra.appendChild(prog);
      const t1 = el('span', null, '0:00'), t2 = el('span', null, '0:00'), tiempos = el('div', 'tg-mm-tiempos'); tiempos.append(t1, t2);
      const bAtras = boton(I.atras, 'Retroceder 10 segundos'), bPlay = boton(I.play, 'Reproducir', 'tg-mm-play'), bAdel = boton(I.adelante, 'Adelantar 10 segundos');
      const ctl = el('div', 'tg-mm-ctl'); ctl.append(bAtras, bPlay, bAdel);
      card.append(top, art, tit, sub, barra, tiempos, ctl);
      let arr = false, suenaAntes = null;
      const rep = () => {
        const suena = !m.paused && !m.ended;
        if (suena !== suenaAntes) { suenaAntes = suena; bPlay.replaceChildren(icono(suena ? I.pausa : I.play)); bPlay.setAttribute('aria-label', suena ? 'Pausar' : 'Reproducir'); }
        const d = m.duration, ok = isFinite(d) && d > 0;
        if (!arr) { prog.style.width = (ok ? Math.min(100, m.currentTime / d * 100) : 0) + '%'; t1.textContent = reloj(m.currentTime); }
        t2.textContent = reloj(d);
        if (tit.textContent !== unico.titulo) tit.textContent = unico.titulo;
        if (sub.textContent !== (unico.artista || '')) sub.textContent = unico.artista || '';
        const f = unico.urlPortada || 'nota'; // la portada puede llegar después
        if (art.dataset.f !== f) { art.dataset.f = f; art.replaceChildren(); portadaEn(art); }
      };
      const frac = (e) => { const r = barra.getBoundingClientRect(); return r.width ? Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) : 0; };
      barra.addEventListener('pointerdown', (e) => { arr = true; try { barra.setPointerCapture(e.pointerId); } catch (x) { /* sin captura */ } prog.style.width = frac(e) * 100 + '%'; });
      barra.addEventListener('pointermove', (e) => { if (arr) { prog.style.width = frac(e) * 100 + '%'; const d = m.duration; if (isFinite(d)) t1.textContent = reloj(frac(e) * d); } });
      barra.addEventListener('pointerup', (e) => { if (!arr) return; arr = false; const d = m.duration; if (isFinite(d) && d > 0) m.currentTime = frac(e) * d; rep(); });
      barra.addEventListener('pointercancel', () => { arr = false; rep(); });
      bPlay.addEventListener('click', () => { if (m.paused) m.play().catch(() => {}); else m.pause(); });
      bAtras.addEventListener('click', () => { m.currentTime = Math.max(0, m.currentTime - 10); });
      bAdel.addEventListener('click', () => { const d = m.duration; m.currentTime = isFinite(d) ? Math.min(d, m.currentTime + 10) : m.currentTime + 10; });
      bAbajo.addEventListener('click', () => abrirMini(p, false));
      bX.addEventListener('click', () => { if (pista === p) cerrarPista(); });
      raiz.addEventListener('click', (e) => { if (e.target === raiz) abrirMini(p, false); }); // tocar fuera de la ventana la cierra
      ['pointerdown', 'mousedown', 'touchstart', 'wheel'].forEach((t) => raiz.addEventListener(t, (e) => e.stopPropagation(), { passive: true })); // que la página de atrás no lo tome como toque
      return { raiz: raiz, rep: rep };
    }
    function pasarAFondo() {
      const oculto = !!(pista && pista.flotOculto && (pista.nombre === unico.nombre || saltando)); // si se rearma (llegan metadatos) sigue oculto
      const abierto = !!(pista && pista.abierto && (pista.nombre === unico.nombre || saltando));   // y también sigue abierta la ventana grande
      const prevFlot = pista && pista.flot ? pista.flot : null; // el flotante que había (si había)
      quitarMini();
      const m = unico.media; if (!m || !unico.nombre) return;
      const p = pista = { nombre: unico.nombre, media: m, mini: null, flot: null, rep: null, modal: null, flotOculto: oculto, abierto: abierto };
      // mini del menú lateral
      const mini = p.mini = el('div', 'tg-mini'); mini.setAttribute('role', 'region'); mini.setAttribute('aria-label', 'Mini reproductor');
      const art = el('div', 'tg-mini-art'); portadaEn(art);
      const info = el('div', 'tg-mini-info'), nom = el('div', 'tg-mini-tit', unico.titulo), barra = el('div', 'tg-mini-barra'), prog = el('div', 'tg-mini-prog');
      barra.appendChild(prog); info.append(nom, barra);
      const bPlay = el('button', 'tg-mini-btn'); bPlay.type = 'button';
      const bX = el('button', 'tg-mini-btn', '×'); bX.type = 'button'; bX.setAttribute('aria-label', 'Cerrar');
      const pintarPlay = () => { bPlay.replaceChildren(icono(m.paused ? I.play : I.pausa)); bPlay.setAttribute('aria-label', m.paused ? 'Reproducir' : 'Pausar'); };
      const pintarProg = () => { const d = m.duration; prog.style.width = (isFinite(d) && d > 0 ? Math.min(100, m.currentTime / d * 100) : 0) + '%'; };
      bPlay.addEventListener('click', () => { if (m.paused) m.play().catch(() => {}); else m.pause(); });
      bX.addEventListener('click', () => { if (pista === p) cerrarPista(); });
      barra.addEventListener('click', (e) => { const d = m.duration, r = barra.getBoundingClientRect(); if (isFinite(d) && d > 0 && r.width) m.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * d; });
      mini.append(art, info, bPlay, bX);
      mini.classList.add('tg-mini-tocable');
      if (prevFlot) mini.classList.add('tg-mini-quieto'); // al cambiar de canción el mini del menú tampoco se anima
      mini.addEventListener('click', (e) => { if (e.target.closest('button, .tg-mini-barra')) return; if (typeof window.tgAbrirMusica === 'function') window.tgAbrirMusica(); else abrirMini(p, true); }); // tocar el mini abre la pantalla de música del cubo
      const mod = crearModal(m, p); p.modal = mod.raiz; document.body.appendChild(mod.raiz);
      if (abierto) abrirMini(p, true);
      // mini flotante sobre el documento
      let animDesde = null, animMs = 0; // primer flotante tras pulsar una cápsula (o su rearmado a mitad de animación)
      if (origenAnim) {
        const ahora = performance.now();
        if (!origenAnim.t0 && ahora - origenAnim.ts > 2500) origenAnim = null; // quedó viejo
        else { if (!origenAnim.t0) origenAnim.t0 = ahora; animMs = ahora - origenAnim.t0; if (animMs < 800) animDesde = origenAnim.r; else origenAnim = null; }
      }
      rearmando = !!prevFlot;
      const fl = crearFlotante(m); p.flot = fl.raiz;
      if (prevFlot) ['--tg-rp-l', '--tg-rp-w', '--tg-rp-b'].forEach((k) => fl.raiz.style.setProperty(k, prevFlot.style.getPropertyValue(k))); // mismo sitio desde el primer cuadro: no hay transición de altura
      rearmando = false;
      if (animDesde) { fl.raiz.classList.add('tg-rp-sinentra'); fl.raiz.style.transition = 'none'; } // sin la entrada de siempre ni transición de altura: la mueve la animación
      document.body.appendChild(fl.raiz);
      p.rep = (t) => {
        if (t === 'ended') {
          if (pista !== p) return;
          // nota .txt con varias canciones: al terminar pasa a la siguiente en el orden del texto (Personalizar > Música); si no hay más, se cierra
          if (opcion('tg-musica-sig-txt') && colaSig()) saltarCola(1).then((ok) => { if (!ok && pista === p) cerrarPista(); }).catch(() => { if (pista === p) cerrarPista(); });
          else cerrarPista();
          return;
        }
        pintarPlay(); pintarProg(); fl.rep(); mod.rep();
      };
      oyentes.add(p.rep);
      p.rep(); colocarMini(); ubicarFlot();
      if (animDesde) animarEntrada(fl.raiz, animDesde, animMs);
    }
    function colocarMini() { // encima del perfil; si el menú lateral se vuelve a pintar, se reacomoda
      if (!pista || !pista.mini) return;
      const pie = document.querySelector('sidenav-mavatar-footer');
      if (pie && pie.parentElement && (pista.mini.parentElement !== pie.parentElement || pista.mini.nextElementSibling !== pie)) pie.parentElement.insertBefore(pista.mini, pie);
    }
    // el flotante vive en el <body> (los div del visor se vuelven transparentes por CSS); se centra en el visor y se apila sobre lo que haya abajo
    function ubicarFlot() {
      const f = pista && pista.flot;
      ubicarDisco();
      if (!f) return;
      const v = document.querySelector('immersive-panel .drive-viewer'), r = v ? v.getBoundingClientRect() : null;
      const ver = !!(r && r.width > 40 && r.height > 40) && !pista.flotOculto;
      if (f.hidden === ver) f.hidden = !ver;
      if (!ver) return;
      if (f.parentElement !== document.body) document.body.appendChild(f);
      let piso = 0; // alto ocupado desde abajo por la caja «Preguntar a Gemini» o los botones de zoom / página (con los controles ocultos no cuenta: el reproductor baja)
      const sinControles = document.documentElement.classList.contains('tg-doc-controles-ocultos');
      const buscando = document.documentElement.classList.contains('tg-buscando');
      for (const x of [document.getElementById('tg-flot-in'), sinControles || buscando ? null : v.querySelector('.drive-viewer-zoom-controls-v3'), buscando ? document.querySelector('.tg-bus:not(.tg-bus-fuera)') : null]) {
        if (!x || !x.getClientRects().length) continue;
        const b = x.getBoundingClientRect(); if (b.height > 0 && b.top < window.innerHeight) piso = Math.max(piso, window.innerHeight - b.top);
      }
      f.style.setProperty('--tg-rp-l', Math.round(r.left + r.width / 2) + 'px');
      f.style.setProperty('--tg-rp-w', Math.round(Math.max(160, Math.min(640, r.width - 56))) + 'px');
      f.style.setProperty('--tg-rp-b', Math.round(piso ? piso + 14 : 20) + 'px');
    }
    // DISCO para volver a abrir el reproductor: debajo de los tres puntitos del visor, gira mientras suena
    let disco = null;
    function rectDisco() { // dónde quedará el círculo (misma cuenta que ubicarDisco): debajo de los tres puntitos del visor
      const dots = document.querySelector('immersive-panel .drive-viewer .tg-dv-mas') || document.querySelector('immersive-panel .drive-viewer .drive-viewer-more-button');
      const caja = dots && dots.closest('.drive-viewer-toolstrip-rgt-panel'), rc = caja ? caja.getBoundingClientRect() : null;
      const rd = rc && rc.width > 0 && rc.width < 90 ? rc : (dots ? dots.getBoundingClientRect() : null);
      if (!rd || !rd.width) return null;
      const tam = Math.round(Math.max(40, rd.width));
      return { left: Math.round(rd.left + rd.width / 2 - tam / 2), top: Math.round(rd.bottom + 12), width: tam, height: tam };
    }
    function ubicarDisco() {
      const p = pista, dots = document.querySelector('immersive-panel .drive-viewer .tg-dv-mas') || document.querySelector('immersive-panel .drive-viewer .drive-viewer-more-button');
      // el círculo que se ve es el panel derecho de la barra (envuelve a los tres puntitos): se centra con él
      const caja = dots && dots.closest('.drive-viewer-toolstrip-rgt-panel');
      const rc = caja ? caja.getBoundingClientRect() : null;
      const rd = rc && rc.width > 0 && rc.width < 90 ? rc : (dots ? dots.getBoundingClientRect() : null);
      const ver = !!(p && p.flotOculto && rd && rd.width > 0 && !document.documentElement.classList.contains('tg-doc-controles-ocultos'));
      if (!ver) { if (disco) disco.hidden = true; return; }
      if (!disco) {
        disco = el('button', 'tg-rp-disco'); disco.type = 'button'; disco.setAttribute('aria-label', 'Mostrar reproductor');
        disco.addEventListener('click', (e) => {
          e.stopPropagation(); if (!pista) return;
          const rd = disco.getBoundingClientRect();
          pista.flotOculto = false; ubicarFlot();
          if (pista.flot && rd.width) { // sale desde el disco con la misma animación de la etiqueta
            origenAnim = { r: { left: rd.left, top: rd.top, width: rd.width, height: rd.height }, ts: performance.now(), t0: performance.now() };
            pista.flot.classList.add('tg-rp-sinentra'); pista.flot.style.transition = 'none';
            animarEntrada(pista.flot, origenAnim.r, 0);
          }
        });
        ['pointerdown', 'mousedown', 'touchstart'].forEach((t) => disco.addEventListener(t, (e) => e.stopPropagation()));
      }
      if (disco.parentElement !== document.body) document.body.appendChild(disco);
      const firma = unico.urlPortada || 'nota';
      if (disco.dataset.f !== firma) { disco.dataset.f = firma; disco.replaceChildren(); portadaEn(disco); }
      const tam = Math.round(Math.max(40, rd.width));
      disco.style.width = disco.style.height = tam + 'px';
      disco.style.left = Math.round(rd.left + rd.width / 2 - tam / 2) + 'px';
      disco.style.top = Math.round(rd.bottom + 12) + 'px';
      disco.classList.toggle('tg-rp-disco-gira', !!(unico.media && !unico.media.paused));
      disco.hidden = false;
    }
    const cssRp = document.createElement('style'); cssRp.id = 'tg-rp-css';
    cssRp.textContent = [
      '.tg-rp{position:fixed;z-index:2147481000;left:var(--tg-rp-l,50%);bottom:calc(var(--tg-rp-b,12px) + env(safe-area-inset-bottom,0px));transform:translate(-50%,var(--tg-rp-dy,0px));touch-action:none;width:var(--tg-rp-w,min(640px,calc(100vw - 24px)));box-sizing:border-box;container-type:inline-size;container-name:tgrp;color:#fff;font:400 15px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;transition:bottom .35s cubic-bezier(.2,.8,.2,1),opacity .25s ease;animation:tg-rp-entra .3s cubic-bezier(.22,1,.36,1);}',
      '.tg-rp[hidden],body:has(#tg-cubo) .tg-rp{display:none !important;}',
      '.tg-rp-in{display:flex;flex-direction:column;gap:0;padding:14px 16px 8px 16px;border-radius:30px;background:var(--tg-panel-gris,#1e1f22);box-shadow:0 8px 22px rgba(0,0,0,.32),0 2px 8px rgba(0,0,0,.2);}',
      'html:not(.tg-blur-baja) .tg-rp-in{background:rgba(20,20,24,.5);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);}',
      'html[data-tema="claro"] .tg-rp{color:#1f1f1f;}',
      'html[data-tema="claro"] .tg-rp-in{background:rgba(255,255,255,.82);}',
      '.tg-rp-fila{display:flex;align-items:center;gap:12px;min-width:0;}',
      '.tg-rp-art{flex:none;width:44px;height:44px;border-radius:14px;background:rgba(128,128,128,.28);display:grid;place-items:center;overflow:hidden;}',
      '.tg-rp-art img{width:100%;height:100%;object-fit:cover;}.tg-rp-art svg{width:22px;height:22px;fill:currentColor;}',
      '.tg-rp-info{flex:1;min-width:0;}',
      '.tg-rp-tit{font-weight:600;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.tg-rp-sub:empty{display:none;}.tg-rp-sub{font-size:12.5px;opacity:.7;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.tg-rp-ctl{flex:none;display:flex;align-items:center;gap:4px;}',
      '.tg-rp-btn{flex:none;width:44px;height:44px;border:0;border-radius:50%;background:rgba(128,128,128,.28);color:inherit;display:grid;place-items:center;cursor:pointer;padding:0;-webkit-tap-highlight-color:transparent;}',
      '.tg-rp-btn:hover{filter:brightness(1.15);}.tg-rp-btn:active{transform:scale(.94);}',
      '.tg-rp-btn svg{width:22px;height:22px;fill:currentColor;pointer-events:none;}',
      '.tg-rp-play{background:var(--tg-burbuja-bg,rgba(0,89,255,.7));color:var(--tg-burbuja-texto,#fff);}',
      '.tg-rp-x{width:36px;height:36px;background:transparent;}.tg-rp-x svg{width:18px;height:18px;opacity:.8;}',
      '.tg-rp-fila2{display:flex;align-items:center;gap:8px;}',
      '.tg-rp-t{flex:none;min-width:34px;font-size:11.5px;opacity:.75;font-variant-numeric:tabular-nums;}.tg-rp-t2{text-align:right;}',
      '.tg-rp-barra{position:relative;flex:1;height:24px;cursor:pointer;touch-action:none;}',
      '.tg-rp-barra::before{content:"";position:absolute;left:0;right:0;top:50%;height:5px;margin-top:-2.5px;border-radius:3px;background:rgba(128,128,128,.4);}',
      '.tg-rp-prog{position:absolute;left:0;top:50%;height:5px;margin-top:-2.5px;width:0;border-radius:3px;background:currentColor;pointer-events:none;}',
      '@container tgrp (max-width:359px){.tg-rp-btn{width:38px;height:38px;}.tg-rp-art{width:38px;height:38px;}}',
      '@container tgrp (max-width:299px){.tg-rp-art{display:none;}.tg-rp-btn{width:38px;height:38px;}.tg-rp-x{width:32px;height:32px;}.tg-rp-tit{font-size:14px;}}',
      '@container tgrp (max-width:239px){.tg-rp-info{display:none;}.tg-rp-fila{justify-content:center;}}',
      '.tg-rp.tg-rp-arrastra{transition:none !important;}',
      '.tg-rp.tg-rp-sale{transition:transform .26s ease-in,opacity .26s ease-in !important;transform:translate(-50%,140%) !important;opacity:0;}',
      '.tg-rp-aviso{position:absolute;left:50%;bottom:calc(100% + 8px);transform:translateX(-50%);white-space:nowrap;padding:6px 12px;border-radius:999px;font-size:12px;background:rgba(20,20,24,.72);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);color:#fff;pointer-events:none;animation:tg-rp-disco-in .35s ease;transition:opacity .4s ease,transform .4s ease;}',
      '.tg-rp-aviso::after{content:"";position:absolute;left:50%;top:100%;margin-left:-5px;border:5px solid transparent;border-top-color:rgba(20,20,24,.72);}',
      '.tg-rp-aviso.tg-rp-aviso-fuera{opacity:0;transform:translate(-50%,6px);}',
      'html.tg-blur-media .tg-rp-in:not(#_):not(#__),html.tg-blur-media .tg-rp-disco:not(#_):not(#__),html.tg-blur-media .tg-rp-aviso:not(#_):not(#__){background:rgba(20,20,24,.5) !important;-webkit-backdrop-filter:blur(8px) !important;backdrop-filter:blur(8px) !important;}',
      'html[data-tema="claro"].tg-blur-media .tg-rp-in:not(#_):not(#__){background:rgba(255,255,255,.7) !important;}',
      'html.tg-rp-sorpresa .tg-rp,html.tg-rp-sorpresa .tg-rp-disco{opacity:0 !important;pointer-events:none !important;}',
      'html.tg-rp-sorpresa .tg-mini{display:none !important;}',
      '.tg-mini{animation:tg-rp-disco-in .45s ease;}',
      '.tg-rp-disco{position:fixed;z-index:2147481000;padding:0;border:0;border-radius:50%;overflow:hidden;cursor:pointer;display:grid;place-items:center;color:#fff;background:rgba(20,20,24,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);box-shadow:0 6px 18px rgba(0,0,0,.35);animation:tg-rp-disco-in .35s ease;-webkit-tap-highlight-color:transparent;}',
      '.tg-rp-disco[hidden]{display:none !important;}.tg-rp-disco:active{transform:scale(.92);}',
      '.tg-rp-disco img{width:calc(100% - 10px);height:calc(100% - 10px);object-fit:cover;border-radius:50%;animation:tg-rp-gira 6s linear infinite;animation-play-state:paused;}',
      '.tg-rp-disco svg{width:55%;height:55%;fill:currentColor;animation:tg-rp-gira 6s linear infinite;animation-play-state:paused;}',
      '.tg-rp-disco.tg-rp-disco-gira img,.tg-rp-disco.tg-rp-disco-gira svg{animation-play-state:running;}',
      '@keyframes tg-rp-gira{to{transform:rotate(360deg);}}',
      '@keyframes tg-rp-disco-in{from{opacity:0;transform:scale(.6);}to{opacity:1;transform:none;}}',
      '@keyframes tg-rp-disco-rebote{0%{opacity:0;transform:scale(.15);filter:brightness(2.6);box-shadow:0 0 0 0 rgba(255,255,255,.0);}35%{opacity:1;transform:scale(1.32);filter:brightness(2);box-shadow:0 0 26px 10px rgba(255,255,255,.6);}58%{transform:scale(.86);filter:brightness(1.45);box-shadow:0 0 16px 5px rgba(255,255,255,.3);}78%{transform:scale(1.09);filter:brightness(1.15);}90%{transform:scale(.97);filter:brightness(1.05);}100%{opacity:1;transform:scale(1);filter:none;box-shadow:0 6px 18px rgba(0,0,0,.35);}}',
      '.tg-rp-disco.tg-rp-disco-rebote{animation:tg-rp-disco-rebote .85s cubic-bezier(.3,.7,.4,1) both;}',
      '@media (prefers-reduced-motion:reduce){.tg-rp-disco img,.tg-rp-disco svg{animation:none;}}',
      '@keyframes tg-rp-entra{from{opacity:0;transform:translate(-50%,14px);}to{opacity:1;transform:translate(-50%,0);}}',
      '@media (prefers-reduced-motion:reduce){.tg-rp{animation:none;}}',
      '.tg-rp-in{transform:translateX(var(--tg-rp-dx,0px));transition:transform .22s cubic-bezier(.22,1,.36,1);}',
      '.tg-rp.tg-rp-arrastra .tg-rp-in{transition:none;}',
      '.tg-rp.tg-rp-sale-izq .tg-rp-in{transition:transform .17s ease-in,opacity .17s ease-in;transform:translateX(-118%);opacity:0;}',
      '.tg-rp.tg-rp-sale-der .tg-rp-in{transition:transform .17s ease-in,opacity .17s ease-in;transform:translateX(118%);opacity:0;}',
      '.tg-rp.tg-rp-sinentra{animation:none;}',
      '.tg-mini.tg-mini-quieto{animation:none !important;}',
      '.tg-rp-tit,.tg-rp-sub,.tg-mini-tit,.tg-mm-tit,.tg-mm-sub{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;}',
      '@keyframes tg-rp-capsula{0%{opacity:1;transform:translate(var(--tg-c-tx),var(--tg-c-ty)) scale(0.1);filter:brightness(0.5);animation-timing-function:cubic-bezier(.45,0,.75,.55);}30%{opacity:0.35;transform:translate(calc(var(--tg-c-tx) * -0.08),40px) scale(0.4);filter:brightness(1.5);animation-timing-function:cubic-bezier(.2,.55,.35,1);}62%{opacity:1;filter:brightness(2.4);transform:translate(0px,-14px) scale(1.06);animation-timing-function:cubic-bezier(.35,0,.25,1);}100%{opacity:1;filter:none;transform:none;}}',
      '@keyframes tg-rp-capsula-blur{0%{transform:translate(var(--tg-c-tx),var(--tg-c-ty)) scale(0.1);filter:blur(40px) brightness(0.5);animation-timing-function:cubic-bezier(.45,0,.75,.55);}30%{transform:translate(calc(var(--tg-c-tx) * -0.08),40px) scale(0.4);filter:blur(30px) brightness(1.5);animation-timing-function:cubic-bezier(.2,.55,.35,1);}62%{filter:blur(8px) brightness(1.8);transform:translate(0px,-14px) scale(1.06);animation-timing-function:cubic-bezier(.35,0,.25,1);}100%{filter:none;transform:none;}}',
      '.tg-rp-in.tg-rp-capsula{animation:tg-rp-capsula .9s linear;}',
      'html:not(.tg-blur-baja):not(.tg-blur-media) .tg-rp-in.tg-rp-capsula{animation-name:tg-rp-capsula-blur;}',
      '@media (prefers-reduced-motion:reduce){.tg-rp-in.tg-rp-capsula{animation:none;}}',
      '.tg-rp-in.tg-rp-entra-der{animation:tg-rp-lado-der .28s cubic-bezier(.22,1,.36,1) backwards;}',
      '.tg-rp-in.tg-rp-entra-izq{animation:tg-rp-lado-izq .28s cubic-bezier(.22,1,.36,1) backwards;}',
      '@keyframes tg-rp-lado-der{from{opacity:0;transform:translateX(118%);}to{opacity:1;transform:none;}}',
      '@keyframes tg-rp-lado-izq{from{opacity:0;transform:translateX(-118%);}to{opacity:1;transform:none;}}',
      '@media (prefers-reduced-motion:reduce){.tg-rp-in.tg-rp-entra-der,.tg-rp-in.tg-rp-entra-izq{animation:none;}}',
      '.tg-mini-tocable{cursor:pointer;}',
      'html.tg-rp-sorpresa .tg-mm{display:none !important;}',
      // reproductor grande al centro de la pantalla. Fondo de atrás: SIN teñir (transparente); su blur solo en calidad Alta
      '.tg-mm{position:fixed;inset:0;z-index:2147481500;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;background:transparent;opacity:0;visibility:hidden;pointer-events:none;color:#fff;font:400 15px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;transition:opacity .32s ease,visibility 0s linear .32s;}',
      '.tg-mm.tg-mm-abierto{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .32s ease,visibility 0s linear 0s;}',
      'html:not(.tg-blur-baja):not(.tg-blur-media) .tg-mm{-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);}', // mismo desenfoque que el fondo de bienvenida
      // ventana: baja = sólida; media y alta = marco con fondo teñido semitransparente + blur
      '.tg-mm-card{display:flex;flex-direction:column;width:min(92vw,380px);max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;padding:12px 18px 20px;border-radius:30px;background:var(--tg-panel-gris,#1e1f22);border:1px solid rgba(255,255,255,.16);box-shadow:0 18px 50px rgba(0,0,0,.4),0 3px 12px rgba(0,0,0,.25);transform:translateY(18px) scale(.92);opacity:0;transition:transform .45s cubic-bezier(.2,.9,.25,1.05),opacity .3s ease;}',
      '.tg-mm-abierto .tg-mm-card{transform:none;opacity:1;}',
      'html:not(.tg-blur-baja) .tg-mm-card{background:rgba(20,20,24,.5);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);}',
      'html[data-tema="claro"]:not(.tg-blur-baja) .tg-mm-card{background:rgba(255,255,255,.7);color:#1f1f1f;border-color:rgba(0,0,0,.12);}',
      'html[data-tema="claro"].tg-blur-baja .tg-mm-card{background:#f4f4f6;color:#1f1f1f;border-color:rgba(0,0,0,.12);}',
      'html.tg-blur-media .tg-mm-card:not(#_):not(#__){background:rgba(20,20,24,.5) !important;-webkit-backdrop-filter:blur(14px) !important;backdrop-filter:blur(14px) !important;}',
      'html[data-tema="claro"].tg-blur-media .tg-mm-card:not(#_):not(#__){background:rgba(255,255,255,.7) !important;}',
      '.tg-mm-top{display:flex;align-items:center;justify-content:space-between;gap:8px;}',
      '.tg-mm-lbl{font-size:12px;letter-spacing:.06em;text-transform:uppercase;opacity:.7;}',
      '.tg-mm-art{align-self:center;width:min(100%,300px,42vh);aspect-ratio:1;margin:10px 0 18px;border-radius:22px;overflow:hidden;background:rgba(128,128,128,.3);display:grid;place-items:center;box-shadow:0 12px 32px rgba(0,0,0,.4);transform:scale(.75);transition:transform .55s cubic-bezier(.2,.9,.25,1.12) .05s;}',
      '.tg-mm-abierto .tg-mm-art{transform:scale(1);}',
      '.tg-mm-art img{width:100%;height:100%;object-fit:cover;}.tg-mm-art svg{width:42%;height:42%;fill:currentColor;opacity:.9;}',
      '.tg-mm-tit{text-align:center;font-weight:600;font-size:18px;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
      '.tg-mm-sub{text-align:center;font-size:14px;opacity:.7;margin-top:3px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}.tg-mm-sub:empty{display:none;}',
      '.tg-mm-barra{position:relative;height:26px;margin-top:14px;cursor:pointer;touch-action:none;}',
      '.tg-mm-barra::before{content:"";position:absolute;left:0;right:0;top:50%;height:5px;margin-top:-2.5px;border-radius:3px;background:rgba(128,128,128,.4);}',
      '.tg-mm-prog{position:absolute;left:0;top:50%;height:5px;margin-top:-2.5px;width:0;border-radius:3px;background:currentColor;pointer-events:none;}',
      '.tg-mm-tiempos{display:flex;justify-content:space-between;font-size:12px;opacity:.75;font-variant-numeric:tabular-nums;margin-top:-2px;}',
      '.tg-mm-ctl{display:flex;align-items:center;justify-content:center;gap:20px;margin-top:14px;}',
      '.tg-mm-btn{flex:none;width:48px;height:48px;border:0;border-radius:50%;background:rgba(128,128,128,.28);color:inherit;display:grid;place-items:center;cursor:pointer;padding:0;transition:transform .15s ease,filter .15s ease;}',
      '.tg-mm-btn:hover{filter:brightness(1.15);}.tg-mm-btn:active{transform:scale(.93);}.tg-mm-btn:focus-visible{outline:2px solid currentColor;outline-offset:2px;}',
      '.tg-mm-btn svg{width:24px;height:24px;fill:currentColor;pointer-events:none;}',
      '.tg-mm-play{width:66px;height:66px;background:var(--tg-burbuja-bg,rgba(0,89,255,.7));color:var(--tg-burbuja-texto,#fff);}.tg-mm-play svg{width:32px;height:32px;}',
      '.tg-mm-chico{width:38px;height:38px;background:transparent;}.tg-mm-chico svg{width:20px;height:20px;}',
      '@media (prefers-reduced-motion:reduce){.tg-mm,.tg-mm-card,.tg-mm-art{transition:none !important;}}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(cssRp);
    setInterval(colocarMini, 1000);
    setInterval(() => { if (!document.hidden) ubicarFlot(); }, 300);
    window.addEventListener('resize', ubicarFlot);
    window.addEventListener('orientationchange', () => setTimeout(ubicarFlot, 250));
    function engancharPista(a, nombre) { // al abrir un archivo: el visor toma el mando del mismo audio sin cortes; un video calla la música de fondo
      const m = a.media; if (!m) return;
      if (a.tipo === 'audio') { if (pista && pista.nombre === nombre) quitarMini(); return; }
      m.addEventListener('play', () => { if (pista) cerrarPista(); });
    }

    function infoSlide(s) {
      for (const d of s.children) {
        const t = (d.textContent || '').trim();
        if (d.tagName === 'DIV' && t.startsWith('{') && t.includes('"title"')) { try { return JSON.parse(t); } catch (e) { return null; } }
      }
      return null;
    }
    function slideActivo() {
      // el slide activo es el que tiene la info del archivo abierto (#drive-active-item-info); si no, el primero que no esté escondido
      const act = document.querySelector('immersive-panel .drive-viewer #drive-active-item-info');
      if (act && act.parentElement && act.parentElement.matches('.drive-viewer-carousel-slide')) return act.parentElement;
      return Array.from(document.querySelectorAll('immersive-panel .drive-viewer .drive-viewer-carousel-slide')).find((x) => x.style.display !== 'none' && getComputedStyle(x).display !== 'none') || null;
    }
    // ---- DESCARGAR el archivo (con el botón nativo de «Descargar», como el del menú), vigilar la descarga y pasarlo a la caché ----
    // En la extensión, background.js detecta la descarga, la baja con sus permisos y manda los trozos por un puerto; cuando queda
    // guardado en la caché se le avisa y borra la copia del dispositivo. Sin extensión (app móvil) se hace la descarga normal.
    const MIME_EXT = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', flac: 'audio/flac', mp4: 'video/mp4', m4v: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime' };
    // la app (Dart) baja el archivo y lo manda por aquí: avance, trozos en base64 y fin (se guarda en la caché y se confirma a Dart)
    let recibo = null;
    window.tgMediosApp = {
      progreso: (n, total) => { if (!recibo) return; clearTimeout(recibo.reloj); recibo.estado('Descargando… ' + (total ? Math.round(n / total * 100) + ' %' : (n / 1048576).toFixed(1) + ' MB')); },
      dato: (b) => { if (!recibo) return false; clearTimeout(recibo.reloj); const bin = atob(b), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); recibo.partes.push(u8); return true; },
      fin: async (mime) => {
        const r = recibo; if (!r) return false;
        clearTimeout(r.reloj); r.estado('Agregando a Gemini Vibes…');
        const ext = (r.nombre.match(/\.([a-z0-9]+)$/i) || [])[1] || '', tipoM = /^(audio|video)\//.test(mime || '') ? mime : (MIME_EXT[ext.toLowerCase()] || '');
        await guardar(new File(r.partes, r.nombre, { type: tipoM }));
        const reg = await leer(r.nombre), ok = !!(reg && reg.blob);
        recibo = null; r.fin(ok); return ok; // Dart solo da por buena la descarga si quedó en la caché
      },
      error: () => { const r = recibo; recibo = null; if (r) { clearTimeout(r.reloj); r.fin(false); } }
    };
    async function descargarYGuardar(caja, nombre, boton) {
      const aviso = caja.querySelector('.tg-media-aviso'), estado = (t) => { if (aviso) aviso.textContent = t; };
      const nativo = document.querySelector('immersive-panel .drive-viewer-toolstrip-rgt-panel .drive-viewer-custom-button:has(.drive-viewer-download-icon)');
      if (!nativo) { estado('No se encontró el botón de descargar de este archivo.'); return; }
      const pulsarNativo = () => ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach((t) => { try { nativo.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window })); } catch (e) { /* nada */ } });
      boton.disabled = true; estado('Descargando…');
      let puerto = null;
      try { if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.connect) puerto = chrome.runtime.connect({ name: 'tg-descarga' }); } catch (e) { puerto = null; }
      let ok = false;
      if (puerto) {
        ok = await new Promise((fin) => {
          const partes = []; let listo = false;
          const acabar = (r) => { if (listo) return; listo = true; clearTimeout(reloj); fin(r); };
          const reloj = setTimeout(() => acabar(false), 15000); // el fondo no encontró la descarga
          puerto.onMessage.addListener(async (m) => {
            if (!m || listo) return;
            if (m.t === 'inicio') clearTimeout(reloj);
            else if (m.t === 'prog') estado('Descargando… ' + (m.total ? Math.round(m.n / m.total * 100) + ' %' : (m.n / 1048576).toFixed(1) + ' MB'));
            else if (m.t === 'dato') { const bin = atob(m.b), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); partes.push(u8); }
            else if (m.t === 'error') { console.warn('[Gemini Vibes] descarga', m.msg); acabar(false); }
            else if (m.t === 'fin') {
              estado('Agregando a Gemini Vibes…');
              const ext = (nombre.match(/\.([a-z0-9]+)$/i) || [])[1] || '', tipoM = /^(audio|video)\//.test(m.mime || '') ? m.mime : (MIME_EXT[ext.toLowerCase()] || '');
              await guardar(new File(partes, nombre, { type: tipoM }));
              const reg = await leer(nombre);
              if (reg && reg.blob) { try { puerto.postMessage({ t: 'guardado' }); } catch (e) { /* nada */ } acabar(true); } else acabar(false); // solo si quedó en la caché se borra del dispositivo
            }
          });
          puerto.onDisconnect.addListener(() => acabar(false));
          puerto.postMessage({ t: 'armar' });
          pulsarNativo();
        });
        try { puerto.disconnect(); } catch (e) { /* nada */ }
      } else {
        let acepta = false; // app móvil: Dart baja el archivo y lo manda por tgMediosApp
        try { const fl = window.flutter_inappwebview; if (ES_APP_FLUTTER && fl && fl.callHandler) acepta = (await fl.callHandler('tgDocAccion', 'cache')) === true; } catch (e) { /* app sin el manejador */ }
        if (acepta) {
          ok = await new Promise((fin) => {
            let listo = false, reloj = null;
            const acabar = (r) => { if (listo) return; listo = true; clearTimeout(reloj); fin(r); };
            reloj = setTimeout(() => { recibo = null; acabar(false); }, 20000); // Dart no empezó a mandar el archivo
            recibo = { nombre: nombre, partes: [], estado: estado, fin: acabar, reloj: reloj };
            pulsarNativo();
          });
        } else pulsarNativo();
      }
      if (ok) { quitar(); await revisar(); return; } // ya está en la caché: se muestra el reproductor
      // respaldo: la descarga normal queda en el dispositivo; al terminar se elige el archivo para pasarlo a la caché
      estado('La descarga quedó en el dispositivo. Cuando termine, elige el archivo descargado para agregarlo.');
      const sel = el('button', 'tg-media-descargar', 'Elegir archivo descargado'); sel.type = 'button';
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'audio/*,video/*';
      inp.addEventListener('change', async () => { const f = inp.files && inp.files[0]; if (!f) return; estado('Agregando a Gemini Vibes…'); await guardar(new File([f], nombre, { type: f.type })); quitar(); await revisar(); });
      sel.addEventListener('click', () => inp.click());
      boton.replaceWith(sel);
    }
    let buscando = '';
    async function revisar() {
      const s = slideActivo(), info = s && infoSlide(s);
      const nombre = info && info.title ? info.title : '', tipo = nombre ? tipoDe(nombre, info.mimeType) : '';
      if (!tipo) { quitar(); return; }
      if (actual && actual.nombre === nombre && actual.slide === s && actual.caja.isConnected) return;
      quitar();
      if (buscando === nombre) return;
      buscando = nombre;
      const reg = await leer(nombre);
      buscando = '';
      if (slideActivo() !== s) return; // ya cambió de archivo mientras se buscaba
      const caja = el('div', 'tg-media' + (reg && tipo === 'video' ? ' tg-media-video' : ''));
      caja.setAttribute('data-lenis-prevent', '');
      actual = { nombre: nombre, slide: s, caja: caja, media: null, url: '', tipo: tipo };
      if (reg && reg.blob) { Object.assign(actual, reproductor(caja, reg, nombre, tipo)); engancharPista(actual, nombre); }
      else {
        caja.appendChild(el('div', 'tg-media-aviso', 'Gemini Vibes puede ofrecerte reproducción de archivos de audio, pero primero tendrás que descargar el archivo'));
        const bd = el('button', 'tg-media-descargar', 'Descargar'); bd.type = 'button';
        bd.addEventListener('click', () => descargarYGuardar(caja, nombre, bd));
        caja.appendChild(bd);
      }
      s.appendChild(caja);
    }
    setInterval(() => { if (!document.hidden) revisar().catch((e) => console.warn('[Gemini Vibes] reproductor', e)); }, 400);
    // ---- API para otros módulos (la usa «tgLetraCanciones», más abajo) ----
    async function nombres() { // nombres de los archivos de AUDIO guardados en la caché
      try {
        const d = await db();
        const todos = await new Promise((ok) => { const r = d.transaction('archivos').objectStore('archivos').getAllKeys(); r.onsuccess = () => ok(r.result || []); r.onerror = () => ok([]); });
        return todos.map(String).filter((n) => tipoDe(n, '') === 'audio');
      } catch (e) { return []; }
    }
    function estadoPista() { return unico.media && unico.nombre ? { nombre: unico.nombre, sonando: !unico.media.paused && !unico.media.ended } : null; }
    // suena una canción de la caché con el audio único; si ya es la que está cargada, pausa / continúa
    // listaCola (opcional): [{ nombre, etiqueta }] con las canciones de la nota en el orden del texto; sin ella no hay cola
    async function reproducirFondo(nombre, etiqueta, sorpresa, listaCola, desde) { // desde (opcional): {left, top, width, height} de la cápsula pulsada
      const ocultoAntes = !!(pista && pista.flotOculto);
      origenAnim = desde && (!pista || ocultoAntes) ? { r: { left: desde.left, top: desde.top, width: desde.width, height: desde.height }, ts: performance.now(), t0: 0 } : null; // si el reproductor no estaba abierto o estaba oculto
      if (desde && ocultoAntes && pista.nombre === nombre && unico.nombre === nombre && pista.flot) { // misma canción con el flotante oculto: vuelve a salir con su animación (sin pausar)
        pista.flotOculto = false; ubicarFlot();
        origenAnim.t0 = performance.now(); pista.flot.classList.add('tg-rp-sinentra'); pista.flot.style.transition = 'none';
        animarEntrada(pista.flot, origenAnim.r, 0);
        if (unico.media && unico.media.paused) unico.media.play().catch(() => {});
        return true;
      }
      if (pista && ocultoAntes && pista.nombre !== nombre) pista.flotOculto = false; // otra canción: sale visible
      const i = Array.isArray(listaCola) ? listaCola.findIndex((x) => x && x.nombre === nombre) : -1;
      cola = i >= 0 && listaCola.length > 1 ? { lista: listaCola.map((x) => ({ nombre: x.nombre, etiqueta: x.etiqueta || '' })), i: i } : null;
      return sonar(nombre, etiqueta, sorpresa);
    }
    async function sonar(nombre, etiqueta, sorpresa) {
      if (unico.media && unico.nombre === nombre && unico.media.getAttribute('src')) { if (unico.media.paused) await unico.media.play().catch(() => {}); else unico.media.pause(); return true; }
      const reg = await leer(nombre);
      if (!reg || !reg.blob) return false;
      cargarAudio(nombre, reg.blob);
      if (etiqueta) unico.titulo = etiqueta; // desde el TXT: el nombre de la etiqueta hasta que lleguen los metadatos del mp3
      if (actual && actual.nombre === nombre) quitarMini(); else pasarAFondo(); // si su visor está abierto, él lleva el mando; si no, los minis
      if (sorpresa) { // entra con fade de volumen de 2 s y los minis no se ven mientras tanto
        const m = unico.media, vol = m.volume > 0 ? m.volume : 1;
        m.volume = 0;
        document.documentElement.classList.add('tg-rp-sorpresa');
        const t0 = performance.now(), DUR = 2000;
        const paso = (t) => {
          if (unico.media !== m || unico.nombre !== nombre) { m.volume = vol; return; }
          const k = Math.min(1, (t - t0) / DUR);
          m.volume = vol * k * k; // curva suave (el oído percibe mejor así)
          if (k < 1) requestAnimationFrame(paso);
        };
        requestAnimationFrame(paso);
        setTimeout(() => { document.documentElement.classList.remove('tg-rp-sorpresa'); m.volume = vol; }, DUR);
      }
      try { await unico.media.play(); } catch (e) { console.warn('[Gemini Vibes] no se pudo reproducir', nombre, e); document.documentElement.classList.remove('tg-rp-sorpresa'); }
      metadatosFondo(nombre, reg); // portada, título y artista: llegan después y los minis se actualizan solos
      return true;
    }
    // METADATOS al sonar desde el TXT: SOLO la etiqueta ID3 del mp3. Sin etiqueta no se busca nada en internet: queda el nombre de la etiqueta del TXT y la nota
    async function metadatosFondo(nombre, reg) {
      try {
        const t = await leerID3(reg.blob);
        if (unico.nombre !== nombre || !(t.titulo || t.artista || t.img)) return;
        if (t.titulo) unico.titulo = t.titulo;
        if (t.artista) unico.artista = t.artista;
        if (t.img) { if (unico.urlPortada) URL.revokeObjectURL(unico.urlPortada); unico.urlPortada = URL.createObjectURL(t.img); }
        if (pista && pista.nombre === nombre) pasarAFondo(); // se vuelven a armar los minis con los datos
      } catch (e) { console.warn('[Gemini Vibes] metadatos', nombre, e); }
    }
    // control del audio único desde cualquier parte (otros módulos o la consola): __tgMedios.audio.alternar() / atras() / adelante() / cerrar()
    const audio = {
      alternar: () => { const m = unico.media; if (m && unico.nombre) { if (m.paused) m.play().catch(() => {}); else m.pause(); } },
      atras: () => { const m = unico.media; if (m && unico.nombre) m.currentTime = Math.max(0, m.currentTime - 10); },
      adelante: () => { const m = unico.media; if (m && unico.nombre) { const d = m.duration; m.currentTime = isFinite(d) ? Math.min(d, m.currentTime + 10) : m.currentTime + 10; } },
      cerrar: () => cerrarPista(),
      estado: estadoPista,
      // para la pantalla de música del cubo: datos de la canción, posición, ir a una fracción, avisos de cambios e iconos
      hay: () => !!(unico.media && unico.nombre),
      info: () => ({ nombre: unico.nombre, titulo: unico.titulo, artista: fmtArtista(unico.artista), portada: unico.urlPortada }),
      tiempos: () => { const m = unico.media; return m && unico.nombre ? { t: m.currentTime, d: m.duration, suena: !m.paused && !m.ended } : { t: 0, d: NaN, suena: false }; },
      ir: (f) => { const m = unico.media; if (m && unico.nombre && isFinite(m.duration) && m.duration > 0) m.currentTime = Math.max(0, Math.min(1, f)) * m.duration; },
      suscribir: (fn) => { oyentes.add(fn); return () => oyentes.delete(fn); },
      icono: (k) => icono(I[k])
    };
    async function borrar(nombre) {
      if (unico.nombre === nombre) cerrarPista();
      const d = await db();
      await new Promise((ok) => { const t = d.transaction('archivos', 'readwrite'); t.objectStore('archivos').delete(nombre); t.oncomplete = ok; t.onerror = ok; });
    }
    async function metaDe(nombre) { // título y artista de la etiqueta ID3 (se lee una vez y se guarda en el registro)
      const reg = await leer(nombre); if (!reg || !reg.blob) return { titulo: '', artista: '' };
      if (reg.revisadoId3 === 2) return { titulo: reg.id3Titulo || '', artista: reg.id3Artista || '' };
      const t = await leerID3(reg.blob);
      actualizar(nombre, { revisadoId3: 2, id3Img: !!t.img, id3Titulo: t.titulo || '', id3Artista: t.artista || '' });
      metaCache.set(nombre, { titulo: t.titulo || '', artista: t.artista || '' });
      return { titulo: t.titulo || '', artista: t.artista || '' };
    }
    async function portadaId3(nombre) {
      const reg = await leer(nombre); if (!reg || !reg.blob) return '';
      if (reg.revisadoId3 === 2) { metaCache.set(nombre, { titulo: reg.id3Titulo || '', artista: fmtArtista(reg.id3Artista) }); if (!reg.id3Img) return ''; }
      const t = await leerID3(reg.blob);
      if (reg.revisadoId3 !== 2) { actualizar(nombre, { revisadoId3: 2, id3Img: !!t.img, id3Titulo: t.titulo || '', id3Artista: t.artista || '' }); metaCache.set(nombre, { titulo: t.titulo || '', artista: t.artista || '' }); }
      return t.img ? URL.createObjectURL(t.img) : '';
    }
    window.__tgMedios = { metaDe: metaDe, meta: (n) => metaCache.get(n) || null, fmtArtista: fmtArtista, borrar: borrar, portadaId3, guardarArchivo: guardar, revisar: revisar, leer: leer, nombres: nombres, estadoPista: estadoPista, reproducirFondo: reproducirFondo, audio: audio }; // para otros módulos y para revisar desde la consola
  })();

  // ============================================================================================
  // CANCIONES DENTRO DE LOS TXT (visor de TXT del immersive panel)
  // - Cada ~0,7 s se revisan los <pre class="drive-viewer-text-page"> abiertos. Por cada canción de AUDIO guardada en la caché de la
  //   extensión (IndexedDB «tg-medios», la misma del reproductor de arriba) se toma el NOMBRE DEL ARCHIVO y se busca en el texto
  //   esa secuencia de palabras (misma idea que el visor de prueba con SONG_FILENAME, pero una vez por cada canción guardada).
  // - Cómo se compara: palabras completas (sin mayúsculas ni tildes), nunca fragmentos de letras. Del nombre del archivo se arman
  //   PARES de palabras seguidas; si un par aparece seguido en el TXT hay coincidencia, y los pares que se encadenan
  //   («bobo me» + «me tienes») se juntan en UNA sola cápsula («bobo me tienes»).
  //   · El nombre se corta en los guiones, paréntesis y corchetes, y en palabras de relleno (lyric, visualizer, official, video, mp3…),
  //     para no inventar pares entre partes distintas del título («Tienes - Jasiel» no es un par).
  //   · Un nombre de una sola palabra no resalta nada (saldría en cualquier parte del texto).
  //   · Si dos canciones coinciden en el mismo lugar gana la que cubre más palabras.
  //   · PALABRAS MAL ESCRITAS: si una palabra del TXT no existe en ninguna canción pero se PARECE a una del nombre («malboro» ~ «marlboro»),
  //     se toma como esa palabra y se detecta igual. Se permiten errores según el largo de la palabra de la canción: hasta 3 letras ninguno,
  //     de 4 a 7 uno, de 8 en adelante dos (insertar, borrar, cambiar o intercambiar dos letras seguidas). Si la palabra del TXT ya es una
  //     palabra exacta de alguna canción NO se corrige. Las palabras sueltas («Aura») solo aceptan parecido si miden 6+ letras y con UN error.
  //   · CONTEXTO DEL DOCUMENTO: si un par del nombre de una canción («Fuerza Regida») se repite 3 veces o más en TODO el texto (o una palabra de
  //     esos pares con 5+ letras; constante REPETIDAS), se entiende que el documento habla de eso y las palabras SUELTAS de las canciones que lo
  //     llevan («TQM - Fuerza Regida» -> «TQM») se detectan en cualquier parte, sin pedir que el artista esté a menos de 5 palabras.
  //     DENTRO DE LA CÁPSULA la palabra se ve ya corregida («Marlboro Rojo»), con las mayúsculas del texto y las tildes del nombre del archivo.
  //     Es solo visual (CSS con ::before): el texto del TXT NO se modifica, copiar da lo que dice el archivo, y el globito de la cápsula
  //     dice qué escribía el texto. Para ajustar la tolerancia: «tope».
  // - La coincidencia se envuelve en una cápsula del color de TU burbuja (--tg-burbuja-bg / --tg-burbuja-texto; si no la personalizaste,
  //   el azul original) con una nota musical. El texto no cambia: se puede seleccionar y copiar igual.
  // - Clic (o Enter/Espacio) en la cápsula: la canción suena en SEGUNDO PLANO en el mini reproductor del menú lateral. Otro clic
  //   en la misma cápsula pausa / continúa. Mientras suena, la cápsula late.
  // - Sin innerHTML (Gemini usa Trusted Types): todo se crea con createElement / Range.
  // ============================================================================================
  (function tgLetraCanciones() {
    const SEL = 'pre.drive-viewer-text-page';
    const CLASE = 'tg-letra-cancion';
    const RUIDO = new Set(['official', 'oficial', 'video', 'videoclip', 'audio', 'lyric', 'lyrics', 'letra', 'visualizer', 'hd', '4k', 'remaster', 'remastered', 'vivo', 'live', 'mp3', 'spotisaver']);
    const VACIAS = new Set(['a', 'al', 'con', 'de', 'del', 'e', 'el', 'en', 'la', 'las', 'lo', 'los', 'me', 'mi', 'o', 'por', 'que', 'se', 'su', 'te', 'tu', 'un', 'una', 'y', 'the', 'of', 'to', 'in', 'and', 'my', 'me', 'you', 'i']);
    const PALABRA = /[\p{L}\p{N}]+/gu;
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

    // ---- pares de palabras de un nombre de archivo ----
    function paresDe(nombre) {
      const base = nombre.replace(/\.[^.]+$/, '').replace(/_/g, ' ');
      const pares = new Set(), solas = new Set(); // solas: segmentos de una sola palabra («Aura - Omar Camacho» -> aura)
      for (const seg of base.split(/[-–—|()\[\]{}•·~:]+/)) {
        let corrida = [];
        const cerrar = () => {
          for (let i = 0; i + 1 < corrida.length; i++) {
            const a = corrida[i], b = corrida[i + 1];
            if (a.length + b.length < 5 || (VACIAS.has(a) && VACIAS.has(b))) continue;
            pares.add(a + '|' + b);
          }
          if (corrida.length === 1 && corrida[0].length >= 3 && !VACIAS.has(corrida[0])) solas.add(corrida[0]);
          corrida = [];
        };
        for (const m of seg.matchAll(PALABRA)) { const w = norm(m[0]); if (RUIDO.has(w)) cerrar(); else corrida.push(w); }
        cerrar();
      }
      return { pares: pares, solas: solas };
    }
    // ---- índice: par -> canciones que lo tienen ----
    let indice = { id: 0, firma: '', nombres: [], mapa: new Map(), solas: new Map(), vocab: new Set(), lista: [], cache: new Map(), mostrar: new Map(), ctx: new Map() };
    const REPETIDAS = 3; // veces que tiene que repetirse en TODO el texto un par (o palabra) del nombre de una canción para considerar que el documento habla de ella
    function construirIndice(nombres, metas) {
      const mapa = new Map(), solas = new Map(), vocab = new Set(), mostrar = new Map(), ctx = new Map(); // ctx: canción -> palabras de sus pares («fuerza», «regida») // mostrar: palabra sin tildes -> cómo se escribe en el nombre del archivo
      nombres.forEach((n, k) => { for (const m of n.replace(/\.[^.]+$/, '').matchAll(PALABRA)) { const kn = norm(m[0]); if (!mostrar.has(kn)) mostrar.set(kn, m[0].toLowerCase()); } const mt = metas && metas.get(n);
        // con metadatos de ARTISTA: los pedazos del nombre del archivo que son solo el artista («Fuerza Regida - 3 TROKAS») no sirven para detectar; el artista se busca después, junto a la canción
        let nombreBase = n;
        if (mt && mt.artista) {
          const aw = new Set(); for (const m of mt.artista.matchAll(PALABRA)) aw.add(norm(m[0]));
          const segs = n.replace(/\.[^.]+$/, '').replace(/_/g, ' ').split(/([-–—|()\[\]{}•·~:]+)/);
          const bien = segs.filter((sg, ix) => { if (ix % 2) return true; const ws = Array.from(sg.matchAll(PALABRA), (m) => norm(m[0])); return !ws.length || !ws.every((w) => aw.has(w)); });
          nombreBase = bien.join('') + '.mp3';
        }
        const d = paresDe(nombreBase);
        { // palabras de contexto: todo el nombre del archivo + el artista de los metadatos (el artista ya no forma pares, pero sí cuenta para saber de qué habla el documento)
          const fuente = n.replace(/\.[^.]+$/, '').replace(/_/g, ' ') + ' ' + (mt ? (mt.artista || '') + ' ' + (mt.titulo || '') : '');
          for (const m of fuente.matchAll(PALABRA)) { const w = norm(m[0]); if (w.length >= 4 && !VACIAS.has(w) && !RUIDO.has(w) && w !== 'spotidownloader' && w !== 'spotisaver') { if (!ctx.has(k)) ctx.set(k, new Set()); ctx.get(k).add(w); } }
        }
        if (mt && (mt.titulo || mt.artista)) { // METADATOS del mp3: artista y título se agregan como partes del nombre (el texto del ID3 puede traer varios artistas separados por / ; ,)
          const d2 = paresDe((mt.titulo || '') + '.mp3');
          d2.pares.forEach((p) => d.pares.add(p)); d2.solas.forEach((p) => d.solas.add(p));
          for (const m of ((mt.artista || '') + ' ' + (mt.titulo || '')).matchAll(PALABRA)) { const kn = norm(m[0]); if (!mostrar.has(kn)) mostrar.set(kn, m[0].toLowerCase()); }
        }
        for (const p of d.pares) { if (!mapa.has(p)) mapa.set(p, []); mapa.get(p).push(k); for (const w of p.split('|')) { vocab.add(w); if (!ctx.has(k)) ctx.set(k, new Set()); ctx.get(k).add(w); } } for (const w of d.solas) { if (!solas.has(w)) solas.set(w, []); solas.get(w).push(k); vocab.add(w); } });
      indice = { id: indice.id + 1, metas: metas || new Map(), firma: nombres.map((n) => { const m = metas && metas.get(n); return n + (m ? '\u0001' + m.artista + '\u0001' + m.titulo : ''); }).join('\n'), nombres: nombres, mapa: mapa, solas: solas, vocab: vocab, lista: Array.from(vocab), cache: new Map(), mostrar: mostrar, ctx: ctx };
    }
    // ---- PALABRAS PARECIDAS (por si en el TXT está mal escrita: «malboro» -> «marlboro») ----
    // Distancia de Damerau-Levenshtein (insertar, borrar, cambiar o intercambiar dos letras seguidas) con tope: si ya pasó el tope se corta.
    function dist(a, b, max) {
      const la = a.length, lb = b.length;
      if (Math.abs(la - lb) > max) return max + 1;
      let p2 = null, p1 = new Array(lb + 1), c = new Array(lb + 1);
      for (let j = 0; j <= lb; j++) p1[j] = j;
      for (let i = 1; i <= la; i++) {
        c[0] = i; let min = c[0];
        for (let j = 1; j <= lb; j++) {
          let v = Math.min(p1[j] + 1, c[j - 1] + 1, p1[j - 1] + (a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1));
          if (i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) v = Math.min(v, p2[j - 2] + 1);
          c[j] = v; if (v < min) min = v;
        }
        if (min > max) return max + 1;
        p2 = p1; p1 = c; c = new Array(lb + 1);
      }
      return p1[lb];
    }
    // errores permitidos según el largo de la palabra DE LA CANCIÓN: hasta 3 letras ninguno, de 4 a 7 uno, de 8 en adelante dos
    const tope = (largo) => (largo <= 3 ? 0 : largo <= 7 ? 1 : 2);
    // palabras de las canciones guardadas que se parecen a w: [{v, d}], las más cercanas primero. Si w ya es una palabra exacta de alguna canción, solo ella.
    function parecidas(w) {
      let r = indice.cache.get(w);
      if (r) return r;
      if (indice.vocab.has(w)) r = [{ v: w, d: 0 }];
      else {
        r = [];
        if (w.length >= 4 && !VACIAS.has(w)) {
          for (const v of indice.lista) {
            const m = tope(v.length);
            if (!m || VACIAS.has(v) || Math.abs(v.length - w.length) > m) continue;
            const d = dist(w, v, m);
            if (d <= m) r.push({ v: v, d: d });
          }
          r.sort((x, y) => x.d - y.d);
          r = r.slice(0, 3);
        }
      }
      indice.cache.set(w, r);
      return r;
    }
    // ---- busca en un texto: devuelve [{start, end, tok, cancion}] sin solaparse ----
    function buscar(texto) {
      if (!indice.mapa.size && !indice.solas.size) return [];
      const T = [];
      for (const m of texto.matchAll(PALABRA)) T.push({ w: norm(m[0]), s: m.index, e: m.index + m[0].length });
      const golpes = new Map(); // canción -> posiciones i (par T[i],T[i+1])
      const claves = new Map(); // par («fuerza|regida») -> cuántas veces aparece en TODO el texto
      const aproxPos = new Map(); // «k:i» -> [{t, v}] = ese par se encontró con palabras mal escritas: la palabra número t del texto es en realidad v
      for (let i = 0; i + 1 < T.length; i++) {
        const A = parecidas(T[i].w); if (!A.length) continue;
        const B = parecidas(T[i + 1].w); if (!B.length) continue;
        const vistos = new Set();
        for (const x of A) for (const y of B) {
          const ks = indice.mapa.get(x.v + '|' + y.v);
          if (!ks) continue;
          claves.set(x.v + '|' + y.v, (claves.get(x.v + '|' + y.v) || 0) + 1);
          for (const k of ks) {
            if (vistos.has(k)) continue; vistos.add(k);
            if (!golpes.has(k)) golpes.set(k, []);
            golpes.get(k).push(i);
            if (x.d || y.d) { const f = []; if (x.d) f.push({ t: i, v: x.v }); if (y.d) f.push({ t: i + 1, v: y.v }); aproxPos.set(k + ':' + i, f); }
          }
        }
      }
      const cand0 = [];
      for (const [k, lista] of golpes) {
        let a = lista[0], b = lista[0] + 1, fx = new Map();
        const tomar = (i) => { for (const f of aproxPos.get(k + ':' + i) || []) if (!fx.has(f.t)) fx.set(f.t, f.v); };
        tomar(a);
        for (let n = 1; n <= lista.length; n++) {
          const j = lista[n];
          if (j !== undefined && j <= b) { b = Math.max(b, j + 1); tomar(j); continue; } // el par se encadena con el anterior: misma cápsula
          cand0.push({ start: T[a].s, end: T[b].e, tok: b - a + 1, cancion: indice.nombres[k], k: k, ia: a, ib: b, solo: false, fix: Array.from(fx, ([t, v]) => ({ s: T[t].s, e: T[t].e, v: v })) });
          if (j !== undefined) { a = j; b = j + 1; fx = new Map(); tomar(a); }
        }
      }
      // PALABRA SUELTA: si el nombre tiene un segmento de una sola palabra («Aura»), cuenta solo si otra parte de la MISMA canción (un par, o otra palabra suelta distinta) queda a menos de 5 palabras
      // CONTEXTO: ¿el documento habla de esta canción? Sí si un par de su nombre («Fuerza Regida») se repite REPETIDAS veces o más, o si una palabra
      // de esos pares (5+ letras) lo hace. Entonces sus palabras sueltas («TQM») se aceptan en cualquier parte, sin pedir otra parte cerca.
      const cuentaT = new Map(); for (const t of T) cuentaT.set(t.w, (cuentaT.get(t.w) || 0) + 1);
      const palCount = new Map();
      for (const t of T) { const P = parecidas(t.w); if (P.length) palCount.set(P[0].v, (palCount.get(P[0].v) || 0) + 1); }
      const memoCtx = new Map();
      const activa = (k) => {
        if (memoCtx.has(k)) return memoCtx.get(k);
        let r = false;
        for (const [par, n] of claves) { if (n >= REPETIDAS && (indice.mapa.get(par) || []).indexOf(k) >= 0) { r = true; break; } }
        if (!r) for (const w of indice.ctx.get(k) || []) { if (w.length >= 4 && Math.max(palCount.get(w) || 0, cuentaT.get(w) || 0) >= REPETIDAS) { r = true; break; } }
        memoCtx.set(k, r); return r;
      };
      const solos = [];
      for (let i = 0; i < T.length; i++) {
        for (const x of parecidas(T[i].w)) { // la palabra suelta mal escrita solo se acepta si es larga (6+) y con UN error: así no se confunde con otras palabras
          if (x.d && (x.v.length < 6 || x.d > 1)) continue;
          const ks = indice.solas.get(x.v);
          if (ks) for (const k of ks) solos.push({ k: k, i: i, v: x.v, mal: x.d > 0 });
        }
      }
      const entre = (i, a, b) => (i < a ? a - i - 1 : i > b ? i - b - 1 : -1); // palabras entre la suelta y el rango (-1 = cae dentro)
      const sueltas = [];
      for (const so of solos) {
        const pares = cand0.filter((c) => c.k === so.k && !c.solo);
        if (pares.some((c) => entre(so.i, c.ia, c.ib) === -1)) continue; // ya está dentro de un par encontrado
        const conPar = pares.some((c) => entre(so.i, c.ia, c.ib) < 5);
        const conOtra = solos.some((o) => o.k === so.k && o.v !== so.v && Math.abs(o.i - so.i) - 1 < 5);
        if (conPar || conOtra || activa(so.k)) sueltas.push({ start: T[so.i].s, end: T[so.i].e, tok: 1, cancion: indice.nombres[so.k], k: so.k, ia: so.i, ib: so.i, solo: true, fix: so.mal ? [{ s: T[so.i].s, e: T[so.i].e, v: so.v }] : [] });
      }
      for (const c of sueltas) cand0.push(c);
      // UNA etiqueta por canción: los pedazos de la misma canción que quedan en la misma línea y cerca uno del otro («Nalguita y Teta» de «Neton Vega») se juntan en una sola cápsula
      const porK = new Map();
      for (const c of cand0) { if (!porK.has(c.cancion)) porK.set(c.cancion, []); porK.get(c.cancion).push(c); }
      const cand = [];
      for (const lista of porK.values()) {
        lista.sort((x, y) => x.start - y.start);
        let cur = Object.assign({}, lista[0]);
        for (let n = 1; n < lista.length; n++) {
          const c = lista[n], hueco = texto.slice(cur.end, c.start), pal = c.ia - cur.ib - 1;
          if (hueco.indexOf('\n') < 0 && (hueco.length <= 24 || ((c.solo || cur.solo) && pal < 5))) { cur.end = Math.max(cur.end, c.end); cur.tok += c.tok; cur.ib = Math.max(cur.ib, c.ib); cur.solo = false; cur.fix = (cur.fix || []).concat(c.fix || []); }
          else { cand.push(cur); cur = Object.assign({}, c); }
        }
        cand.push(cur);
      }
      // EXTENSIÓN: tras la cápsula se leen hasta 10 palabras más (sin cambiar de línea); si alguna coincide con una palabra que AÚN no cubre del nombre de esa misma canción
      // (artista, resto del título; también mal escrita) la cápsula se alarga hasta la última que coincide.
      const SOBRA = new Set(['com', 'spotidownloader', 'spotisaver', 'spotify', 'youtube']);
      for (const c of cand) {
        const usadas = new Set();
        for (let q = c.ia; q <= c.ib && q < T.length; q++) usadas.add(T[q].w);
        for (const f of c.fix || []) usadas.add(f.v);
        const resto = [];
        const mtc = indice.metas && indice.metas.get(c.cancion);
        for (const m of ((c.cancion || '').replace(/\.[^.]+$/, '') + ' ' + (mtc ? (mtc.artista || '') + ' ' + (mtc.titulo || '') : '')).matchAll(PALABRA)) { const w = norm(m[0]); if (w.length >= 3 && !RUIDO.has(w) && !VACIAS.has(w) && !SOBRA.has(w) && !usadas.has(w) && resto.indexOf(w) < 0) resto.push(w); }
        if (!resto.length) continue;
        let ext = -1;
        for (let j = c.ib + 1; j <= c.ib + 10 && j < T.length; j++) {
          if (texto.slice(T[j - 1].e, T[j].s).indexOf('\n') >= 0) break;
          const w = T[j].w;
          if (resto.some((r) => r === w || (w.length >= 4 && r.length >= 4 && tope(r.length) > 0 && dist(w, r, tope(r.length)) <= tope(r.length)))) ext = j;
        }
        if (ext > c.ib) { c.tok += ext - c.ib; c.end = T[ext].e; c.ib = ext; }
      }
      cand.sort((x, y) => y.tok - x.tok || x.start - y.start); // gana la que cubre más palabras
      const ok = [];
      for (const c of cand) if (!ok.some((o) => c.start < o.end && o.start < c.end)) ok.push(c);
      // UNA etiqueta por canción en TODO el documento: se lee de arriba a abajo hasta la última palabra y solo la primera aparición de cada canción lleva cápsula
      const vistas = new Set();
      return ok.sort((x, y) => x.start - y.start).filter((r) => { if (vistas.has(r.cancion)) return false; vistas.add(r.cancion); return true; });
    }

    // ---- envolver / desenvolver (sin tocar el texto) ----
    const NS = 'http://www.w3.org/2000/svg';
    function nota() { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', 'M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z'); s.appendChild(p); return s; }
    function desenvolver(pre) {
      pre.querySelectorAll('.tg-letra-fix').forEach((f) => f.remove());
      pre.querySelectorAll('.tg-letra-typo').forEach((t) => t.replaceWith(...Array.from(t.childNodes)));
      pre.querySelectorAll('.' + CLASE).forEach((sp) => { sp.querySelectorAll('svg').forEach((s) => s.remove()); sp.replaceWith(...Array.from(sp.childNodes)); });
      pre.normalize();
    }
    // La palabra mal escrita se ve CORREGIDA dentro de la cápsula, pero el texto del TXT sigue igual (copiar da lo que dice el archivo):
    // la palabra original queda en un <span class="tg-letra-typo"> con tamaño 0 y, justo antes, un <span class="tg-letra-fix"> vacío que dibuja
    // la palabra correcta con ::before (content: attr(data-fix)). Así textContent no cambia y no se reprocesa el documento.
    function adaptarMayus(nueva, orig) {
      if (orig.length > 1 && orig === orig.toUpperCase() && orig !== orig.toLowerCase()) return nueva.toUpperCase();
      if (orig.charAt(0) !== orig.charAt(0).toLowerCase()) return nueva.charAt(0).toUpperCase() + nueva.slice(1);
      return nueva;
    }
    function corregirVisual(sp, r) {
      const nodos = []; let pos = 0;
      const rec = document.createTreeWalker(sp, NodeFilter.SHOW_TEXT);
      for (let n = rec.nextNode(); n; n = rec.nextNode()) { nodos.push({ n: n, i: pos, f: pos + n.data.length }); pos += n.data.length; }
      const en = (p, fin) => { for (const x of nodos) if (fin ? (p > x.i && p <= x.f) : (p >= x.i && p < x.f)) return [x.n, p - x.i]; return null; };
      const lista = r.fix.slice().sort((x, y) => y.s - x.s); // de atrás hacia delante
      for (const f of lista) {
        const a = en(f.s - r.start, false), b = en(f.e - r.start, true);
        if (!a || !b) continue;
        try {
          const g = document.createRange(); g.setStart(a[0], a[1]); g.setEnd(b[0], b[1]);
          const orig = g.toString();
          const typo = document.createElement('span'); typo.className = 'tg-letra-typo';
          const fixEl = document.createElement('span'); fixEl.className = 'tg-letra-fix'; fixEl.setAttribute('aria-hidden', 'true');
          fixEl.setAttribute('data-fix', adaptarMayus(indice.mostrar.get(f.v) || f.v, orig));
          typo.appendChild(g.extractContents());
          g.insertNode(typo);
          typo.parentNode.insertBefore(fixEl, typo);
        } catch (e) { console.warn('[Gemini Vibes] corrección de palabra', e); }
      }
    }
    function envolver(pre, rangos) {
      const nodos = []; let pos = 0;
      const rec = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT);
      for (let n = rec.nextNode(); n; n = rec.nextNode()) { nodos.push({ n: n, i: pos, f: pos + n.data.length }); pos += n.data.length; }
      const en = (p, fin) => { for (const x of nodos) if (fin ? (p > x.i && p <= x.f) : (p >= x.i && p < x.f)) return [x.n, p - x.i]; return null; };
      for (let k = rangos.length - 1; k >= 0; k--) { // de atrás hacia delante: así las posiciones de los anteriores no se mueven
        const r = rangos[k], a = en(r.start, false), b = en(r.end, true);
        if (!a || !b) continue;
        try {
          const rg = document.createRange(); rg.setStart(a[0], a[1]); rg.setEnd(b[0], b[1]);
          const sp = document.createElement('span');
          sp.className = CLASE; sp.setAttribute('role', 'button'); sp.tabIndex = 0;
          sp.setAttribute('data-tg-cancion', r.cancion);
          const tit = r.cancion.replace(/\.[^.]+$/, '');
          const escrito = rg.toString().replace(/\s+/g, ' ').trim(); // lo que dice el TXT (el texto no se modifica)
          const mal = !!(r.fix && r.fix.length);
          sp.title = 'Reproducir: ' + tit + (mal ? ' · corregida por parecido (el texto dice «' + escrito + '»)' : ''); sp.setAttribute('aria-label', 'Reproducir ' + tit);
          if (mal) sp.setAttribute('data-tg-aprox', '1');
          const cont = rg.extractContents();
          sp.appendChild(nota()); sp.appendChild(cont);
          rg.insertNode(sp);
          if (mal) corregirVisual(sp, r);
        } catch (e) { console.warn('[Gemini Vibes] cápsula de canción', e); }
      }
    }

    // ---- estilos ----
    const css = document.createElement('style');
    css.id = 'tg-letra-cancion-style';
    css.textContent = `
    html .${CLASE}:not(#_):not(#__) { display: inline; padding: 1px 9px 1px 6px; margin: 0 1px; border-radius: 12px; background-color: var(--tg-burbuja-bg, rgba(0, 89, 255, 0.7)) !important; color: var(--tg-burbuja-texto, #ffffff) !important; cursor: pointer; -webkit-box-decoration-break: clone; box-decoration-break: clone; -webkit-tap-highlight-color: transparent; }
    html .${CLASE} svg { width: 1em; height: 1em; margin-right: 4px; vertical-align: -0.12em; fill: currentColor; pointer-events: none; }
    html .${CLASE} .tg-letra-typo { font-size: 0 !important; }
    html .${CLASE} .tg-letra-fix::before { content: attr(data-fix); }
    html .${CLASE}:hover { filter: brightness(1.12); }
    html .${CLASE}:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; }
    html .${CLASE}.tg-letra-sonando { animation: tg-letra-late 1.4s ease-in-out infinite; }
    @keyframes tg-letra-late { 0%, 100% { box-shadow: 0 0 0 0 transparent; } 50% { box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.45); } }
    @media (prefers-reduced-motion: reduce) { html .${CLASE}.tg-letra-sonando { animation: none; box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.6); } }
    `;
    (document.head || document.documentElement).appendChild(css);

    // ---- clic: reproducir en segundo plano ----
    const api = () => window.__tgMedios;
    function pulsar(e) {
      const c = e.target && e.target.closest ? e.target.closest('.' + CLASE) : null;
      if (!c) return;
      e.preventDefault(); e.stopPropagation(); // que el visor no lo tome como toque (no esconde controles)
      const a = api(), nombre = c.getAttribute('data-tg-cancion');
      if (a && a.reproducirFondo && nombre) {
        const pre = c.closest(SEL), lista = [], vistos = new Set(); // las canciones de esta nota en el orden en que aparecen (una cápsula por canción)
        if (pre) pre.querySelectorAll('.' + CLASE).forEach((x) => { const n = x.getAttribute('data-tg-cancion'); if (n && !vistos.has(n)) { vistos.add(n); lista.push({ nombre: n, etiqueta: (x.textContent || '').replace(/\s+/g, ' ').trim() }); } });
        const rc = (c.getClientRects()[0] || c.getBoundingClientRect()), origen = { left: rc.left, top: rc.top, width: rc.width, height: rc.height }; // de dónde sale el reproductor
        a.reproducirFondo(nombre, (c.textContent || '').replace(/\s+/g, ' ').trim(), false, lista, origen).catch((x) => console.warn('[Gemini Vibes] reproducir', x));
      }
    }
    document.addEventListener('click', pulsar, true);
    document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.classList && e.target.classList.contains(CLASE)) pulsar(e); }, true);

    // ---- vigilante ----
    let leyendo = false, ultimaLectura = 0;
    async function refrescarLista() {
      const a = api();
      if (leyendo || !a || !a.nombres) return;
      leyendo = true;
      try {
        const n = (await a.nombres()).sort();
        const metas = new Map(indice.metas || []);
        if (a.metaDe) for (const nm of n) { if (!metas.has(nm)) { try { metas.set(nm, await a.metaDe(nm)); } catch (e) { metas.set(nm, { titulo: '', artista: '' }); } } }
        const firma = n.map((x) => { const m = metas.get(x); return x + (m ? '\u0001' + m.artista + '\u0001' + m.titulo : ''); }).join('\n');
        if (firma !== indice.firma) construirIndice(n, metas);
      } catch (e) { /* sin caché */ } finally { leyendo = false; ultimaLectura = Date.now(); }
    }
    function revisar() {
      const pres = document.querySelectorAll(SEL);
      if (!pres.length) return;
      if (Date.now() - ultimaLectura > 4000) refrescarLista();
      for (const pre of pres) {
        const texto = pre.textContent || '';
        const firma = indice.id + ':' + texto.length + ':' + texto.slice(0, 48) + texto.slice(-48);
        if (pre.getAttribute('data-tg-letra') === firma) continue;
        desenvolver(pre);
        const rangos = buscar(pre.textContent || '');
        if (rangos.length) envolver(pre, rangos);
        pre.setAttribute('data-tg-letra', firma);
      }
      const a = api(), est = a && a.estadoPista ? a.estadoPista() : null;
      document.querySelectorAll('.' + CLASE).forEach((c) => c.classList.toggle('tg-letra-sonando', !!(est && est.sonando && est.nombre === c.getAttribute('data-tg-cancion'))));
    }
    refrescarLista();
    setInterval(() => { if (!document.hidden) { try { revisar(); } catch (e) { console.warn('[Gemini Vibes] letra de canciones', e); } } }, 700);
  })();
  // ============================================================================================
  // MÚSICA QUE MENCIONA GEMINI: si «Reproducir la música que mencione Gemini» está activo (Personalizar), al terminar
  // la última respuesta se esperan 2 s y, si nombra una canción guardada en la caché, suena con el reproductor de Gemini Vibes.
  // 1) las fuentes que cita Gemini (chips con el nombre del mp3)  2) si no, el texto: un pedazo del nombre del archivo (artista o canción) escrito en la respuesta
  // ============================================================================================
  (function tgMusicaGemini() {
    const activo = () => { try { return localStorage.getItem('tg-musica-gemini') === '1'; } catch (e) { return false; } };
    const SEL = '.markdown.markdown-main-panel';
    const norm = (t) => ' ' + (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ]+/g, ' ').trim() + ' ';
    const RUIDO = /\b(official|oficial|video|videoclip|audio|lyrics?|letra|visualizer|hd|4k|remaster(ed)?|en vivo|live|spotisaver|mp3)\b/gi;
    const vistas = new WeakSet(); // respuestas ya revisadas (las que había al cargar la página no suenan)
    document.querySelectorAll(SEL).forEach((m) => vistas.add(m));
    let pendiente = null, quieta = 0, textoAntes = '';
    // solo después de que TÚ envías un mensaje: al aparecer un mensaje nuevo tuyo (la animación de enviar) se arma; la respuesta que llega después es la que puede sonar
    const PREG = 'user-query';
    let preguntas = document.querySelectorAll(PREG).length, armado = false;

    function buscarCancion(md, nombres) {
      // 1) chips de fuentes / citas con el nombre exacto del archivo
      const host = md.closest('model-response, .response-container, message-content') || md.parentElement || md;
      const citas = Array.from(host.querySelectorAll('.source-title, [aria-label*="fuente"], [aria-label*="source"]')).map((x) => (x.textContent || '') + ' ' + (x.getAttribute('aria-label') || '')).join(' \n ');
      for (const n of nombres) if (citas.includes(n)) return n;
      // 2) texto de la respuesta: la canción cuyo pedazo del nombre (≥ 2 palabras o ≥ 6 letras) aparece más temprano
      const texto = norm(md.innerText || md.textContent || '');
      let mejor = null, pos = Infinity, largo = 0;
      for (const n of nombres) {
        const segs = n.replace(/\.[^.]+$/, '').replace(RUIDO, ' ').split(/[-–—|()\[\]{}•·~:,]+/).map((x) => norm(x)).filter((x) => x.trim().split(' ').length >= 2 || x.trim().length >= 6);
        for (const sg of segs) {
          const i = texto.indexOf(sg);
          if (i >= 0 && (i < pos || (i === pos && sg.length > largo))) { mejor = n; pos = i; largo = sg.length; }
        }
      }
      return mejor;
    }
    async function sonar(md) {
      const api = window.__tgMedios;
      if (!activo() || !api || !api.nombres || !api.reproducirFondo || !md.isConnected) return;
      let nombres = [];
      try { nombres = await api.nombres(); } catch (e) { return; }
      if (!nombres.length) return;
      const n = buscarCancion(md, nombres);
      if (!n) return;
      const est = api.estadoPista && api.estadoPista();
      if (est && est.nombre === n && est.sonando) return; // ya está sonando (si se llamara, se pausaría)
      const tocar = () => {
        api.reproducirFondo(n, '', true).catch((e) => console.warn('[Gemini Vibes] música de Gemini', e)); // con fade y sorpresa
        let visto = false; try { visto = localStorage.getItem('tg-musica-gemini-info') === '1'; } catch (e) { /* nada */ }
        if (!visto) setTimeout(() => { try { localStorage.setItem('tg-musica-gemini-info', '1'); } catch (e) { /* nada */ }
          globo('Gemini Vibes detectó lo que estaban platicando y te puso en la vibra. Ve a Personalizar para cambiar esto.', [['Entendido', null]]); }, 2100);
      };
      if (est && est.sonando) globo('¿Gemini mencionó una canción, quieres cambiarla?', [['Sí', tocar, true], ['No', null]], n.replace(/\.[^.]+$/, '')); // ya suena otra: se pregunta
      else tocar();
    }
    // globo flotante (abajo, encima de la caja de escribir)
    let globoAct = null;
    function globo(texto, botones, detalle) {
      if (globoAct) globoAct.remove();
      const g = globoAct = document.createElement('div'); g.className = 'tg-mg-globo'; g.setAttribute('role', 'dialog');
      const tx = document.createElement('div'); tx.className = 'tg-mg-txt'; tx.textContent = texto; g.appendChild(tx);
      if (detalle) { const d = document.createElement('div'); d.className = 'tg-mg-det'; d.textContent = '♪ ' + detalle; g.appendChild(d); }
      const fila = document.createElement('div'); fila.className = 'tg-mg-fila';
      const cerrar = () => { if (!g.isConnected) return; g.classList.add('tg-mg-fuera'); setTimeout(() => g.remove(), 300); if (globoAct === g) globoAct = null; };
      for (const [et, fn, principal] of botones) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'tg-mg-btn' + (principal ? ' tg-mg-si' : ''); b.textContent = et;
        b.addEventListener('click', () => { cerrar(); if (fn) fn(); });
        fila.appendChild(b);
      }
      g.appendChild(fila);
      document.body.appendChild(g);
      setTimeout(cerrar, 15000);
    }
    const css = document.createElement('style');
    css.textContent = `
    .tg-mg-globo { position: fixed; left: 50%; bottom: 128px; transform: translateX(-50%); z-index: 2147482000; width: max-content; max-width: min(420px, calc(100vw - 32px)); box-sizing: border-box; padding: 14px 16px 12px; border-radius: 22px; color: #fff; font: 400 14px/1.4 "Google Sans", Roboto, Arial, sans-serif; background: rgba(20, 20, 24, 0.72); -webkit-backdrop-filter: blur(16px) saturate(1.4); backdrop-filter: blur(16px) saturate(1.4); box-shadow: 0 10px 28px rgba(0,0,0,.4); animation: tg-mg-in .4s cubic-bezier(.22,1,.36,1); transition: opacity .3s ease, transform .3s ease; }
    html.tg-blur-baja .tg-mg-globo { -webkit-backdrop-filter: none; backdrop-filter: none; background: rgba(28, 28, 32, 0.97); }
    .tg-mg-globo.tg-mg-fuera { opacity: 0; transform: translate(-50%, 10px); }
    .tg-mg-txt { font-weight: 500; }
    .tg-mg-det { margin-top: 4px; font-size: 12.5px; opacity: .75; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tg-mg-fila { display: flex; justify-content: flex-end; gap: 8px; margin-top: 10px; }
    .tg-mg-btn { border: 0; border-radius: 999px; padding: 7px 16px; font: 500 13px/1 "Google Sans", Roboto, Arial, sans-serif; color: #fff; background: rgba(255,255,255,.14); cursor: pointer; }
    .tg-mg-btn.tg-mg-si { background: var(--tg-burbuja-bg, rgba(0, 89, 255, 0.8)); color: var(--tg-burbuja-texto, #fff); }
    .tg-mg-btn:active { transform: scale(.95); }
    @keyframes tg-mg-in { from { opacity: 0; transform: translate(-50%, 14px) scale(.96); } to { opacity: 1; transform: translate(-50%, 0); } }
    .tg-gc-velo { position: fixed; inset: 0; z-index: 2147483647; display: grid; place-items: center; background: rgba(0,0,0,.45); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); animation: tg-gc-velo .25s ease; }
    @keyframes tg-gc-velo { from { opacity: 0; } }
    .tg-gc { width: min(480px, calc(100vw - 32px)); max-height: min(620px, calc(100vh - 64px)); display: flex; flex-direction: column; border-radius: 26px; color: #fff; font: 400 14px/1.4 "Google Sans", Roboto, Arial, sans-serif; background: rgba(28, 28, 32, 0.72); -webkit-backdrop-filter: blur(40px) saturate(1.6); backdrop-filter: blur(40px) saturate(1.6); box-shadow: 0 16px 40px rgba(0,0,0,.5); overflow: hidden; animation: tg-mg-in2 .35s cubic-bezier(.22,1,.36,1); }
    @keyframes tg-mg-in2 { from { opacity: 0; transform: scale(.95); } }
    .tg-gc-cab { display: flex; align-items: center; justify-content: space-between; padding: 18px 18px 10px 22px; font-size: 17px; font-weight: 500; }
    .tg-gc-x { width: 36px; height: 36px; border: 0; border-radius: 50%; background: rgba(255,255,255,.1); color: #fff; font-size: 20px; cursor: pointer; }
    .tg-gc-lista { overflow-y: auto; padding: 4px 10px 14px; scrollbar-width: thin; }
    .tg-gc-fila { position: relative; display: flex; align-items: center; gap: 10px; padding: 8px 8px 8px 10px; border-radius: 16px; }
    .tg-gc-fila:hover { background: rgba(255,255,255,.06); }
    .tg-gc-play, .tg-gc-mas { flex: none; width: 38px; height: 38px; border: 0; border-radius: 50%; display: grid; place-items: center; cursor: pointer; color: #fff; background: rgba(255,255,255,.12); padding: 0; }
    .tg-gc-play { background: var(--tg-burbuja-bg, rgba(0, 89, 255, 0.8)); }
    .tg-gc-mas { background: transparent; }
    .tg-gc-play svg, .tg-gc-mas svg { width: 20px; height: 20px; fill: currentColor; pointer-events: none; }
    .tg-gc-nom { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .tg-gc-nom-t, .tg-gc-nom-a { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .tg-gc-nom-a { font-size: 12px; opacity: .65; margin-top: 1px; }
    .tg-gc-nom-a[hidden] { display: none; }
    html.tg-blur-baja .tg-gc-velo { -webkit-backdrop-filter: none; backdrop-filter: none; }
    html.tg-blur-baja .tg-gc { background: rgba(28, 28, 32, 0.97); -webkit-backdrop-filter: none; backdrop-filter: none; }
    .tg-gc-por { flex: none; width: 44px; height: 44px; border-radius: 10px; display: grid; place-items: center; background: rgba(255,255,255,.1) center/cover no-repeat; overflow: hidden; }
    .tg-gc-por img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .tg-gc-por svg { width: 22px; height: 22px; fill: rgba(255,255,255,.75); }
    .tg-gc-cab > span { flex: 1; }
    .tg-gc-sub { height: 36px; margin-right: 8px; padding: 0 14px; border: 0; border-radius: 18px; background: var(--tg-burbuja-bg, rgba(0, 89, 255, 0.8)); color: #fff; font: 500 13.5px/1 "Google Sans", Roboto, Arial, sans-serif; cursor: pointer; }
    .tg-gc-sub:disabled { opacity: .6; cursor: default; }
    .tg-gc-vacio { text-align: center; opacity: .7; padding: 30px 10px; }
    .tg-gc-menu { position: absolute; right: 10px; top: 44px; z-index: 2; min-width: 140px; padding: 6px; border-radius: 14px; background: rgba(40, 40, 46, 0.98); box-shadow: 0 8px 22px rgba(0,0,0,.45); animation: tg-mg-in2 .2s ease; }
    .tg-gc-menu button { width: 100%; text-align: left; border: 0; border-radius: 10px; padding: 9px 12px; background: transparent; color: #ff8a80; font: 500 13.5px/1 "Google Sans", Roboto, Arial, sans-serif; cursor: pointer; }
    .tg-gc-menu button:hover { background: rgba(255,255,255,.08); }
    .tg-gc-conf { position: absolute; inset: 0; z-index: 3; display: grid; place-items: center; background: rgba(0,0,0,.45); border-radius: inherit; }
    .tg-gc-conf > div { width: min(320px, calc(100% - 40px)); padding: 18px; border-radius: 20px; background: rgba(40, 40, 46, 0.98); box-shadow: 0 10px 28px rgba(0,0,0,.5); animation: tg-mg-in2 .25s ease; }
    .tg-gc-conf p { margin: 0 0 6px; font-weight: 500; }
    .tg-gc-conf small { display: block; opacity: .7; word-break: break-word; }
    .tg-gc-conf .tg-mg-fila .tg-mg-si { background: #d93025; }
    `;
    (document.head || document.documentElement).appendChild(css);

    // GESTIONAR CANCIONES RECONOCIDAS (Personalizar): todas las canciones guardadas, con reproducir y ⋮ → Borrar (con confirmación)
    const NS = 'http://www.w3.org/2000/svg';
    const ico = (d) => { const sv = document.createElementNS(NS, 'svg'), pa = document.createElementNS(NS, 'path'); sv.setAttribute('viewBox', '0 0 24 24'); pa.setAttribute('d', d); sv.appendChild(pa); return sv; };
    const D_NOTA = 'M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z', D_PLAY = 'M8 5v14l11-7z', D_PAUSA = 'M6 5h4v14H6zm8 0h4v14h-4z', D_MAS = 'M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z';
    // ---- FILA de reproducción del gestor (tipo Spotify): sigue aunque se cierre el menú ----
    const D_AZAR = 'M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z';
    const filaGV = { lista: [], i: -1, azar: false, t: 0, d: NaN, sonaba: false, cambio: 0 };
    const portadas = new Map(); // nombre → url de la portada ID3 ('' si no tiene)
    const portadaDe = (api, n) => {
      if (portadas.has(n)) return Promise.resolve(portadas.get(n));
      if (!api.portadaId3) return Promise.resolve('');
      return api.portadaId3(n).then((u) => { portadas.set(n, u || ''); return u || ''; }).catch(() => '');
    };
    const barajar = (arr) => { const a = arr.slice(); for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
    function tocarFila(api, nombres, desde) { // arma la fila empezando por «desde» (o por la primera / una al azar)
      if (!nombres.length) return;
      let orden = nombres.slice();
      if (filaGV.azar) { orden = barajar(orden); if (desde) orden = [desde].concat(orden.filter((x) => x !== desde)); }
      else if (desde) { const k = orden.indexOf(desde); orden = orden.slice(k).concat(orden.slice(0, k)); }
      filaGV.lista = orden; filaGV.i = 0; filaGV.cambio++;
      api.reproducirFondo(orden[0], '', false, orden.map((x) => ({ nombre: x }))).catch(() => {});
    }
    setInterval(() => { // sigue la fila: si la canción terminó y el reproductor se cerró, pasa a la siguiente
      const api = window.__tgMedios; if (!api || !filaGV.lista.length) return;
      const est = api.estadoPista && api.estadoPista();
      if (est) {
        const k = filaGV.lista.indexOf(est.nombre);
        if (k < 0) { filaGV.lista = []; filaGV.i = -1; filaGV.cambio++; return; } // suena algo fuera de la fila: la fila se suelta
        if (k !== filaGV.i) { filaGV.i = k; filaGV.cambio++; }
        const x = api.audio && api.audio.tiempos ? api.audio.tiempos() : null;
        if (x) { filaGV.t = x.t; filaGV.d = x.d; } filaGV.sonaba = est.sonando;
      } else if (filaGV.sonaba && isFinite(filaGV.d) && filaGV.d - filaGV.t < 1.5) {
        filaGV.sonaba = false;
        const sig = filaGV.i + 1;
        if (sig < filaGV.lista.length) { filaGV.i = sig; filaGV.cambio++; api.reproducirFondo(filaGV.lista[sig], '', false, filaGV.lista.map((x) => ({ nombre: x }))).catch(() => {}); }
        else { filaGV.lista = []; filaGV.i = -1; filaGV.cambio++; }
      } else filaGV.sonaba = false;
    }, 500);
    const cssGc2 = document.createElement('style'); cssGc2.id = 'tg-gc2-css';
    cssGc2.textContent = [
      '.tg-gc{position:relative;}.tg-gc-lista{position:relative;}',
      '.tg-gc-xflot{position:absolute;z-index:6;top:18px;right:18px;width:36px;height:36px;border:0;border-radius:50%;display:grid;place-items:center;padding:0;font-size:22px;line-height:1;color:#fff;background:rgba(255,255,255,.16);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);box-shadow:0 4px 14px rgba(0,0,0,.18),inset 0 0 0 1px rgba(255,255,255,.2);cursor:pointer;opacity:0;transform:scale(.8);pointer-events:none;transition:opacity .2s ease,transform .2s ease;}',
      '.tg-gc-xflot.tg-on{opacity:1;transform:none;pointer-events:auto;}html.tg-blur-baja .tg-gc-xflot{-webkit-backdrop-filter:none;backdrop-filter:none;background:rgba(88,100,122,.95);}',
      '#tg-cubo .tgm-panel .tg-gc.tg-gc-pasado > .tg-gc-cab{background:rgba(255,255,255,.12);-webkit-backdrop-filter:blur(60px);backdrop-filter:blur(60px);}#tg-cubo.tgc-baja .tgm-panel .tg-gc.tg-gc-pasado > .tg-gc-cab{background:rgba(0,0,0,.8);-webkit-backdrop-filter:none;backdrop-filter:none;}',
      '.tg-gc-hero-tit,.tg-gc-hero-sub{padding:14px 16px;margin:-14px -16px;}.tg-gc-hero-sub{margin-top:-26px;}',
      '.tg-gc-velo{background:transparent !important;}.tg-gc-velo > .tg-gc{background:rgba(88,100,122,.7) !important;border:1px solid rgba(255,255,255,.16);box-shadow:0 18px 50px rgba(0,0,0,.3);-webkit-backdrop-filter:none !important;backdrop-filter:none !important;}html.tg-blur-baja .tg-gc-velo > .tg-gc{background:#000 !important;-webkit-backdrop-filter:none !important;backdrop-filter:none !important;}.tg-gc-velo > .tg-gc.tg-gc-pasado > .tg-gc-cab{background:rgba(88,100,122,.82);}html.tg-blur-baja .tg-gc-velo > .tg-gc.tg-gc-pasado > .tg-gc-cab{background:rgba(0,0,0,.92);}',
      '.tg-gc-velo.tg-gc-sale{opacity:0;transition:opacity .28s ease;pointer-events:none;}.tg-gc-velo.tg-gc-sale > .tg-gc{transform:scale(.94);transition:transform .28s ease;}',
      '.tg-gc > .tg-gc-cab,.tg-gc-lista > .tg-gc-cab{position:absolute;z-index:4;top:0;left:0;right:0;background:transparent;transition:background .3s ease,box-shadow .3s ease,-webkit-backdrop-filter .3s ease,backdrop-filter .3s ease;text-shadow:0 2px 26px rgba(0,0,0,.55),0 0 10px rgba(0,0,0,.25);}',
      '.tg-gc.tg-gc-pasado > .tg-gc-cab{background:rgba(28,28,32,.45);-webkit-backdrop-filter:blur(30px);backdrop-filter:blur(30px);box-shadow:0 1px 0 rgba(255,255,255,.08);}',
      'html.tg-blur-baja .tg-gc.tg-gc-pasado > .tg-gc-cab{background:rgba(28,28,32,.95);-webkit-backdrop-filter:none;backdrop-filter:none;}',
      '.tg-gc > .tg-gc-lista{padding-top:0;}.tg-gc.tg-gc-sinhero > .tg-gc-lista{padding-top:68px;}',
      '.tg-gc-hero{position:relative;height:340px;margin:0 -10px 6px;overflow:hidden;flex:none;}',
      'html:not(.tg-blur-baja):not(.tg-blur-media) :is(.tg-gc-hero-img,.tg-gc-hero-bg,.tg-gc-hero-vacio),html:not(.tg-blur-baja):not(.tg-blur-media) .tg-gc-hero::after{-webkit-mask-image:linear-gradient(#000 62%,rgba(0,0,0,.6) 80%,transparent);mask-image:linear-gradient(#000 62%,rgba(0,0,0,.6) 80%,transparent);}',
      '.tg-gc-hero-img img,.tg-gc-hero-bg img{animation:tg-gc-kb 14s ease-in-out infinite;animation-play-state:paused;}.tg-gc-hero.tg-gc-suena .tg-gc-hero-img img,.tg-gc-hero.tg-gc-suena .tg-gc-hero-bg img{animation-play-state:running;}',
      '@keyframes tg-gc-kb{0%,100%{scale:1;}50%{scale:1.14;}}',
      '.tg-gc-lista{scrollbar-width:none;}.tg-gc-lista::-webkit-scrollbar{display:none;}',
      '@media (prefers-reduced-motion:reduce){.tg-gc-hero-img img,.tg-gc-hero-bg img{animation:none;}}',
      '.tg-gc-hero-bg,.tg-gc-hero-img{position:absolute;inset:0;}',
      '.tg-gc-hero-bg img{position:absolute;inset:-20%;width:140%;height:140%;object-fit:cover;filter:blur(36px);transform:translateZ(0);}',
      '.tg-gc-hero-img img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;-webkit-mask-image:linear-gradient(#000 35%,transparent 92%);mask-image:linear-gradient(#000 35%,transparent 92%);}',
      '.tg-gc-hero img{opacity:0;transition:opacity .6s ease;}.tg-gc-hero img.tg-on{opacity:1;}',
      '.tg-gc-hero-vacio{position:absolute;inset:0;display:grid;place-items:center;}.tg-gc-hero-vacio svg{width:64px;height:64px;fill:rgba(255,255,255,.55);}',
      '.tg-gc-hero::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(0,0,0,.25),transparent 25%,transparent 50%,rgba(0,0,0,.4));pointer-events:none;}',
      '.tg-gc-hero-txt{position:absolute;z-index:1;left:24px;right:140px;bottom:18px;text-shadow:0 2px 26px rgba(0,0,0,.55),0 0 10px rgba(0,0,0,.25);}',
      '.tg-gc-hero-tit{font-size:19px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.tg-gc-hero-sub{font-size:13.5px;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}.tg-gc-hero-sub:empty{display:none;}',
      '.tg-gc-hero-btns{position:absolute;z-index:1;right:22px;bottom:16px;display:flex;align-items:center;gap:10px;}',
      '.tg-gc-azar,.tg-gc-hplay{border:0;padding:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:#fff;}',
      '.tg-gc-azar{width:40px;height:40px;background:rgba(0,0,0,.3);opacity:.8;transition:background .2s ease,opacity .2s ease;}',
      '.tg-gc-azar[aria-pressed="true"]{opacity:1;background:var(--tg-burbuja-bg,rgba(0,89,255,.8));}',
      '.tg-gc-hplay{width:54px;height:54px;background:var(--tg-burbuja-bg,rgba(0,89,255,.85));box-shadow:0 6px 18px rgba(0,0,0,.35);transition:transform .15s ease;}',
      '.tg-gc-hplay:active,.tg-gc-azar:active{transform:scale(.92);}',
      '.tg-gc-azar svg{width:20px;height:20px;fill:currentColor;}.tg-gc-hplay svg{width:28px;height:28px;fill:currentColor;}',
      '.tg-gc-sec{padding:12px 10px 4px;font-size:12.5px;font-weight:500;letter-spacing:.06em;text-transform:uppercase;opacity:.65;}',
      '.tg-gc-sec-fila{display:flex;align-items:center;gap:2px;width:fit-content;cursor:pointer;user-select:none;-webkit-user-select:none;}.tg-gc-sec-fila[hidden]{display:none;}',
      '.tg-gc-sec-fila svg{width:20px;height:20px;fill:currentColor;transition:transform .2s ease;}.tg-gc-sec-fila.tg-plegada svg{transform:rotate(-90deg);}',
      '.tg-gc-fila-plegada{display:none !important;}',
      '.tg-gc-pie{margin:16px 6px 4px;padding-top:14px;border-top:1px solid rgba(255,255,255,.12);text-align:center;font-size:12.5px;line-height:1.5;opacity:.85;}',
      '.tg-gc-pie p{margin:0 0 12px;}.tg-gc-sub2{display:block;margin:0 auto;}',
      '.tg-gc-fila.tg-gc-sonando .tg-gc-nom{color:var(--tg-burbuja-claro,#8ab4ff);font-weight:500;}',
      '.tg-gc-por img{opacity:0;transition:opacity .45s ease;}.tg-gc-por img.tg-on{opacity:1;}',
      '.tg-gc-fila-q{animation:tg-gc-q .4s ease both;}@keyframes tg-gc-q{from{opacity:0;transform:translateY(6px);}}',
      '@media (prefers-reduced-motion:reduce){.tg-gc-hero img,.tg-gc-por img{transition:none;}.tg-gc-fila-q{animation:none;}}'
    ].join('');
    (document.head || document.documentElement).appendChild(cssGc2);
    window.tgGestionarCanciones = async function (destino) { // destino (opcional): contenedor donde se pone la lista (panel de la pantalla de Música) en vez de la ventana centrada
      const api = window.__tgMedios;
      if (!api || (!destino && document.querySelector('.tg-gc-velo'))) return;
      const velo = destino ? null : document.createElement('div'); if (velo) velo.className = 'tg-gc-velo';
      const caja = document.createElement('div'); caja.className = 'tg-gc'; caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-label', 'Canciones reconocidas');
      const cab = document.createElement('div'); cab.className = 'tg-gc-cab'; const ct = document.createElement('span'); ct.textContent = 'Canciones reconocidas'; cab.appendChild(ct);
      const sub = document.createElement('button'); sub.type = 'button'; sub.className = 'tg-gc-sub'; sub.textContent = 'Cargar audio'; cab.appendChild(sub);
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'audio/*'; inp.multiple = true; inp.style.display = 'none'; cab.appendChild(inp);
      const x = document.createElement('button'); x.type = 'button'; x.className = 'tg-gc-x'; x.textContent = '×'; x.setAttribute('aria-label', 'Cerrar'); cab.appendChild(x);
      const lista = document.createElement('div'); lista.className = 'tg-gc-lista'; lista.setAttribute('data-lenis-prevent', '');
      // ---- portada grande de lo que suena (difuminada) con aleatorio y reproducir ----
      const hero = document.createElement('div'); hero.className = 'tg-gc-hero';
      const hBg = document.createElement('div'); hBg.className = 'tg-gc-hero-bg';
      const hImg = document.createElement('div'); hImg.className = 'tg-gc-hero-img';
      const hVacio = document.createElement('div'); hVacio.className = 'tg-gc-hero-vacio'; hVacio.appendChild(ico(D_NOTA));
      const hTxt = document.createElement('div'); hTxt.className = 'tg-gc-hero-txt';
      const hTit = document.createElement('div'); hTit.className = 'tg-gc-hero-tit'; const hSub = document.createElement('div'); hSub.className = 'tg-gc-hero-sub'; hTxt.append(hTit, hSub);
      const hBtns = document.createElement('div'); hBtns.className = 'tg-gc-hero-btns';
      const bAzar = document.createElement('button'); bAzar.type = 'button'; bAzar.className = 'tg-gc-azar'; bAzar.setAttribute('aria-label', 'Aleatorio'); bAzar.appendChild(ico(D_AZAR));
      const bHp = document.createElement('button'); bHp.type = 'button'; bHp.className = 'tg-gc-hplay';
      hBtns.append(bAzar, bHp); hero.append(hBg, hVacio, hImg, hTxt, hBtns);
      const secFila = document.createElement('div'), filaCaja = document.createElement('div'), secTodas = document.createElement('div'), todas = document.createElement('div');
      secFila.className = secTodas.className = 'tg-gc-sec'; secTodas.textContent = 'Todas las canciones';
      // «Siguiente en la fila» se puede plegar (con la flechita a la derecha de la etiqueta); se recuerda cómo la dejaste
      secFila.classList.add('tg-gc-sec-fila'); secFila.setAttribute('role', 'button'); secFila.tabIndex = 0;
      const secTxt = document.createElement('span'); secTxt.textContent = 'Siguiente en la fila'; secFila.append(secTxt, ico('M7 10l5 5 5-5z'));
      const plegar = (si) => { filaCaja.classList.toggle('tg-gc-fila-plegada', si); secFila.classList.toggle('tg-plegada', si); secFila.setAttribute('aria-expanded', String(!si)); };
      let filaPlegada = false; try { filaPlegada = localStorage.getItem('tgGcFilaPlegada') === '1'; } catch (e) { /* nada */ } plegar(filaPlegada);
      const alternarFila = () => { filaPlegada = !filaPlegada; plegar(filaPlegada); try { localStorage.setItem('tgGcFilaPlegada', filaPlegada ? '1' : '0'); } catch (e) { /* nada */ } };
      secFila.addEventListener('click', alternarFila);
      secFila.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); alternarFila(); } });
      // pie del scroll: aviso + botón para cargar audios (el de arriba se queda)
      const pie = document.createElement('div'); pie.className = 'tg-gc-pie';
      const pieTxt = document.createElement('p'); pieTxt.textContent = 'Gemini Vibes reconoce los audios que subes en las conversaciones y se almacena en la extensión de este dispositivo. Puedes cargar cualquiera aquí abajo.';
      const sub2 = document.createElement('button'); sub2.type = 'button'; sub2.className = 'tg-gc-sub tg-gc-sub2'; sub2.textContent = 'Cargar audio'; pie.append(pieTxt, sub2);
      lista.append(hero, secFila, filaCaja, secTodas, todas, pie);
      lista.insertBefore(cab, lista.firstChild); caja.append(lista); // el header va dentro del scroll (no flota), en la ventana centrada y en la pantalla de Música
      if (velo) { velo.appendChild(caja); document.body.appendChild(velo); } else destino.replaceChildren(caja);
      let reloj = null, nombres = [], portadaAntes = null, firmaFila = '';
      const salir = () => { clearInterval(reloj); if (velo) { velo.classList.add('tg-gc-sale'); setTimeout(() => velo.remove(), 300); } else { caja.remove(); destino.dispatchEvent(new Event('tg-gc-cerrar')); } };
      x.addEventListener('click', salir);
      let xf = null; // X flotante (solo en la ventana centrada de la vista angosta): se ve cuando el header ya se salió con el scroll
      if (velo) { xf = document.createElement('button'); xf.type = 'button'; xf.className = 'tg-gc-xflot'; xf.textContent = '×'; xf.setAttribute('aria-label', 'Cerrar'); xf.addEventListener('click', salir); caja.appendChild(xf); }
      if (velo) velo.addEventListener('click', (e) => { if (e.target === velo) salir(); });
      sub.addEventListener('click', () => inp.click()); sub2.addEventListener('click', () => inp.click());
      inp.addEventListener('change', async () => {
        const fs = Array.from(inp.files || []); inp.value = ''; if (!fs.length) return;
        sub.disabled = sub2.disabled = true; sub.textContent = sub2.textContent = 'Cargando…';
        for (const f of fs) { try { await api.guardarArchivo(f); } catch (e) { /* nada */ } }
        await new Promise((ok) => setTimeout(ok, 300));
        sub.disabled = sub2.disabled = false; sub.textContent = sub2.textContent = 'Cargar audio'; llenar();
      });
      const conFade = (cont, url, cls) => { // pone una imagen encima con fade y quita la anterior al terminar
        const viejas = Array.from(cont.querySelectorAll('img'));
        if (!url) { viejas.forEach((v) => { v.classList.remove('tg-on'); setTimeout(() => v.remove(), 650); }); return; }
        const im = document.createElement('img'); im.alt = ''; if (cls) im.className = cls;
        im.onload = () => { requestAnimationFrame(() => im.classList.add('tg-on')); setTimeout(() => viejas.forEach((v) => v.remove()), 650); };
        im.src = url; cont.appendChild(im);
      };
      bAzar.setAttribute('aria-pressed', String(filaGV.azar));
      bAzar.addEventListener('click', () => {
        filaGV.azar = !filaGV.azar; bAzar.setAttribute('aria-pressed', String(filaGV.azar));
        const est = api.estadoPista && api.estadoPista();
        if (!est) { tocarFila(api, nombres, null); return; } // sin música: empieza en aleatorio
        if (filaGV.lista.length) { // re-ordena lo que falta de la fila
          const ya = filaGV.lista.slice(0, filaGV.i + 1), resto = nombres.filter((n) => ya.indexOf(n) < 0);
          filaGV.lista = ya.concat(filaGV.azar ? barajar(resto) : resto); filaGV.cambio++;
        }
      });
      bHp.addEventListener('click', () => {
        const est = api.estadoPista && api.estadoPista();
        if (est) { if (api.audio && api.audio.alternar) api.audio.alternar(); }
        else tocarFila(api, nombres, null);
      });
      const filaCancion = (n, enFila) => {
        const f = document.createElement('div'); f.className = 'tg-gc-fila' + (enFila ? ' tg-gc-fila-q' : ''); f.dataset.n = n;
        const bp = document.createElement('button'); bp.type = 'button'; bp.className = 'tg-gc-play';
        const nom = document.createElement('div'); nom.className = 'tg-gc-nom'; nom.title = n;
        const nomT = document.createElement('div'); nomT.className = 'tg-gc-nom-t'; nomT.textContent = n.replace(/\.[^.]+$/, ''); const nomA = document.createElement('div'); nomA.className = 'tg-gc-nom-a'; nomA.hidden = true; nom.append(nomT, nomA); // título y artista de la etiqueta cuando la canción los tiene
        const bm = document.createElement('button'); bm.type = 'button'; bm.className = 'tg-gc-mas'; bm.setAttribute('aria-label', 'Más opciones'); bm.appendChild(ico(D_MAS));
        bp.addEventListener('click', () => {
          const est = api.estadoPista && api.estadoPista();
          if (est && est.nombre === n) { if (api.audio && api.audio.alternar) api.audio.alternar(); return; }
          if (enFila) { const k = filaGV.lista.indexOf(n); if (k >= 0) { filaGV.i = k; filaGV.cambio++; api.reproducirFondo(n, '', false, filaGV.lista.map((y) => ({ nombre: y }))).catch(() => {}); return; } }
          tocarFila(api, nombres, n);
        });
        bm.addEventListener('click', (e) => {
          e.stopPropagation();
          const ya = caja.querySelector('.tg-gc-menu'); if (ya) { const mismo = ya.parentElement === f; ya.remove(); if (mismo) return; }
          const menu = document.createElement('div'); menu.className = 'tg-gc-menu';
          const bb = document.createElement('button'); bb.type = 'button'; bb.textContent = 'Borrar'; menu.appendChild(bb);
          f.appendChild(menu);
          bb.addEventListener('click', () => {
            menu.remove();
            const conf = document.createElement('div'); conf.className = 'tg-gc-conf';
            const d = document.createElement('div'), p = document.createElement('p'), sm = document.createElement('small'), fila = document.createElement('div');
            p.textContent = '¿Borrar esta canción?'; sm.textContent = n; fila.className = 'tg-mg-fila';
            const no = document.createElement('button'); no.type = 'button'; no.className = 'tg-mg-btn'; no.textContent = 'Cancelar';
            const si = document.createElement('button'); si.type = 'button'; si.className = 'tg-mg-btn tg-mg-si'; si.textContent = 'Borrar';
            fila.append(no, si); d.append(p, sm, fila); conf.appendChild(d); caja.appendChild(conf);
            no.addEventListener('click', () => conf.remove());
            si.addEventListener('click', async () => {
              si.disabled = true; try { await api.borrar(n); } catch (e) { /* nada */ }
              portadas.delete(n); const k = filaGV.lista.indexOf(n); if (k >= 0) { filaGV.lista.splice(k, 1); if (k <= filaGV.i) filaGV.i--; filaGV.cambio++; }
              conf.remove(); llenar();
            });
          });
        });
        const por = document.createElement('div'); por.className = 'tg-gc-por'; por.appendChild(ico(D_NOTA));
        const prom = portadaDe(api, n); // lee la etiqueta una sola vez: portada, título y artista
        prom.then((u) => { if (!u) return; const im = document.createElement('img'); im.alt = ''; im.onload = () => { requestAnimationFrame(() => im.classList.add('tg-on')); }; im.src = u; por.appendChild(im); if (por.firstChild && por.firstChild.tagName && por.firstChild.tagName.toLowerCase() === 'svg') im.addEventListener('load', () => { const s0 = por.querySelector('svg'); if (s0) setTimeout(() => s0.remove(), 450); }); });
        prom.then(() => { const m = api.meta && api.meta(n); if (!m) return; if (m.titulo) nomT.textContent = m.titulo; if (m.artista) { nomA.textContent = m.artista; nomA.hidden = false; } });
        f.append(por, nom, bp, bm);
        return f;
      };
      const pintar = () => {
        if (!caja.isConnected) { clearInterval(reloj); return; }
        const est = api.estadoPista && api.estadoPista(), inf = est && api.audio && api.audio.info ? api.audio.info() : null;
        // portada grande + textos
        const pf = inf && inf.portada ? inf.portada : (est ? (portadas.get(est.nombre) || '') : '');
        if (pf !== portadaAntes) { portadaAntes = pf; conFade(hImg, pf); conFade(hBg, pf); hVacio.style.opacity = pf ? '0' : '1'; }
        const tt = est ? (inf && inf.titulo ? inf.titulo : est.nombre.replace(/\.[^.]+$/, '')) : 'Nada sonando', ss = est ? (inf && inf.artista ? inf.artista : '') : 'Toca reproducir o aleatorio';
        if (hTit.textContent !== tt) hTit.textContent = tt; if (hSub.textContent !== ss) hSub.textContent = ss;
        const on = !!(est && est.sonando); hero.classList.toggle('tg-gc-suena', on);
        if (bHp.dataset.on !== String(on)) { bHp.dataset.on = String(on); bHp.replaceChildren(ico(on ? D_PAUSA : D_PLAY)); bHp.setAttribute('aria-label', on ? 'Pausar' : 'Reproducir'); }
        if (bAzar.getAttribute('aria-pressed') !== String(filaGV.azar)) bAzar.setAttribute('aria-pressed', String(filaGV.azar));
        // fila: las que siguen
        const sigs = filaGV.lista.length && filaGV.i >= 0 ? filaGV.lista.slice(filaGV.i + 1, filaGV.i + 6) : [];
        const firma = sigs.join('\n');
        if (firma !== firmaFila) { firmaFila = firma; filaCaja.replaceChildren(...sigs.map((n) => filaCancion(n, true))); }
        secFila.hidden = filaCaja.hidden = !sigs.length;
        // botones de cada fila + la que suena resaltada
        lista.querySelectorAll('.tg-gc-fila').forEach((f) => {
          const suena = !!(est && est.nombre === f.dataset.n), o = suena && est.sonando;
          f.classList.toggle('tg-gc-sonando', suena);
          const b = f.querySelector('.tg-gc-play');
          if (b.dataset.on !== String(o)) { b.dataset.on = String(o); b.replaceChildren(ico(o ? D_PAUSA : D_PLAY)); b.setAttribute('aria-label', o ? 'Pausar' : 'Reproducir'); }
        });
      };
      const llenar = async () => {
        try { nombres = (await api.nombres()).sort((a, b) => a.localeCompare(b)); } catch (e) { nombres = []; }
        todas.replaceChildren(); firmaFila = '\u0000';
        hero.hidden = secTodas.hidden = !nombres.length; caja.classList.toggle('tg-gc-sinhero', !nombres.length);
        if (!nombres.length) { const v = document.createElement('div'); v.className = 'tg-gc-vacio'; v.textContent = 'Todavía no hay canciones guardadas. Sube un audio a Gemini y aparecerá aquí.'; todas.appendChild(v); pintar(); return; }
        for (const n of nombres) todas.appendChild(filaCancion(n, false));
        pintar();
      };
      caja.addEventListener('click', (e) => { if (!e.target.closest('.tg-gc-menu, .tg-gc-mas')) caja.querySelectorAll('.tg-gc-menu').forEach((m) => m.remove()); });
      lista.addEventListener('scroll', () => { caja.classList.toggle('tg-gc-pasado', hero.hidden || lista.scrollTop > hBtns.offsetTop - cab.offsetHeight - 6); if (xf) xf.classList.toggle('tg-on', lista.scrollTop > cab.offsetHeight - 8); }, { passive: true }); // el header se vuelve translúcido al pasar la portada
      await llenar();
      reloj = setInterval(pintar, 400);
    };
    let vioCarga = false; // la respuesta se vio escribiéndose (las de un chat viejo que se abre ya vienen completas y no suenan)
    setInterval(() => {
      if (document.hidden) return;
      const np = document.querySelectorAll(PREG).length;
      if (np === preguntas + 1) { armado = activo(); pendiente = null; } // acabas de enviar (aparece tu mensaje nuevo)
      else if (np !== preguntas) { armado = false; pendiente = null; document.querySelectorAll(SEL).forEach((m) => vistas.add(m)); } // cambiaste de chat
      preguntas = np;
      const todas = document.querySelectorAll(SEL);
      const md = todas[todas.length - 1];
      if (!md || vistas.has(md)) return;
      if (!activo() || !armado) { vistas.add(md); return; } // respuestas sin que hayas enviado no suenan
      const cargando = md.getAttribute('aria-busy') === 'true' || !!document.querySelector('.stop-icon, button[aria-label*="Detener"], button[aria-label*="Stop"]');
      const t = md.textContent || '';
      if (pendiente !== md) { pendiente = md; quieta = 0; textoAntes = t; vioCarga = cargando || !t.trim(); return; }
      if (cargando || t !== textoAntes || !t.trim()) { quieta = 0; textoAntes = t; vioCarga = true; return; }
      if (++quieta < 2) return; // terminó de cargar y el texto ya no cambia (~1 s)
      vistas.add(md); pendiente = null; armado = false;
      if (vioCarga) setTimeout(() => sonar(md), 1000); // respuesta completa: se espera 1 s
    }, 500);
  })();
