// Parte de Gemini Vibes — módulo agrupado por funcionalidad a partir del content.js original.
// El guard `if (location.hostname !== 'gemini.google.com') return;` del original se omite aquí
// (no es válido `return` a nivel top de script); el manifest.json ya restringe la inyección a
// https://gemini.google.com/* con "matches", así que el efecto es idéntico.
// Todos los módulos de esta extensión se ejecutan en el MISMO mundo aislado y en el orden exacto
// del manifest, así que las `const`/`let`/`function` de nivel superior de un módulo anterior son
// visibles aquí, y las de este módulo lo serán para los que carguen después.

// ============================================================================================
// VISORES DE MEDIOS Y DOCUMENTOS — carrusel, panel inmersivo, visor de TXT, GIFs, conversor GVS
// ============================================================================================

// VISTA PREVIA DE FOTOS Y VIDEOS (EL LIGHTBOX DE GEMINI, MEJORADO)
  // - se usa el lightbox original de Gemini (.image-expansion-dialog-panel), centrado en la pantalla (centro-centro)
  // - al abrirse crece con transición de escala desde la miniatura donde diste clic
  // - al cerrarse (clic fuera, botón de cerrar o ESC) vuelve a la miniatura con la transición inversa
  (function vistaPreviaMultimedia() {
    const DURACION_MS = 420;
    const DURACION_CIERRE_MS = 320;
    const EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
    const ANCHO_MAX = '62vw';
    const ALTO_MAX = '88vh';
    const SEL_PANEL = '.image-expansion-dialog-panel';
    const SEL_FONDO = '.image-expansion-dialog-backdrop';
    const SEL_MINIATURA = '.preview-image-button, .preview-video-button';

    const estilo = document.createElement('style');
    estilo.id = 'tg-vp-style';
    estilo.textContent = `
      /* centrada en la pantalla, en horizontal y en vertical */
      .cdk-global-overlay-wrapper:has(${SEL_PANEL}) {
        justify-content: center !important;
        align-items: center !important;
      }
      ${SEL_FONDO} {
        background: rgba(0, 0, 0, calc(0.35 + var(--tg-sb-extra-nb, 0))) !important;
        -webkit-backdrop-filter: blur(6px) !important; backdrop-filter: blur(6px) !important;
      }
      ${SEL_PANEL} {
        max-width: ${ANCHO_MAX} !important;
        max-height: ${ALTO_MAX} !important;
      }
      ${SEL_PANEL} :is(mat-dialog-container, .mat-mdc-dialog-inner-container, .mat-mdc-dialog-surface, expansion-dialog) {
        background: transparent !important;
        box-shadow: none !important;
        max-height: ${ALTO_MAX} !important;
      }
      /* el fondo desenfocado de pantalla completa se quita para que se siga viendo el chat */
      ${SEL_PANEL} .blurred-image-bg { display: none !important; }
      /* ENCABEZADO: botón de volver y nombre del archivo fijos en la ESQUINA SUPERIOR IZQUIERDA de la pantalla */
      ${SEL_PANEL} .arrow-back-container {
        position: fixed !important;
        top: 16px !important; left: 16px !important; right: auto !important; bottom: auto !important;
        width: auto !important; height: auto !important; margin: 0 !important; padding: 0 !important;
        transform: none !important; z-index: 10 !important;
        background: transparent !important; box-shadow: none !important;
      }
      /* píldoras redondeadas (mismo estilo que la interfaz) */
      ${SEL_PANEL} .arrow-back-container .dialog-title {
        display: flex !important; align-items: center !important; gap: 10px !important;
      }
      ${SEL_PANEL} .arrow-back-container gem-icon-button,
      ${SEL_PANEL} .arrow-back-container .arrow-back-button {
        width: 50px !important; height: 50px !important; min-width: 50px !important;
        display: inline-flex !important; align-items: center !important; justify-content: center !important;
        border-radius: 50% !important;
        background: var(--tg-input-bg) !important;
        -webkit-backdrop-filter: blur(10px) !important; backdrop-filter: blur(10px) !important;
        box-shadow: none !important; overflow: hidden !important;
        transition: transform 0.2s ease !important;
      }
      ${SEL_PANEL} .arrow-back-container .arrow-back-button button {
        width: 50px !important; height: 50px !important; padding: 0 !important; border-radius: 50% !important;
        background: transparent !important; display: inline-flex !important; align-items: center !important; justify-content: center !important;
      }
      @media (hover: hover) { ${SEL_PANEL} .arrow-back-container .arrow-back-button:hover { transform: scale(1.08) !important; } }
      ${SEL_PANEL} .arrow-back-container :is(mat-icon, gem-icon) { color: var(--tg-texto) !important; font-size: 26px !important; }
      ${SEL_PANEL} [data-tg-nombre] {
        display: inline-flex !important; align-items: center !important; gap: 10px !important;
        height: 50px !important; padding: 0 22px 0 16px !important;
        border-radius: 9999px !important;
        background: var(--tg-input-bg) !important;
        -webkit-backdrop-filter: blur(10px) !important; backdrop-filter: blur(10px) !important;
        box-shadow: none !important;
        color: var(--tg-texto) !important; font-size: 18px !important;
        max-width: min(60vw, 520px) !important; box-sizing: border-box !important;
      }
      ${SEL_PANEL} [data-tg-nombre] :is(span, div, p) {
        color: var(--tg-texto) !important; font-size: 18px !important;
        white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important;
      }
      ${SEL_PANEL} mat-dialog-content { display: block; } /* un elemento en línea no admite transform */
      ${SEL_PANEL} mat-dialog-content :is(img, video, canvas) {
        max-width: ${ANCHO_MAX} !important;
        max-height: ${ALTO_MAX} !important;
        border-radius: 20px;
        box-shadow: 0 24px 80px rgba(0, 0, 0, 0.55);
      }
    `;
    (document.head || document.documentElement).appendChild(estilo);

    const sinMovimiento = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let origenEl = null;   // contenedor de la miniatura donde se dio clic
    let origenRect = null; // su posición al momento del clic
    let cerrando = false;
    let permitirCierre = false; // true mientras se reenvía el cierre original a Gemini

    // lo que se escala es el contenido (foto/video), no el panel: así el encabezado fijo no se deforma
    const objetivoDe = (panel) => panel.querySelector('mat-dialog-content') || panel;
    const encabezadoDe = (panel) => panel.querySelector('.arrow-back-container');

    // transform que lleva el panel (en su lugar final) al centro de la miniatura, a su tamaño
    function transformHacia(rectPanel, rectDestino) {
      const dx = (rectDestino.left + rectDestino.width / 2) - (rectPanel.left + rectPanel.width / 2);
      const dy = (rectDestino.top + rectDestino.height / 2) - (rectPanel.top + rectPanel.height / 2);
      const s = Math.max(0.05, Math.min(rectDestino.width / rectPanel.width, rectDestino.height / rectPanel.height));
      return 'translate(' + dx + 'px, ' + dy + 'px) scale(' + s + ')';
    }
    function miniaturaVisible() {
      if (!origenEl || !origenEl.isConnected) return null;
      const r = origenEl.getBoundingClientRect();
      const ok = r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
      return ok ? r : null;
    }

    // ---- APERTURA: escala desde la miniatura hasta la derecha-centro ----
    function animarApertura(panel) {
      cerrando = false;
      const desde = origenRect;
      if (!desde || !vibesOn || sinMovimiento()) return;
      panel.style.setProperty('visibility', 'hidden'); // se muestra al arrancar la animación (sin parpadeo)
      let intentos = 0;
      const lanzar = () => {
        if (!panel.isConnected) return;
        const objetivo = objetivoDe(panel);
        const r = objetivo.getBoundingClientRect();
        // la foto/video puede tardar en tener tamaño: se espera (máx. ~1 s)
        if ((r.width < 40 || r.height < 40) && intentos++ < 60) { requestAnimationFrame(lanzar); return; }
        panel.style.removeProperty('visibility');
        if (r.width < 1 || r.height < 1) return;
        objetivo.animate(
          [
            { transform: transformHacia(r, desde), opacity: 0.35 },
            { transform: 'translate(0, 0) scale(1)', opacity: 1 }
          ],
          { duration: DURACION_MS, easing: EASING }
        );
        const cab = encabezadoDe(panel);
        if (cab) cab.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DURACION_MS, easing: 'ease' });
        const fondo = document.querySelector(SEL_FONDO);
        if (fondo) fondo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DURACION_MS, easing: 'ease' });
      };
      requestAnimationFrame(lanzar);
    }

    // ---- CIERRE: escala inversa hacia la miniatura y luego se deja que Gemini cierre de verdad ----
    function pedirCierre(accionOriginal) {
      const panel = document.querySelector(SEL_PANEL);
      if (!panel || !vibesOn || sinMovimiento()) { accionOriginal(); return; }
      if (cerrando) return;
      cerrando = true;
      const objetivo = objetivoDe(panel);
      const r = objetivo.getBoundingClientRect();
      const destino = miniaturaVisible();
      const final = destino
        ? { transform: transformHacia(r, destino), opacity: 0.35 }
        : { transform: 'translate(0, 0) scale(0.85)', opacity: 0 }; // la miniatura ya no se ve: se encoge y se desvanece
      const anim = objetivo.animate(
        [{ transform: 'translate(0, 0) scale(1)', opacity: 1 }, final],
        { duration: DURACION_CIERRE_MS, easing: EASING, fill: 'forwards' }
      );
      const cab = encabezadoDe(panel);
      if (cab) cab.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DURACION_CIERRE_MS, easing: 'ease', fill: 'forwards' });
      const fondo = document.querySelector(SEL_FONDO);
      if (fondo) fondo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DURACION_CIERRE_MS, easing: 'ease', fill: 'forwards' });
      const terminar = () => {
        permitirCierre = true;
        try { accionOriginal(); } finally { permitirCierre = false; }
        setTimeout(() => { cerrando = false; }, 50);
      };
      anim.onfinish = terminar;
      anim.oncancel = terminar;
    }

    // clics: recuerda la miniatura pulsada y frena el cierre inmediato de Gemini
    document.addEventListener('click', (e) => {
      if (permitirCierre) return;
      const t = e.target;
      if (!t || !t.closest) return;
      const mini = t.closest(SEL_MINIATURA);
      if (mini) {
        origenEl = mini.closest('.file-preview-container') || mini;
        origenRect = origenEl.getBoundingClientRect();
        return; // Gemini abre su lightbox normalmente
      }
      if (!document.querySelector(SEL_PANEL)) return;
      const esFondo = t.closest(SEL_FONDO) || (t.classList && t.classList.contains('cdk-global-overlay-wrapper'));
      const esCerrar = t.closest(SEL_PANEL + ' [mat-dialog-close]');
      if (esFondo || esCerrar) {
        e.preventDefault();
        e.stopImmediatePropagation();
        pedirCierre(() => { (esFondo ? (document.querySelector(SEL_FONDO) || t) : t).click(); });
      }
    }, true);

    window.addEventListener('keydown', (e) => {
      if (permitirCierre || e.key !== 'Escape' || !document.querySelector(SEL_PANEL)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      pedirCierre(() => {
        const ev = new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, which: 27, bubbles: true, cancelable: true });
        (document.activeElement || document.body).dispatchEvent(ev);
      });
    }, true);

    // marca el contenedor del nombre del archivo (icono + texto) para darle fondo de píldora
    function marcarEncabezado(panel) {
      const cab = panel.querySelector('.arrow-back-container');
      if (!cab || cab.querySelector('[data-tg-nombre]')) return !!(cab && cab.querySelector('[data-tg-nombre]'));
      const boton = cab.querySelector('.arrow-back-button, [mat-dialog-close]');
      const walker = document.createTreeWalker(cab, NodeFilter.SHOW_TEXT);
      let texto = null;
      while (walker.nextNode()) {
        const n = walker.currentNode;
        if (!n.textContent.trim()) continue;
        const pe = n.parentElement;
        if (!pe || pe.closest('mat-icon, gem-icon') || (boton && boton.contains(pe))) continue;
        texto = pe; break;
      }
      if (!texto) return false;
      // sube mientras el padre siga sin incluir el botón de volver (así el icono de archivo y el nombre quedan juntos)
      let el = texto;
      while (el.parentElement && el.parentElement !== cab &&
        !el.parentElement.classList.contains('dialog-title') &&
        !(boton && el.parentElement.contains(boton))) {
        el = el.parentElement;
      }
      el.setAttribute('data-tg-nombre', '');
      return true;
    }
    function vigilarEncabezado(panel) {
      if (marcarEncabezado(panel)) return;
      const mo = new MutationObserver(() => { if (!panel.isConnected || marcarEncabezado(panel)) mo.disconnect(); });
      mo.observe(panel, { childList: true, subtree: true, characterData: true });
      setTimeout(() => mo.disconnect(), 4000);
    }

    // detecta cuándo Gemini abre el lightbox para animarlo
    function buscarPanel(nodo) {
      if (!nodo || nodo.nodeType !== 1) return;
      const panel = nodo.matches && nodo.matches(SEL_PANEL) ? nodo : (nodo.querySelector && nodo.querySelector(SEL_PANEL));
      if (panel && !panel.dataset.tgVp) {
        panel.dataset.tgVp = '1';
        vigilarEncabezado(panel);
        animarApertura(panel);
      }
    }
    // solo se vigila el contenedor de overlays de Angular (.cdk-overlay-container), no todo el body
    const moPanel = new MutationObserver((muts) => {
      for (const m of muts) m.addedNodes.forEach(buscarPanel);
    });
    let overlayVigilado = null;
    function vigilarOverlay() {
      const c = document.querySelector('.cdk-overlay-container');
      if (!c || c === overlayVigilado) return;
      overlayVigilado = c;
      moPanel.observe(c, { childList: true, subtree: true });
      buscarPanel(c);
    }
    vigilarOverlay();
    if (!overlayVigilado) { // el contenedor se crea la primera vez que se abre algo: se espera solo a hijos directos del body
      const moBody = new MutationObserver(() => { vigilarOverlay(); if (overlayVigilado) moBody.disconnect(); });
      moBody.observe(document.body, { childList: true });
    }
  })();


  // TAMAÑO ADAPTATIVO DE LAS FOTOS ADJUNTAS
  // 1 foto = grande ... 8+ fotos = pequeñas (o bajan de línea si ya no caben).
  const TOPES_FOTO = [340, 250, 200, 160, 130, 110, 96, 84]; // px máximos para 1..8 fotos
  const MIN_FOTO = 72;  // nunca más pequeña que esto
  const GAP_FOTO = 10;  // debe coincidir con el gap del CSS
  // UNA SOLA foto/video: tamaño completo, con su proporción real, ajustado a la interfaz
  const MAX_ANCHO_UNICA = 640;     // px: igual que el ancho máximo de la burbuja de mensaje
  const MAX_ALTO_UNICA = 520;      // px: tope de alto (además nunca pasa de ALTO_VENTANA_UNICA de la ventana)
  const ALTO_VENTANA_UNICA = 0.55; // fracción del alto de la ventana
  function ajustarCarrusel(area) {
    const carrusel = area.closest('.query-file-carousel') || area;
    // nunca más ancha que la pantalla (12px de aire a cada lado)
    const ancho = Math.min(carrusel.clientWidth || area.clientWidth, document.documentElement.clientWidth - 24);
    if (!(ancho > 0)) return; // aún no tiene layout; el ResizeObserver lo reintenta
    const n = Math.max(area.children.length, 1);
    const tope = TOPES_FOTO[Math.min(n, TOPES_FOTO.length) - 1];
    const cabeEnUnaFila = (ancho - (n - 1) * GAP_FOTO) / n;
    const tam = Math.round(Math.min(tope, Math.max(MIN_FOTO, cabeEnUnaFila)));
    // posición de cada foto (para entrar una por una) y retraso de la burbuja
    [...area.children].forEach((hijo, i) => hijo.style.setProperty('--i', i));
    const mensaje = area.closest('user-query');
    if (mensaje) mensaje.style.setProperty('--retraso-burbuja', Math.min(n, 8) * 140 + 'ms');
    if (area.dataset.tgTam !== String(tam)) {
      area.dataset.tgTam = String(tam);
      area.style.setProperty('--tam', tam + 'px');
    }
    // una sola foto/video: se mide su proporción y se le da el mayor tamaño que cabe (sin recortarla)
    let unica = null;
    if (n === 1 && area.children[0]) {
      const medio = area.children[0].querySelector('img.preview-image, .video-preview-img-container img, .preview-video-button > img, video, img');
      let nw = 0, nh = 0;
      if (medio) {
        nw = medio.naturalWidth || medio.videoWidth || 0;
        nh = medio.naturalHeight || medio.videoHeight || 0;
        if ((!nw || !nh) && !medio._tgEsperaMedida) { // aún no cargó: se vuelve a medir cuando cargue
          medio._tgEsperaMedida = true;
          medio.addEventListener(medio.tagName === 'VIDEO' ? 'loadedmetadata' : 'load', () => ajustarCarrusel(area), { once: true });
        }
      }
      if (nw > 0 && nh > 0) {
        const maxW = Math.min(ancho, MAX_ANCHO_UNICA);
        const maxH = Math.min(Math.round(window.innerHeight * ALTO_VENTANA_UNICA), MAX_ALTO_UNICA);
        const ratio = nw / nh;
        const w = Math.max(Math.round(Math.min(maxW, maxH * ratio)), MIN_FOTO);
        unica = { w, h: Math.max(Math.round(w / ratio), 1) };
      }
    }
    if (unica) {
      area.setAttribute('data-tg-unica', '');
      area.style.setProperty('--tam-w', unica.w + 'px');
      area.style.setProperty('--tam-h', unica.h + 'px');
    } else if (area.hasAttribute('data-tg-unica')) {
      area.removeAttribute('data-tg-unica');
      area.style.removeProperty('--tam-w');
      area.style.removeProperty('--tam-h');
    }
  }
  // si cambia el alto de la ventana, la foto única se vuelve a ajustar
  let ajusteVentanaPendiente = false;
  window.addEventListener('resize', () => {
    if (ajusteVentanaPendiente || pantallaBloqueada) return;
    ajusteVentanaPendiente = true;
    requestAnimationFrame(() => { ajusteVentanaPendiente = false; ajustarCarruseles(document.body); });
  });
  const observadorAncho = new ResizeObserver((entradas) => {
    if (pantallaBloqueada) return; // al desbloquear se reajusta todo (ver más abajo)
    entradas.forEach((e) => {
      const area = e.target.querySelector && e.target.querySelector('.scrollable-area');
      if (area) ajustarCarrusel(area);
    });
  });
  function ajustarCarruseles(raiz) {
    if (!raiz || !raiz.querySelectorAll) return;
    const areas = new Set();
    if (raiz.matches && raiz.matches('.query-file-carousel .scrollable-area')) areas.add(raiz);
    raiz.querySelectorAll('.query-file-carousel .scrollable-area').forEach((a) => areas.add(a));
    const padre = raiz.closest && raiz.closest('.query-file-carousel .scrollable-area');
    if (padre) areas.add(padre); // se añadió/quitó una foto en un carrusel existente
    areas.forEach((a) => {
      const carrusel = a.closest('.query-file-carousel');
      // reemplaza a los :has(.query-file-carousel) del CSS (se reevaluaban en cada nodo nuevo)
      const uq = a.closest('user-query');
      if (uq && !uq.hasAttribute('data-tg-media')) {
        uq.setAttribute('data-tg-media', '');
        const cc = uq.closest('.conversation-container');
        if (cc) cc.setAttribute('data-tg-media', '');
      }
      if (carrusel && !carrusel.dataset.tgObs) {
        carrusel.dataset.tgObs = '1';
        observadorAncho.observe(carrusel); // recalcula si cambia el ancho de la ventana
      }
      ajustarCarrusel(a);
    });
  }
  ajustarCarruseles(document.body);

  // ALINEAR EL HEADER EN VISTA ANGOSTA (medido, porque la posición de las piezas la decide Gemini):
  // todo el header en la misma línea (centro a 12px + mitad del botón del borde de arriba), 12px de margen a ambos lados
  // y mínimo 12px de aire entre el botón de menú y la píldora "Gemini Automático".
  let headerTocado = false;
  let firmaHeader = null;
  let multimediaTocada = false;
  function alinearMultimedia() {
    const angosta = vibesOn && window.matchMedia && window.matchMedia('(max-width: 959.98px)').matches;
    if (!angosta && !multimediaTocada) return;
    multimediaTocada = angosta;
    const carrs = Array.from(document.querySelectorAll('user-query[data-tg-media]'))
      .map((q) => q.querySelector('user-query-file-carousel, .query-file-carousel')).filter(Boolean);
    const burbujas = Array.from(document.querySelectorAll('.user-query-bubble-with-background'));
    // 1) escrituras: se quitan todos los desplazamientos
    carrs.forEach((c) => { if (c.style.translate) c.style.removeProperty('translate'); });
    burbujas.forEach((b) => { if (b.style.translate) b.style.removeProperty('translate'); });
    if (!angosta) return;
    const objetivo = bordeDerechoBurbujas();
    // 2) lecturas (un solo layout)
    const cambios = [];
    carrs.forEach((carr) => {
      let derecha = -Infinity;
      carr.querySelectorAll('.scrollable-area > *').forEach((it) => { const r = it.getBoundingClientRect(); if (r.width > 0) derecha = Math.max(derecha, r.right); });
      if (derecha === -Infinity) return;
      const dx = objetivo - derecha;
      if (Math.abs(dx) > 0.5) cambios.push([carr, dx]);
    });
    burbujas.forEach((b) => {
      const r = b.getBoundingClientRect();
      if (r.width < 1) return;
      const dx = objetivo - r.right;
      if (Math.abs(dx) > 0.5) cambios.push([b, dx]);
    });
    // 3) escrituras
    cambios.forEach(([el, dx]) => el.style.setProperty('translate', dx + 'px 0', 'important'));
  }

  // ============================================================================================
  // PANEL INMERSIVO (cuestionarios, etc.) EN EL MÓVIL
  // Arranca debajo de la zona segura (barra de estado + botones de arriba de Gemini) y todo lo de arriba se rellena con el gris SÓLIDO del propio panel
  // ============================================================================================
  (function () {
    const raiz = document.documentElement;
    // lo que queda DETRÁS del panel y se ve a través del blur: se vuelve transparente (quita de la lista lo que quieras que se siga viendo)
    const PANEL_DESP_PX = 5; // PC: corre la ventana del documento a la derecha para que los marcos izquierdo y derecho queden simétricos (0 = sin mover)
    const OCULTAR_DETRAS = ['chat-window input-container', '#tg-fade-chat', 'chat-window .lm-glow', 'chat-window .autosuggest-scrim'];
   const OCULTAR_CSS = OCULTAR_DETRAS.map((x) => 'html.tg-panel-seguro:not(.tg-ancho) ' + x).join(', ') + ' { opacity: 0 !important; pointer-events: none !important; transition: opacity 0.2s ease !important; }';
    const st = document.createElement('style');
    st.id = 'tg-panel-seguro-style';
    st.textContent = `
      html.tg-panel-seguro immersive-panel,
      html.tg-panel-seguro immersive-panel learning-immersive-panel { background-color: var(--tg-panel-gris) !important; }
      html.tg-panel-seguro immersive-panel .outer-container {
        padding-top: var(--tg-panel-top, 120px) !important; box-sizing: border-box !important; background-color: var(--tg-panel-gris) !important;
      }
      ${OCULTAR_CSS}
      /* PC con el documento abierto: ventana del documento corrida unos px a la derecha (position: relative no altera el layout) */
      html.tg-panel-seguro.tg-ancho immersive-panel[data-tg-desp] { position: relative !important; left: ${PANEL_DESP_PX}px !important; }
      /* indicador de carga ("pensando"): no se muestra SOLO mientras el panel está abierto (fuera del panel sí aparece) */
      html.tg-panel-seguro:root:root:root thinking-dots-animation, html.tg-panel-seguro:root:root:root [data-tg-puntos] { display: none !important; }
      /* el brillo de fondo (.lm-glow) no se ve: se quita del todo con el panel abierto */
      html.tg-panel-seguro chat-window .lm-glow, html.tg-panel-seguro chat-window .lm-glow *, chat-window.immersives-mode .lm-glow, chat-window.immersives-mode .lm-glow * {
        display: none !important; background: transparent !important; box-shadow: none !important; filter: none !important; opacity: 0 !important;
      }
      /* la barra de arriba del panel: sin fondo ni sombra ni blur (los iconos siguen visibles) */
      html.tg-panel-seguro immersive-panel toolbar, html.tg-panel-seguro immersive-panel toolbar .toolbar,
      html.tg-panel-seguro immersive-panel toolbar .left-panel, html.tg-panel-seguro immersive-panel toolbar .action-buttons {
        background: transparent !important; box-shadow: none !important; border: 0 !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important;
      }
      /* iconos de la barra del panel (cerrar, compartir): fondo redondeado suave, del color del propio icono */
      html.tg-panel-seguro immersive-panel .toolbar .mdc-icon-button {
        background-color: color-mix(in srgb, currentColor 14%, transparent) !important; border-radius: 9999px !important;
      }
      /* tooltips mientras el panel está abierto: cristal translúcido con blur (no puede ser 100 % transparente o no se leería) */
      html.tg-panel-seguro .mdc-tooltip__surface, html.tg-panel-seguro .mat-mdc-tooltip .mdc-tooltip__surface,
      html.tg-panel-seguro gem-tooltip, html.tg-panel-seguro .gem-tooltip, html.tg-panel-seguro [role="tooltip"] {
        background-color: rgba(30, 30, 32, 0.35) !important; -webkit-backdrop-filter: blur(8px) !important; backdrop-filter: blur(8px) !important; box-shadow: none !important;
      }
      /* el propio <chat-window> en modo inmersivo trae background-color: var(--gem-sys-color--surface): en nivel ALTA queda transparente */
      html.tg-panel-seguro:not(.tg-blur-baja):not(.tg-blur-media) chat-window.immersives-mode, html.tg-panel-seguro:not(.tg-blur-baja):not(.tg-blur-media) chat-window.lm-canvas-styling {
        background: transparent !important; background-color: transparent !important; box-shadow: none !important;
      }
      /* nivel de blur ALTA: fondo transparente con blur de 12px y brillo 0.85 (en media y baja se queda el gris sólido) */
      html.tg-panel-seguro:not(.tg-blur-baja):not(.tg-blur-media) immersive-panel,
      html.tg-panel-seguro:not(.tg-blur-baja):not(.tg-blur-media) immersive-panel learning-immersive-panel,
      html.tg-panel-seguro:not(.tg-blur-baja):not(.tg-blur-media) immersive-panel .outer-container { background-color: transparent !important; }
      /* fondos que Gemini pone en capas internas (los detecta ajustar()): también transparentes; el blur va en UNA sola capa que cubre el panel */
      html.tg-panel-seguro:not(.tg-blur-baja):not(.tg-blur-media) [data-tg-panel-fondo]:not(.drive-viewer-text-content, .drive-viewer-text-page, .tg-txt-hoja) { background: transparent !important; }
      /* el blur (12px + brightness 0.85) va en una capa APARTE (::before) y no en el propio panel: un backdrop-filter en el panel impide que los botones de dentro difuminen el fondo */
      html.tg-panel-seguro:not(.tg-blur-baja):not(.tg-blur-media) [data-tg-panel-blur] { isolation: isolate !important; }
      html.tg-panel-seguro:not(.tg-blur-baja):not(.tg-blur-media) [data-tg-panel-blur]::before {
        content: '' !important; position: fixed !important; inset: 0 0 0 calc(var(--tg-panel-l, 0px) - var(--tg-fade-out, 0px)) !important; z-index: -1 !important; pointer-events: none !important;
        -webkit-backdrop-filter: blur(5px) brightness(0.85) !important; backdrop-filter: blur(5px) brightness(0.7) !important;
      }
      html.tg-panel-seguro.tg-ancho:not(.tg-blur-baja):not(.tg-blur-media) [data-tg-panel-blur]::before {
        -webkit-mask-image: linear-gradient(to right, transparent 0, #000 var(--tg-fade, 0px)) !important; mask-image: linear-gradient(to right, transparent 0, #000 var(--tg-fade, 0px)) !important;
      }
      /* botones del panel (opciones, Pista, Atrás, Siguiente, iconos): fondo con blur, solo en nivel ALTA */
      html.tg-panel-seguro:not(.tg-blur-baja):not(.tg-blur-media) immersive-panel button { -webkit-backdrop-filter: blur(10px) !important; backdrop-filter: blur(10px) !important; }
      /* sombra en TODOS los textos del panel (todos los niveles) para que se lean sobre cualquier fondo */
      /* ===== REDISEÑO DE LOS MENÚS INTERACTIVOS (cuestionarios) ===== */
      /* textos: sin halo ni "tarjetita"; solo una sombra fina para leerse sobre el fondo */
      html.tg-panel-seguro immersive-panel * { text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6); }
      html[data-tema="claro"].tg-panel-seguro immersive-panel * { text-shadow: 0 1px 2px rgba(255, 255, 255, 0.7); }
      html.tg-panel-seguro immersive-panel button * { text-shadow: none; }
      html.tg-panel-seguro immersive-panel :is(.question, .question-container, .question-text-container, structured-content-container, message-content, .markdown, activity-set, .scroll-container) {
        background: transparent !important; background-color: transparent !important; box-shadow: none !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important;
      }
      /* entrada: desde la izquierda con opacidad, uno por uno (solo transform + opacity) */
      @keyframes tgQEntra { from { opacity: 0; transform: translate3d(48px, 0, 0); } to { opacity: 1; transform: none; } }
      html.tg-panel-seguro immersive-panel .option-container,
      html.tg-panel-seguro immersive-panel .hint-button-container gem-button,
      html.tg-panel-seguro immersive-panel .navigation-buttons-container gem-button { animation: tgQEntra 560ms cubic-bezier(0.22, 1, 0.36, 1) backwards; }
      html.tg-panel-seguro immersive-panel .option-container:nth-child(2) { animation-delay: 70ms; }
      html.tg-panel-seguro immersive-panel .option-container:nth-child(3) { animation-delay: 140ms; }
      html.tg-panel-seguro immersive-panel .option-container:nth-child(4) { animation-delay: 210ms; }
      html.tg-panel-seguro immersive-panel .option-container:nth-child(n+5) { animation-delay: 280ms; }
      html.tg-panel-seguro immersive-panel .hint-button-container gem-button { animation-delay: 280ms; }
      html.tg-panel-seguro immersive-panel .navigation-buttons-container gem-button:nth-child(1) { animation-delay: 350ms; }
      html.tg-panel-seguro immersive-panel .navigation-buttons-container gem-button:nth-child(2) { animation-delay: 420ms; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel :is(.option-container, .hint-button-container gem-button, .navigation-buttons-container gem-button) { animation: none !important; }
      @media (prefers-reduced-motion: reduce) { html.tg-panel-seguro immersive-panel :is(.option-container, gem-button) { animation: none !important; } }
      /* botones: mismo fondo que las burbujas de Gemini */
      html.tg-panel-seguro immersive-panel button.option,
      html.tg-panel-seguro immersive-panel .hint-button-container button,
      html.tg-panel-seguro immersive-panel .navigation-buttons-container button.mat-tonal-button {
        background: var(--tg-resp-bg, rgba(0, 0, 0, 0.8)) !important; background-color: var(--tg-resp-bg, rgba(0, 0, 0, 0.8)) !important;
        color: var(--tg-texto, #fff) !important; border: 0 !important; border-radius: 18px !important; box-shadow: none !important;
        -webkit-backdrop-filter: blur(8px) !important; backdrop-filter: blur(8px) !important;
        transition: background-color 0.25s ease, box-shadow 0.25s ease, transform 0.2s ease !important;
      }
      html.tg-panel-seguro immersive-panel button.option * { color: inherit !important; }
      html.tg-panel-seguro immersive-panel .hint-button-container button, html.tg-panel-seguro immersive-panel .navigation-buttons-container button { border-radius: 9999px !important; }
      html.tg-panel-seguro immersive-panel .navigation-buttons-container button:disabled { opacity: 0.45 !important; }
      html.tg-panel-seguro immersive-panel .navigation-buttons-container button.mdc-button--unelevated:not(.mat-tonal-button) {
        background: var(--tg-q-acento, #0059ff) !important; background-color: var(--tg-q-acento, #0059ff) !important;
        color: var(--tg-q-acento-texto, #fff) !important; border-radius: 9999px !important; box-shadow: none !important;
      }
      html.tg-panel-seguro immersive-panel .navigation-buttons-container button.mdc-button--unelevated:not(.mat-tonal-button) * { color: inherit !important; text-shadow: none; }
      /* opción correcta: se ilumina con el color de TU burbuja */
      html.tg-panel-seguro immersive-panel button.option[data-tg-q="ok"] {
        background: var(--tg-q-acento, #0059ff) !important; background-color: var(--tg-q-acento, #0059ff) !important;
        color: var(--tg-q-acento-texto, #fff) !important;
        box-shadow: 0 0 22px color-mix(in srgb, var(--tg-q-acento, #0059ff) 60%, transparent), inset 0 0 0 1px rgba(255, 255, 255, 0.25) !important;
      }
      html.tg-panel-seguro immersive-panel button.option[data-tg-q="no"] { box-shadow: inset 0 0 0 1.5px rgba(255, 107, 107, 0.6) !important; }
      html.tg-panel-seguro immersive-panel button.option [data-tg-q-badge] { border-radius: 9999px !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }
      html.tg-panel-seguro immersive-panel button.option[data-tg-q="ok"] [data-tg-q-badge] { background: rgba(255, 255, 255, 0.25) !important; color: inherit !important; }
      html.tg-panel-seguro immersive-panel button.option[data-tg-q="ok"] [data-tg-q-badge] * { color: inherit !important; }
      /* toolbar: botones redondos como los de arriba, pero más pequeños */
      html.tg-panel-seguro immersive-panel .toolbar .mdc-icon-button {
        width: 36px !important; height: 36px !important; padding: 0 !important; border-radius: 50% !important;
        display: inline-flex !important; align-items: center !important; justify-content: center !important; overflow: hidden !important;
        background: var(--tg-input-bg, rgba(0, 0, 0, 0.55)) !important; background-color: var(--tg-input-bg, rgba(0, 0, 0, 0.55)) !important;
        -webkit-backdrop-filter: blur(10px) !important; backdrop-filter: blur(10px) !important; box-shadow: none !important;
      }
      html.tg-panel-seguro immersive-panel .toolbar .mdc-icon-button :is(mat-icon, gem-icon) { width: 20px !important; height: 20px !important; font-size: 20px !important; color: var(--tg-texto, #fff) !important; }
      /* barra de progreso: segmentos translúcidos; los hechos y el actual toman el color de tu burbuja */
      html.tg-panel-seguro immersive-panel .progress-bar-step-container { display: flex !important; flex-wrap: wrap !important; align-items: center !important; gap: 10px 8px !important; }
      html.tg-panel-seguro immersive-panel .progress-bar-step-list { display: flex !important; flex: 1 1 100% !important; gap: 4px !important; margin: 0 !important; padding: 0 !important; list-style: none !important; }
      html.tg-panel-seguro immersive-panel .progress-bar-step-list-item { flex: 1 1 0 !important; min-width: 0 !important; }
      html.tg-panel-seguro immersive-panel .progress-bar-step-unit-container { width: 100% !important; padding: 6px 0 !important; background: transparent !important; border: 0 !important; }
      html.tg-panel-seguro immersive-panel .progress-bar-step-unit {
        height: 6px !important; width: 100% !important; border-radius: 9999px !important; background: rgba(255, 255, 255, 0.22) !important; box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12) !important;
        transition: background-color 0.3s ease, box-shadow 0.3s ease !important;
      }
      html[data-tema="claro"].tg-panel-seguro immersive-panel .progress-bar-step-unit { background: rgba(0, 0, 0, 0.18) !important; }
      html.tg-panel-seguro immersive-panel .progress-bar-step-list-item:has(~ .progress-bar-step-list-item .progress-bar-step-unit.current) .progress-bar-step-unit {
        background: color-mix(in srgb, var(--tg-q-acento, #0059ff) 60%, transparent) !important;
      }
      html.tg-panel-seguro immersive-panel .progress-bar-step-unit.current {
        background: var(--tg-q-acento, #0059ff) !important; box-shadow: 0 0 10px color-mix(in srgb, var(--tg-q-acento, #0059ff) 70%, transparent) !important;
      }
      html.tg-panel-seguro immersive-panel .progress-bar-step-indicator-container { margin-right: auto !important; }
      html.tg-panel-seguro immersive-panel .progress-bar-step-indicator-container, html.tg-panel-seguro immersive-panel .progress-steps-container { background: transparent !important; position: static !important; }
      html.tg-panel-seguro immersive-panel .score-container { display: flex !important; gap: 8px !important; margin: 0 !important; position: static !important; }
      html.tg-panel-seguro immersive-panel .score-item-container {
        display: inline-flex !important; align-items: center !important; gap: 4px !important; padding: 4px 12px !important; border-radius: 9999px !important;
        -webkit-backdrop-filter: blur(8px) !important; backdrop-filter: blur(8px) !important;
      }
      html.tg-panel-seguro immersive-panel .score-item-incorrect { background: rgba(255, 107, 107, 0.45) !important; }
      html.tg-panel-seguro immersive-panel .score-item-correct { background: rgba(120, 220, 140, 0.45) !important; }
      /* ===== OPTIMIZACIÓN + NUEVO LAYOUT ===== */
      html.tg-panel-seguro.tg-panel-seguro immersive-panel :is(button, .score-item-container, .toolbar .mdc-icon-button) {
        -webkit-backdrop-filter: none !important; backdrop-filter: none !important; will-change: auto !important;
        touch-action: manipulation !important; -webkit-tap-highlight-color: transparent !important;
      }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel button.option,
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .hint-button-container button,
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .navigation-buttons-container button.mat-tonal-button {
        background: rgba(0, 0, 0, 0.82) !important; background-color: rgba(0, 0, 0, 0.82) !important; transition: transform 0.1s ease !important;
      }
      html[data-tema="claro"].tg-panel-seguro.tg-panel-seguro immersive-panel button.option { background: rgba(255, 255, 255, 0.85) !important; background-color: rgba(255, 255, 255, 0.85) !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel button.option[data-tg-q="ok"] { background: var(--tg-q-acento, #0059ff) !important; background-color: var(--tg-q-acento, #0059ff) !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel button:active { transform: scale(0.97) !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel * { text-shadow: none; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel :is(.question-text-container, .question-number, .progress-status) { text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6); }
      html[data-tema="claro"].tg-panel-seguro.tg-panel-seguro immersive-panel :is(.question-text-container, .question-number, .progress-status) { text-shadow: 0 1px 2px rgba(255, 255, 255, 0.7); }
      @keyframes tgQEntraA { from { opacity: 0; transform: translate3d(48px, 0, 0); } to { opacity: 1; transform: none; } }
      @keyframes tgQEntraB { from { opacity: 0; transform: translate3d(48px, 0, 0); } to { opacity: 1; transform: none; } }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel[data-tg-q-run="a"] :is(.option-container, .hint-button-container gem-button, .navigation-buttons-container gem-button) { animation-name: tgQEntraA !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel[data-tg-q-run="b"] :is(.option-container, .hint-button-container gem-button, .navigation-buttons-container gem-button) { animation-name: tgQEntraB !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .outer-container { position: relative !important; padding-top: calc(var(--tg-panel-top, 64px) + 110px) !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel toolbar [data-tg-tit] { visibility: hidden !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel toolbar {
        position: absolute !important; top: calc(var(--tg-panel-top, 64px) + 14px) !important; left: 0 !important; right: 0 !important; height: 44px !important;
        display: block !important; z-index: 6 !important; visibility: visible !important; opacity: 1 !important; pointer-events: none !important;
      }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel toolbar .toolbar { display: flex !important; justify-content: space-between !important; align-items: center !important; height: 44px !important; padding: 0 10px !important; box-sizing: border-box !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel toolbar :is(.left-panel, .action-buttons) { display: flex !important; align-items: center !important; pointer-events: auto !important; visibility: visible !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel progress-bar {
        position: fixed !important; top: calc(var(--tg-bar-t, 64px) + 14px) !important; left: var(--tg-bar-l, 60px) !important; right: var(--tg-bar-r, 60px) !important; width: auto !important; height: 44px !important;
        display: flex !important; align-items: center !important; z-index: 5 !important; margin: 0 !important; padding: 0 !important; box-sizing: border-box !important;
      }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel progress-bar .progress-bar-container { display: flex !important; flex-direction: row !important; align-items: center !important; height: 44px !important; width: 100% !important; margin: 0 !important; padding: 0 !important; gap: 10px !important; box-sizing: border-box !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel progress-bar .progress-bar-track { flex: 1 1 auto !important; position: relative !important; margin: 0 !important; align-self: center !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel progress-bar .progress-bar-indicator-container { order: 2 !important; margin: 0 !important; padding: 0 !important; height: auto !important; display: flex !important; align-items: center !important; align-self: center !important; flex: none !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel progress-bar :is(progress-step-indicator, .progress-steps-container) { margin: 0 !important; padding: 0 !important; line-height: 1 !important; display: flex !important; align-items: center !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel progress-bar .progress-status { margin: 0 !important; padding: 0 !important; line-height: 1 !important; display: inline-block !important; white-space: pre !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel progress-bar .progress-bar-step-container { height: 44px !important; align-items: center !important; flex-wrap: nowrap !important; gap: 10px !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel progress-bar .progress-bar-step-list { align-items: center !important; height: 44px !important; margin: 0 !important; padding: 0 !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel progress-bar .progress-bar-step-list-item { position: relative !important; display: flex !important; align-items: center !important; height: 44px !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel progress-bar .progress-bar-step-list-item > :not(.progress-bar-step-unit-container) { position: absolute !important; top: 2px !important; left: 50% !important; transform: translateX(-50%) !important; margin: 0 !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel progress-bar .progress-bar-step-unit-container { padding: 0 !important; margin: 0 !important; display: flex !important; align-items: center !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .progress-bar-step-container { display: flex !important; flex-wrap: nowrap !important; align-items: center !important; gap: 8px !important; width: 100% !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .progress-bar-step-list { flex: 1 1 0 !important; min-width: 0 !important; order: 1 !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .progress-bar-step-indicator-container { order: 0 !important; flex: none !important; margin: 0 !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .progress-status { font-size: 12px !important; white-space: nowrap !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .score-container {
        position: fixed !important; left: var(--tg-panel-l, 0px) !important; right: 0 !important; top: calc(var(--tg-bar-t, 64px) + 60px) !important;
        justify-content: center !important; z-index: 3 !important; pointer-events: none !important;
      }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .question-number { text-align: center !important; display: block !important; width: 100% !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .action-buttons-container {
        position: absolute !important; left: 0 !important; right: 0 !important; bottom: calc(14px + env(safe-area-inset-bottom, 0px)) !important;
        height: auto !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; background: transparent !important; z-index: 4 !important; pointer-events: none !important;
      }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .action-buttons-container :is(.right-buttons, .navigation-buttons-container) { height: auto !important; min-height: 0 !important; margin: 0 !important; padding: 0 !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .action-buttons-container button { pointer-events: auto !important; }
      /* el scroll ocupa TODO el ancho del panel (así la animación horizontal no se recorta); el margen lateral pasa a ser padding interno */
      html.tg-panel-seguro.tg-panel-seguro immersive-panel activity-set > .container { padding-left: 0 !important; padding-right: 0 !important; margin-left: 0 !important; margin-right: 0 !important; width: 100% !important; max-width: none !important; box-sizing: border-box !important; }
      /* tarjetas y botones del resumen: mismo blur y fondo que las opciones (alta 16px, media 8px) */
      html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro immersive-panel activity-summary :is(.card, .footer-actions button) {
        background: rgba(0, 0, 0, 0.55) !important; background-color: rgba(0, 0, 0, 0.55) !important; transform: translateZ(0); touch-action: manipulation !important;
      }
      html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro:not(.tg-blur-baja) immersive-panel activity-summary :is(.card, .footer-actions button) { -webkit-backdrop-filter: blur(8px) !important; backdrop-filter: blur(8px) !important; }
      html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro:not(.tg-blur-baja):not(.tg-blur-media) immersive-panel activity-summary :is(.card, .footer-actions button) { -webkit-backdrop-filter: blur(16px) !important; backdrop-filter: blur(16px) !important; }
      html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro immersive-panel activity-summary .more-questions-button button { background: var(--tg-q-acento, #0059ff) !important; background-color: var(--tg-q-acento, #0059ff) !important; }
      html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro immersive-panel activity-summary .more-questions-button button * { color: var(--tg-q-acento-texto, #fff) !important; text-shadow: none !important; }
      html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro immersive-panel activity-summary .divider { display: none !important; }
      /* botones del final del resumen: cápsula flotante abajo (como la de navegación), botones en horizontal */
      html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro immersive-panel activity-summary .footer-actions {
        position: absolute !important; left: 0 !important; right: 0 !important; bottom: calc(14px + env(safe-area-inset-bottom, 0px)) !important; margin: 0 auto !important; width: calc(100% - 24px) !important; max-width: 460px !important;
        display: flex !important; flex-direction: row !important; flex-wrap: nowrap !important; align-items: center !important; justify-content: center !important; gap: 8px !important; padding: 6px 8px !important; box-sizing: border-box !important;
        border-radius: 9999px !important; background: rgba(0, 0, 0, 0.55) !important; background-color: rgba(0, 0, 0, 0.55) !important; z-index: 4 !important; transform-origin: 50% 100% !important;
        transition: opacity 0.25s ease, transform 0.25s ease !important;
      }
      html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro:not(.tg-blur-baja) immersive-panel activity-summary .footer-actions { -webkit-backdrop-filter: blur(12px) !important; backdrop-filter: blur(12px) !important; }
      html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro immersive-panel activity-summary .footer-actions gem-button { width: auto !important; margin: 0 !important; flex: 1 1 auto !important; min-width: 0 !important; }
      html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro immersive-panel activity-summary .footer-actions button { width: 100% !important; min-width: 0 !important; margin: 0 !important; white-space: normal !important; text-align: center !important; line-height: 1.15 !important; min-height: 44px !important; height: auto !important; border-radius: 9999px !important; padding: 6px 12px !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }
      html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro immersive-panel activity-summary .footer-actions .review-button button { background: #000 !important; background-color: #000 !important; }
      html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro immersive-panel activity-summary .footer-actions .review-button button * { color: #fff !important; }
      html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro immersive-panel[data-tg-nav="off"] activity-summary .footer-actions { opacity: 0 !important; transform: scale(0.8) !important; pointer-events: none !important; }
      /* RESUMEN de la actividad: sin barra de progreso, el contenido sube hasta justo debajo del toolbar y se ve completo */
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .outer-container:has(activity-summary) { padding-top: calc(var(--tg-panel-top, 64px) + 48px) !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel activity-summary, html.tg-panel-seguro.tg-panel-seguro immersive-panel activity-summary :is(.activity-summary, .activity-summary-content) { height: 100% !important; max-height: 100% !important; min-height: 0 !important; margin-top: 0 !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel activity-summary .scroll-container { padding-top: 0 !important; padding-bottom: 96px !important; overflow-y: auto !important; max-height: 100% !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel activity-summary .score-section { margin-top: 0 !important; padding-top: 8px !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .scroll-container { width: 100% !important; max-width: none !important; margin-left: 0 !important; margin-right: 0 !important; padding-left: 20px !important; padding-right: 20px !important; box-sizing: border-box !important; overflow-x: clip !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel :is(.scroll-container, .container, learning-immersive-panel, .outer-container, activity-set) { scrollbar-width: none !important; -ms-overflow-style: none !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .scroll-container { padding-bottom: 84px !important; box-sizing: border-box !important; }
      /* ===== BAJA y MEDIA: fondo del menú negro semitransparente 0.5, SIN blur ===== */
      html.tg-panel-seguro:is(.tg-blur-baja, .tg-blur-media) chat-window.immersives-mode, html.tg-panel-seguro:is(.tg-blur-baja, .tg-blur-media) chat-window.lm-canvas-styling { background: transparent !important; background-color: transparent !important; }
      html.tg-panel-seguro.tg-panel-seguro:is(.tg-blur-baja, .tg-blur-media) :is(learning-immersive-panel, .outer-container, [data-tg-panel-fondo]:not(.drive-viewer-text-content, .drive-viewer-text-page, .tg-txt-hoja)) { background: transparent !important; background-color: transparent !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }
      html.tg-panel-seguro.tg-panel-seguro:is(.tg-blur-baja, .tg-blur-media) immersive-panel { background: transparent !important; background-color: transparent !important; isolation: isolate !important; }
      html.tg-panel-seguro.tg-panel-seguro:is(.tg-blur-baja, .tg-blur-media) immersive-panel::before {
        content: '' !important; position: fixed !important; inset: 0 0 0 var(--tg-panel-l, 0px) !important; z-index: -1 !important; pointer-events: none !important;
        background: rgba(0, 0, 0, 0.5) !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important;
      }
      /* MEDIA: blur SOLO en las opciones de respuesta (capa propia, sin transición de blur, toque inmediato) */
      html.tg-panel-seguro.tg-panel-seguro.tg-blur-media immersive-panel button.option {
        -webkit-backdrop-filter: blur(8px) !important; backdrop-filter: blur(8px) !important; background: rgba(0, 0, 0, 0.55) !important; background-color: rgba(0, 0, 0, 0.55) !important;
        transform: translateZ(0); contain: layout paint style !important; touch-action: manipulation !important; transition: transform 0.1s ease !important;
      }
      html.tg-panel-seguro.tg-panel-seguro.tg-blur-media immersive-panel button.option[data-tg-q=\"ok\"] { background: var(--tg-q-acento, #0059ff) !important; background-color: var(--tg-q-acento, #0059ff) !important; }
      /* ALTA: opciones con el mismo blur que MEDIA */
      html.tg-panel-seguro.tg-panel-seguro:not(.tg-blur-baja):not(.tg-blur-media) immersive-panel button.option {
        -webkit-backdrop-filter: blur(16px) !important; backdrop-filter: blur(16px) !important; background: rgba(0, 0, 0, 0.55) !important; background-color: rgba(0, 0, 0, 0.55) !important;
        transform: translateZ(0); contain: layout paint style !important; touch-action: manipulation !important; transition: transform 0.1s ease !important;
      }
      html.tg-panel-seguro.tg-panel-seguro:not(.tg-blur-baja):not(.tg-blur-media) immersive-panel button.option[data-tg-q=\"ok\"] { background: var(--tg-q-acento, #0059ff) !important; background-color: var(--tg-q-acento, #0059ff) !important; }
      html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro immersive-panel .navigation-buttons-container :is(gem-button, button, .mdc-button, .mat-mdc-button-persistent-ripple, .mat-focus-indicator, .mat-ripple) { border-radius: 9999px !important; animation: none !important; }
      html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro immersive-panel .navigation-buttons-container :is(button.mat-tonal-button, button.mdc-button) { overflow: hidden !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .action-buttons-container:has(.back-to-summary-link) { bottom: calc(68px + env(safe-area-inset-bottom, 0px)) !important; }
      /* al bajar el scroll, los botones flotantes se ocultan (fade + escala); vuelven al subir o al parar */
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .action-buttons-container { transition: opacity 0.25s ease, transform 0.25s ease !important; transform-origin: 50% 100% !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel[data-tg-nav="off"] .action-buttons-container { opacity: 0 !important; transform: scale(0.8) !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel[data-tg-nav="off"] .action-buttons-container * { pointer-events: none !important; }
      /* cápsula negra translúcida SOLO para Atrás + Siguiente (pseudo-elemento detrás de ellos); "Volver al resumen" va en otra cápsula aparte */
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .action-buttons-container .navigation-buttons-container {
        display: grid !important; grid-template-columns: auto auto !important; justify-content: center !important; justify-items: center !important; align-items: center !important;
        column-gap: 8px !important; row-gap: 8px !important; width: fit-content !important; margin: 0 auto !important; padding: 0 !important; background: transparent !important;
        -webkit-backdrop-filter: none !important; backdrop-filter: none !important; border-radius: 0 !important; pointer-events: none !important; position: relative !important;
      }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .navigation-buttons-container::before {
        content: '' !important; grid-row: 1 !important; grid-column: 1 / 3 !important; justify-self: stretch !important; align-self: stretch !important; border-radius: 9999px !important;
        background: rgba(0, 0, 0, 0.55) !important; pointer-events: none !important; z-index: 0 !important;
      }
      html.tg-panel-seguro.tg-panel-seguro:not(.tg-blur-baja) immersive-panel .navigation-buttons-container::before { -webkit-backdrop-filter: blur(12px) !important; backdrop-filter: blur(12px) !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .navigation-buttons-container :is(.previous-button, .next-button, .finish-button) { grid-row: 1 !important; position: relative !important; z-index: 1 !important; pointer-events: auto !important; margin-top: 6px !important; margin-bottom: 6px !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .navigation-buttons-container .previous-button { grid-column: 1 !important; margin-left: 8px !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .navigation-buttons-container :is(.next-button, .finish-button) { grid-column: 2 !important; margin-right: 8px !important; }
      html.tg-panel-seguro.tg-panel-seguro immersive-panel .navigation-buttons-container .back-to-summary-link {
        position: absolute !important; top: calc(100% + 8px) !important; left: 50% !important; transform: translateX(-50%) !important; white-space: nowrap !important; width: max-content !important; z-index: 1 !important; pointer-events: auto !important; border-radius: 9999px !important; margin: 0 !important;
        background: rgba(0, 0, 0, 0.55) !important; padding: 0 6px !important;
      }
      html.tg-panel-seguro.tg-panel-seguro:not(.tg-blur-baja) immersive-panel .navigation-buttons-container .back-to-summary-link { -webkit-backdrop-filter: blur(12px) !important; backdrop-filter: blur(12px) !important; }
      html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro immersive-panel .back-to-summary-link :is(button, .mdc-button, .mat-mdc-button-persistent-ripple, .mat-focus-indicator) { background: transparent !important; background-color: transparent !important; border-radius: 9999px !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; box-shadow: none !important; }
      /* visor de documentos (PDF, etc.): arranca debajo de los botones de arriba de Gemini y no se superpone */
      html.tg-panel-seguro immersive-panel .drive-viewer {
        top: 0 !important; bottom: 0 !important; height: auto !important; max-height: 100% !important;
        box-sizing: border-box !important;
      }
      /* barra del visor en 3 cápsulas separadas: [cerrar] · [icono + nombre + candado] · [imprimir + descargar + más]; el documento pasa por debajo */
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip, html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-solid { background: transparent !important; box-shadow: none !important; border: 0 !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; z-index: 10 !important; pointer-events: none !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-inner {
        display: flex !important; align-items: center !important; justify-content: space-between !important; gap: 8px !important;
        box-sizing: border-box !important; height: 40px !important; margin: calc(var(--tg-visor-top, 44px) + 14px) 20px 0 20px !important; padding: 0 !important; width: auto !important; overflow: visible !important;
        background: transparent !important; pointer-events: none !important;
      }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-lft { position: static !important; left: auto !important; display: flex !important; align-items: center !important; flex: 1 1 auto !important; min-width: 0 !important; gap: 0 !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-rgt-panel, html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-actions { position: static !important; display: flex !important; align-items: center !important; flex: 0 0 auto !important; gap: 0 !important; margin: 0 !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-custom-panel { display: flex !important; align-items: center !important; gap: 0 !important; }
      /* fondo de cada cápsula (baja: gris sólido de siempre; media/alta: tinte suave + blur) */
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip :is(.drive-viewer-close-button, .drive-viewer-toolstrip-metadata, .drive-viewer-toolstrip-rgt-panel) { pointer-events: auto !important; background-color: var(--tg-panel-gris) !important; box-shadow: none !important; }
      html.tg-panel-seguro:not(.tg-blur-baja) immersive-panel .drive-viewer .drive-viewer-toolstrip :is(.drive-viewer-close-button, .drive-viewer-toolstrip-metadata, .drive-viewer-toolstrip-rgt-panel) { background-color: rgba(20, 20, 24, 0.38) !important; -webkit-backdrop-filter: blur(5px) !important; backdrop-filter: blur(5px) !important; }
      /* botones de dentro de las cápsulas: sin fondo propio */
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-rgt-panel :is(.drive-viewer-custom-button, .drive-viewer-more-button, .drive-viewer-toolstrip-actions, .drive-viewer-toolstrip-custom-panel), html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-lft .drive-viewer-custom-button { background-color: transparent !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; box-shadow: none !important; pointer-events: auto !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip :is(.drive-viewer-close-button, .drive-viewer-custom-button, .drive-viewer-more-button) { width: 34px !important; height: 34px !important; min-width: 34px !important; display: inline-flex !important; align-items: center !important; justify-content: center !important; box-sizing: border-box !important; margin: 0 !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip .drive-viewer-close-button { width: 40px !important; height: 40px !important; min-width: 40px !important; border-radius: 9999px !important; margin-right: 8px !important; flex: 0 0 auto !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-rgt-panel { height: 40px !important; border-radius: 9999px !important; padding: 0 4px !important; box-sizing: border-box !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip .drive-viewer-toolstrip-icon { width: 20px !important; height: 40px !important; border-radius: 0 !important; padding: 0 0 0 12px !important; margin: 0 -32px 0 0 !important; position: relative !important; z-index: 1 !important; pointer-events: none !important; background-color: transparent !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; box-sizing: content-box !important; background-origin: content-box !important; background-position: left center !important; background-size: 20px 20px !important; flex: 0 0 auto !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip .drive-viewer-toolstrip-metadata { height: 40px !important; border-radius: 9999px !important; padding: 0 14px 0 40px !important; display: flex !important; align-items: center !important; flex: 0 1 auto !important; min-width: 0 !important; box-sizing: border-box !important; }
      /* con el candado visible: el nombre ya no cierra la cápsula, la cierra el candado */
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-lft:has(.drive-viewer-custom-item-badge:not([style*="display: none"])) .drive-viewer-toolstrip-metadata { padding-right: 44px !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-lft .drive-viewer-toolstrip-custom-panel { height: 40px !important; border-radius: 0 !important; padding: 0 8px 0 0 !important; margin-left: -40px !important; position: relative !important; z-index: 1 !important; box-sizing: border-box !important; background-color: transparent !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-lft .drive-viewer-toolstrip-custom-panel:not(:has(.drive-viewer-custom-item-badge:not([style*="display: none"]))) { display: none !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip .drive-viewer-toolstrip-name { white-space: nowrap !important; overflow: hidden !important; text-overflow: ellipsis !important; }
      /* barra inferior (página / zoom): misma cápsula con blur y tinte más suave en media y alta */
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolchest { background-color: var(--tg-panel-gris) !important; border-radius: 9999px !important; z-index: 10 !important; }
      html.tg-panel-seguro:not(.tg-blur-baja) immersive-panel .drive-viewer .drive-viewer-toolchest { background-color: rgba(20, 20, 24, 0.38) !important; -webkit-backdrop-filter: blur(5px) !important; backdrop-filter: blur(5px) !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolchest :is(.drive-viewer-page-count-v3, .drive-viewer-zoom-controls-v3, .drive-viewer-dark-button, .drive-viewer-button) { background-color: transparent !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; box-shadow: none !important; }
      /* sombra suave y dispersa en las cápsulas del visor */
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip :is(.drive-viewer-close-button, .drive-viewer-toolstrip-metadata, .drive-viewer-toolstrip-rgt-panel), html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolchest { box-shadow: 0 8px 22px rgba(0, 0, 0, 0.32), 0 2px 8px rgba(0, 0, 0, 0.18) !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer :is(.drive-viewer-toolstrip, .drive-viewer-toolstrip-lft, .drive-viewer-toolstrip-rgt-panel, .drive-viewer-toolstrip-actions, .drive-viewer-toolchest) { overflow: visible !important; }
      html.tg-panel-seguro :is(top-bar-actions, .side-nav-menu-button, chat-app-side-nav-menu-button) { transition: opacity 0.25s ease, visibility 0s linear 0s !important; }
      html.tg-dv-abierto :is(top-bar-actions button.mat-mdc-icon-button, .side-nav-menu-button button.mat-mdc-icon-button, chat-app-side-nav-menu-button button.mat-mdc-icon-button, top-bar-actions .left-section button.mat-mdc-button, top-bar-actions .center-section button.mat-mdc-button, top-bar-actions bard-mode-switcher button) { box-shadow: 0 8px 22px rgba(0, 0, 0, 0.32), 0 2px 8px rgba(0, 0, 0, 0.18) !important; }
      /* botones nativos de imprimir/descargar/más: invisibles (se activan desde el menú de tres puntitos propio) */
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-rgt-panel { position: relative !important; width: 40px !important; min-width: 40px !important; padding: 0 !important; border-radius: 50% !important; justify-content: center !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-rgt-panel > .drive-viewer-toolstrip-actions { position: absolute !important; right: 3px !important; top: 3px !important; width: 34px !important; height: 34px !important; opacity: 0 !important; pointer-events: none !important; overflow: hidden !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .tg-dv-mas { width: 34px; height: 34px; border-radius: 50%; display: flex; align-items: center; justify-content: center; cursor: pointer; pointer-events: auto !important; color: #fff; -webkit-tap-highlight-color: transparent; }
      html.tg-panel-seguro immersive-panel .drive-viewer .tg-dv-mas:active { background: rgba(255,255,255,0.15); }
      html[data-tema="claro"].tg-panel-seguro immersive-panel .drive-viewer .tg-dv-mas { color: #1f1f1f; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-rgt-panel > .drive-viewer-toolstrip-actions, html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-rgt-panel > .drive-viewer-toolstrip-actions * { pointer-events: none !important; }
      @keyframes tgDvIn { from { opacity: 0; } to { opacity: 1; } }
      #tg-dv-menu { animation: tgDvIn 0.2s ease; transition: opacity 0.2s ease; z-index: 2147483000; position: fixed; z-index: 2147483000; min-width: 190px; padding: 6px; border-radius: 18px; background: rgba(20,20,24,0.82); -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); box-shadow: 0 8px 28px rgba(0,0,0,0.45); font: 500 15px/1 system-ui, sans-serif; color: #fff; }
      html.tg-blur-baja #tg-dv-menu { background: #1a1a1e; -webkit-backdrop-filter: none; backdrop-filter: none; }
      html[data-tema="claro"] #tg-dv-menu { background: rgba(255,255,255,0.88); color: #1f1f1f; }
      #tg-dv-menu div { padding: 13px 16px; border-radius: 12px; cursor: pointer; }
      #tg-dv-menu div:hover, #tg-dv-menu div:active { background: rgba(128,128,128,0.25); }
      /* posición fija: la ocultación nativa de Drive (tap en móvil) no mueve ni oculta los controles; solo la propia (tg-doc-controles-ocultos) */
      html.tg-panel-seguro:not(.tg-doc-controles-ocultos) immersive-panel .drive-viewer :is(.drive-viewer-toolstrip, .drive-viewer-toolstrip-solid, .drive-viewer-toolstrip-inner) { transform: none !important; translate: none !important; opacity: 1 !important; visibility: visible !important; transition: opacity 0.25s ease, visibility 0s linear 0s !important; animation: none !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip { top: 0 !important; left: 0 !important; right: 0 !important; position: absolute !important; }
      /* barra de página/zoom: centrada abajo respecto al visor del documento (no a la pantalla) */
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolchest { position: fixed !important; left: var(--tg-visor-cx, 50%) !important; right: auto !important; top: auto !important; bottom: calc(var(--tg-visor-bt, 0px) + env(safe-area-inset-bottom, 0px) + 20px) !important; margin: 0 !important; width: max-content !important; max-width: calc(100% - 32px) !important; transform: translateX(-50%) !important; translate: none !important; }
      html.tg-panel-seguro:not(.tg-doc-controles-ocultos) immersive-panel .drive-viewer .drive-viewer-toolchest { opacity: 1 !important; visibility: visible !important; transition: opacity 0.25s ease, visibility 0s linear 0s !important; animation: none !important; }
      /* Baja: misma opacidad que los botones de arriba de Gemini + 0.05 */
      html.tg-panel-seguro.tg-blur-baja immersive-panel .drive-viewer :is(.drive-viewer-toolstrip :is(.drive-viewer-close-button, .drive-viewer-toolstrip-metadata, .drive-viewer-toolstrip-rgt-panel), .drive-viewer-toolchest) { background-color: rgba(0, 0, 0, calc(0.50 + var(--tg-sb-extra-ctl, var(--tg-sb-extra, 0)))) !important; }
      html[data-tema="claro"].tg-panel-seguro.tg-blur-baja immersive-panel .drive-viewer :is(.drive-viewer-toolstrip :is(.drive-viewer-close-button, .drive-viewer-toolstrip-metadata, .drive-viewer-toolstrip-rgt-panel), .drive-viewer-toolchest) { background-color: rgba(255, 255, 255, calc(0.60 + var(--tg-sb-extra-ctl, var(--tg-sb-extra, 0)))) !important; }
      /* interfaz ancha (no vertical): controles superiores un poco más arriba y menos margen arriba del documento */
      @media not all and (orientation: portrait) and (max-width: 700px) {
        html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-inner { margin-top: calc(var(--tg-visor-top, 44px) + 4px) !important; }
        html.tg-panel-seguro immersive-panel .drive-viewer :is(.drive-viewer-paginated-scrollable, .drive-viewer-text-scrollable) { padding-top: calc(var(--tg-visor-top, 44px) + 62px) !important; }
      }
      /* documento en vertical: ocupa todo el ancho (respeta el zoom) con más margen alrededor */
      @media (orientation: portrait) and (max-width: 700px) {
        html.tg-panel-seguro immersive-panel .drive-viewer :is(.drive-viewer-paginated-pages, .drive-viewer-text-panel) { margin-bottom: 110px !important; }
        html.tg-panel-seguro immersive-panel .drive-viewer :is(.drive-viewer-paginated-scrollable, .drive-viewer-text-scrollable) { padding-top: calc(var(--tg-visor-top, 44px) + 104px) !important; }
      }
      /* el documento sube hasta arriba del todo (pasa por debajo de la barra); el relleno de arriba lo deja empezar bajo la barra */
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-paginated { align-items: stretch !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer :is(.drive-viewer-paginated-scrollable, .drive-viewer-text-scrollable) { top: 0 !important; margin-top: 0 !important; height: 100% !important; padding-top: calc(var(--tg-visor-top, 44px) + 100px) !important; box-sizing: border-box !important; }
      /* visor de documentos: página centrada, sin margen lateral al hacer zoom y sin esquinas redondeadas */
      html.tg-panel-seguro immersive-panel .drive-viewer,
      html.tg-panel-seguro immersive-panel .drive-viewer :is(.drive-viewer-carousel-slide, .drive-viewer-paginated-page, .drive-viewer-paginated-page-img, .drive-viewer-paginated-scrollable, .drive-viewer-text-content, .drive-viewer-text-scrollable) { border-radius: 0 !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-paginated { justify-content: safe center !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-paginated-scrollable {
  min-width: 0 !important;
  max-width: 100% !important;
  width: auto !important;
  margin-left: 16px !important;
  margin-right: 16px !important;
  box-sizing: border-box !important;
  overflow: auto !important;
}
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-text-scrollable {
  min-width: 0 !important;
  max-width: 100% !important;
  width: 100% !important;
  padding-left: 8px !important;
  padding-right: 8px !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
  box-sizing: border-box !important;
  overflow: auto !important;
}
      html.tg-panel-seguro immersive-panel .drive-viewer :is(.drive-viewer-paginated-pages, .drive-viewer-text-panel) { margin-left: auto !important; margin-right: auto !important; left: 0 !important; }
      /* barra del visor: iconos y nombre en blanco puro */
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip { color: #fff !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip :is(.drive-viewer-toolstrip-name, .drive-viewer-toolstrip-secondary-name) { color: #fff !important; opacity: 1 !important; text-shadow: 0 1px 3px rgba(0, 0, 0, 0.7) !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip :is(.drive-viewer-icon, .drive-viewer-nav-icon, svg) { filter: brightness(0) invert(1) drop-shadow(0 1px 2px rgba(0, 0, 0, 0.6)) !important; opacity: 1 !important; }
      html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip :is(.drive-viewer-icon, .drive-viewer-nav-icon, svg, .drive-viewer-button) { opacity: 1 !important; }
    `;
    (document.head || document.documentElement).appendChild(st);
    let activo = false, ultTop = -1, ultMarcado = 0;
    let ultAcento = '';
    // marca cada opción como correcta ('ok') o incorrecta ('no') según la etiqueta que Gemini le pone, y marca esa etiqueta
    function marcarOpciones(panel) {
      panel.querySelectorAll('button.option').forEach((b) => {
        const c = b.classList, s = (c.contains('revealed-correct') || c.contains('answered-correct')) ? 'ok' : c.contains('answered-incorrect') ? 'no' : '';
        if ((b.getAttribute('data-tg-q') || '') !== s) { if (s) b.setAttribute('data-tg-q', s); else b.removeAttribute('data-tg-q'); }
        if (s) { const bd = b.querySelector('.option-badge'); if (bd && !bd.hasAttribute('data-tg-q-badge')) bd.setAttribute('data-tg-q-badge', ''); }
      });
      const nq = panel.querySelector('.question-number'), tq = nq ? nq.textContent : '';
      if (tq !== panel._tgQN) {
        panel._tgQN = tq;
      }
      entradaOpciones(panel, tq);
    }
    // entrada: desde la derecha, uno por uno, con fade (Web Animations). Cada <li.option-container> nuevo se anima UNA vez (WeakSet):
    // así funciona aunque Angular reponga los <li> o el número de pregunta no cambie; un MutationObserver lo dispara al instante
    function entradaOpciones(panel, tq) {
      if (tq === undefined) { const nq = panel.querySelector('.question-number'); tq = nq ? nq.textContent : ''; }
      if (!panel._tgVistos || panel._tgTQ !== tq) { panel._tgVistos = new WeakSet(); panel._tgTQ = tq; }
      const vistos = panel._tgVistos, nuevos = [];
      panel.querySelectorAll('.option-container, .hint-button-container gem-button').forEach((el) => { if (!vistos.has(el)) { vistos.add(el); nuevos.push(el); } });
      nuevos.forEach((li, i) => {
        const el = (li.matches('.option-container') && li.querySelector('button.option')) || li;
        try { el.animate([{ opacity: 0, transform: 'translate3d(70px,0,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }], { duration: 520, delay: i * 90, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'backwards' }); } catch (e) { console.warn('[tg] animar opción:', e); }
      });
      const alto = !document.documentElement.classList.contains('tg-blur-baja') && !document.documentElement.classList.contains('tg-blur-media');
      ['.question-number', '.question-text-container'].forEach((sel, i) => {
        const qe = panel.querySelector(sel);
        if (!qe || vistos.has(qe)) return;
        vistos.add(qe);
        const de = { opacity: 0, transform: 'translate3d(0,14px,0)' }, a = { opacity: 1, transform: 'translate3d(0,0,0)' };
        if (alto) { de.filter = 'blur(10px)'; a.filter = 'blur(0px)'; }
        try { qe.animate([de, a], { duration: 700, delay: i * 220, easing: 'ease', fill: 'backwards' }); } catch (e) { }
      });
      const cap = panel.querySelector('.action-buttons-container .navigation-buttons-container, activity-summary .footer-actions');
      if (cap && !vistos.has(cap)) {
        vistos.add(cap);
        try { cap.animate([{ opacity: 0, transform: 'translate3d(0,70px,0)' }, { opacity: 1, transform: 'translate3d(0,-3px,0)', offset: 0.7 }, { opacity: 1, transform: 'translate3d(0,0,0)' }], { duration: 800, delay: 150, easing: 'cubic-bezier(0.33, 1, 0.68, 1)', fill: 'backwards' }); } catch (e) { }
      }
      if (nuevos.length) panel.setAttribute('data-tg-anim', String(nuevos.length));
    }
    function marcarOpcionesViejo(panel) {
      panel.querySelectorAll('button.option').forEach((b) => {
        let badge = null, s = '';
        const hijos = b.querySelectorAll('*');
        for (let i = 0; i < hijos.length; i++) {
          const t = hijos[i].textContent || '';
          if (t.length < 32 && /^\s*(Respuesta correcta|Correct answer|Incorrectas?|Incorrect)\s*$/i.test(t)) { badge = hijos[i]; s = /^\s*(Respuesta correcta|Correct)/i.test(t) ? 'ok' : 'no'; break; }
        }
        if (badge && !badge.hasAttribute('data-tg-q-badge')) badge.setAttribute('data-tg-q-badge', '');
        if (b.getAttribute('data-tg-q') !== s) { if (s) b.setAttribute('data-tg-q', s); else b.removeAttribute('data-tg-q'); }
      });
    }
    // marca las capas grandes con fondo propio (el gris sólido puede venir de cualquiera) y elige UNA que cubra el panel para el blur
    function marcar(panel) {
      const pr = panel.getBoundingClientRect(), area = Math.max(1, pr.width * pr.height);
      const lista = [panel].concat(Array.prototype.slice.call(panel.querySelectorAll('*'), 0, 400));
      for (let i = 0; i < lista.length; i++) {
        const e = lista[i];
        if (e.hasAttribute('data-tg-panel-fondo')) continue;
        const r = e.getBoundingClientRect();
        if (r.width * r.height < area * 0.35) continue;
        const cs = getComputedStyle(e), c = (cs.backgroundColor || '').match(/[\d.]+/g) || [];
        if ((c.length >= 3 && (c.length < 4 || parseFloat(c[3]) > 0.05)) || (cs.backgroundImage && cs.backgroundImage !== 'none')) e.setAttribute('data-tg-panel-fondo', '');
      }
      const cand = [panel, panel.querySelector('learning-immersive-panel'), panel.querySelector('.outer-container')].filter(Boolean);
      const cubre = (e) => { const r = e.getBoundingClientRect(); return r.height >= innerHeight * 0.7 && r.width >= innerWidth * 0.9; };
      const objetivo = cand.find(cubre) || panel;
      cand.forEach((e) => { if (e === objetivo) e.setAttribute('data-tg-panel-blur', ''); else e.removeAttribute('data-tg-panel-blur'); });
    }
    // primer fondo casi opaco hacia arriba desde el elemento, forzado a sólido (sin transparencia)
    function colorSolido(el) {
      for (let e = el; e; e = e.parentElement) {
        const n = (getComputedStyle(e).backgroundColor || '').match(/[\d.]+/g);
        if (n && n.length >= 3 && (n.length < 4 || parseFloat(n[3]) > 0.6)) return 'rgb(' + n[0] + ', ' + n[1] + ', ' + n[2] + ')';
      }
      return raiz.getAttribute('data-tema') === 'claro' ? '#f4f4f6' : '#1c1b1d';
    }
    // borde de abajo de los botones de Gemini (menú, selector de modelo...) + un respiro; nunca menos que la zona segura + 56px
    function techo() {
      if (!ES_APP_FLUTTER) return window.innerWidth / Math.max(1, window.innerHeight) > 1.3 ? 16 : 64;
      let b = 0;
      document.querySelectorAll('top-bar-actions button').forEach((x) => { const r = x.getBoundingClientRect(); if (r.height > 0 && r.top < 260 && r.bottom > b) b = r.bottom; });
      const seg = (parseFloat(raiz.style.getPropertyValue('--tg-safe-top')) || 0) + 56;
      const AJUSTE_PX = -14; // respiro bajo los botones de Gemini: negativo = más arriba, positivo = más abajo
      return Math.round(Math.max(b, seg) + AJUSTE_PX);
    }
    function ajustar() {
      const panel = document.querySelector('immersive-panel');
      { const hayVisor = !!(panel && panel.querySelector('.drive-viewer')); // sombra de los botones de arriba solo con el visor abierto; al salir reaparecen sin sombra
        if (raiz.classList.contains('tg-dv-abierto') !== hayVisor) raiz.classList.toggle('tg-dv-abierto', hayVisor);
        if (!hayVisor && raiz.classList.contains('tg-doc-controles-ocultos')) raiz.classList.remove('tg-doc-controles-ocultos'); }
      if (!panel) { raiz.classList.remove('tg-flotante-doc'); if (activo) { activo = false; raiz.classList.remove('tg-panel-seguro'); seguidorChat.iniciar(1500); } return; }
      if (!panel._tgRO2 && window.ResizeObserver) { panel._tgRO2 = true; new ResizeObserver(() => seguidorChat.iniciar(900)).observe(panel); }
      if (!panel.hasAttribute('data-tg-desp')) { const ps = getComputedStyle(panel).position; if (ps === 'static' || ps === 'relative') panel.setAttribute('data-tg-desp', ''); } // solo si moverlo con left es seguro
      const t = techo();
      if (t !== ultTop) { ultTop = t; raiz.style.setProperty('--tg-panel-top', t + 'px'); }
      // visor de documentos: móvil = como hasta ahora; web = justo debajo de los botones de arriba de Gemini (línea roja)
      { let vb = 0; document.querySelectorAll('top-bar-actions button').forEach((x) => { const r = x.getBoundingClientRect(); if (r.height > 0 && r.top < 260 && r.bottom > vb) vb = r.bottom; });
        const vt = ES_APP_FLUTTER ? t - 4 : Math.round((vb || 40) + 4);
        if (raiz.style.getPropertyValue('--tg-visor-top') !== vt + 'px') raiz.style.setProperty('--tg-visor-top', vt + 'px'); }
      // barra de página/zoom: centrada respecto al visor del documento (no a la pantalla)
      { const dv = panel.querySelector('.drive-viewer');
        if (dv) { const r = dv.getBoundingClientRect();
          if (r.width > 0) { const cx = Math.round(r.left + r.width / 2) + 'px', bt = Math.max(0, Math.round(window.innerHeight - r.bottom)) + 'px';
            if (raiz.style.getPropertyValue('--tg-visor-cx') !== cx) raiz.style.setProperty('--tg-visor-cx', cx);
            if (raiz.style.getPropertyValue('--tg-visor-bt') !== bt) raiz.style.setProperty('--tg-visor-bt', bt); } } }
      // visor de documentos: botón de tres puntitos propio con menú (imprimir / descargar / más acciones)
      { const rp = panel.querySelector('.drive-viewer-toolstrip-rgt-panel');
        if (rp && !rp.querySelector('.tg-dv-mas')) {
          const b = document.createElement('div'); b.className = 'tg-dv-mas'; b.setAttribute('role', 'button'); b.setAttribute('aria-label', 'Más opciones');
          { const NS = 'http://www.w3.org/2000/svg'; const sv = document.createElementNS(NS, 'svg'); // sin innerHTML: Trusted Types lo bloquea y rompía todo ajustar()
            sv.setAttribute('width', '22'); sv.setAttribute('height', '22'); sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('fill', 'currentColor');
            [5, 12, 19].forEach((cy) => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', '12'); c.setAttribute('cy', String(cy)); c.setAttribute('r', '2'); sv.appendChild(c); });
            b.appendChild(sv); }
          const cerrar = () => { const m = document.getElementById('tg-dv-menu'); if (m && !m.dataset.s) { m.dataset.s = '1'; m.style.opacity = '0'; m.style.pointerEvents = 'none'; setTimeout(() => m.remove(), 220); } };
          const pulsar = (el) => { if (!el) return; ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach((t) => el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window }))); };
          b.addEventListener('click', (e) => {
            e.stopPropagation(); e.preventDefault();
            { const ex = document.getElementById('tg-dv-menu'); if (ex) { if (!ex.dataset.s) { cerrar(); return; } ex.remove(); } }
            const m = document.createElement('div'); m.id = 'tg-dv-menu';
            [['Buscar', ''], ['Imprimir', '.drive-viewer-custom-button:has(.drive-viewer-print-icon)'], ['Descargar', '.drive-viewer-custom-button:has(.drive-viewer-download-icon)'], ['Guardar acceso directo', ''], ['Preguntar a Gemini', ''], ['Mostrar más opciones', '.drive-viewer-more-button']].filter((x) => (x[0] !== 'Preguntar a Gemini' || raiz.classList.contains('tg-flotante-doc')) && (x[0] !== 'Buscar' || !!panel.querySelector('pre.drive-viewer-text-page'))).forEach(([txt, sel]) => {
              const it = document.createElement('div'); it.textContent = txt;
              it.addEventListener('click', async (ev) => {
                ev.stopPropagation(); cerrar();
                if (txt === 'Buscar') { try { if (window.tgBuscarTxt) window.tgBuscarTxt(); } catch (e) { console.warn('[Gemini Vibes] buscar', e); } return; }
                if (txt === 'Preguntar a Gemini') { try { if (window.tgFlotMostrarConv) window.tgFlotMostrarConv(); } catch (e) { /* sin tarjeta */ } return; }
                if (txt === 'Guardar acceso directo') { try { if (window.tgCuboGuardarDoc) window.tgCuboGuardarDoc(panel); } catch (e) { /* sin cubo */ } return; } // abre el cubo para elegir la cara
                if (txt === 'Mostrar más opciones') { // el menú de Google se coloca donde estaba el de la extensión
                  const rb = b.getBoundingClientRect(), de = document.documentElement.style;
                  de.setProperty('--tg-mm-top', Math.round(rb.bottom + 8) + 'px');
                  de.setProperty('--tg-mm-right', Math.max(8, Math.round(window.innerWidth - rb.right)) + 'px');
                }
                let objetivo = sel;
                // app móvil: Dart recoge la descarga; para imprimir también se pulsa el botón nativo de DESCARGAR (el de imprimir no funciona en el WebView)
                if (ES_APP_FLUTTER && (txt === 'Imprimir' || txt === 'Descargar')) {
                  let ok = false;
                  try { const fl = window.flutter_inappwebview; if (fl && fl.callHandler) ok = (await fl.callHandler('tgDocAccion', txt === 'Imprimir' ? 'imprimir' : 'descargar')) === true; } catch (e) { /* app sin el manejador: queda lo nativo */ }
                  if (ok) objetivo = '.drive-viewer-custom-button:has(.drive-viewer-download-icon)';
                }
                pulsar(rp.querySelector(objetivo));
              });
              m.appendChild(it);
            });
            document.body.appendChild(m);
            const r = b.getBoundingClientRect();
            m.style.top = Math.round(r.bottom + 8) + 'px';
            m.style.right = Math.max(8, Math.round(window.innerWidth - r.right)) + 'px';
            setTimeout(() => document.addEventListener('click', cerrar, { once: true, capture: true }), 0);
          });
          rp.insertBefore(b, rp.firstChild);
        } }
      if (!activo) {
        activo = true; seguidorChat.iniciar(1500);
        raiz.classList.remove('tg-panel-seguro'); // se mide el gris ORIGINAL del panel antes de aplicar nuestras reglas
        raiz.style.setProperty('--tg-panel-gris', colorSolido(panel.querySelector('.outer-container') || panel));
        raiz.classList.add('tg-panel-seguro');
      }
      try {
        const pr = panel.getBoundingClientRect(), ancho = window.innerWidth / Math.max(1, window.innerHeight) > 1.3 && pr.left > 100;
        const pl = ancho ? Math.round(pr.left) : 0, fd = ancho ? '220px' : '0px';
        raiz.classList.toggle('tg-ancho', !!ancho);
        raiz.classList.toggle('tg-flotante-doc', !ancho && !!panel.querySelector('.drive-viewer')); // vista angosta con documento: caja de escribir flotante
        if (panel._tgPL !== pl) { panel._tgPL = pl; raiz.style.setProperty('--tg-panel-l', pl + 'px'); raiz.style.setProperty('--tg-fade', fd); raiz.style.setProperty('--tg-fade-out', ancho ? '110px' : '0px'); }
        const T = panel.querySelector('toolbar');
        const bs = Array.from(panel.querySelectorAll('toolbar button')).map((x) => x.getBoundingClientRect()).filter((r) => r.width > 0);
        if (T && bs.length) {
          const mid = pr.left + pr.width / 2;
          const L = bs.filter((r) => r.left + r.width / 2 < mid), R = bs.filter((r) => r.left + r.width / 2 >= mid);
          const a = L.length ? L.reduce((m, r) => Math.max(m, r.right), 0) + 10 : pr.left + 24;
          const c = R.length ? R.reduce((m, r) => Math.min(m, r.left), 1e9) : pr.right - 24;
          const v = [Math.round(bs[0].top + bs[0].height / 2 - 22) + 'px', Math.round(a) + 'px', Math.round(window.innerWidth - c + 10) + 'px'];
          if (v.join() !== panel._tgBar) { panel._tgBar = v.join(); raiz.style.setProperty('--tg-bar-t', v[0]); raiz.style.setProperty('--tg-bar-l', v[1]); raiz.style.setProperty('--tg-bar-r', v[2]); }
          T.querySelectorAll('*').forEach((e) => { if (!e.children.length && !e.closest('button') && !e.hasAttribute('data-tg-tit') && (e.textContent || '').trim().length > 3) { e.setAttribute('data-tg-tit', ''); } });
        }
      } catch (e) { }
      try {
        const ac = burbujaCSS(burbuja, false);
        if (ac !== ultAcento) { ultAcento = ac; raiz.style.setProperty('--tg-q-acento', ac); raiz.style.setProperty('--tg-q-acento-texto', burbujaTexto(burbuja)); }
        marcarOpciones(panel);
        if (!panel._tgSc) {
          panel._tgSc = true;
          let ult = new WeakMap(), tm = 0;
          panel.addEventListener('scroll', (ev) => {
            const t = ev.target; if (!t || t.scrollTop === undefined) return;
            const antes = ult.get(t) || 0, ahora = t.scrollTop; ult.set(t, ahora);
            const d = ahora - antes;
            if (d > 3) { if (panel.getAttribute('data-tg-nav') !== 'off') panel.setAttribute('data-tg-nav', 'off'); }
            else if (d < -3) { if (panel.hasAttribute('data-tg-nav')) panel.removeAttribute('data-tg-nav'); }
            clearTimeout(tm); tm = setTimeout(() => panel.removeAttribute('data-tg-nav'), 300);
          }, { capture: true, passive: true });
        }
        if (!panel._tgMO && window.MutationObserver) {
          let pend = false;
          panel._tgMO = new MutationObserver(() => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; try { entradaOpciones(panel); } catch (e) { } }); });
          panel._tgMO.observe(panel, { childList: true, subtree: true });
        }
      } catch (e) { /* sin burbuja aún */ }
      const ahora = performance.now();
      if (ahora - ultMarcado > 3000) { ultMarcado = ahora; marcar(panel); } // el contenido cambia (siguiente pregunta, respuestas): se revisa cada segundo
    }
    cada(ajustar, 250);

    (function () {
  const clase = 'tg-doc-controles-ocultos';
  const raiz = document.documentElement;

  document.addEventListener('click', (e) => {
    const objetivo = e.target instanceof Element ? e.target : null;
    if (!objetivo) return;

    const visor = objetivo.closest('immersive-panel .drive-viewer');
    if (!visor) {
      if (!document.querySelector('immersive-panel .drive-viewer')) raiz.classList.remove(clase);
      return;
    }

    if (objetivo.closest('.drive-viewer-toolstrip, .drive-viewer-toolchest, button, [role="button"], a')) return;
    raiz.classList.toggle(clase);
  }, true);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') raiz.classList.remove(clase);
  }, true);
})();
  })();

  // ============================================================================================
  // DOCUMENTO ABIERTO EN VISTA ANGOSTA (móvil / ventana estrecha): caja de escribir flotante abajo + tarjeta con la respuesta
  // - Solo con html.tg-flotante-doc (visor de documentos abierto y sin espacio al lado para el chat). Se esconde junto con los controles del documento (tg-doc-controles-ocultos).
  // - La caja es propia: lo que escribes se pasa a la caja real de Gemini y se pulsa su botón de enviar. Los botones de página/zoom del documento suben para no taparse.
  // - Tras enviar, una tarjeta bajo los controles de arriba muestra tu pregunta y la respuesta (se actualiza hasta que termina). En este modo no hay animaciones de envío ni de burbujas.
  // ============================================================================================
  (function () {
    const raiz = document.documentElement, CLASE = 'tg-flotante-doc';
    const SEL_ED = 'input-area-v2 .ql-editor, rich-textarea .ql-editor';
    const SEL_ENVIAR = 'input-area-v2 button.send-button, input-container button.send-button, input-area-v2 button[aria-label*="Enviar"], input-area-v2 button[aria-label*="Send"], input-container button[aria-label*="Enviar"], input-container button[aria-label*="Send"]';
    const SEL_DETENER = 'input-area-v2 button[aria-label*="Detener"], input-area-v2 button[aria-label*="Stop"], input-area-v2 button.send-button.stop';
    let barra = null, ta = null, bEnviar = null, tarjeta = null, tq = null, tt = null, esperando = null, altoPrev = -1, sb = null, modo = 'resp', animTarj = null; // modo: 'resp' (pregunta y respuesta en vivo) o 'conv' (últimas conversaciones)
    const NS = 'http://www.w3.org/2000/svg';
    function css() {
      const st = document.createElement('style'); st.id = 'tg-flot-css';
      st.textContent = [
        '#tg-flot-in,#tg-flot-resp{position:fixed;z-index:2147481000;left:50%;transform:translateX(-50%);width:min(640px,calc(100vw - 24px));box-sizing:border-box;color:#fff;font:400 15px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;background:var(--tg-panel-gris,#1e1f22);box-shadow:0 8px 22px rgba(0,0,0,.32),0 2px 8px rgba(0,0,0,.2);transition:opacity .25s ease,visibility 0s linear 0s;}',
        'html:not(.tg-blur-baja) :is(#tg-flot-in,#tg-flot-resp){background:rgba(20,20,24,.5);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);}',
        'html[data-tema="claro"] :is(#tg-flot-in,#tg-flot-resp){background:rgba(255,255,255,.82);color:#1f1f1f;}',
        '#tg-flot-resp{border:1px solid rgba(255,255,255,.14);}',
        'html:not(.tg-blur-baja) #tg-flot-resp{background:rgba(15,18,24,.72);-webkit-backdrop-filter:blur(10px) saturate(140%);backdrop-filter:blur(10px) saturate(140%);}',
        'html[data-tema="claro"] #tg-flot-resp{background:rgba(255,255,255,.86);border-color:rgba(0,0,0,.12);}',
        'html:not(.tg-flotante-doc) :is(#tg-flot-in,#tg-flot-resp),#tg-flot-resp.tg-fr-off{display:none !important;}',
        'body:has(#tg-cubo) :is(#tg-flot-in,#tg-flot-resp){display:none !important;}',
        '#tg-flot-in{bottom:calc(env(safe-area-inset-bottom,0px) + 12px);display:flex;align-items:flex-end;gap:6px;padding:7px 7px 7px 20px;border-radius:32px;}',
        '#tg-flot-in textarea{flex:1;min-width:0;resize:none;border:0;outline:0;background:transparent;color:inherit;font:inherit;padding:11px 0;max-height:120px;overflow-y:auto;}',
        '#tg-flot-in textarea::placeholder{color:inherit;opacity:.6;}',
        '#tg-flot-in button{flex:none;width:44px;height:44px;border:0;border-radius:50%;background:rgba(128,128,128,.28);color:inherit;display:grid;place-items:center;cursor:pointer;padding:0;}',
        '#tg-flot-in button:disabled{opacity:.4;cursor:default;}',
        '#tg-flot-resp{border-radius:28px;padding:16px 22px 20px;display:flex;flex-direction:column;gap:8px;}',
        '#tg-flot-resp .tg-fr-cab{display:flex;align-items:center;gap:8px;font-size:12.5px;opacity:.75;}',
        '#tg-flot-resp .tg-fr-q{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
        '#tg-flot-resp .tg-fr-x{flex:none;width:26px;height:26px;border:0;border-radius:50%;background:rgba(128,128,128,.28);color:inherit;font:400 18px/1 system-ui,sans-serif;cursor:pointer;padding:0;}',
        '#tg-flot-resp .tg-fr-txt{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-wrap:anywhere;font-size:calc(16px * var(--tg-fr-z,1));line-height:1.55;touch-action:pan-y;transition:opacity .25s ease;scrollbar-width:none;-webkit-overflow-scrolling:touch;}',
        '#tg-flot-resp .tg-fr-txt::-webkit-scrollbar{display:none;}',
        '#tg-flot-resp .tg-fr-txt>*{margin:0 0 .85em;}#tg-flot-resp .tg-fr-txt>*:last-child{margin-bottom:0;}',
        '#tg-flot-resp .tg-fr-txt strong{font-weight:700;}#tg-flot-resp .tg-fr-txt em{font-style:italic;}',
        '#tg-flot-resp .tg-fr-txt :is(ul,ol){padding-left:1.3em;}#tg-flot-resp .tg-fr-txt li{margin:.25em 0;}',
        '#tg-flot-resp .tg-fr-txt code{font:.85em ui-monospace,Consolas,monospace;background:rgba(128,128,128,.25);padding:1px 6px;border-radius:6px;}',
        '#tg-flot-resp .tg-fr-txt pre{overflow-x:auto;background:rgba(128,128,128,.2);padding:10px 12px;border-radius:14px;white-space:pre;}#tg-flot-resp .tg-fr-txt pre code{background:none;padding:0;}',
        '#tg-flot-resp .tg-fr-txt blockquote{margin-left:0;padding-left:12px;border-left:3px solid rgba(128,128,128,.5);}',
        '#tg-flot-resp .tg-fr-wrap{position:relative;flex:1 1 auto;min-height:0;display:flex;flex-direction:column;}',
        '#tg-flot-resp .tg-fr-sb{position:absolute;right:-14px;top:0;width:4px;border-radius:2px;background:rgba(255,255,255,.5);pointer-events:none;display:none;}',
        'html[data-tema="claro"] #tg-flot-resp .tg-fr-sb{background:rgba(0,0,0,.4);}',
        '#tg-flot-resp .tg-fr-par{margin:0 0 1.2em;}#tg-flot-resp .tg-fr-par:last-child{margin-bottom:0;}',
        '#tg-flot-resp .tg-fr-pq{margin:0 0 .6em auto;width:fit-content;max-width:88%;padding:8px 14px;border-radius:18px;background:rgba(128,128,128,.28);font-size:.94em;line-height:1.4;white-space:pre-wrap;overflow-wrap:anywhere;}',
        '#tg-flot-resp .tg-fr-pr>*{margin:0 0 .85em;}#tg-flot-resp .tg-fr-pr>*:last-child{margin-bottom:0;}',
        /* mensaje que «vuela» desde la caja hasta la tarjeta: con el aspecto del menú contextual del documento */
        '#tg-flot-fantasma{position:fixed;z-index:2147481500;left:0;top:0;max-width:min(300px,70vw);box-sizing:border-box;padding:14px 18px;border-radius:18px;font:500 15px/1.3 system-ui,sans-serif;color:#fff;background:rgba(20,20,24,.82);box-shadow:0 8px 28px rgba(0,0,0,.45);pointer-events:none;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;}',
        'html:not(.tg-blur-baja) #tg-flot-fantasma{-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);}',
        'html.tg-blur-baja #tg-flot-fantasma{background:#1a1a1e;}',
        'html[data-tema="claro"] #tg-flot-fantasma{background:rgba(255,255,255,.88);color:#1f1f1f;}',
        /* la caja de escribir vive DENTRO del menú «Preguntar a Gemini», debajo del scroller */
        '#tg-flot-resp #tg-flot-in{position:static;transform:none;width:100%;flex:none;z-index:auto;margin-top:4px;box-shadow:none;background:rgba(128,128,128,.22);-webkit-backdrop-filter:none;backdrop-filter:none;border-radius:26px;padding:5px 5px 5px 16px;}',
        '#tg-flot-resp{padding:14px 18px 14px;}',
        '@keyframes tg-fr-fade{from{opacity:0}to{opacity:1}}',
        '#tg-flot-resp .tg-fr-fade{animation:tg-fr-fade .7s ease both;}',
        '#tg-flot-resp .tg-fr-cab.tg-fr-asa{cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;margin:-8px -6px 0;padding:8px 6px 4px;}',
        '#tg-flot-resp .tg-fr-cab.tg-fr-asa:active{cursor:grabbing;}',
        '#tg-flot-resp .tg-fr-esq{position:absolute;right:0;bottom:0;width:26px;height:26px;cursor:nwse-resize;touch-action:none;opacity:.85;z-index:2;}',
        /* título centrado */
        '#tg-flot-resp .tg-fr-cab{position:relative;justify-content:center;min-height:26px;}',
        '#tg-flot-resp .tg-fr-q{text-align:center;padding:0 34px;}',
        '#tg-flot-resp .tg-fr-x{position:absolute;right:0;top:50%;translate:0 -50%;}',
        '#tg-flot-resp .tg-fr-cab.tg-fr-asa .tg-fr-x{right:6px;top:calc(50% + 2px);}',
        /* al arrastrar se encoge un poco; al soltar vuelve con rebote */
        '#tg-flot-resp{transition:scale .8s cubic-bezier(.34,1.8,.5,1),opacity .25s ease,top .38s cubic-bezier(.22,1,.36,1),height .38s cubic-bezier(.22,1,.36,1);}',
        '#tg-flot-resp.tg-fr-gest{transition:scale .8s cubic-bezier(.34,1.8,.5,1),opacity .25s ease;}',
        '#tg-flot-resp.tg-fr-arrastre{scale:.9;transition:scale .25s ease,opacity .25s ease;}',
        /* curva para cambiar el tamaño */
        '#tg-flot-resp .tg-fr-esq{width:28px;height:28px;opacity:.7;transform-origin:100% 100%;transition:transform .25s cubic-bezier(.34,1.56,.64,1),opacity .2s ease;}',
        '#tg-flot-resp .tg-fr-esq svg{display:block;}#tg-flot-resp .tg-fr-esq path{stroke-width:2.5;transition:stroke-width .2s ease;}',
        '#tg-flot-resp .tg-fr-esq:hover{opacity:1;}#tg-flot-resp .tg-fr-esq.tg-activa{opacity:1;transform:scale(1.14);}#tg-flot-resp .tg-fr-esq.tg-activa path{stroke-width:3.8;}',
        /* aviso al llegar arriba del todo */
        '#tg-flot-resp .tg-fr-txt>.tg-fr-tope{display:flex;flex-direction:column;align-items:center;gap:12px;margin:0;padding:8px 6px 22px;text-align:center;font-size:13.5px;line-height:1.4;}',
        '#tg-flot-resp .tg-fr-tope button{cursor:pointer;border:1px solid rgba(255,255,255,.28);border-radius:999px;padding:11px 20px;font:600 14px system-ui,sans-serif;color:var(--tg-q-acento-texto,#fff);background:var(--tg-q-acento,#0059ff);background:var(--tg-q-acento,#0059ff);box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 6px 18px rgba(0,0,0,.3);}',
        'html:not(.tg-blur-baja) #tg-flot-resp .tg-fr-tope button{-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);}',
        /* tus mensajes: color de tu burbuja del chat, igual de translúcidos */
        '#tg-flot-resp .tg-fr-pq{background:var(--tg-q-acento,#0059ff);background:color-mix(in srgb,var(--tg-q-acento,#0059ff) 42%,transparent);color:var(--tg-q-acento-texto,#fff);}',
        /* botón de enviar: el mismo color de tu burbuja */
        '#tg-flot-resp #tg-flot-in button{background-color:var(--tg-q-acento,#0059ff);color:var(--tg-q-acento-texto,#fff);transition:background-color .45s ease,color .45s ease,opacity .45s ease;}',
        '#tg-flot-resp #tg-flot-in button:disabled{background-color:rgba(128,128,128,.28);color:inherit;opacity:.45;}',
        /* «¿Cargar más chats?»: texto que se puede tocar */
        '#tg-flot-resp .tg-fr-txt .tg-fr-tope button.tg-fr-mascargar{background:transparent;border:0;box-shadow:none;color:inherit;padding:6px 12px;font:500 13.5px system-ui,sans-serif;-webkit-backdrop-filter:none;backdrop-filter:none;}',
        /* cada bloque (pregunta + respuesta) separado del siguiente, sin fondo */
        '#tg-flot-resp .tg-fr-txt>.tg-fr-par{margin:0 0 44px;}',
        '#tg-flot-resp .tg-fr-txt>.tg-fr-par:last-child{margin-bottom:0;}',
        'html:not(.tg-blur-baja) #tg-flot-resp .tg-fr-pq{-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);}',
        /* BAJA (tema oscuro): fondo negro puro para pantallas AMOLED / OLED */
        'html.tg-blur-baja:not([data-tema="claro"]) #tg-flot-resp{background:#000 !important;}',
        /* archivos y multimedia */
        '#tg-flot-resp #tg-flot-in button.tg-fr-mas{background:transparent;color:inherit;opacity:.9;}',
        /* caja alineada: los dos botones miden igual, con el icono al centro; una línea queda centrada y con varias se quedan abajo */
        '#tg-flot-resp #tg-flot-in{display:flex;align-items:flex-end;gap:6px;padding:6px;border-radius:28px;min-height:56px;}',
        '#tg-flot-resp #tg-flot-in button{flex:0 0 44px;width:44px;height:44px;min-width:0;margin:0;padding:0;display:flex;align-items:center;justify-content:center;border-radius:50%;line-height:0;align-self:flex-end;}',
        '#tg-flot-resp #tg-flot-in button svg{display:block;margin:0;}',
        '#tg-flot-resp #tg-flot-in textarea{flex:1 1 auto;min-width:0;box-sizing:border-box;margin:0;padding:11px 4px;line-height:22px;min-height:44px;max-height:120px;align-self:flex-end;}',
        '#tg-flot-resp .tg-fr-adj{display:flex;gap:8px;overflow-x:auto;flex:none;padding:2px 2px 0;}#tg-flot-resp .tg-fr-adj:empty{display:none;}',
        '#tg-flot-resp .tg-fr-files{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;margin:0 0 8px;}',
        '#tg-flot-resp .tg-fr-cuadro{position:relative;flex:none;width:72px;height:72px;border-radius:14px;overflow:hidden;background:rgba(128,128,128,.28);display:flex;flex-direction:column;justify-content:center;gap:4px;box-sizing:border-box;}',
        '#tg-flot-resp .tg-fr-cuadro img{width:100%;height:100%;object-fit:cover;margin:0;}',
        '#tg-flot-resp .tg-fr-cuadro b{font:700 11px system-ui,sans-serif;text-align:center;}',
        '#tg-flot-resp .tg-fr-cuadro span{font:400 10px/1.25 system-ui,sans-serif;padding:0 5px;text-align:center;overflow:hidden;max-height:25px;overflow-wrap:anywhere;}',
        '#tg-flot-resp .tg-fr-cuadro button{position:absolute;top:3px;right:3px;width:20px;height:20px;padding:0;border:0;border-radius:50%;background:rgba(0,0,0,.65);color:#fff;font:14px/20px system-ui,sans-serif;cursor:pointer;}',
        '#tg-flot-resp.tg-fr-escribe{translate:none !important;}',
        /* sin animaciones de burbujas en este modo (el chat queda detrás del documento) */
        'html.tg-flotante-doc :is(.user-query-bubble-with-background,.response-container,.query-file-carousel .scrollable-area > *){animation:none !important;transition:none !important;opacity:1 !important;transform:none !important;filter:none !important;}'
      ].join('\n');
      (document.head || raiz).appendChild(st);
    }
    function crear() {
      css();
      barra = document.createElement('div'); barra.id = 'tg-flot-in';
      ta = document.createElement('textarea'); ta.rows = 1; ta.placeholder = 'Preguntarle a Gemini'; ta.setAttribute('aria-label', 'Preguntarle a Gemini'); ta.setAttribute('enterkeyhint', 'send');
      bEnviar = document.createElement('button'); bEnviar.type = 'button'; bEnviar.setAttribute('aria-label', 'Enviar mensaje'); bEnviar.disabled = true;
      const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('width', '22'); sv.setAttribute('height', '22'); sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('fill', 'none'); sv.setAttribute('stroke', 'currentColor'); sv.setAttribute('stroke-width', '2.2'); sv.setAttribute('stroke-linecap', 'round'); sv.setAttribute('stroke-linejoin', 'round');
      const pa = document.createElementNS(NS, 'path'); pa.setAttribute('d', 'M12 19V5M5 12l7-7 7 7'); sv.appendChild(pa); bEnviar.appendChild(sv);
      const mas = document.createElement('button'); mas.type = 'button'; mas.className = 'tg-fr-mas'; mas.setAttribute('aria-label', 'Agregar archivos o multimedia');
      const sm = document.createElementNS(NS, 'svg'); [['width', '22'], ['height', '22'], ['viewBox', '0 0 24 24'], ['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2.2'], ['stroke-linecap', 'round']].forEach((x) => sm.setAttribute(x[0], x[1]));
      const pm = document.createElementNS(NS, 'path'); pm.setAttribute('d', 'M12 5v14M5 12h14'); sm.appendChild(pm); mas.appendChild(sm); // dibujado: queda centrado exacto
      const elegir = document.createElement('input'); elegir.type = 'file'; elegir.multiple = true; elegir.hidden = true; elegir.setAttribute('data-tg', '');
      mas.addEventListener('click', () => elegir.click());
      elegir.addEventListener('change', () => { agregarArchivos(elegir.files); elegir.value = ''; });
      ta.addEventListener('paste', (e) => { const f = e.clipboardData && e.clipboardData.files; if (f && f.length) { e.preventDefault(); agregarArchivos(f); } });
      cajaAdj = document.createElement('div'); cajaAdj.className = 'tg-fr-adj';
      barra.appendChild(mas); barra.appendChild(elegir); barra.appendChild(ta); barra.appendChild(bEnviar);
      const tactil = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      const crece = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; bEnviar.disabled = !ta.value.trim() && !adjuntos.length; };
      refrescarEnviar = crece;
      ta.addEventListener('input', crece);
      if (tactil) {
        let toque = null;
        ta.addEventListener('touchstart', (e) => { const t = e.touches[0]; toque = t ? [t.clientX, t.clientY] : null; }, { passive: true });
        // se enfoca sin que el navegador desplace la página; el menú se acomoda solo cuando el teclado de verdad aparece (se mide el teclado, no el foco)
        ta.addEventListener('touchend', (e) => {
          const t = e.changedTouches[0];
          if (document.activeElement === ta) { if (!conTeclado) { e.preventDefault(); ta.blur(); ta.focus({ preventScroll: true }); } return; } // seguía enfocada con el teclado oculto: vuelve a salir
          if (!toque || !t || Math.hypot(t.clientX - toque[0], t.clientY - toque[1]) > 10) return;
          e.preventDefault(); ta.focus({ preventScroll: true });
        }, { passive: false });
        [bEnviar, mas].forEach((b) => b.addEventListener('mousedown', (e) => e.preventDefault()));
        // el teclado se mide: lo avisa la app (tgSetTeclado) o se nota porque la pantalla visible se encoge; se revisa una vez por fotograma
        let prog = false;
        const mirar = () => { if (prog) return; prog = true; requestAnimationFrame(() => { prog = false; revisarTeclado(); }); };
        window.addEventListener('scroll', mirar, { passive: true });
        window.addEventListener('resize', mirar, { passive: true });
        if (window.visualViewport) ['resize', 'scroll'].forEach((n) => window.visualViewport.addEventListener(n, mirar, { passive: true }));
        try { new MutationObserver(mirar).observe(raiz, { attributes: true, attributeFilter: ['data-tg-teclado', 'style'] }); } catch (e) { /* sin observador */ }
        const avisoApp = window.tgSetTeclado;
        if (typeof avisoApp === 'function') window.tgSetTeclado = (px) => { avisoApp(px); mirar(); };
      }
      ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !tactil) { e.preventDefault(); enviar(crece, tactil); } });
      bEnviar.addEventListener('click', () => enviar(crece, tactil));
      tarjeta = document.createElement('div'); tarjeta.id = 'tg-flot-resp'; tarjeta.className = 'tg-fr-off'; tarjeta.setAttribute('role', 'status');
      const cab = document.createElement('div'); cab.className = 'tg-fr-cab';
      tq = document.createElement('span'); tq.className = 'tg-fr-q';
      const x = document.createElement('button'); x.type = 'button'; x.className = 'tg-fr-x'; x.setAttribute('aria-label', 'Cerrar'); x.textContent = '×';
      x.addEventListener('click', () => { esperando = null; raiz.classList.remove('tg-doc-controles-ocultos'); ocultarTarjeta(); }); // al cerrar con la X vuelven todos los controles y la interfaz
      cab.appendChild(tq); cab.appendChild(x);
      tt = document.createElement('div'); tt.className = 'tg-fr-txt';
      sb = document.createElement('div'); sb.className = 'tg-fr-sb'; // indicador de scroll a la derecha
      const wrap = document.createElement('div'); wrap.className = 'tg-fr-wrap'; wrap.appendChild(tt); wrap.appendChild(sb);
      tt.addEventListener('scroll', barraScroll, { passive: true });
      tt.style.setProperty('--tg-fr-z', zoom.toFixed(3)); // zoom guardado
      hacerZoom();
      ['wheel', 'touchstart', 'pointerdown'].forEach((n) => tt.addEventListener(n, (e) => { if (!e.altKey) anclar = false; }, { passive: true }));
      tarjeta.appendChild(cab); tarjeta.appendChild(wrap);
      tarjeta.appendChild(cajaAdj);
      tarjeta.appendChild(barra); // la caja va debajo del scroller
      document.body.appendChild(tarjeta);
      hacerAjustable(cab);
    }
    function mostrar(q, texto) { // aviso (p. ej. un error de envío) al final de la conversación
      if (tarjeta.classList.contains('tg-fr-off')) aparecerTarjeta();
      renderConv(false);
      const av = document.createElement('div'); av.className = 'tg-fr-par'; av.textContent = texto; tt.appendChild(av); tt.scrollTop = tt.scrollHeight; barraScroll();
    }
    // escribe el texto en la caja real de Gemini. Devuelve cómo lo logró ('foco' | 'directo') o '' si no pudo
    function ponerEnCaja(ed, texto, sinFoco) {
      const hay = () => (ed.innerText || '').replace(/\s+/g, ' ').trim();
      const igual = () => hay().indexOf(texto.replace(/\s+/g, ' ').trim().slice(0, 20)) >= 0;
      // 1) como si lo escribieras: enfocar y escribir (el fondo puede estar «inerte» con el panel abierto: se le quita un momento)
      const inertes = []; for (let n = ed; n; n = n.parentElement) if (n.hasAttribute && n.hasAttribute('inert')) { inertes.push(n); n.removeAttribute('inert'); }
      if (!sinFoco) {
        try { ed.focus({ preventScroll: true }); document.execCommand('selectAll', false, null); document.execCommand('insertText', false, texto); } catch (e) { /* sin foco */ }
        if (igual()) return { como: 'foco', inertes: inertes };
      }
      // 2) directo en el DOM + eventos, para que Gemini se entere (sin depender del foco)
      try {
        const pp = document.createElement('p'); pp.textContent = texto; ed.replaceChildren(pp); ed.classList.remove('ql-blank');
        ed.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: texto }));
      } catch (e) { /* nada */ }
      return { como: igual() ? 'directo' : '', inertes: inertes };
    }
    // ---- archivos y multimedia: se eligen en el menú y se le entregan a la caja real de Gemini al enviar ----
    let adjuntos = [], cajaAdj = null, refrescarEnviar = () => { };
    function cuadro(nombre, urlImg) { // cuadrito como los de Gemini: miniatura o tipo + nombre
      const d = document.createElement('div'); d.className = 'tg-fr-cuadro'; d.title = nombre || '';
      if (urlImg) { const i = document.createElement('img'); i.src = urlImg; i.alt = nombre || ''; d.appendChild(i); }
      else {
        const ext = /\.([a-z0-9]{1,5})\b/i.exec(nombre || '');
        const e = document.createElement('b'); e.textContent = ext ? ext[1].toUpperCase() : 'ARCHIVO';
        const n = document.createElement('span'); n.textContent = nombre || '';
        d.appendChild(e); d.appendChild(n);
      }
      return d;
    }
    function pintarAdjuntos() {
      cajaAdj.replaceChildren();
      adjuntos.forEach((a, i) => {
        const d = cuadro(a.file.name, a.url);
        const q = document.createElement('button'); q.type = 'button'; q.textContent = '×'; q.setAttribute('aria-label', 'Quitar archivo');
        q.addEventListener('click', () => { if (a.url) URL.revokeObjectURL(a.url); adjuntos.splice(i, 1); pintarAdjuntos(); });
        d.appendChild(q); cajaAdj.appendChild(d);
      });
      refrescarEnviar(); if (anclar) enfocarUltima();
    }
    function agregarArchivos(lista) {
      Array.from(lista || []).forEach((f) => adjuntos.push({ file: f, url: /^image\//.test(f.type) ? URL.createObjectURL(f) : '' }));
      pintarAdjuntos();
    }
    function limpiarAdjuntos() { adjuntos.forEach((a) => { if (a.url) URL.revokeObjectURL(a.url); }); adjuntos = []; pintarAdjuntos(); }
    const contarAdj = () => document.querySelectorAll('input-container uploader-file-preview, uploader-file-preview-container uploader-file-preview, input-container gem-attachment').length;
    function entregarArchivos(ed, files, listo) { // pegar en la caja y, si no aparecen, soltar sobre ella
      const antes = contarAdj(), dtNuevo = () => { const dt = new DataTransfer(); files.forEach((f) => dt.items.add(f)); return dt; };
      const vias = [
        () => { try { ed.focus({ preventScroll: true }); } catch (e) { /* sin foco */ } ed.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dtNuevo(), bubbles: true, cancelable: true })); },
        () => { const dest = document.querySelector('input-container') || document.querySelector('chat-window') || document.body, dt = dtNuevo(); ['dragenter', 'dragover', 'drop'].forEach((t) => dest.dispatchEvent(new DragEvent(t, { dataTransfer: dt, bubbles: true, cancelable: true }))); }
      ];
      let v = 0;
      (function probar() {
        if (v >= vias.length) { listo(false); return; }
        try { vias[v++](); } catch (e) { /* siguiente vía */ }
        const t0 = performance.now();
        (function mirar() { if (contarAdj() > antes) listo(true); else if (performance.now() - t0 > 3000) probar(); else setTimeout(mirar, 150); })();
      })();
    }
    const RETRASO_ENVIO_MS = 350;
    function enviar(crece, tactil) {
      const texto = ta.value.trim();
      const files = adjuntos.map((a) => a.file);
      if ((!texto && !files.length) || (esperando && esperando.enviando)) return;
      const ed = document.querySelector(SEL_ED);
      if (!ed) { mostrar(texto, 'No se encontró la caja de escribir de Gemini.'); return; }
      esperando = { q: texto, n0: document.querySelectorAll('model-response').length, t: performance.now(), enviando: true, ult: '', estable: 0, listo: false };
      const maxIntentos = files.length ? 900 : 25; // con archivos se espera a que Gemini termine de subirlos
      if (files.length) {
        bEnviar.disabled = true;
        entregarArchivos(ed, files, (ok) => {
          if (!ok) { esperando = null; refrescarEnviar(); mostrar(texto, 'No se pudieron pasar los archivos a la caja de Gemini.'); return; }
          limpiarAdjuntos(); seguir();
        });
      } else seguir();
      function seguir() {
      const res = texto ? ponerEnCaja(ed, texto, tactil) : { como: 'archivos', inertes: [] };
      const restaurar = () => setTimeout(() => res.inertes.forEach((n) => { try { n.setAttribute('inert', ''); } catch (e) { /* nada */ } }), 400);
      let intentos = 0;
      setTimeout(function pulsar() {
        const b = document.querySelector(SEL_ENVIAR);
        if (b && !b.disabled && b.getAttribute('aria-disabled') !== 'true') {
          b.click(); esperando.enviando = false; esperando.t = performance.now(); restaurar();
          ta.value = ''; crece(); try { ed.blur(); } catch (e) { /* nada */ } if (tactil) ta.blur();
          arrancarEnvio(texto);
          return;
        }
        if (intentos === 12 && res.como && !files.length) { // el botón no aparece: se prueba con Enter en la caja
          try { ['keydown', 'keypress', 'keyup'].forEach((t) => ed.dispatchEvent(new KeyboardEvent(t, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }))); } catch (e) { /* nada */ }
        }
        if (++intentos < maxIntentos) { setTimeout(pulsar, 100); return; }
        restaurar();
        const sigue = (ed.innerText || '').trim();
        if (!sigue && res.como) { // la caja quedó vacía: Enter la envió
          esperando.enviando = false; esperando.t = performance.now(); ta.value = ''; crece(); arrancarEnvio(texto); return;
        }
        esperando = null;
        mostrar(texto, 'No se pudo enviar el mensaje (' + (res.como ? 'la caja de Gemini tiene el texto pero no apareció su botón de enviar' : 'no se pudo escribir en la caja de Gemini') + ').');
      }, RETRASO_ENVIO_MS); // pausa para que Gemini asiente el texto antes de enviarlo
      }
    }
    function topControles() { // justo debajo de los controles de arriba (botones de Gemini y barra del documento)
      let b = 0;
      document.querySelectorAll('immersive-panel .drive-viewer-toolstrip :is(.drive-viewer-close-button, .drive-viewer-toolstrip-metadata, .drive-viewer-toolstrip-rgt-panel), top-bar-actions button').forEach((x) => { const r = x.getBoundingClientRect(); if (r.height > 0 && r.top < 260 && r.bottom > b) b = r.bottom; });
      return Math.round((b || 90) + 8);
    }
    // copia la respuesta de Gemini con su formato (párrafos, negritas, cursivas, listas, código), solo con etiquetas permitidas
    const OK_TAGS = { P: 'p', STRONG: 'strong', B: 'strong', EM: 'em', I: 'em', UL: 'ul', OL: 'ol', LI: 'li', CODE: 'code', PRE: 'pre', BR: 'br', BLOCKQUOTE: 'blockquote', H1: 'h', H2: 'h', H3: 'h', H4: 'h', H5: 'h', H6: 'h' };
    const SALTAR_TAGS = /^(button|svg|mat-icon|script|style|source-footnote|sources-carousel-inline)$/i;
    function copiarFormato(de, a) {
      de.childNodes.forEach((n) => {
        if (n.nodeType === 3) { a.appendChild(document.createTextNode(n.nodeValue)); return; }
        if (n.nodeType !== 1 || SALTAR_TAGS.test(n.tagName) || (n.classList && (n.classList.contains('cdk-visually-hidden') || n.classList.contains('sr-only')))) return;
        const t = OK_TAGS[String(n.tagName).toUpperCase()];
        if (!t) { copiarFormato(n, a); return; }
        if (t === 'br') { a.appendChild(document.createElement('br')); return; }
        const el = document.createElement(t === 'h' ? 'p' : t);
        if (t === 'h') { const st = document.createElement('strong'); el.appendChild(st); copiarFormato(n, st); } else copiarFormato(n, el);
        a.appendChild(el);
      });
    }
    const SEL_CONTENIDO = 'message-content .markdown, .markdown, message-content, .model-response-text';
    function pintarResp(origen, txt) {
      try { const frag = document.createDocumentFragment(); copiarFormato(origen, frag); tt.replaceChildren(frag); } catch (e) { tt.textContent = txt; }
      if (!tt.firstChild) tt.textContent = txt;
      barraScroll();
    }
    function barraScroll() { // indicador de scroll de la tarjeta (a la derecha)
      if (!tt || !sb) return;
      const ch = tt.clientHeight, sh = tt.scrollHeight;
      if (!ch || sh <= ch + 2) { sb.style.display = 'none'; return; }
      const th = Math.max(28, Math.round(ch * ch / sh)), top = Math.round((tt.scrollTop / (sh - ch)) * (ch - th));
      sb.style.display = 'block'; sb.style.height = th + 'px'; sb.style.top = top + 'px';
    }
    // posición y tamaño INICIALES del menú (como en la foto de referencia), en fracción del alto de la pantalla:
    // empieza justo debajo de la barra de estado (4.6 %) y mide 69 % de alto (termina al 74 %)
    const TOP_MENU = 0.046, ALTO_MENU = 0.693;
    // el menú se mueve desde su encabezado y se cambia de tamaño desde la curva blanca de la esquina; al volver a tocar «Preguntar a Gemini» regresa a su lugar y tamaño
    let dx = 0, dy = 0, tam = null, gesto = null; // tam = { w, h } elegido a mano (null = tamaño automático)
    const ANCHO_MIN = 260, ALTO_MIN = 220;
    const ponerPos = () => { tarjeta.style.translate = dx + 'px ' + dy + 'px'; };
    function restablecerMenu() { tarjeta.style.transformOrigin = ''; gesto = null; dx = 0; dy = 0; tam = null; tarjeta.style.translate = ''; tarjeta.style.width = ''; tarjeta.style.height = ''; }
    function gestos(asa, alMover) {
      asa.addEventListener('pointerdown', (e) => {
        if (e.button > 0 || (e.target.closest && e.target.closest('button'))) return;
        e.preventDefault(); e.stopPropagation();
        const r = tarjeta.getBoundingClientRect();
        gesto = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: dx, dy: dy, l: r.left, t: r.top, w: tarjeta.offsetWidth, h: tarjeta.offsetHeight };
        if (asa.classList.contains('tg-fr-cab')) { // se encoge ALREDEDOR del punto que agarraste, para que no se escape del mouse (se descuenta el translateX(-50%))
          const k = r.width / gesto.w || 1;
          tarjeta.style.transformOrigin = Math.round((e.clientX - r.left) / k - gesto.w / 2) + 'px ' + Math.round((e.clientY - r.top) / k) + 'px';
        }
        tarjeta.classList.add('tg-fr-gest'); asa.classList.add('tg-activa'); if (asa.classList.contains('tg-fr-cab')) tarjeta.classList.add('tg-fr-arrastre');
        try { asa.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
      });
      asa.addEventListener('pointermove', (e) => { if (gesto && e.pointerId === gesto.id) alMover(gesto, e.clientX - gesto.x, e.clientY - gesto.y); });
      const soltar = () => { gesto = null; asa.classList.remove('tg-activa'); tarjeta.classList.remove('tg-fr-arrastre'); tarjeta.classList.remove('tg-fr-gest'); };
      asa.addEventListener('lostpointercapture', soltar);
      asa.addEventListener('pointerup', soltar); asa.addEventListener('pointercancel', soltar);
    }
    function hacerAjustable(cab) {
      cab.classList.add('tg-fr-asa');
      gestos(cab, (g, mx, my) => { // mover: siempre queda a la vista una parte para volver a agarrarlo
        const l = Math.min(window.innerWidth - 80, Math.max(80 - g.w, g.l + mx)), t = Math.min(window.innerHeight - 60, Math.max(0, g.t + my));
        dx = Math.round(g.dx + l - g.l); dy = Math.round(g.dy + t - g.t); ponerPos();
      });
      const esq = document.createElement('div'); esq.className = 'tg-fr-esq'; esq.setAttribute('aria-label', 'Cambiar tamaño');
      const s = document.createElementNS(NS, 'svg'); s.setAttribute('width', '28'); s.setAttribute('height', '28'); s.setAttribute('viewBox', '0 0 28 28'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-linecap', 'round');
      const c = document.createElementNS(NS, 'path'); c.setAttribute('d', 'M22.1 8.5A23.5 23.5 0 0 1 8.5 22.1'); s.appendChild(c); esq.appendChild(s); tarjeta.appendChild(esq); // arco paralelo al borde redondeado
      gestos(esq, (g, mx, my) => { // tamaño: la esquina de arriba a la izquierda se queda quieta
        const w = Math.round(Math.max(Math.min(ANCHO_MIN, g.w), Math.min(window.innerWidth - Math.max(0, g.l) - 4, g.w + mx)));
        const h = Math.round(Math.max(ALTO_MIN, Math.min(window.innerHeight - Math.max(0, g.t) - 4, g.h + my)));
        tam = { w: w, h: h }; tarjeta.style.width = w + 'px'; tarjeta.style.height = h + 'px';
        dx = Math.round(g.dx + (w - g.w) / 2); ponerPos(); // está centrado: se compensa la mitad del ancho ganado
        barraScroll();
      });
    }
    // zoom del texto: pellizco con dos dedos o Alt + rueda, dentro del scroller
    const ZOOM_MIN = 0.6, ZOOM_MAX = 1.8;
    // el zoom elegido se guarda y el menú siempre abre con él
    const CLAVE_ZOOM = 'tg-fr-zoom';
    let zoom = 1;
    try { const z = parseFloat(localStorage.getItem(CLAVE_ZOOM)); if (isFinite(z)) zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z)); } catch (e) { /* sin localStorage */ }
    function ponerZoom(z) {
      z = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z));
      if (Math.abs(z - zoom) < 0.005) return;
      const max = tt.scrollHeight - tt.clientHeight, pos = max > 0 ? tt.scrollTop / max : 1;
      zoom = z; tt.style.setProperty('--tg-fr-z', z.toFixed(3));
      try { localStorage.setItem(CLAVE_ZOOM, z.toFixed(3)); } catch (e) { /* sin localStorage */ }
      tt.scrollTop = pos * Math.max(0, tt.scrollHeight - tt.clientHeight); barraScroll();
    }
    // scroll suave (Lenis) propio del menú; solo con ratón/trackpad, en táctil el nativo ya es fluido. Sin efecto elástico.
    let lenisMenu = null, rafMenu = 0, actMenu = 0;
    function lenisDelMenu() {
      const quiere = typeof Lenis !== 'undefined' && typeof LENIS_OPCIONES !== 'undefined' && lenisUsuario && !esTactil() && !reducir();
      if (!quiere) { if (lenisMenu) { try { lenisMenu.destroy(); } catch (e) { /* nada */ } lenisMenu = null; } return; }
      if (!lenisMenu) { try { lenisMenu = new Lenis(Object.assign({}, LENIS_OPCIONES, { wrapper: tt, content: tt })); } catch (e) { lenisMenu = null; } }
      if (!lenisMenu) return;
      try { lenisMenu.resize(); } catch (e) { /* sin resize */ }
      actMenu = performance.now();
      if (!rafMenu) rafMenu = requestAnimationFrame(function bucle(t) { if (!lenisMenu) { rafMenu = 0; return; } lenisMenu.raf(t); rafMenu = performance.now() - actMenu < 1500 ? requestAnimationFrame(bucle) : 0; });
    }
    function hacerZoom() {
      tt.addEventListener('wheel', (e) => { if (!e.altKey) { lenisDelMenu(); return; } e.preventDefault(); e.stopImmediatePropagation(); ponerZoom(zoom * Math.exp(-(e.deltaY || e.deltaX) * (e.deltaMode === 1 ? 0.04 : 0.0012))); }, { passive: false });
      let d0 = 0, z0 = 1;
      const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
      tt.addEventListener('touchstart', (e) => { if (e.touches.length === 2) { d0 = dist(e.touches); z0 = zoom; } }, { passive: true });
      tt.addEventListener('touchmove', (e) => { if (e.touches.length !== 2 || !d0) return; e.preventDefault(); ponerZoom(z0 * dist(e.touches) / d0); }, { passive: false });
      const fin = (e) => { if (e.touches.length < 2) d0 = 0; };
      tt.addEventListener('touchend', fin); tt.addEventListener('touchcancel', fin);
    }
    // arriba de la primera burbuja (el tope): aviso del límite y botón que cierra el documento y te lleva al chat normal
    function crearAviso() {
      const d = document.createElement('div'); d.className = 'tg-fr-tope';
      const t = document.createElement('button'); t.type = 'button'; t.className = 'tg-fr-mascargar'; t.textContent = '¿Cargar más chats?';
      t.addEventListener('click', () => { t.textContent = 'Cargando…'; anclar = false; cargarTodo(() => { t.textContent = '¿Cargar más chats?'; firma = ''; }, true); });
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Volver al Chat Principal';
      b.addEventListener('click', irAlChat);
      d.appendChild(t); d.appendChild(b); return d;
    }
    function irAlChat() {
      esperando = null; ocultarTarjeta();
      const pulsar = (el) => ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach((n) => el.dispatchEvent(new MouseEvent(n, { bubbles: true, cancelable: true, view: window })));
      const SEL = ['immersive-panel .drive-viewer-close-button', 'immersive-panel button[data-test-id="close-button"]', 'immersive-panel toolbar button[aria-label*="Cerrar"]', 'immersive-panel toolbar button[aria-label*="Close"]'];
      let i = 0;
      (function cerrar() { // si tras un botón el panel sigue abierto, se prueba el siguiente
        if (!document.querySelector('immersive-panel')) { // ya en el chat: al final de la conversación
          const sc = document.querySelector('#chat-history infinite-scroller'); if (sc) sc.scrollTop = sc.scrollHeight; return;
        }
        while (i < SEL.length) { const el = document.querySelector(SEL[i++]); if (el) { pulsar(el); setTimeout(cerrar, 450); return; } }
      })();
    }
    // ---- TECLADO: se mide si de verdad está en pantalla (no se mira el foco de la caja) ----
    const tactilMedido = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const altoVisible = () => { const v = window.visualViewport; return Math.min(window.innerHeight, v ? v.height * Math.max(1, v.scale) : window.innerHeight); };
    let conTeclado = false, tecladoPx = 0, altoBase = Math.max(window.innerHeight, altoVisible()), anchoBase = window.innerWidth;
    function medirTeclado() { // px de teclado que tapan la pantalla (0 = oculto)
      if (!tactilMedido) { altoBase = window.innerHeight; return 0; } // ventana de escritorio: no hay teclado en pantalla
      if (window.innerWidth !== anchoBase) { anchoBase = window.innerWidth; altoBase = window.innerHeight; } // giro de pantalla
      const vis = altoVisible();
      if (vis > altoBase) altoBase = vis; // la base solo crece (con el teclado cerrado)
      const app = parseFloat(raiz.style.getPropertyValue('--tg-teclado')) || 0; // lo que informa la app y de verdad tapa la página
      const encogido = altoBase - vis; // lo que ya se encogió la pantalla visible
      return Math.max(app, encogido > 80 ? encogido : 0);
    }
    function fijarPagina() {
      if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
      [document.scrollingElement, document.body].forEach((n) => { if (n && n.scrollTop) n.scrollTop = 0; });
    }
    function revisarTeclado() { // el menú sigue al teclado: sube por abajo lo justo al aparecer y vuelve a su sitio al ocultarse
      if (!tarjeta) return;
      const kb = medirTeclado(), si = kb > 80, cambio = si !== conTeclado || Math.abs(kb - tecladoPx) > 4;
      tecladoPx = kb; conTeclado = si;
      tarjeta.classList.toggle('tg-fr-escribe', si);
      if (si && document.activeElement === ta) fijarPagina();
      if (cambio && !si && ta && document.activeElement === ta) ta.blur();
      if (cambio && !tarjeta.classList.contains('tg-fr-off')) colocarTarjeta();
    }
    function colocarTarjeta() {
      const H = Math.max(altoBase, window.innerHeight), safe = parseFloat(raiz.style.getPropertyValue('--tg-safe-top')) || 0;
      const top = Math.round(Math.max(H * TOP_MENU, safe + 8));
      let alto = tam ? Math.min(tam.h, H - 8) : Math.max(ALTO_MIN, Math.min(H * ALTO_MENU, H - top - 12));
      if (conTeclado) alto = Math.max(180, Math.min(alto, H - tecladoPx - 8 - top)); // solo se sube por abajo lo justo para quedar encima del teclado
      tarjeta.style.top = top + 'px'; tarjeta.style.height = Math.round(alto) + 'px';
    }
    // ---- animaciones (solo con JS/Web Animations; el desenfoque solo en calidad Alta) ----
    const reducir = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const blurAlta = () => !raiz.classList.contains('tg-blur-baja') && !raiz.classList.contains('tg-blur-media');
    const APERTURA_MS = 750; // duración de la apertura del menú
    function aparecerTarjeta() { // entra desde 0.5 con rebote; el desenfoque sube y se quita
      raiz.classList.add('tg-doc-controles-ocultos');
      tarjeta.classList.remove('tg-fr-off'); tarjeta.style.visibility = ''; revisarTeclado(); colocarTarjeta();
      if (animTarj) { animTarj.cancel(); animTarj = null; }
      if (reducir() || !tarjeta.animate) return;
      const f = blurAlta(), kf = (offset, sc, bl, op) => Object.assign({ offset: offset, transform: 'translateX(-50%) scale(' + sc + ')', opacity: op }, f ? { filter: 'blur(' + bl + 'px)' } : {});
      const a = tarjeta.animate([kf(0, 0.5, 22, 0), kf(0.55, 1.06, 8, 1), kf(0.78, 0.98, 2, 1), kf(1, 1, 0, 1)], { duration: APERTURA_MS, easing: 'cubic-bezier(.22,1,.36,1)' });
      animTarj = a; a.onfinish = a.oncancel = () => { if (animTarj === a) animTarj = null; };
    }
    function ocultarTarjeta(cb) { // se encoge y se desvanece con desenfoque
      if (!tarjeta || tarjeta.classList.contains('tg-fr-off')) { if (cb) cb(); return; }
      if (animTarj) { animTarj.cancel(); animTarj = null; }
      const fin = () => { tarjeta.classList.add('tg-fr-off'); tarjeta.style.visibility = ''; if (cb) cb(); };
      if (reducir() || !tarjeta.animate) { fin(); return; }
      const f = blurAlta();
      const a = tarjeta.animate([
        Object.assign({ transform: 'translateX(-50%) scale(1)', opacity: 1 }, f ? { filter: 'blur(0px)' } : {}),
        Object.assign({ transform: 'translateX(-50%) scale(.9)', opacity: 0 }, f ? { filter: 'blur(12px)' } : {})
      ], { duration: 220, easing: 'ease-in', fill: 'forwards' });
      animTarj = a; a.onfinish = () => { if (animTarj === a) animTarj = null; fin(); a.cancel(); };
    }
    // el mensaje sale del centro de la caja (tamaño 0.7), sube a la tarjeta encogiéndose a 0.5 y allí aparece la tarjeta (tamaño 1, con rebote)
    function volarMensaje(texto, alLlegar) {
      if (reducir() || !barra.animate) { alLlegar(); return; }
      const f = blurAlta(), br = barra.getBoundingClientRect(), cr = tarjeta.getBoundingClientRect();
      const x0 = br.left + br.width / 2, y0 = br.top + br.height / 2, x1 = cr.left + cr.width / 2, y1 = cr.top + cr.height / 2;
      const g = document.createElement('div'); g.id = 'tg-flot-fantasma'; g.textContent = texto; document.body.appendChild(g);
      const T = (x, y, sc) => 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(-50%,-50%) scale(' + sc + ')';
      const F = f ? { filter: 'blur(10px)' } : {};
      let llegado = false;
      const llegar = () => {
        if (llegado) return; llegado = true;
        alLlegar();
        const o = g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' });
        o.onfinish = o.oncancel = () => g.remove();
      };
      const a = g.animate([
        Object.assign({ offset: 0, opacity: 0, transform: T(x0, y0, 0.7), easing: 'ease-out' }, F),
        Object.assign({ offset: 0.22, opacity: 1, transform: T(x0, y0, 0.7), easing: 'cubic-bezier(.3,.7,.25,1)' }, F),
        Object.assign({ offset: 1, opacity: 1, transform: T(x1, y1, 0.5) }, F)
      ], { duration: 1000, fill: 'forwards' });
      a.onfinish = llegar; a.oncancel = llegar;
      setTimeout(llegar, 1600); // por si la animación no termina
    }
    function arrancarEnvio(texto) { // todo ocurre dentro del menú: tu mensaje aparece en la conversación y debajo la respuesta
      modo = 'conv';
      if (tarjeta.classList.contains('tg-fr-off')) aparecerTarjeta();
      renderConv(true);
      if (document.querySelectorAll('model-response').length > (esperando ? esperando.n0 : 0)) return;
      const qs = tt.querySelectorAll('.tg-fr-pq'), ultima = qs.length ? qs[qs.length - 1].textContent : '';
      const par = document.createElement('div'); par.className = 'tg-fr-par';
      if (texto && ultima.trim() !== texto) { const q = document.createElement('div'); q.className = 'tg-fr-pq'; q.textContent = texto; par.appendChild(q); }
      const r = document.createElement('div'); r.textContent = 'Pensando…'; par.appendChild(r);
      tt.appendChild(par); enfocarUltima();
    }
    // ---- «Preguntar a Gemini»: las últimas 5 conversaciones en la tarjeta; el scroll empieza abajo y se sube para ver las anteriores ----
    // texto de tu pregunta SIN la copia oculta para lectores de pantalla (era la que salía repetida en el globo)
    function textoPregunta(n) {
      const lineas = n.querySelectorAll('.query-text-line');
      let t;
      if (lineas.length) t = Array.from(lineas).map((l) => l.textContent.trim()).join('\n');
      else {
        const c = (n.querySelector('.query-text') || n).cloneNode(true);
        c.querySelectorAll('.cdk-visually-hidden, .sr-only, .screen-reader-only, button, mat-icon').forEach((e) => e.remove());
        t = c.textContent || '';
      }
      t = t.replace(/^\s*(Tú dijiste|You said)\s*:?\s*/i, '').trim();
      return t;
    }
    // la respuesta va apareciendo con fade: solo se anima el texto nuevo (cada tramo recuerda cuándo llegó, para no reiniciarse al repintar)
    const FADE_MS = 700;
    function fundirNuevo(el) {
      if (!esperando || reducir()) return;
      const ahora = performance.now(), total = el.textContent.length, m = esperando.marcas || (esperando.marcas = []);
      const visto = m.length ? m[m.length - 1].hasta : 0;
      if (total > visto) m.push({ desde: visto, hasta: total, t: ahora });
      const vivas = m.filter((x) => ahora - x.t < FADE_MS);
      if (!vivas.length) return;
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodos = [];
      for (let n = w.nextNode(); n; n = w.nextNode()) nodos.push(n);
      let pos = 0;
      nodos.forEach((n) => {
        const ini = pos, fin = ini + n.nodeValue.length; pos = fin;
        const trozos = vivas.filter((x) => x.desde < fin && x.hasta > ini);
        if (!trozos.length) return;
        const frag = document.createDocumentFragment(); let c = ini;
        trozos.forEach((x) => {
          const a = Math.max(x.desde, ini), b = Math.min(x.hasta, fin);
          if (a > c) frag.appendChild(document.createTextNode(n.nodeValue.slice(c - ini, a - ini)));
          const sp = document.createElement('span'); sp.className = 'tg-fr-fade'; sp.style.animationDelay = '-' + Math.round(ahora - x.t) + 'ms';
          sp.textContent = n.nodeValue.slice(a - ini, b - ini); frag.appendChild(sp); c = b;
        });
        if (c < fin) frag.appendChild(document.createTextNode(n.nodeValue.slice(c - ini)));
        n.replaceWith(frag);
      });
    }
    // archivos y multimedia de un mensaje tuyo del chat
    function adjuntosDe(q) {
      let els = Array.from(q.querySelectorAll('user-query-file-preview'));
      if (!els.length) els = Array.from(q.querySelectorAll('user-query-file-carousel img, .query-file-carousel img'));
      return els.map((el) => {
        const img = el.tagName === 'IMG' ? el : el.querySelector('img:not([class*="icon"])');
        const con = el.querySelector('[aria-label], [title]');
        const nombre = (el.textContent || '').replace(/\s+/g, ' ').trim() || (img && img.alt) || (con && (con.getAttribute('aria-label') || con.getAttribute('title'))) || '';
        const v = el.querySelector('video');
        return { nombre: nombre, img: img ? (img.currentSrc || img.src) : (v && v.poster) || '' };
      });
    }
    // ---- actualización constante: si algo cambia en el chat principal (mensaje nuevo, respuesta, historial cargado), el menú se repinta ----
    let firma = '', ultimaQ = null, primerVisto = null;
    function firmaChat() {
      const l = document.querySelectorAll('#chat-history user-query, #chat-history model-response');
      let n = 0; l.forEach((e) => { n += e.textContent.length + e.querySelectorAll('img').length * 7; });
      return l.length + ':' + n;
    }
    function vigilarChat() {
      const qs = document.querySelectorAll('#chat-history user-query'), ult = qs.length ? qs[qs.length - 1] : null;
      const nueva = ult !== ultimaQ; ultimaQ = ult;
      if (tarjeta.classList.contains('tg-fr-off') || (esperando && esperando.enviando) || firmaChat() === firma) return;
      if (nueva) anclar = true; // llegó un mensaje nuevo (desde aquí o desde el chat): se enfoca
      renderConv(false);
    }
    // sin límite: Gemini solo carga los mensajes antiguos al subir en el chat, así que se sube por él hasta que no aparezcan más
    let cargando = false;
    function cargarTodo(alTerminar, quedarArriba) {
      const sc = document.querySelector('#chat-history infinite-scroller') || document.querySelector('infinite-scroller');
      if (!sc || cargando) { if (alTerminar && !cargando) alTerminar(); return; }
      cargando = true;
      let antes = -1, quietas = 0, vueltas = 0;
      (function paso() {
        const n = document.querySelectorAll('#chat-history user-query').length;
        quietas = n === antes ? quietas + 1 : 0; antes = n;
        if (quietas >= 3 || ++vueltas > 200 || tarjeta.classList.contains('tg-fr-off') || !sc.isConnected) { cargando = false; sc.scrollTop = sc.scrollHeight; if (alTerminar) alTerminar(); if (quedarArriba) { renderConv(false); tt.scrollTop = 0; } return; }
        sc.scrollTop = 0; sc.dispatchEvent(new Event('scroll'));
        setTimeout(paso, 600);
      })();
    }
    // tu mensaje en el menú toma el blur de tu burbuja real del chat (la transparencia la fija el CSS del menú)
    function igualarBurbuja(q, origen) {
      const real = origen.querySelector('.user-query-bubble-with-background');
      if (!real) return;
      const cs = getComputedStyle(real);
      const bf = cs.backdropFilter || cs.webkitBackdropFilter;
      if (bf && bf !== 'none' && !raiz.classList.contains('tg-blur-baja')) { q.style.backdropFilter = bf; q.style.webkitBackdropFilter = bf; }
    }
    // al abrir (y al enviar) la vista queda enfocada en tu último mensaje, arriba del scroller; en cuanto tú haces scroll, se suelta
    let anclar = false;
    function enfocarUltima() {
      const qs = tt.querySelectorAll('.tg-fr-pq'), q = qs[qs.length - 1];
      const bloque = q ? (q.closest('.tg-fr-par') || q) : null; // desde el inicio del bloque: así se ven también sus archivos
      tt.scrollTop = bloque ? Math.max(0, bloque.offsetTop - tt.offsetTop - 4) : tt.scrollHeight;
      barraScroll();
    }
    function renderConv(primera) {
      if (primera) anclar = true;
      const arriba = tt.scrollTop, primero = document.querySelector('#chat-history user-query'), antiguos = primero !== primerVisto; primerVisto = primero;
      const abajo = primera || (tt.scrollHeight - tt.scrollTop - tt.clientHeight < 40);
      const pares = []; let cur = null;
      document.querySelectorAll('#chat-history user-query, #chat-history model-response').forEach((n) => {
        if (n.tagName === 'USER-QUERY') { cur = { q: n, r: null }; pares.push(cur); }
        else if (!cur || cur.r) { cur = { q: null, r: n }; pares.push(cur); } else cur.r = n;
      });
      // sin límite; se omiten los bloques sin mensaje tuyo (ni texto ni archivos)
      const ult = pares.filter((pa) => { if (!pa.q) return false; pa.texto = textoPregunta(pa.q); pa.adj = adjuntosDe(pa.q); return !!(pa.texto || pa.adj.length); });
      const frag = document.createDocumentFragment(), desdeAbajo = tt.scrollHeight - tt.scrollTop;
      ult.forEach((pa) => {
        const par = document.createElement('div'); par.className = 'tg-fr-par';
        if (pa.adj.length) { const f = document.createElement('div'); f.className = 'tg-fr-files'; pa.adj.forEach((x) => f.appendChild(cuadro(x.nombre, x.img))); par.appendChild(f); }
        const q = document.createElement('div'); q.className = 'tg-fr-pq'; q.textContent = pa.texto; if (!pa.texto) q.hidden = true; else igualarBurbuja(q, pa.q); par.appendChild(q);
        if (pa.r) {
          const r = document.createElement('div'), mc = pa.r.querySelector(SEL_CONTENIDO) || pa.r; r.className = 'tg-fr-pr';
          try { copiarFormato(mc, r); } catch (e) { /* nada */ }
          if (!r.firstChild) r.textContent = String(mc.innerText || '').trim();
          if (esperando && !esperando.enviando && pa === ult[ult.length - 1] && document.querySelectorAll('model-response').length > esperando.n0) fundirNuevo(r);
          if (r.textContent.trim() || r.querySelector('img,table')) par.appendChild(r);
        }
        frag.appendChild(par);
      });
      if (!ult.length) { const v = document.createElement('div'); v.textContent = 'Aún no hay conversación en este chat.'; frag.appendChild(v); }
      else frag.insertBefore(crearAviso(), frag.firstChild);
      tt.replaceChildren(frag);
      firma = firmaChat();
      if (anclar) enfocarUltima(); else if (abajo) tt.scrollTop = tt.scrollHeight; else tt.scrollTop = antiguos ? Math.max(0, tt.scrollHeight - desdeAbajo) : arriba;
      barraScroll();
    }
    window.tgFlotMostrarConv = function () { // lo llama el botón «Preguntar a Gemini» del menú de tres puntitos del visor
      if (!barra) crear();
      ocultarTarjeta(() => {
        restablecerMenu(); modo = 'conv'; tq.textContent = 'Preguntar a Gemini'; esperando = esperando && !esperando.listo ? esperando : null;
        aparecerTarjeta(); renderConv(true); cargarTodo();
      });
    };
    function tick() {
      if (barra) revisarTeclado();
      if (!raiz.classList.contains(CLASE)) { if (altoPrev !== 0) { altoPrev = 0; raiz.style.removeProperty('--tg-flot-alto'); } return; }
      if (!barra) crear();
      if (!tarjeta.classList.contains('tg-fr-off') && tarjeta.style.visibility !== 'hidden') { colocarTarjeta(); barraScroll(); vigilarChat(); }
      if (!esperando || esperando.enviando || esperando.listo) return;
      const lista = document.querySelectorAll('model-response');
      if (lista.length > esperando.n0) { // llegó la respuesta nueva: se sigue leyendo hasta que Gemini termina
        const r = lista[lista.length - 1], mc = r.querySelector(SEL_CONTENIDO) || r;
        const txt = (mc.innerText || '').trim();
        if (txt !== esperando.ult) { esperando.ult = txt; esperando.estable = performance.now(); if (txt) { if (modo === 'conv') renderConv(false); else pintarResp(mc, txt); } }
        if (txt && !document.querySelector(SEL_DETENER) && performance.now() - esperando.estable > 1200) esperando.listo = true;
      } else if (performance.now() - esperando.t > 180000) { esperando.listo = true; }
    }
    setInterval(tick, 350);
  })();

  // ============================================================================================
  // AL ABRIR UN CHAT: si Gemini abre solo un panel inmersivo (cuestionarios, tarjetas...) mientras cargan los mensajes, se cierra.
  // Se cierra una sola vez por apertura, así lo que abra después el cubo de accesos (o tú) se queda abierto.
  // ============================================================================================
  (function () {
    const MARGEN_MS = 6000, TOPE_MS = 30000; // vigilancia: hasta 6 s después de cargados los mensajes (30 s como máximo)
    const SEL_CERRAR = ['immersive-panel .drive-viewer-close-button', 'immersive-panel button[data-test-id="close-button"]', 'immersive-panel toolbar button[aria-label*="Cerrar"]', 'immersive-panel toolbar button[aria-label*="Close"]', 'immersive-panel button[aria-label*="Cerrar"]', 'immersive-panel button[aria-label*="Close"]'];
    const esChat = (p) => /\/(app|gem)\/[^/]*[0-9a-f]{8,}/i.test(p);
    const norm = (t) => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const docCubo = () => { try { const w = window.tgDocCubo || JSON.parse(sessionStorage.getItem('tgDocCubo') || 'null'); return (w && w.n && Date.now() - w.t < 90000) ? w : null; } catch (e) { return null; } }; // documento abierto desde un acceso directo del cubo
    let ruta = '', habiaMensajes = false, guardia = null;
    document.addEventListener('pointerdown', (e) => { // si TÚ tocas algo que abre un documento, no se cierra
      if (e.isTrusted && guardia && e.target.closest && e.target.closest('immersive-entry-chip, [class*="entry-chip"], gem-attachment, [data-test-id*="file"], user-query-file-preview, immersive-panel')) guardia = null;
    }, true);
    setInterval(() => {
      const p = location.pathname, n = document.querySelectorAll('#chat-history user-query, #chat-history model-response').length, ahora = performance.now();
      if (p !== ruta) {
        const chatNuevo = ruta && !esChat(ruta) && habiaMensajes; // acabas de enviar el primer mensaje de un chat nuevo: no es «abrir un chat»
        ruta = p; guardia = esChat(p) && !chatNuevo ? { t: ahora, n: -1, desde: ahora, cargado: 0, intento: 0, i: 0, visto: false } : null;
      }
      habiaMensajes = n > 0;
      if (window.__tgAbriendoDocCubo && (ahora - window.__tgAbriendoDocCubo < 30000)) { guardia = null; return; }
      const g = guardia;
      if (!g) return;
      if (n !== g.n) { g.n = n; g.desde = ahora; }
      if (!g.cargado && n > 0 && ahora - g.desde > 800) g.cargado = ahora;
      const panel = document.querySelector('immersive-panel');
      if (panel && panel.offsetWidth) {
        if (!g.visto) g.vistoT = ahora;
        g.visto = true;
        const dc = docCubo(); // si el documento que se ve es el que abrió el cubo, no se cierra
        if (dc) {
          const el = panel.querySelector('.drive-viewer-toolstrip-name'), nom = el ? norm(el.textContent) : '', nd = norm(dc.n);
          if (nom && (nom === nd || nom.indexOf(nd) >= 0 || nd.indexOf(nom) >= 0)) { guardia = null; return; }
          if (!nom && ahora - g.vistoT < 3000) return; // aún no se lee el nombre del documento
        }
        if (ahora - g.intento > 500) {
          for (let k = 0; k < SEL_CERRAR.length; k++) {
            const el = document.querySelector(SEL_CERRAR[g.i++ % SEL_CERRAR.length]);
            if (el) { g.intento = ahora; ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach((t) => el.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window }))); break; }
          }
        }
      } else if (g.visto) { guardia = null; return; }
      if ((g.cargado && ahora - g.cargado > MARGEN_MS) || ahora - g.t > TOPE_MS) guardia = null;
    }, 250);
  })();

  revisarTemaBody();
  try { actualizarVarSafeTop(); } catch (e) { /* sin área segura */ }
  aplicarVibes(); // deja todo en el estado guardado (encendido/apagado) una vez creadas todas las hojas de estilo
    // ===== PANEL INMERSIVO: sin marco redondeado y a toda la altura en horizontal (16:9) =====
  (function () {
    const est = document.createElement('style');
    est.id = 'tg-panel-completo-style';
    est.textContent = `
      [data-tg-sin-marco] { border-radius: 0 !important; }
      @media (orientation: landscape) and (min-width: 960px) {
        [data-tg-alto] {
          margin-top: 0 !important; margin-bottom: 0 !important;
          padding-top: 0 !important; padding-bottom: 0 !important;
          top: 0 !important; bottom: 0 !important;
          height: 100% !important; min-height: 0 !important; max-height: none !important;
        }
        immersive-panel[data-tg-alto] { height: 100vh !important; height: 100dvh !important; }
      }
      /* PC con panel inmersivo: el contenedor del chat se estira a los lados (ajusta estos dos valores) */
      @media (hover: hover) and (pointer: fine) and (min-width: 960px) {
        html:not(.tg-movil).tg-panel-seguro.tg-ancho chat-window.immersives-mode { --tg-estirar-izq: 24px; --tg-estirar-der: 28px; overflow: visible !important; }
        html:not(.tg-movil).tg-panel-seguro.tg-ancho chat-window.immersives-mode .chat-container {
          margin-left: calc(-1 * var(--tg-estirar-izq)) !important; margin-right: calc(-1 * var(--tg-estirar-der)) !important;
          width: calc(100% + var(--tg-estirar-izq) + var(--tg-estirar-der)) !important; max-width: none !important;
        }
        /* caja de escribir y citas: alineadas con las burbujas, sin salirse (ajusta estos dos valores) */
        html:not(.tg-movil).tg-panel-seguro.tg-ancho chat-window.immersives-mode { --tg-borde-izq: 24px; --tg-borde-der: 32px; }
        html:not(.tg-movil).tg-panel-seguro.tg-ancho chat-window.immersives-mode input-container {
          box-sizing: border-box !important; width: 100% !important; max-width: 100% !important; min-width: 0 !important;
          margin-left: 0 !important; margin-right: 0 !important;
          padding-left: var(--tg-borde-izq) !important; padding-right: var(--tg-borde-der) !important;
        }
        html:not(.tg-movil).tg-panel-seguro.tg-ancho chat-window.immersives-mode input-container .input-area-container { box-sizing: border-box !important; width: 100% !important; max-width: 100% !important; min-width: 0 !important; margin-left: 0 !important; margin-right: 0 !important; }
        html:not(.tg-movil).tg-panel-seguro.tg-ancho chat-window.immersives-mode .file-preview-container:has(> .submitted-quote-in-query) { box-sizing: border-box !important; max-width: 100% !important; min-width: 0 !important; padding-right: var(--tg-borde-der) !important; }
        html:not(.tg-movil).tg-panel-seguro.tg-ancho chat-window.immersives-mode .submitted-quote-in-query { box-sizing: border-box !important; max-width: 100% !important; min-width: 0 !important; }
        html:not(.tg-movil).tg-panel-seguro.tg-ancho chat-window.immersives-mode .submitted-quote-in-query .submitted-quote-container { max-width: 100% !important; }
        html:not(.tg-movil).tg-panel-seguro.tg-ancho chat-window.immersives-mode .submitted-quote-in-query .submitted-quote-text { white-space: normal !important; overflow-wrap: anywhere !important; }
        /* degradado del borde izquierdo del panel, más corto: --tg-grad-fuera = cuánto invade el chat, --tg-grad-largo = largo del degradado */
        html:not(.tg-movil).tg-panel-seguro.tg-panel-seguro.tg-panel-seguro.tg-ancho { --tg-grad-fuera: 75px; --tg-grad-largo: 90px; }
        html:not(.tg-movil).tg-panel-seguro.tg-panel-seguro.tg-panel-seguro.tg-ancho:not(.tg-blur-baja):not(.tg-blur-media) [data-tg-panel-blur]::before {
          inset: 0 0 0 calc(var(--tg-panel-l, 0px) - var(--tg-grad-fuera)) !important;
          -webkit-mask-image: linear-gradient(to right, transparent 0, #000 var(--tg-grad-largo)) !important;
          mask-image: linear-gradient(to right, transparent 0, #000 var(--tg-grad-largo)) !important;
        }
      }

    @media (hover: hover) and (pointer: fine) and (min-width: 701px) {
  html:not(.tg-movil).tg-panel-seguro immersive-panel:has(.drive-viewer) {
    --tg-panel-fade: 48px;
    width: calc(100% + 32px) !important;
    margin-inline: -16px !important;
    
}

.drive-viewer-toolstrip-rgt-panel{
right: 5px !important;
}
  }
    
    /* sombra de la caja de escribir (la misma de .tgc-nav): solo en el chat y sin ningún documento o panel inmersivo abierto */
    html:not(.tg-panel-seguro) chat-window:not(.immersives-mode):has(user-query) input-container, html:not(.tg-panel-seguro) chat-window:not(.immersives-mode):has(user-query) input-container .input-area-container { overflow: visible !important; }
    html:not(.tg-panel-seguro) chat-window:not(.immersives-mode):has(user-query) input-area-v2 .input-area-fieldset > .text-input-field { box-shadow: 0 5px 30px 12px rgba(0, 0, 0, 0.5) !important; }
    
    /* vista angosta / vertical: el visor de documentos ocupa todo el ancho, sin marcos a los lados (también con zoom) */
    @media (max-width: 700px), (orientation: portrait) and (max-width: 959.98px) {
      html.tg-panel-seguro immersive-panel:has(.drive-viewer) {
        position: fixed !important; inset: 0 !important; width: 100vw !important; max-width: none !important;
        height: 100vh !important; height: 100dvh !important; max-height: none !important; margin: 0 !important; padding: 0 !important; border: 0 !important;
      }
      html.tg-panel-seguro immersive-panel :is(immersive-sources-files-viewer, .outer-container, .drive-viewer, .drive-viewer-carousel, .drive-viewer-carousel-slide, .drive-viewer-paginated, .drive-viewer-paginated-scrollable):not(#_) {
        left: 0 !important; right: 0 !important; width: 100% !important; max-width: none !important;
        margin-left: 0 !important; margin-right: 0 !important; padding-left: 0 !important; padding-right: 0 !important; border-left: 0 !important; border-right: 0 !important; border-radius: 0 !important;
      }
    }
    /* VISOR: el fondo del panel sin tinte; los cambios (también al pasar de archivo en el carrusel) van con fade */
    html.tg-panel-seguro immersive-panel [data-tg-panel-blur]::before, html.tg-panel-seguro immersive-panel[data-tg-panel-blur]::before { transition: backdrop-filter .45s ease, -webkit-backdrop-filter .45s ease, background-color .45s ease !important; }
    html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro immersive-panel:has(.drive-viewer)[data-tg-panel-blur]::before,
    html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro immersive-panel:has(.drive-viewer) [data-tg-panel-blur]::before { -webkit-backdrop-filter: blur(5px) brightness(1) !important; backdrop-filter: blur(5px) brightness(1) !important; background: transparent !important; }
    html.tg-blur-media immersive-panel:has(.drive-viewer)[data-tg-panel-blur]::before, html.tg-blur-media immersive-panel:has(.drive-viewer) [data-tg-panel-blur]::before, html.tg-blur-baja immersive-panel:has(.drive-viewer) [data-tg-panel-blur]::before { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }
    immersive-panel .drive-viewer-carousel-slide > * { animation: tg-visor-fade .45s ease; }
    @keyframes tg-visor-fade { from { opacity: 0; } to { opacity: 1; } }
    /* VISOR LIMPIO: lo que la extensión no usa no se dibuja (solo se oculta: borrarlo rompería el visor de Drive) */
    html.tg-panel-seguro immersive-sources-files-viewer :is(.drive-viewer-banners, .drive-viewer-prev-button, .drive-viewer-next-button, .drive-viewer-attribution-panel, .drive-viewer-licensebar, .drive-viewer-appupsell-container, .drive-viewer-cse-badge-icon, .drive-viewer-toolstrip-trash-warning-panel, .drive-viewer-toolstrip-mid-panel, .drive-viewer-popout-button, .drive-viewer-toolstrip-esignature, .drive-viewer-toolstrip-add-to-drive, .drive-viewer-toolstrip-actions .drive-viewer-custom-button, .drive-viewer-more-button, .goog-modalpopup, .goog-modalpopup-bg) { display: none !important; }
    /* menú nativo «más opciones» con el mismo estilo del menú de la extensión */
    html.tg-panel-seguro .drive-viewer-more-menu { min-width: 190px !important; padding: 6px !important; border: 0 !important; border-radius: 18px !important; background: rgba(20,20,24,0.82) !important; -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); box-shadow: 0 8px 30px rgba(0,0,0,.4) !important; color: #fff !important; z-index: 2147483000 !important; }
    html.tg-panel-seguro .drive-viewer-more-menu .drive-viewer-menuitem { border-radius: 12px !important; background: transparent !important; color: inherit !important; }
    html.tg-panel-seguro .drive-viewer-more-menu .drive-viewer-menuitem-content { padding: 13px 16px !important; color: inherit !important; font: 400 14px/1.3 "Google Sans", Roboto, Arial, sans-serif !important; }
    html.tg-panel-seguro .drive-viewer-more-menu .drive-viewer-menuitem-icon { display: none !important; }
    html.tg-panel-seguro.tg-panel-seguro .drive-viewer-more-menu { position: fixed !important; top: var(--tg-mm-top, 90px) !important; right: var(--tg-mm-right, 8px) !important; left: auto !important; width: max-content !important; max-width: calc(100vw - 16px) !important; }
    html.tg-panel-seguro.tg-panel-seguro .drive-viewer-more-menu :is(.drive-viewer-menuitem, .drive-viewer-menuitem-content) { text-align: left !important; justify-content: flex-start !important; margin: 0 !important; }
    html.tg-panel-seguro.tg-panel-seguro .drive-viewer-more-menu .drive-viewer-menuitem { padding: 0 !important; }
    html.tg-panel-seguro .drive-viewer-more-menu :is(.drive-viewer-menuitem:hover, .drive-viewer-menuitem-active) { background: rgba(128,128,128,0.25) !important; }
    html.tg-panel-seguro .drive-viewer-more-menu .drive-viewer-menu-separator { border-color: rgba(128,128,128,0.25) !important; }
    html.tg-blur-baja.tg-panel-seguro .drive-viewer-more-menu { background: #1a1a1e !important; -webkit-backdrop-filter: none; backdrop-filter: none; }
    html[data-tema="claro"].tg-panel-seguro .drive-viewer-more-menu { background: rgba(255,255,255,0.88) !important; color: #1f1f1f !important; }
    /* MEDIA: sin el velo oscuro propio, para igualar a ALTA */
    html.tg-panel-seguro.tg-panel-seguro.tg-panel-seguro.tg-blur-media immersive-panel::before { background: transparent !important; }
    
    /* visor de documentos: se quita el aviso «Sin vista previa disponible» (con sus botones Descargar / Conectar más apps) */
    .drive-viewer-carousel-slide .drive-viewer-msg-error { visibility: hidden !important; opacity: 0 !important; pointer-events: none !important; }
    .drive-viewer-carousel-slide .drive-viewer-msg-error * { visibility: hidden !important; }
    /* archivo sin vista previa: se quita la diapositiva entera */
    immersive-panel .drive-viewer-carousel-slide:has(> .drive-viewer-msg-error:not([style*="display: none"])):not(:has(> .tg-media)):not([data-tg-txt-propio]):not(#_) { display: none !important; } /* con reproductor de Gemini Vibes no se esconde */
    /* TXT vacío (visor de texto sin contenido): se esconde y deja pasar el toque/arrastre para poder moverse */
    immersive-panel .drive-viewer-carousel-slide.drive-viewer-close-enabled:has(.drive-viewer-text-content:empty) { display: none !important; }
    `;
    (document.head || document.documentElement).appendChild(est);

    function ajustarPanel() {
      const panel = document.querySelector('immersive-panel');
      if (!panel || !vibesOn) {
        document.querySelectorAll('[data-tg-sin-marco], [data-tg-alto]').forEach((e) => {
          e.removeAttribute('data-tg-sin-marco');
          e.removeAttribute('data-tg-alto');
        });
        return;
      }
      // el panel y sus contenedores internos (los que suelen recortar con esquinas redondas)
      panel.style.setProperty('border-radius', '0', 'important');
      panel.querySelectorAll('immersive-sources-files-viewer, learning-immersive-panel, .outer-container, .drive-viewer, .drive-viewer-carousel, .drive-viewer-carousel-slide, .drive-viewer-paginated, .drive-viewer-paginated-scrollable, .drive-viewer-paginated-page')
        .forEach((e) => e.setAttribute('data-tg-sin-marco', ''));
      panel.setAttribute('data-tg-sin-marco', '');
      panel.setAttribute('data-tg-alto', '');
      // los padres del panel: son los que dejan el margen arriba y abajo
      for (let p = panel.parentElement; p && p !== document.body; p = p.parentElement) {
        p.setAttribute('data-tg-sin-marco', '');
        p.setAttribute('data-tg-alto', '');
      }
    }
    setInterval(() => { if (!document.hidden && !pantallaBloqueada) ajustarPanel(); }, 300);
  })();

  // CARRUSEL PROPIO DE ARCHIVOS: sustituye las flechas de Drive. La lista son los archivos del mensaje del chat desde el que se abrió (izquierda = primeros, derecha = últimos).
  (function () {
    const SEL_CHIP = 'user-query .new-file-preview-file';
    const SEL_CAJA = 'user-query-file-carousel, .query-file-carousel';
    const limpio = (x) => String(x || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const nombreChip = (b) => limpio(b.getAttribute('aria-label') || (b.querySelector('.filename-label') || {}).textContent);
    const chipsDe = (caja) => Array.from(caja.querySelectorAll('.new-file-preview-file'));
    let sel = null;       // { caja, idConv, i, nombres }
    let pendiente = null; // { nombre, hasta }: archivo pedido que aún se está abriendo
    let ui = null;

    const css = document.createElement('style');
    css.textContent = `
    immersive-panel .drive-viewer :is(.drive-viewer-prev-button, .drive-viewer-next-button):not(#_):not(#__) { display: none !important; }
    .tg-car-btn { position: fixed; z-index: 990; width: 56px; height: 56px; padding: 0; border: 0; border-radius: 50%; display: none; align-items: center; justify-content: center; cursor: pointer; background: rgba(70, 70, 74, 0.45); -webkit-backdrop-filter: blur(18px) saturate(1.4); backdrop-filter: blur(18px) saturate(1.4); box-shadow: 0 4px 18px rgba(0, 0, 0, 0.3); transition: opacity .25s ease, transform .15s ease, visibility .25s, left .3s cubic-bezier(.2,.8,.2,1), top .3s cubic-bezier(.2,.8,.2,1), width .3s cubic-bezier(.2,.8,.2,1), height .3s cubic-bezier(.2,.8,.2,1); -webkit-tap-highlight-color: transparent; }
    @layer tg-blur { html.tg-blur-media .tg-car-btn.tg-car-btn:not(#_):not(#__) { -webkit-backdrop-filter: blur(18px) saturate(1.4) !important; backdrop-filter: blur(18px) saturate(1.4) !important; } }
    html.tg-blur-baja .tg-car-btn:not(#_) { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; background: rgba(32, 32, 35, 0.95) !important; }
    .tg-car-btn svg { width: 24px; height: 24px; fill: none; stroke: #fff; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; }
    .tg-car-btn:active { transform: scale(.92); }
    .tg-car-btn:disabled svg { opacity: .35; }
    .tg-car-btn:disabled { cursor: default; transform: none; }
    html.tg-doc-controles-ocultos .tg-car-btn, .tg-car-btn.tg-car-oculto { opacity: 0; visibility: hidden; pointer-events: none; }
    `;
    (document.head || document.documentElement).appendChild(css);

    function elegir(chip) {
      const caja = chip.closest(SEL_CAJA) || chip.closest('user-query');
      if (!caja) return false;
      const lista = chipsDe(caja), conv = chip.closest('.conversation-container');
      sel = { caja: caja, idConv: conv ? conv.id : '', i: lista.indexOf(chip), nombres: lista.map(nombreChip) };
      return true;
    }
    // Gemini puede volver a crear los mensajes: se recupera la lista por el id del bloque
    function listaActual() {
      if (!sel) return [];
      if (!sel.caja.isConnected) {
        const conv = sel.idConv && document.getElementById(sel.idConv);
        const caja = conv && conv.querySelector(SEL_CAJA);
        if (caja) sel.caja = caja;
      }
      return sel.caja.isConnected ? chipsDe(sel.caja) : [];
    }
    function visorAbierto() {
      const todos = Array.from(document.querySelectorAll('immersive-panel .drive-viewer')).reverse();
      // si Drive esconde el visor un momento (modo inactivo), se sigue usando el que existe: las flechas no se van solas
      return todos.find((v) => v.getBoundingClientRect().width > 0) || todos[0] || null;
    }
    function nombreVisor(v) {
      const el = Array.from(v.querySelectorAll('.drive-viewer-toolstrip-name')).find((e) => limpio(e.textContent));
      return el ? limpio(el.textContent) : '';
    }
    function sincronizar(v) {
      const n = nombreVisor(v);
      if (pendiente) {
        if (n === pendiente.nombre || performance.now() > pendiente.hasta) pendiente = null;
        else return;
      }
      if (!n) return;
      const lista = listaActual();
      if (lista.length && sel.nombres[sel.i] === n) return;
      const k = lista.length ? sel.nombres.indexOf(n) : -1;
      if (k >= 0) { sel.i = k; return; }
      const chip = Array.from(document.querySelectorAll(SEL_CHIP)).reverse().find((b) => nombreChip(b) === n);
      if (chip) elegir(chip); // si no se encuentra, se queda la lista que ya había (antes se borraba y las flechas desaparecían)
    }
    function pulsar(b) {
      window.__tgAbriendoDocCubo = performance.now();
      ['pointerdown', 'mousedown', 'pointerup', 'mouseup'].forEach((ev) => b.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, view: window })));
      b.click();
    }
    function ir(paso) {
      const lista = listaActual(); if (!lista.length) return;
      const i = sel.i + paso; if (i < 0 || i >= lista.length) return;
      sel.i = i;
      sel.nombres = lista.map(nombreChip);
      const nombre = sel.nombres[i];
      const yo = pendiente = { nombre: nombre, hasta: performance.now() + 6000 };
      pulsar(lista[i]);
      pintar();
      // si Gemini no cambia de documento con el panel abierto, se cierra y se vuelve a pulsar
      setTimeout(() => {
        const v = visorAbierto();
        if (pendiente !== yo || (v && nombreVisor(v) === nombre)) return;
        const x = v && v.querySelector('.drive-viewer-close-button');
        if (x) x.click();
        setTimeout(() => { const l = listaActual(); if (pendiente === yo && l[i]) pulsar(l[i]); }, 450);
      }, 1800);
    }
    function crear() {
      const hacer = (paso, texto, d) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'tg-car-btn'; b.setAttribute('aria-label', texto);
        const ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
        s.setAttribute('viewBox', '0 0 24 24'); p.setAttribute('d', d); s.appendChild(p); b.appendChild(s);
        b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); ir(paso); });
        document.body.appendChild(b);
        return b;
      };
      ui = { ant: hacer(-1, 'Archivo anterior', 'M15 5l-7 7 7 7'), sig: hacer(1, 'Archivo siguiente', 'M9 5l7 7-7 7') };
    }
    function pintar() {
      const v = visorAbierto();
      if (v) sincronizar(v);
      const total = sel ? sel.nombres.length : 0;
      // mientras se cambia de archivo las flechas se mantienen aunque el visor se esté recargando
      const ver = total > 1 && (v || pendiente) && !(typeof pantallaBloqueada !== 'undefined' && pantallaBloqueada);
      if (!ui) { if (!ver) return; crear(); }
      if (!ver) { ui.ant.style.display = ui.sig.style.display = 'none'; return; }
      if (v && v.getBoundingClientRect().width > 0) colocar(v); // visor escondido un momento: se quedan donde estaban
      ui.ant.style.display = ui.sig.style.display = 'flex';
      sincronizarControles(v);
      ui.ant.disabled = sel.i <= 0;
      ui.sig.disabled = sel.i >= total - 1;
    }
    // abajo, a los lados de la barra de zoom: mismo alto, mismo fondo y mismo desenfoque que ella
    function colocar(v) {
      const r = v.getBoundingClientRect();
      // hay dos barras posibles: .drive-viewer-toolchest (PC) y .drive-viewer-toolchest.drive-viewer-mobile-chrome-transition (app móvil/Flutter);
      // se usa la que esté visible, no la primera que aparezca
      const visible = (sel) => Array.from(v.querySelectorAll('.drive-viewer-toolchest ' + sel)).find((e) => { const q = e.getBoundingClientRect(); return q.width > 10 && q.height > 10; }) || null;
      const pg = visible('.drive-viewer-page-count-v3'), p = pg && pg.getBoundingClientRect();
      const zc = visible('.drive-viewer-zoom-controls-v3') || pg; // solo con contador: se mide el contador
      let b = zc && zc.getBoundingClientRect();
      if (b && zc !== pg && b.width > 40 && p && p.width > 10) { // PDF: la barra incluye el contador de páginas; se mide completa
        let l = Math.min(b.left, p.left), d = Math.max(b.right, p.right);
        const caja = zc.parentElement.getBoundingClientRect(); // la barra que envuelve ambos, si está ajustada a ellos
        if (caja.left <= l && caja.right >= d && caja.width <= d - l + 64) { l = caja.left; d = caja.right; }
        else if (p.left < b.left) l -= 0; // el borde de la barra sobresale ~8px del contador: así el hueco queda igual a los dos lados
        b = { left: l, right: d, top: b.top, width: d - l, height: b.height };
      }
      let tam = 56, izq, der, y;
      if (b && b.width > 40 && b.height > 24) {
        tam = Math.round(Math.min(64, Math.max(44, b.height)));
        const hueco = Math.max(6, Math.min(12, (r.width - b.width - tam * 2) / 4));
        izq = b.left - hueco - tam; der = b.right + hueco; y = b.top + (b.height - tam) / 2;
        if (izq < r.left + 4 || der + tam > r.right - 4) { // no caben a los lados: quedan justo encima de los extremos de la barra
          izq = b.left; der = b.right - tam; y = b.top - tam - 8;
        }
        const fondo = [zc, zc.parentElement].map((e) => getComputedStyle(e)).find((c) => !/^(transparent|rgba\(.*, 0\))$/.test(c.backgroundColor));
        // mismo fondo, desenfoque, sombra y borde que la barra de zoom (se copia tal cual lo que tiene calculado)
        [ui.ant, ui.sig].forEach((x) => {
          const put = (k, val) => { if (val && val !== 'none') x.style.setProperty(k, val, 'important'); else x.style.removeProperty(k); };
          put('background-color', fondo ? fondo.backgroundColor : '');
          const bf = fondo ? (fondo.backdropFilter || fondo.webkitBackdropFilter) : '';
          put('backdrop-filter', bf); put('-webkit-backdrop-filter', bf);
          put('box-shadow', fondo ? fondo.boxShadow : '');
          put('border', fondo && parseFloat(fondo.borderTopWidth) > 0 ? fondo.borderTopWidth + ' ' + fondo.borderTopStyle + ' ' + fondo.borderTopColor : '');
        });
      } else { // sin barra de zoom (archivo sin vista previa): centradas abajo
        const c = r.left + r.width / 2; izq = c - tam - 8; der = c + 8; y = r.bottom - tam - 28;
      }
      izq = Math.max(r.left + 4, izq); der = Math.min(r.right - tam - 4, der);
      // recién aparecidas: se colocan sin animación (la transición es solo para cuando cambia la pantalla o la barra)
      const nuevo = ui.ant.style.display !== 'flex';
      if (nuevo) [ui.ant, ui.sig].forEach((x) => { x.style.transition = 'none'; });
      [[ui.ant, izq], [ui.sig, der]].forEach((p) => { p[0].style.left = Math.round(p[1]) + 'px'; p[0].style.top = Math.round(y) + 'px'; p[0].style.width = p[0].style.height = tam + 'px'; });
      if (nuevo) { void ui.ant.offsetWidth; [ui.ant, ui.sig].forEach((x) => { x.style.transition = ''; }); }
    }
    // las flechas aparecen y desaparecen junto con las herramientas del documento (zoom o barra de arriba)
    function sincronizarControles(v) {
      if (!ui || !v) return;
      const h = v.querySelector('.drive-viewer-toolchest') || v.querySelector('.drive-viewer-toolstrip');
      void h; // ya no se copia el fundido automático de Drive: solo las esconde el toque del usuario (html.tg-doc-controles-ocultos, por CSS)
      const oculto = false;
      ui.ant.classList.toggle('tg-car-oculto', oculto);
      ui.sig.classList.toggle('tg-car-oculto', oculto);
    }
    // tras un toque se revisa varias veces mientras dura el fundido de las herramientas
    document.addEventListener('click', () => { [30, 120, 300, 450].forEach((ms) => setTimeout(() => { const v = visorAbierto(); if (v) sincronizarControles(v); }, ms)); }, true);
    // SIN DESLIZAMIENTO LATERAL: se corta antes de que llegue a Drive (su gesto de pasar de archivo). Lo vertical, los toques y el pellizco siguen igual,
    // y el desplazamiento nativo de una hoja ampliada no depende de estos eventos.
    let des = null;
    const enCarrusel = (e) => e.target instanceof Element && !!e.target.closest('immersive-panel .drive-viewer') && !e.target.closest('.drive-viewer-toolstrip, .drive-viewer-toolchest, .drive-viewer-ui-text-searchbar, input');
    function lateral(x, y) { // 'h' lateral, 'v' vertical; mientras no se sabe, se trata como lateral
      if (!des.eje) {
        const dx = Math.abs(x - des.x), dy = Math.abs(y - des.y);
        if (Math.max(dx, dy) >= 6) des.eje = dy > dx ? 'v' : 'h';
      }
      return des.eje !== 'v';
    }
    window.addEventListener('touchstart', (e) => {
      des = e.touches.length === 1 && enCarrusel(e) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, eje: '' } : null;
    }, { capture: true, passive: true });
    window.addEventListener('touchmove', (e) => {
      if (!des || e.touches.length !== 1) return;
      if (lateral(e.touches[0].clientX, e.touches[0].clientY)) e.stopImmediatePropagation();
    }, { capture: true, passive: true });
    const fin = (e) => { if (des && des.eje === 'h') e.stopImmediatePropagation(); if (!e.touches.length) setTimeout(() => { des = null; }, 0); };
    window.addEventListener('touchend', fin, { capture: true, passive: true });
    window.addEventListener('touchcancel', fin, { capture: true, passive: true });
    window.addEventListener('pointermove', (e) => {
      if (des && e.pointerType === 'touch' && lateral(e.clientX, e.clientY)) e.stopImmediatePropagation();
    }, true);
    // el archivo que se toca en el chat fija la lista y la posición
    document.addEventListener('click', (e) => {
      const chip = e.target instanceof Element && e.target.closest(SEL_CHIP);
      if (chip && e.isTrusted) { pendiente = null; if (elegir(chip)) pendiente = { nombre: sel.nombres[sel.i], hasta: performance.now() + 6000 }; }
    }, true);
    // flechas del teclado: se usa este carrusel en lugar del de Drive
    window.addEventListener('keydown', (e) => {
      if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target;
      if (t instanceof Element && t.closest('input, textarea:not([readonly]), [contenteditable="true"]')) return;
      if (!visorAbierto() || !sel || sel.nombres.length < 2) return;
      e.preventDefault(); e.stopImmediatePropagation();
      ir(e.key === 'ArrowLeft' ? -1 : 1);
    }, true);
    setInterval(() => { if (!document.hidden) pintar(); }, 250);
  })();
  // ============================================================================================
  // VISOR PROPIO DE TXT (carga inmediata)
  // - Al subir un .txt a Gemini (selector, arrastrar o pegar) se lee AL MOMENTO y se guarda el texto en IndexedDB ('tg-txt') y en memoria.
  // - Al abrirlo en el immersive panel, si el texto está guardado, se monta un visor propio con la MISMA estructura y clases que el de Drive
  //   (itemview > text-container > text-scrollable > text > text-area > text-panel > text-content > pre.drive-viewer-text-page),
  //   así siguen funcionando el zoom, el estilo de hoja y las letras de canciones. El div de Drive queda oculto.
  // - Si el txt no está guardado, no se toca nada: carga el de Drive como siempre.
  // - Sin innerHTML (Trusted Types): todo con createElement / textContent.
  // ============================================================================================
  (function tgTxtPropio() {
    const ES_TXT = /\.txt$/i;
    const MEM = new Map(); // nombre -> texto (lectura instantánea)
    let listo = false;

    // ---- almacén ----
    let dbP = null;
    function db() {
      if (!dbP) dbP = new Promise((ok, mal) => {
        const r = indexedDB.open('tg-txt', 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('archivos'); };
        r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error);
      });
      return dbP;
    }
    async function precargar() { // todo el texto guardado pasa a memoria al iniciar: abrir un txt no espera a IndexedDB
      try {
        const d = await db();
        await new Promise((ok) => {
          const r = d.transaction('archivos').objectStore('archivos').openCursor();
          r.onsuccess = () => { const c = r.result; if (!c) return ok(); if (c.value && typeof c.value.texto === 'string' && !MEM.has(String(c.key))) MEM.set(String(c.key), c.value.texto); c.continue(); };
          r.onerror = () => ok();
        });
      } catch (e) { /* sin almacén */ }
      listo = true; revisar();
    }
    async function leerTexto(f) {
      const buf = await f.arrayBuffer();
      let t;
      try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { t = new TextDecoder('windows-1252').decode(buf); }
      return t.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
    }
    async function guardarTxt(f) {
      try {
        const texto = await leerTexto(f);
        MEM.set(f.name, texto); // disponible ya, antes de que termine IndexedDB
        revisar();
        try { const d = await db(); d.transaction('archivos', 'readwrite').objectStore('archivos').put({ texto: texto, fecha: Date.now() }, f.name); }
        catch (e) { console.warn('[Gemini Vibes] no se pudo guardar el txt', f.name, e); }
      } catch (e) { console.warn('[Gemini Vibes] no se pudo leer el txt', f && f.name, e); }
    }
    const revisarArchivos = (lista) => { Array.from(lista || []).forEach((f) => { if (f && f.name && (ES_TXT.test(f.name) || f.type === 'text/plain')) guardarTxt(f); }); };
    document.addEventListener('change', (e) => { const t = e.target; if (t && t.tagName === 'INPUT' && t.type === 'file') revisarArchivos(t.files); }, true);
    window.addEventListener('drop', (e) => { if (e.dataTransfer) revisarArchivos(e.dataTransfer.files); }, true);
    window.addEventListener('paste', (e) => { if (e.clipboardData) revisarArchivos(e.clipboardData.files); }, true);

    function textoDe(nombre) {
      if (MEM.has(nombre)) return MEM.get(nombre);
      const n = nombre.trim().toLowerCase();
      for (const [k, v] of MEM) if (k.trim().toLowerCase() === n) return v;
      // Gemini puede renombrar al subir («_2», « (2)»): se compara sin extensión ni ese sufijo (gana el más reciente)
      const base = (x) => x.trim().toLowerCase().replace(/\.txt$/, '').replace(/(\s*\(\d+\)|_\d+)+$/, '');
      const b = base(nombre); let hallado = null;
      for (const [k, v] of MEM) if (base(k) === b) hallado = v;
      return hallado;
    }

    // ---- estilos: el div de Drive queda oculto cuando el visor propio está montado ----
    const css = document.createElement('style');
    css.textContent = 'html immersive-panel .drive-viewer .drive-viewer-carousel-slide[data-tg-txt-propio] > :is(.drive-viewer-itemview:not(.tg-txt-propio), .drive-viewer-msg-error, .drive-viewer-msg-loading, .drive-viewer-appupsell-container) { display: none !important; } html immersive-panel .drive-viewer:has(.drive-viewer-carousel-slide[data-tg-txt-propio]) > .drive-viewer-default { display: none !important; }';
    (document.head || document.documentElement).appendChild(css);

    // ---- visor ----
    const mk = (tag, cls, estilo) => { const e = document.createElement(tag); if (cls) e.className = cls; if (estilo) e.style.cssText = estilo; return e; };
    let montado = null; // { nombre, slide, vista }
    function desmontar() {
      if (!montado) return;
      try { montado.vista.remove(); montado.slide.removeAttribute('data-tg-txt-propio'); } catch (e) { /* ya no está */ }
      montado = null;
    }
    // Drive, si no logra cargar el archivo desde la nube, deja su capa/carrusel oculto (opacity 0 / visibility hidden / hoja sin medir).
    // Durante ~3 s se obliga a que las capas que envuelven al visor propio se vean y se vuelve a medir la hoja.
    function forzarVisible(m, hoja, panel) {
      let n = 0;
      const paso = () => {
        if (montado !== m || !m.vista.isConnected) return;
        try {
          const tope = m.slide.closest('immersive-panel') || document.body;
          for (let p = m.vista; p && p !== tope; p = p.parentElement) {
            const cs = getComputedStyle(p);
            if (cs.visibility === 'hidden') p.style.setProperty('visibility', 'visible', 'important');
            if (parseFloat(cs.opacity) < 0.99) p.style.setProperty('opacity', '1', 'important');
          }
          const w = panel.clientWidth;
          if (w) {
            const ang = window.matchMedia('(max-width: 700px), (orientation: portrait) and (max-width: 959.98px)').matches;
            const px = Math.round(w * (ang ? 0.95 : 0.8)) + 'px';
            if (hoja.style.getPropertyValue('--tg-txt-px') !== px) hoja.style.setProperty('--tg-txt-px', px);
          }
          const v = m.slide.closest('.drive-viewer'); if (v && !v.hasAttribute('data-tg-txt')) v.setAttribute('data-tg-txt', '');
        } catch (e) { /* nada */ }
        if (++n < 30) setTimeout(paso, 100);
      };
      requestAnimationFrame(paso);
    }
    function montar(slide, nombre, texto) {
      const vista = mk('div', 'drive-viewer-itemview tg-txt-propio', 'justify-content:center;align-items:center;width:100%;height:100%;position:relative;top:0;left:0;display:flex;');
      const cont = mk('div', 'drive-viewer-text-container', 'position:relative;top:0;left:0;width:100%;height:100%;display:flex;justify-content:center;');
      const scroll = mk('div', 'drive-viewer-text-scrollable drive-viewer-scrollable', 'position:relative;top:64px;left:0;width:100%;height:100%;display:flex;justify-content:center;');
      const txt = mk('div', 'drive-viewer-text');
      const area = mk('div', 'drive-viewer-text-area drive-viewer-close-enabled', 'height:auto;');
      const panel = mk('div', 'drive-viewer-text-panel drive-viewer-layout-transition', 'position:relative;top:0;left:0;width:100%;margin:0 auto;padding-bottom:64px;');
      panel.setAttribute('data-tg-txt-caja', '');
      const hoja = mk('div', 'drive-viewer-text-content', 'max-width:100%;box-sizing:border-box;margin:0 auto;width:1203px;height:auto;text-align:left;');
      hoja.setAttribute('role', 'document'); hoja.setAttribute('aria-label', 'Mostrando ' + nombre); hoja.setAttribute('tabindex', '0'); hoja.setAttribute('dir', 'ltr');
      hoja.setAttribute('data-tg-panel-fondo', '');
      const pre = mk('pre', 'drive-viewer-text-page');
      pre.textContent = texto;
      hoja.appendChild(pre); panel.appendChild(hoja); area.appendChild(panel); txt.appendChild(area); scroll.appendChild(txt); cont.appendChild(scroll); vista.appendChild(cont);
      slide.setAttribute('data-tg-txt-propio', '');
      slide.appendChild(vista);
      montado = { nombre: nombre, slide: slide, vista: vista };
      forzarVisible(montado, hoja, panel);
      // tamaño de hoja y zoom ya aplicados (el visor de zoom los reajusta cada 300 ms con la misma fórmula)
      const v = slide.closest('.drive-viewer'); if (v && !v.hasAttribute('data-tg-txt')) v.setAttribute('data-tg-txt', '');
      const ang = window.matchMedia('(max-width: 700px), (orientation: portrait) and (max-width: 959.98px)').matches;
      let z = 1; try { const g = parseFloat(localStorage.getItem('tg-txt-zoom')); if (g) z = Math.min(3, Math.max(0.5, g)); } catch (e) { /* sin almacenamiento */ }
      const w = panel.clientWidth; if (w) hoja.style.setProperty('--tg-txt-px', Math.round(w * (ang ? 0.95 : 0.8)) + 'px');
      hoja.style.setProperty('--tg-txt-z', String(z));
    }
    function infoActiva() {
      const act = document.querySelector('immersive-panel .drive-viewer #drive-active-item-info');
      if (act && act.parentElement && act.parentElement.matches('.drive-viewer-carousel-slide')) {
        try { const i = JSON.parse(act.textContent || ''); if (i && i.title) return { slide: act.parentElement, nombre: String(i.title), mime: i.mimeType || '' }; } catch (e) { /* sigue al plan B */ }
      }
      // plan B (Drive no cargó el archivo y solo dibuja la tarjeta «TXT»): el nombre sale del título del visor y la capa es la visible del carrusel
      const v = document.querySelector('immersive-panel .drive-viewer'); if (!v) return null;
      let nombre = '';
      for (const e of v.parentElement ? v.parentElement.querySelectorAll('*') : []) {
        if (e.children.length) continue;
        const t = (e.textContent || '').trim();
        if (t.length > 4 && t.length < 200 && ES_TXT.test(t) && !e.closest('.tg-txt-propio, .drive-viewer-text-content')) { nombre = t; break; }
      }
      if (!nombre) return null;
      const slides = Array.from(v.querySelectorAll('.drive-viewer-carousel-slide'));
      if (!slides.length) return null;
      let slide = slides[0], mejor = -1;
      for (const sl of slides) { const r = sl.getBoundingClientRect(); const vis = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)); if (vis > mejor) { mejor = vis; slide = sl; } }
      return { slide: slide, nombre: nombre, mime: 'text/plain' };
    }
    function revisar() {
      if (!listo && !MEM.size) return;
      const a = infoActiva();
      if (!a || !(ES_TXT.test(a.nombre) || a.mime === 'text/plain')) { desmontar(); return; }
      const texto = textoDe(a.nombre);
      if (texto == null) { desmontar(); return; } // no está guardado: carga el de Drive
      if (montado && montado.slide === a.slide && montado.nombre === a.nombre && montado.vista.isConnected) return;
      desmontar();
      montar(a.slide, a.nombre, texto);
    }
    // inmediato: en cuanto Gemini toca el DOM (abre el panel / cambia de archivo) se revisa en el siguiente frame
    let prog = false;
    new MutationObserver(() => { if (prog) return; prog = true; requestAnimationFrame(() => { prog = false; try { revisar(); } catch (e) { console.warn('[Gemini Vibes] visor txt', e); } }); }).observe(document.documentElement, { childList: true, subtree: true });
    setInterval(() => { if (!document.hidden) { try { revisar(); } catch (e) { /* nada */ } } }, 400);
    precargar();
  })();

  // ============================================================================================
  // BUSCAR EN EL TXT: píldora con un campo de texto; cada palabra escrita se busca en el documento (sin mayúsculas ni tildes) y las coincidencias
  // se resaltan en anaranjado con la API CSS Custom Highlight (no toca el DOM: no estorba a las cápsulas de canciones). La actual se ve más fuerte.
  // ============================================================================================
  (function tgBuscarTxt() {
    const NOMBRE = 'tg-buscar', NOMBRE_ACT = 'tg-buscar-act';
    const soporta = !!(window.CSS && CSS.highlights && window.Highlight);
    const css = document.createElement('style');
    css.textContent = `
    ::highlight(${NOMBRE}) { background-color: rgba(255, 152, 0, 0.55); color: inherit; }
    ::highlight(${NOMBRE_ACT}) { background-color: #ff6d00; color: #fff; }
    .tg-bus { position: fixed; left: var(--tg-bus-l, 50%); bottom: calc(var(--tg-bus-b, 24px) + env(safe-area-inset-bottom, 0px)); z-index: 2147482500; transform: translateX(-50%); width: var(--tg-bus-w, min(460px, calc(100vw - 24px))); box-sizing: border-box;
      display: flex; align-items: center; gap: 6px; padding: 5px 7px 5px 18px; border-radius: 9999px; color: #fff; font: 400 15px/1.2 "Google Sans", Roboto, Arial, sans-serif; transition: bottom .25s ease, left .25s ease, width .25s ease, opacity .2s ease, transform .2s ease;
      background: var(--tg-panel-gris, #1e1f22); box-shadow: 0 8px 22px rgba(0, 0, 0, 0.32), 0 2px 8px rgba(0, 0, 0, 0.18); animation: tg-bus-in .3s cubic-bezier(.22,1,.36,1); }
    html:not(.tg-blur-baja) .tg-bus { background: rgba(20, 20, 24, 0.38); -webkit-backdrop-filter: blur(5px); backdrop-filter: blur(5px); }
    html[data-tema="claro"] .tg-bus { color: #1f1f1f; background: rgba(255, 255, 255, 0.82); }
    html[data-tema="claro"] .tg-bus input::placeholder { color: rgba(0,0,0,.5); }
    html[data-tema="claro"] .tg-bus button { color: #1f1f1f; background: rgba(0,0,0,.08); }
    html.tg-buscando immersive-panel .drive-viewer .drive-viewer-zoom-controls-v3 { opacity: 0 !important; visibility: hidden !important; pointer-events: none !important; }
    .tg-bus.tg-bus-fuera { opacity: 0; transform: translate(-50%, 12px); }
    @keyframes tg-bus-in { from { opacity: 0; transform: translate(-50%, 16px) scale(.96); } }
    .tg-bus input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; color: inherit; font: inherit; padding: 8px 0; }
    .tg-bus input::placeholder { color: rgba(255,255,255,.55); }
    .tg-bus-n { flex: none; font-size: 12.5px; opacity: .7; min-width: 44px; text-align: right; }
    .tg-bus button { flex: none; width: 34px; height: 34px; border: 0; border-radius: 50%; display: grid; place-items: center; padding: 0; cursor: pointer; color: #fff; background: rgba(255,255,255,.12); }
    .tg-bus button:active { transform: scale(.92); }
    .tg-bus button svg { width: 18px; height: 18px; fill: currentColor; pointer-events: none; }
    `;
    (document.head || document.documentElement).appendChild(css);
    const NS = 'http://www.w3.org/2000/svg';
    const ico = (d) => { const sv = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); sv.setAttribute('viewBox', '0 0 24 24'); p.setAttribute('d', d); sv.appendChild(p); return sv; };
    const D_ARR = 'M7.41 15.41 12 10.83l4.59 4.58L18 14l-6-6-6 6z', D_ABA = 'M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z', D_X = 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z';
    const car = (c) => { const r = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return r ? r[0] : c; };
    let barra = null, pre = null, rangos = [], actual = -1;

    function textoPre(el) { // nodos de texto con su posición en el texto completo + el texto normalizado (mismo largo, letra por letra)
      const nodos = []; let pos = 0, norm = '';
      const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        // el texto de la corrección visual de las cápsulas (palabra con tamaño 0) cuenta igual: es texto real del documento
        nodos.push({ n: n, i: pos, f: pos + n.data.length });
        for (let k = 0; k < n.data.length; k++) norm += car(n.data[k]);
        pos += n.data.length;
      }
      return { nodos: nodos, norm: norm };
    }
    function punto(nodos, p, fin) { for (const x of nodos) if (fin ? (p > x.i && p <= x.f) : (p >= x.i && p < x.f)) return [x.n, p - x.i]; return null; }
    function limpiarResalte() { if (!soporta) return; CSS.highlights.delete(NOMBRE); CSS.highlights.delete(NOMBRE_ACT); rangos = []; actual = -1; }
    function preVisible() {
      for (const p of document.querySelectorAll('immersive-panel pre.drive-viewer-text-page')) { const r = p.getBoundingClientRect(); if (r.width > 0 && r.height > 0) return p; }
      return null;
    }
    function contador() { const n = barra && barra.querySelector('.tg-bus-n'); if (n) n.textContent = rangos.length ? (actual + 1) + '/' + rangos.length : (barra.querySelector('input').value.trim() ? '0' : ''); }
    function marcarActual(irA) {
      if (!soporta) return;
      CSS.highlights.delete(NOMBRE_ACT);
      if (actual >= 0 && rangos[actual]) {
        CSS.highlights.set(NOMBRE_ACT, new Highlight(rangos[actual]));
        if (irA) { const r = rangos[actual].getBoundingClientRect(); const cont = rangos[actual].startContainer.parentElement; if (cont) cont.scrollIntoView({ block: 'center', behavior: 'smooth' }); void r; }
      }
      contador();
    }
    function buscar(q) {
      limpiarResalte();
      if (!soporta || !pre || !pre.isConnected) { contador(); return; }
      const palabras = Array.from(new Set(q.split(/\s+/).map((x) => Array.from(x).map(car).join('').replace(/[^\p{L}\p{N}]+/gu, '')).filter(Boolean)));
      if (!palabras.length) { contador(); return; }
      const { nodos, norm } = textoPre(pre);
      const hallados = [];
      for (const w of palabras) { let i = norm.indexOf(w); while (i >= 0) { hallados.push([i, i + w.length]); i = norm.indexOf(w, i + 1); } }
      hallados.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
      let fin = -1;
      for (const [a, b] of hallados) {
        if (a < fin) continue; // solapa con una anterior (misma zona): se queda la primera
        const p1 = punto(nodos, a, false), p2 = punto(nodos, b, true); if (!p1 || !p2) continue;
        const r = document.createRange(); r.setStart(p1[0], p1[1]); r.setEnd(p2[0], p2[1]); rangos.push(r); fin = b;
      }
      if (rangos.length) { CSS.highlights.set(NOMBRE, new Highlight(...rangos)); actual = 0; marcarActual(true); } else contador();
    }
    function ir(d) { if (!rangos.length) return; actual = (actual + d + rangos.length) % rangos.length; marcarActual(true); }
    // centrada en el visor (donde van los botones de zoom, que se ocultan) y a la misma altura que ellos
    function colocar() {
      if (!barra) return;
      const v = document.querySelector('immersive-panel .drive-viewer'); if (!v) return;
      const r = v.getBoundingClientRect(); if (r.width < 40) return;
      const zc = v.querySelector('.drive-viewer-toolchest'), zr = zc ? zc.getBoundingClientRect() : null;
      const b = zr && zr.height > 0 && zr.bottom <= window.innerHeight + 2 ? window.innerHeight - zr.bottom : 20;
      barra.style.setProperty('--tg-bus-l', Math.round(r.left + r.width / 2) + 'px');
      barra.style.setProperty('--tg-bus-w', Math.round(Math.max(220, Math.min(460, r.width - 24))) + 'px');
      barra.style.setProperty('--tg-bus-b', Math.round(Math.max(8, b)) + 'px');
    }
    let relojColocar = 0;
    function cerrar() {
      limpiarResalte();
      document.documentElement.classList.remove('tg-buscando'); clearInterval(relojColocar);
      if (!barra) return;
      const b = barra; barra = null; pre = null;
      b.classList.add('tg-bus-fuera'); setTimeout(() => b.remove(), 220);
    }
    function abrir() {
      pre = preVisible();
      if (!pre) return;
      if (barra) { barra.querySelector('input').focus(); return; }
      const b = document.createElement('div'); b.className = 'tg-bus'; b.setAttribute('role', 'search');
      const inp = document.createElement('input'); inp.type = 'text'; inp.placeholder = 'Buscar en el documento'; inp.setAttribute('aria-label', 'Buscar en el documento'); inp.autocomplete = 'off'; inp.spellcheck = false;
      const n = document.createElement('span'); n.className = 'tg-bus-n';
      const mk = (d, et, fn) => { const bt = document.createElement('button'); bt.type = 'button'; bt.setAttribute('aria-label', et); bt.appendChild(ico(d)); bt.addEventListener('click', (e) => { e.stopPropagation(); fn(); }); return bt; };
      b.appendChild(inp); b.appendChild(n); b.appendChild(mk(D_ARR, 'Anterior', () => ir(-1))); b.appendChild(mk(D_ABA, 'Siguiente', () => ir(1))); b.appendChild(mk(D_X, 'Cerrar', cerrar));
      let t = 0;
      inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => buscar(inp.value), 120); });
      inp.addEventListener('keydown', (e) => {
        e.stopPropagation();
        if (e.key === 'Enter') { e.preventDefault(); if (t) { clearTimeout(t); t = 0; buscar(inp.value); } else ir(e.shiftKey ? -1 : 1); }
        else if (e.key === 'Escape') { e.preventDefault(); cerrar(); }
      });
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      document.body.appendChild(b); barra = b;
      document.documentElement.classList.add('tg-buscando');
      colocar(); relojColocar = setInterval(colocar, 250);
      setTimeout(() => inp.focus(), 60);
    }
    window.tgBuscarTxt = abrir;
    setInterval(() => { if (barra && (!pre || !pre.isConnected || !preVisible())) cerrar(); }, 500); // se cierra sola si se cierra el documento
  })();

  // ============================================================================================
  // GIF ANIMADOS EN EL CHAT
  // Gemini reemplaza la vista previa de lo que subes por una imagen procesada (sin animación). Aquí los .gif se capturan ANTES (change / drop / paste en fase de captura),
  // se guarda una URL local del archivo original (URL.createObjectURL) y las <img> de miniatura que aparezcan en la caja de escribir o en tu mensaje se repintan con ella.
  // Enlace archivo ↔ imagen: 1) si el nombre del archivo aparece en el alt/aria-label/título de la imagen o de su tarjeta; 2) si no, por orden de llegada
  // (la 1.ª imagen nueva de la caja = el 1.er GIF pendiente; al enviar, las imágenes nuevas del mensaje van consumiendo los GIF en orden).
  // ============================================================================================
  (function tgGifAnimados() {
    if (window.__tgGifAnim) return; window.__tgGifAnim = true;
    const MAX = 40; // GIF recordados (el más viejo se libera)
    const cola = []; // { url, nombre, usado: bool (ya enlazado a un mensaje) }
    const hechas = new WeakMap(); // <img> -> entrada
    const esGif = (f) => !!f && (f.type === 'image/gif' || /\.gif$/i.test(f.name || ''));
    function recordar(lista) {
      for (const f of Array.from(lista || [])) {
        if (!esGif(f)) continue;
        if (cola.some((c) => c.nombre === f.name && c.tam === f.size && !c.usado)) continue; // el mismo archivo no se duplica
        cola.push({ url: URL.createObjectURL(f), nombre: f.name || '', tam: f.size, usado: false });
        while (cola.length > MAX) { const v = cola.shift(); try { URL.revokeObjectURL(v.url); } catch (e) { /* nada */ } }
      }
      if (cola.length) programar();
    }
    // captura temprana (antes de que la página procese o reemplace la vista previa)
    document.addEventListener('change', (e) => { const t = e.target; if (t instanceof HTMLInputElement && t.type === 'file' && !t.hasAttribute('data-tg')) recordar(t.files); }, { capture: true });
    document.addEventListener('drop', (e) => { if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) recordar(e.dataTransfer.files); }, { capture: true });
    document.addEventListener('paste', (e) => {
      const cd = e.clipboardData; if (!cd) return;
      const fs = Array.from(cd.files || []);
      if (!fs.length) for (const it of Array.from(cd.items || [])) if (it.kind === 'file') { const f = it.getAsFile(); if (f) fs.push(f); }
      if (fs.length) recordar(fs);
    }, { capture: true });

    const SEL_MSG = 'user-query, .user-query-container, .user-query-bubble-container, user-query-content, user-query-file-carousel';
    const SEL_IMG = 'user-query img, .user-query-container img, .user-query-bubble-container img, user-query-file-carousel img, uploader-file-preview img, .file-preview-container img, input-area-v2 img, .input-area-container img';
    const textoDe = (img) => {
      const c = img.closest('[aria-label], [title], [alt]');
      return ((img.alt || '') + ' ' + (img.getAttribute('aria-label') || '') + ' ' + (img.title || '') + ' ' + (c ? (c.getAttribute('aria-label') || '') + ' ' + (c.getAttribute('title') || '') : '')).toLowerCase();
    };
    function aplicar(img, ent) {
      if (img.src !== ent.url) { img.removeAttribute('srcset'); img.src = ent.url; }
      img.style.objectFit = img.style.objectFit || 'cover';
      hechas.set(img, ent);
    }
    function revisar() {
      pendiente = false;
      const imgs = Array.from(document.querySelectorAll(SEL_IMG)).filter((i) => !i.closest('#tg-cubo, .tg-gc, .tg-mini, .tg-rp'));
      // 1) las ya enlazadas: si la página les cambió el src, se vuelve a poner el GIF
      for (const i of imgs) { const e = hechas.get(i); if (e && i.src !== e.url) aplicar(i, e); }
      if (!cola.some((c) => !c.usado)) return;
      const nuevas = imgs.filter((i) => !hechas.has(i) && (i.complete ? i.naturalWidth > 24 || !i.naturalWidth : true) && i.getBoundingClientRect().width > 24);
      let turnoCaja = 0;
      for (const i of nuevas) {
        const enMsg = !!i.closest(SEL_MSG);
        const t = textoDe(i);
        let ent = cola.find((c) => c.nombre && t.indexOf(c.nombre.toLowerCase()) >= 0);
        if (!ent) {
          const libres = cola.filter((c) => !c.usado);
          ent = enMsg ? libres[0] : libres[turnoCaja++]; // caja de escribir: no consume (sigue pendiente hasta enviar); mensaje: consume por orden
        }
        if (!ent) continue;
        aplicar(i, ent);
        if (enMsg) ent.usado = true;
      }
    }
    let pendiente = false;
    function programar() { if (pendiente) return; pendiente = true; requestAnimationFrame(revisar); }
    // las miniaturas se pintan después y de forma asíncrona: se observa el DOM (un solo observador, con rAF para no pesar) y los cambios de src
    new MutationObserver(() => { if (cola.length) programar(); }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
    window.addEventListener('pagehide', () => { for (const c of cola) try { URL.revokeObjectURL(c.url); } catch (e) { /* nada */ } });
  })();
// ============================================================================================
// GVS MEDIA CONVERTER — Gemini Vibes
// Convierte GIF animados y audios cortos en «stickers» propios (.gvs) y los adapta a lo que
// Gemini realmente admite. Módulo independiente: no toca el resto de content.js salvo un
// enganche de una línea (ver NOTA DE INTEGRACIÓN al final de este archivo).
//
// FORMATO .GVS (contenedor propio, no es un formato de video real):
//   "GVS1" (4 bytes) + uint32 BE (tamaño del manifest) + manifest JSON (UTF-8)
//   + uint32 BE (tamaño del video, 0 si no hay) + bytes del video (WebM)
//   + uint32 BE (tamaño del audio, 0 si no hay) + bytes del audio
// El manifest trae: version, tipo ('gif' | 'audio'), ancho, alto, fps, duracionMs, fotogramas,
// nombreOriginal, videoMime, audioMime, transparencia.
//
// LÍMITES HONESTOS (para que no se asuma más de lo que hay):
// - La codificación a video usa <canvas>.captureStream() + MediaRecorder (no WebCodecs+muxer:
//   escribir un .mp4/.webm fotograma a fotograma sin un empaquetador es un proyecto en sí mismo).
//   Esto SÍ es 100% nativo del navegador y no añade dependencias.
// - La transparencia del GIF no se puede llevar a WebM con fondo transparente de forma fiable
//   con esta vía (MediaRecorder no admite canales alfa). Se compone sobre un fondo (blanco por
//   defecto, configurable) y el manifest deja constancia con `transparencia: true/false`.
// - El «GVS Compatibility Adapter» solo puede ofrecerle a Gemini lo que su <input type="file">
//   diga que admite (atributo `accept`). Si en algún momento Gemini deja de admitir video,
//   el adaptador cae a entregar el primer fotograma como imagen (ver `prepararEntrega`).
// - Interceptar el archivo ANTES de que Gemini lo reciba solo está resuelto para el selector de
//   archivos (<input type="file"> normal). Arrastrar y pegar usan el mismo núcleo
//   (`convertirYEntregar`) pero, como la conversión es asíncrona y no se puede frenar el `drop`/
//   `paste` de Gemini a mitad de camino sin romper su propia subida, por ahora en esos dos casos
//   el GIF se sube tal cual a Gemini (o se pierde su animación si Gemini lo recomprime) y,
//   en paralelo, igual queda guardado como sticker .gvs para usarlo luego desde la extensión.
// ============================================================================================
(function () {
  if (location.hostname !== 'gemini.google.com') return;
  if (window.__gvsConverter) return; // no cargar dos veces
  window.__gvsConverter = true;

  const UMBRAL_CANCION_SEG = 15; // audio de 15 s o menos = sticker; más de 15 s = canción (se deja para el módulo de canciones)
  const MAGIC = 'GVS1';

  // ======================================================================
  // 1) ALMACÉN PROPIO (IndexedDB «tg-gvs-stickers»): separado del de canciones («tg-medios»)
  // ======================================================================
  let dbP = null;
  function db() {
    if (!dbP) dbP = new Promise((ok, mal) => {
      const r = indexedDB.open('tg-gvs-stickers', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('stickers'); };
      r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error);
    });
    return dbP;
  }
  async function guardarSticker(nombre, blobGvs, manifest) {
    try { const d = await db(); d.transaction('stickers', 'readwrite').objectStore('stickers').put({ blob: blobGvs, manifest: manifest, fecha: Date.now() }, nombre); }
    catch (e) { console.warn('[GVS] no se pudo guardar el sticker', nombre, e); }
  }
  async function leerSticker(nombre) {
    try { const d = await db(); return await new Promise((ok) => { const r = d.transaction('stickers').objectStore('stickers').get(nombre); r.onsuccess = () => ok(r.result || null); r.onerror = () => ok(null); }); }
    catch (e) { return null; }
  }
  async function listarStickers() {
    try {
      const d = await db(), out = [];
      await new Promise((ok) => { const r = d.transaction('stickers').objectStore('stickers').openCursor(); r.onsuccess = () => { const c = r.result; if (!c) return ok(); out.push({ nombre: String(c.key), manifest: c.value.manifest, fecha: c.value.fecha }); c.continue(); }; r.onerror = () => ok(); });
      return out.sort((a, b) => b.fecha - a.fecha);
    } catch (e) { return []; }
  }

  // ======================================================================
  // 2) EMPACADO / DESEMPACADO DEL CONTENEDOR .GVS
  // ======================================================================
  const u32 = (n) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n, false); return b; };
  async function empacar(manifest, videoBlob, audioBlob) {
    const enc = new TextEncoder(), mjson = enc.encode(JSON.stringify(manifest));
    const partes = [enc.encode(MAGIC), u32(mjson.length), mjson];
    const agregar = async (blob) => {
      if (!blob) { partes.push(u32(0)); return; }
      const buf = new Uint8Array(await blob.arrayBuffer()); partes.push(u32(buf.length), buf);
    };
    await agregar(videoBlob); await agregar(audioBlob);
    return new Blob(partes, { type: 'application/x-gvs' });
  }
  async function desempacar(blobGvs) {
    const buf = new Uint8Array(await blobGvs.arrayBuffer()), dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    let o = 0;
    if (new TextDecoder().decode(buf.subarray(0, 4)) !== MAGIC) throw new Error('No es un .gvs válido');
    o = 4;
    const mlen = dv.getUint32(o, false); o += 4;
    const manifest = JSON.parse(new TextDecoder().decode(buf.subarray(o, o + mlen))); o += mlen;
    const parte = (mime) => { const len = dv.getUint32(o, false); o += 4; if (!len) return null; const b = buf.subarray(o, o + len); o += len; return new Blob([b], { type: mime }); };
    const video = parte(manifest.videoMime || 'video/webm');
    const audio = parte(manifest.audioMime || 'audio/webm');
    return { manifest, video, audio };
  }

  // ======================================================================
  // 3) DECODIFICAR EL GIF: ImageDecoder nativo si existe; si no, un decodificador GIF89a propio
  // ======================================================================
  async function decodificarGif(file) {
    if (window.ImageDecoder) {
      try { return await conImageDecoder(file); }
      catch (e) { console.warn('[GVS] ImageDecoder falló, uso el decodificador propio', e); }
    }
    return conDecodificadorPropio(await file.arrayBuffer());
  }

  async function conImageDecoder(file) {
    const dec = new ImageDecoder({ data: await file.arrayBuffer(), type: 'image/gif' });
    await dec.tracks.ready;
    const pista = dec.tracks.selectedTrack, n = pista.frameCount;
    const frames = []; let ancho = 0, alto = 0, transparencia = false;
    for (let i = 0; i < n; i++) {
      const { image } = await dec.decode({ frameIndex: i });
      if (!ancho) { ancho = image.displayWidth || image.codedWidth; alto = image.displayHeight || image.codedHeight; }
      const c = document.createElement('canvas'); c.width = ancho; c.height = alto;
      c.getContext('2d').drawImage(image, 0, 0, ancho, alto);
      frames.push({ canvas: c, duracionMs: Math.max(20, Math.round((image.duration || 100000) / 1000)) });
      if (image.colorSpace && !transparencia) transparencia = !!image.hasOwnProperty('duration') && false; // ImageDecoder no expone canal alfa aparte; se detecta abajo con la lectura del propio GIF
      image.close();
    }
    dec.close();
    return { ancho, alto, frames, transparencia: detectarTransparenciaRapida(new Uint8Array(await file.arrayBuffer())) };
  }

  // lectura mínima del GIF solo para saber si algún Graphic Control Extension trae bandera de transparencia
  function detectarTransparenciaRapida(buf) {
    for (let i = 13; i < buf.length - 3; i++) if (buf[i] === 0x21 && buf[i + 1] === 0xF9 && (buf[i + 3] & 1)) return true;
    return false;
  }

  // ---- decodificador GIF89a propio (algoritmo LZW estándar del formato; sin librerías externas) ----
  function conDecodificadorPropio(arrayBuffer) {
    const buf = new Uint8Array(arrayBuffer);
    let p = 0;
    const u8 = () => buf[p++];
    const u16 = () => { const v = buf[p] | (buf[p + 1] << 8); p += 2; return v; };
    const firma = String.fromCharCode(buf[0], buf[1], buf[2], buf[3], buf[4], buf[5]);
    if (firma !== 'GIF87a' && firma !== 'GIF89a') throw new Error('No es un GIF');
    p = 6;
    const ancho = u16(), alto = u16();
    const empaquetado = u8(); p += 2; // color de fondo + relación de aspecto (no se usan)
    const hayGlobal = !!(empaquetado & 0x80), tamGlobal = 2 << (empaquetado & 7);
    let paletaGlobal = null;
    if (hayGlobal) { paletaGlobal = buf.subarray(p, p + tamGlobal * 3); p += tamGlobal * 3; }
    const frames = [];
    let transparencia = false;
    let retardoMs = 100, idxTransp = -1, disposicion = 0; // del Graphic Control Extension pendiente
    let lienzoPrev = null; // para la disposición "restaurar al fondo" / "no disponer"
    while (p < buf.length) {
      const bloque = u8();
      if (bloque === 0x3B) break; // tráiler
      if (bloque === 0x21) { // extensión
        const etiqueta = u8();
        if (etiqueta === 0xF9) { // Graphic Control Extension
          const tam = u8(); const flags = u8(); retardoMs = Math.max(20, u16() * 10); idxTransp = u8(); u8(); // terminador
          disposicion = (flags >> 2) & 7; if (flags & 1) { transparencia = true; } else idxTransp = -1;
          void tam;
        } else { // saltar sub-bloques de cualquier otra extensión
          let t; while ((t = u8()) !== 0) p += t;
        }
        continue;
      }
      if (bloque === 0x2C) { // Image Descriptor
        const ix = u16(), iy = u16(), iw = u16(), ih = u16(), fl = u8();
        const localPal = !!(fl & 0x80), entrelazado = !!(fl & 0x40), tamLocal = 2 << (fl & 7);
        let paleta = paletaGlobal;
        if (localPal) { paleta = buf.subarray(p, p + tamLocal * 3); p += tamLocal * 3; }
        const minCode = u8();
        const datos = []; let t2; while ((t2 = u8()) !== 0) { datos.push(buf.subarray(p, p + t2)); p += t2; }
        const indices = lzwDecode(concatenar(datos), minCode, iw * ih);
        const c = document.createElement('canvas'); c.width = ancho; c.height = alto;
        const ctx = c.getContext('2d');
        if (lienzoPrev) ctx.drawImage(lienzoPrev, 0, 0); // hereda lo dibujado antes (animación acumulativa típica del GIF)
        const img = ctx.createImageData(iw, ih), datosPix = img.data;
        let orden = indices;
        if (entrelazado) orden = desentrelazar(indices, iw, ih);
        for (let i = 0; i < iw * ih; i++) {
          const idx = orden[i];
          if (idx === idxTransp) { datosPix[i * 4 + 3] = 0; continue; }
          const o = idx * 3; datosPix[i * 4] = paleta[o]; datosPix[i * 4 + 1] = paleta[o + 1]; datosPix[i * 4 + 2] = paleta[o + 2]; datosPix[i * 4 + 3] = 255;
        }
        // pintar el fotograma parcial sobre lo anterior respetando los píxeles transparentes
        const tmp = document.createElement('canvas'); tmp.width = iw; tmp.height = ih; tmp.getContext('2d').putImageData(img, 0, 0);
        ctx.drawImage(tmp, ix, iy);
        frames.push({ canvas: c, duracionMs: retardoMs });
        lienzoPrev = (disposicion === 2) ? null : c; // 2 = restaurar al fondo (no se arrastra); otros = sí se arrastra
        idxTransp = -1;
        continue;
      }
      break; // byte inesperado: se detiene con lo ya decodificado
    }
    return { ancho, alto, frames, transparencia };
  }
  function concatenar(arrs) { let n = 0; for (const a of arrs) n += a.length; const o = new Uint8Array(n); let p = 0; for (const a of arrs) { o.set(a, p); p += a.length; } return o; }
  function desentrelazar(datos, w, h) { // GIF entrelazado: 4 pasadas (Haeberli)
    const out = new Uint8Array(w * h); const pasadas = [[0, 8], [4, 8], [2, 4], [1, 2]]; let fila = 0;
    for (const [inicio, paso] of pasadas) for (let y = inicio; y < h; y += paso) { out.set(datos.subarray(fila * w, fila * w + w), y * w); fila++; }
    return out;
  }
  function lzwDecode(datos, minCode, totalPixeles) { // LZW estándar del GIF (variante de bits crecientes, igual que TIFF/GIF)
    const CLEAR = 1 << minCode, FIN = CLEAR + 1;
    let tamCodigo = minCode + 1, siguiente = FIN + 1, diccionario = [];
    const reiniciar = () => { diccionario = []; for (let i = 0; i < CLEAR; i++) diccionario[i] = [i]; diccionario[CLEAR] = []; diccionario[FIN] = []; tamCodigo = minCode + 1; siguiente = FIN + 1; };
    reiniciar();
    const salida = new Uint8Array(totalPixeles); let op = 0;
    let bitBuf = 0, bitCant = 0, bp = 0, anterior = null;
    const leerCodigo = () => {
      while (bitCant < tamCodigo) { if (bp >= datos.length) return -1; bitBuf |= datos[bp++] << bitCant; bitCant += 8; }
      const c = bitBuf & ((1 << tamCodigo) - 1); bitBuf >>= tamCodigo; bitCant -= tamCodigo; return c;
    };
    for (;;) {
      const codigo = leerCodigo(); if (codigo === -1 || codigo === FIN) break;
      if (codigo === CLEAR) { reiniciar(); anterior = null; continue; }
      let entrada;
      if (codigo < diccionario.length && diccionario[codigo]) entrada = diccionario[codigo];
      else if (codigo === siguiente && anterior) entrada = anterior.concat(anterior[0]);
      else break;
      for (let i = 0; i < entrada.length && op < totalPixeles; i++) salida[op++] = entrada[i];
      if (anterior) { diccionario[siguiente++] = anterior.concat(entrada[0]); if (siguiente === (1 << tamCodigo) && tamCodigo < 12) tamCodigo++; }
      anterior = entrada;
      if (op >= totalPixeles) break;
    }
    return salida;
  }

  // ======================================================================
  // 4) CODIFICAR LOS FOTOGRAMAS A VIDEO (canvas.captureStream + MediaRecorder: 100% nativo)
  // ======================================================================
  async function codificarWebm(frames, ancho, alto, fondo) {
    const canvas = document.createElement('canvas'); canvas.width = ancho; canvas.height = alto;
    const ctx = canvas.getContext('2d', { alpha: false });
    const stream = canvas.captureStream(0); // 0 = fotogramas manuales (uno por cada dibujo)
    const pista = stream.getVideoTracks()[0];
    const tipo = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || 'video/webm';
    if (!window.MediaRecorder) throw new Error('MediaRecorder no está disponible: no se puede generar el video del sticker');
    const rec = new MediaRecorder(stream, { mimeType: tipo, videoBitsPerSecond: 2500000 });
    const partes = []; rec.ondataavailable = (e) => { if (e.data && e.data.size) partes.push(e.data); };
    const terminado = new Promise((ok) => { rec.onstop = ok; });
    rec.start();
    ctx.fillStyle = fondo || '#ffffff';
    for (const f of frames) {
      ctx.fillRect(0, 0, ancho, alto); ctx.drawImage(f.canvas, 0, 0, ancho, alto);
      if (pista.requestFrame) pista.requestFrame();
      await new Promise((r) => setTimeout(r, f.duracionMs));
    }
    rec.stop(); await terminado;
    try { pista.stop(); } catch (e) { /* nada */ }
    return { blob: new Blob(partes, { type: tipo }), mime: tipo };
  }

  // ======================================================================
  // 5) FLUJO GIF -> .GVS
  // ======================================================================
  async function convertirGif(file) {
    const { ancho, alto, frames, transparencia } = await decodificarGif(file);
    if (!frames.length) throw new Error('El GIF no tiene fotogramas');
    const duracionMs = frames.reduce((a, f) => a + f.duracionMs, 0);
    const { blob: video, mime } = await codificarWebm(frames, ancho, alto, transparencia ? '#ffffff' : null);
    const manifest = {
      version: 1, tipo: 'gif', ancho, alto, fotogramas: frames.length,
      fps: Math.round((frames.length / (duracionMs / 1000 || 1)) * 10) / 10,
      duracionMs: Math.round(duracionMs), nombreOriginal: file.name, videoMime: mime,
      transparencia: !!transparencia, audioMime: null
    };
    const blobGvs = await empacar(manifest, video, null);
    return { blobGvs, manifest, video, mime };
  }

  // ======================================================================
  // 6) FLUJO AUDIO -> sticker de audio (≤ 15 s) · más de 15 s = canción (no se toca aquí)
  // ======================================================================
  function duracionAudio(file) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file), a = new Audio();
      const limpiar = () => { try { URL.revokeObjectURL(url); } catch (e) { /* nada */ } };
      a.preload = 'metadata';
      a.addEventListener('loadedmetadata', () => { const d = a.duration; limpiar(); resolve(isFinite(d) ? d : null); });
      a.addEventListener('error', () => { limpiar(); resolve(null); });
      a.src = url;
    });
  }
  async function convertirAudioCorto(file, duracionSeg) {
    const manifest = { version: 1, tipo: 'audio', duracionMs: Math.round((duracionSeg || 0) * 1000), nombreOriginal: file.name, audioMime: file.type || 'audio/mpeg', videoMime: null };
    const blobGvs = await empacar(manifest, null, file);
    return { blobGvs, manifest };
  }

  // ======================================================================
  // 7) GVS COMPATIBILITY ADAPTER: decide qué puede recibir realmente Gemini ahora mismo
  // ======================================================================
  const Adaptador = {
    // input: el <input type="file"> por el que se está subiendo; conv: lo que devolvió convertirGif()
    prepararEntrega(input, conv) {
      const accept = (input && input.getAttribute('accept')) || '';
      const admiteVideo = !accept.trim() || /video\//i.test(accept) || /\.(webm|mp4)\b/i.test(accept);
      if (admiteVideo && conv.video) {
        const ext = conv.mime.indexOf('webm') >= 0 ? 'webm' : 'mp4';
        const nombre = conv.manifest.nombreOriginal.replace(/\.gif$/i, '') + '.' + ext;
        return { modo: 'video', file: new File([conv.video], nombre, { type: conv.mime }) };
      }
      // Gemini no admite video en esta vía: se entrega el primer fotograma como imagen de respaldo (se pierde el movimiento, se avisa)
      return { modo: 'imagen-de-respaldo' };
    }
  };

  // reemplaza UN archivo dentro de un <input type="file"> sin perder los demás que haya seleccionados, y sin disparar de nuevo este mismo módulo
  // ---- ENTREGA A GEMINI: reemplaza el archivo (índice `indice` de la lista) por `nuevoArchivo` y reinyecta el evento en el
  // MISMO elemento que lo recibió, para que Gemini lo procese con normalidad. Un solo mecanismo para los 3 orígenes posibles:
  // selector de archivos (<input type="file">), arrastrar (drop) y pegar (paste). ----
  function construirLista(listaOriginal, indice, nuevoArchivo) {
    const dt = new DataTransfer();
    Array.from(listaOriginal).forEach((f, i) => dt.items.add(i === indice ? (nuevoArchivo || f) : f));
    return dt;
  }
  function entregar(contexto, nuevoArchivo) {
    const dt = construirLista(contexto.lista, contexto.indice, nuevoArchivo);
    try {
      if (contexto.tipo === 'input') {
        contexto.objetivo.files = dt.files;
        const ev = new Event('change', { bubbles: true }); ev.__gvsPropio = true;
        contexto.objetivo.dispatchEvent(ev);
      } else if (contexto.tipo === 'drop') {
        const ev = new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }); ev.__gvsPropio = true;
        contexto.objetivo.dispatchEvent(ev);
      } else if (contexto.tipo === 'paste') {
        const ev = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData: dt }); ev.__gvsPropio = true;
        contexto.objetivo.dispatchEvent(ev);
      }
      return true;
    } catch (e) { console.warn('[GVS] no se pudo reinyectar el archivo (' + contexto.tipo + ')', e); return false; }
  }

  // ======================================================================
  // 8) DETECCIÓN DE ARCHIVOS SUBIDOS + CONFIRMACIÓN + ORQUESTACIÓN
  // ======================================================================
  const esGif = (f) => !!f && (f.type === 'image/gif' || /\.gif$/i.test(f.name || ''));
  const esAudio = (f) => !!f && (/^audio\//.test(f.type || '') || /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|wma)$/i.test(f.name || ''));

  // ---- REEMPLAZO VISUAL DE LA MINIATURA: mientras Gemini convierte el video a un .jpg quieto para la cajita de adjunto,
  //      aquí se vigila esa cajita y, en cuanto el video del sticker está listo, el <img> (el jpg) se cambia por un
  //      <video> en bucle con el sticker. Se emparejan por ORDEN de llegada (igual que tgGifAnimados con las miniaturas) ----
  const SEL_ADJUNTO_IMG = 'uploader-file-preview img, .file-preview-container img, input-area-v2 img, .input-area-container img';
  const pendientesVisual = []; // { url, usada }
  const imgReemplazadas = new WeakSet();
  let visualProgramada = false;
  function programarVisual() { if (visualProgramada) return; visualProgramada = true; requestAnimationFrame(revisarVisual); }
  function revisarVisual() {
    visualProgramada = false;
    if (!pendientesVisual.some((p) => !p.usada)) return;
    const imgs = Array.from(document.querySelectorAll(SEL_ADJUNTO_IMG)).filter((i) => !imgReemplazadas.has(i) && i.getBoundingClientRect().width > 8);
    for (const img of imgs) {
      const ent = pendientesVisual.find((p) => !p.usada);
      if (!ent) break;
      imgReemplazadas.add(img); ent.usada = true;
      const v = document.createElement('video');
      v.src = ent.url; v.loop = true; v.autoplay = true; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', '');
      v.className = img.className; if (img.getAttribute('style')) v.setAttribute('style', img.getAttribute('style'));
      v.style.objectFit = v.style.objectFit || 'cover';
      try { img.replaceWith(v); } catch (e) { /* el jpg ya no está en el DOM */ }
    }
    if (pendientesVisual.some((p) => !p.usada)) programarVisual(); // la cajita puede tardar un poco más en aparecer
  }
  new MutationObserver(() => { if (pendientesVisual.some((p) => !p.usada)) programarVisual(); }).observe(document.documentElement, { childList: true, subtree: true });

  // contexto: { tipo: 'input'|'drop'|'paste', objetivo, lista, indice }. Siempre entrega algo a Gemini al final
  // (el .webm convertido, o el GIF intacto si se cancela/falla): el GIF original NUNCA llega a procesarse de verdad.
  async function procesarGif(contexto, file) {
    if (!window.confirm('«' + file.name + '» es un GIF animado.\n\n¿Quieres convertirlo a un sticker de Gemini Vibes (.gvs)? Así conserva su animación en el chat.')) {
      entregar(contexto, file); // sin cambios: se reenvía igual que llegó (el bloqueo de abajo ya lo había frenado)
      return;
    }
    let conv;
    try { conv = await convertirGif(file); }
    catch (e) { console.warn('[GVS] no se pudo convertir el GIF', file.name, e); entregar(contexto, file); return; }
    await guardarSticker(file.name, conv.blobGvs, conv.manifest);
    const prep = Adaptador.prepararEntrega(contexto.objetivo, conv);
    if (prep.modo === 'video' && prep.file) {
      pendientesVisual.push({ url: URL.createObjectURL(conv.video), usada: false }); // reemplaza el jpg de la cajita por el video en cuanto Gemini lo pinte
      programarVisual();
      entregar(contexto, prep.file); // el .webm, NUNCA el .gif, es lo que recibe Gemini
    } else {
      entregar(contexto, file); // 'imagen-de-respaldo': se entrega el GIF original tal cual; el sticker .gvs ya quedó guardado aparte
    }
  }
  async function procesarAudio(file) {
    const seg = await duracionAudio(file);
    if (seg == null || seg > UMBRAL_CANCION_SEG) return; // más de 15 s (o no se pudo medir): se deja para el módulo de canciones
    try {
      const conv = await convertirAudioCorto(file, seg);
      await guardarSticker(file.name, conv.blobGvs, conv.manifest);
      window.__gvsAudiosCortos = window.__gvsAudiosCortos || new Set();
      window.__gvsAudiosCortos.add(file.name + '|' + file.size); // para que el módulo de canciones no lo guarde también como canción
    } catch (e) { console.warn('[GVS] no se pudo convertir el audio corto', file.name, e); }
  }
  // objetivo: el <input>, o el elemento que recibió el drop/paste (para reinyectar allí mismo); null si no hay dónde reinyectar
  async function procesarLista(tipo, objetivo, lista) {
    const arr = Array.from(lista || []);
    for (let i = 0; i < arr.length; i++) {
      const f = arr[i];
      if (esGif(f)) { if (objetivo) await procesarGif({ tipo: tipo, objetivo: objetivo, lista: arr, indice: i }, f); }
      else if (esAudio(f)) await procesarAudio(f);
    }
  }
  // En LOS TRES casos (selector, arrastrar, pegar): si la lista trae un GIF se frena el evento ORIGINAL por completo
  // (preventDefault + stopImmediatePropagation, en captura: Gemini todavía no lo ha visto) para que el GIF de verdad
  // nunca llegue a procesarse. Cuando termina la conversión (o se cancela/falla), se reinyecta un evento del MISMO tipo
  // en el MISMO elemento, ya con el archivo final (el .webm, o el GIF intacto si no se aceptó / falló la conversión).
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (e.__gvsPropio || !(t instanceof HTMLInputElement) || t.type !== 'file' || t.hasAttribute('data-tg')) return;
    if (!t.files || !t.files.length) return;
    if (Array.from(t.files).some(esGif)) { e.preventDefault(); e.stopImmediatePropagation(); procesarLista('input', t, t.files); return; }
    procesarLista('input', t, t.files);
  }, { capture: true });
  document.addEventListener('drop', (e) => {
    if (e.__gvsPropio) return;
    const files = e.dataTransfer && e.dataTransfer.files; if (!files || !files.length) return;
    if (Array.from(files).some(esGif)) { e.preventDefault(); e.stopImmediatePropagation(); procesarLista('drop', e.target, files); return; }
    procesarLista('drop', e.target, files);
  }, { capture: true });
  document.addEventListener('paste', (e) => {
    if (e.__gvsPropio) return;
    const cd = e.clipboardData; if (!cd) return;
    const fs = Array.from(cd.files || []); if (!fs.length) for (const it of Array.from(cd.items || [])) if (it.kind === 'file') { const f = it.getAsFile(); if (f) fs.push(f); }
    if (!fs.length) return;
    if (fs.some(esGif)) { e.preventDefault(); e.stopImmediatePropagation(); procesarLista('paste', e.target, fs); return; }
    procesarLista('paste', e.target, fs);
  }, { capture: true });

  // ======================================================================
  // 9) RENDER DEL STICKER EN LA INTERFAZ: video en bucle + botón de silenciar arriba a la derecha
  // ======================================================================
  const cssSticker = document.createElement('style'); cssSticker.id = 'tg-gvs-css';
  cssSticker.textContent = [
    '.tg-gvs-sticker{position:relative;display:inline-block;border-radius:14px;overflow:hidden;max-width:min(320px,80vw);line-height:0;}',
    '.tg-gvs-sticker video{display:block;width:100%;height:auto;background:#000;}',
    '.tg-gvs-mute{position:absolute;top:6px;right:6px;width:30px;height:30px;border:0;border-radius:50%;background:rgba(0,0,0,.55);color:#fff;display:grid;place-items:center;cursor:pointer;padding:0;}',
    '.tg-gvs-mute svg{width:16px;height:16px;fill:currentColor;pointer-events:none;}'
  ].join('\n');
  (document.head || document.documentElement).appendChild(cssSticker);
  const ICONO_SONIDO = 'M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1-3.29-2.5-4.03v8.05c1.5-.73 2.5-2.25 2.5-4.02z';
  const ICONO_MUDO = 'M16.5 12c0-1.77-1-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.42.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z';
  const svg = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); s.appendChild(p); return s; };

  // Crea el elemento visual de un sticker .gvs ya cargado (manifest + blobs de empacar/desempacar). Sirve tanto para
  // uno recién convertido como para uno leído de vuelta del almacén.
  function crearElementoSticker(manifest, video, audio) {
    const raiz = document.createElement('div'); raiz.className = 'tg-gvs-sticker';
    const v = document.createElement('video'); v.loop = true; v.autoplay = true; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', '');
    v.src = URL.createObjectURL(video); raiz.appendChild(v);
    let audioEl = null;
    if (audio) { audioEl = new Audio(URL.createObjectURL(audio)); audioEl.loop = true; audioEl.muted = true; }
    if (audio || manifest.tipo === 'audio') {
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'tg-gvs-mute';
      const pintar = (mudo) => { btn.replaceChildren(svg(mudo ? ICONO_MUDO : ICONO_SONIDO)); btn.setAttribute('aria-label', mudo ? 'Activar sonido' : 'Silenciar'); };
      pintar(true);
      btn.addEventListener('click', () => {
        const mudo = !(v.muted); // alterna: si estaba muted (true) pasa a sonar
        v.muted = mudo; if (audioEl) audioEl.muted = mudo;
        if (!mudo && audioEl && audioEl.paused) audioEl.play().catch(() => {});
        pintar(mudo);
      });
      raiz.appendChild(btn);
      v.addEventListener('play', () => { if (audioEl && !v.muted) audioEl.play().catch(() => {}); });
      v.addEventListener('pause', () => { if (audioEl) audioEl.pause(); });
      v.addEventListener('timeupdate', () => { if (audioEl && Math.abs(audioEl.currentTime - v.currentTime) > 0.25) audioEl.currentTime = v.currentTime; });
    }
    return raiz;
  }
  async function renderizarSticker(nombre, contenedor) {
    const reg = await leerSticker(nombre); if (!reg) return null;
    const { manifest, video, audio } = await desempacar(reg.blob);
    const el = crearElementoSticker(manifest, video, audio);
    if (contenedor) contenedor.appendChild(el);
    return el;
  }

  window.__gvsConverter = {
    convertirGif, convertirAudioCorto, empacar, desempacar,
    guardarSticker, leerSticker, listarStickers,
    renderizarSticker, crearElementoSticker,
    UMBRAL_CANCION_SEG
  };
})();
