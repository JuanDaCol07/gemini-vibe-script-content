// Parte de Gemini Vibes — módulo agrupado por funcionalidad a partir del content.js original.
// El guard `if (location.hostname !== 'gemini.google.com') return;` del original se omite aquí
// (no es válido `return` a nivel top de script); el manifest.json ya restringe la inyección a
// https://gemini.google.com/* con "matches", así que el efecto es idéntico.
// Todos los módulos de esta extensión se ejecutan en el MISMO mundo aislado y en el orden exacto
// del manifest, así que las `const`/`let`/`function` de nivel superior de un módulo anterior son
// visibles aquí, y las de este módulo lo serán para los que carguen después.

// ============================================================================================
// TEMA Y FONDO — glassmorphism, blur/fade, burbujas, fondo animado, vibes
// ============================================================================================

// interruptor "Mostrar bienvenida" (clave de preferencias: geminiBienvenidaActiva; content.dart debe tenerla en clavesValidas). Por defecto ENCENDIDO

  // ============================================================================================
  // ESTADO GLOBAL "BLOQUEADO" (ahorro de recursos)
  // Mientras la pantalla de bloqueo / PIN está encima, NADA de lo demás debe trabajar: planificador de tareas, observers,
  // intervalos, Lenis, auto-scroll, videos de fondo de Gemini y animaciones CSS quedan en pausa. Al desbloquear se dispara el
  // evento 'tg-bloqueo-cambio' y cada parte se pone al día (una sola vez, sin repetir lo que se perdió).
  // ============================================================================================
  let pantallaBloqueada = false;
  // marcas de tiempo (performance.now) para que el planificador no compita con la animación de envío ni con el teclado
  let cargandoConv = false; // true mientras está la barrita de "Cargando la conversación": mensajes ocultos y el content no toca las burbujas
  let tgForma = null;       // lo rellena el indicador de carga: montar(el)/parar(el) para reutilizarlo (ej. botón de actualizaciones)
  let vueloHasta = 0;
  // ============================================================================================
  // INTERRUPTOR GENERAL "GEMINI VIBES" (Personalizar > arriba del todo)
  // Apagado = estética normal de Gemini: se desactivan todas las hojas de estilo propias (media="not all"), el bloqueo, las animaciones,
  // el scroll suave, el fade y los ajustes de posición del header. Se guarda en localStorage (lectura síncrona al cargar) y en las preferencias (geminiVibesActivo).
  // ============================================================================================
  const VIBES_CLAVE_LS = 'tg-vibes-activo';
  let vibesOn = true;

  // ============================================================================================
  // NIVEL DE BLUR (Personalizar > Rendimiento > Baja / Media / Alta; clave geminiBlurNivel; por defecto "alta")
  // Sustituye al antiguo perfil (Automático / Máximo / Ligero) y al interruptor "Desactivar desenfoque".
  //   baja  → NADA de blur (menús y panel Personalizar quedan con fondo opaco; transparencia de tu burbuja fija en 10 %): ni backdrop-filter, ni filter(blur) en animaciones (vuelo de la burbuja, puntitos, fondo del PIN),
  //           ni el blur fade de arriba/abajo del chat (en su lugar va el fade LITE: tu fondo de pantalla con máscara en degradé, sin blur).
  //   media → blur SOLO en las burbujas del chat, la caja de escribir, los botones de arriba (+ copiar/editar), la barra lateral,
  //           los menús contextuales, el marco de Personalizar y el fondo de "¿Por dónde empezamos?". Sin blur fade (lleva el fade LITE: el fondo en degradé, sin blur). En el bloqueo solo lleva blur el fondo del PIN.
  //           La animación de vuelo de la burbuja NO lleva filter(blur) (ni en media ni en baja).
  //           El fondo de la BIENVENIDA (#tg-bloqueo-fondo.tg-bv-fondo) queda fijo en blur(5px) en media y baja (SIN animación); la animación 56→5px solo corre en alta.
  //   alta  → cada parámetro de blur tal como está definido en cada elemento (no se toca nada).
  // Todo se hace con la clase html.tg-blur-baja / html.tg-blur-media y UNA hoja de estilos dentro de @layer: las declaraciones
  // !important de una capa ganan a las !important sin capa, así que no importa qué tan específico sea el selector original.
  // ============================================================================================
  const BLUR_NIVEL_LS = 'tg-blur-nivel';
  const NIVELES_BLUR = ['baja', 'media', 'alta'];
  // OPACIDAD EXTRA en los fondos que se quedan SIN blur (sin blur los fondos translúcidos se leen peor). 0.05 = +5 %.
  //   --tg-sb-extra     → fondos de burbujas / caja de escribir / botones de arriba (solo en "baja", que es donde pierden el blur)
  //   --tg-sb-extra-nb  → fondos que pierden el blur en "baja" Y en "media" (menús, barra lateral, panel, teclado del PIN...)
  const BLUR_OPACIDAD_EXTRA = 0.05;
  // En "baja", la caja de escribir y los botones de arriba reciben ADEMÁS este extra (se suma al de arriba) para distinguirse sin blur.
  // Se aplica con --tg-sb-extra-ctl, que solo existe en "baja".
  const BLUR_OPACIDAD_CONTROLES_BAJA = 0;
  let nivelBlur = 'alta';
  let nivelBlurExplicito = false; // true si el usuario ya eligió un nivel (si no, se migra del ajuste antiguo)
  try {
    const ng = localStorage.getItem(BLUR_NIVEL_LS) || PREFS_INICIALES.geminiBlurNivel;
    if (NIVELES_BLUR.indexOf(ng) >= 0) { nivelBlur = ng; nivelBlurExplicito = true; }
    else {
      // migración de los ajustes antiguos: "Desactivar desenfoque" → baja; perfil "Ligero" → media
      const sb = localStorage.getItem('tg-sin-blur'), si = PREFS_INICIALES.geminiSinBlur;
      const pf = localStorage.getItem('tg-perfil') || PREFS_INICIALES.geminiPerfil;
      if (sb === '1' || (sb === null && (si === true || si === 'true'))) nivelBlur = 'baja';
      else if (pf === 'ligero') nivelBlur = 'media';
    }
  } catch (e) { /* sin localStorage: queda en alta */ }
  let sinBlur = nivelBlur === 'baja'; // atajo para el JS (vuelo de la burbuja): true solo en "baja"
  let alCambiarNivelBlur = null;      // hook: lo asigna la sección de la burbuja (transparencia fija en "baja")
  // TECLADO (app móvil, ver tgSetTeclado): px del teclado que de verdad TAPAN la página (0 = cerrado o ya redimensionada por Android)
  // y px que se ha subido la caja de escribir en este instante. El fade de abajo los lee para terminar donde empieza el teclado.
  let tecladoKbEf = 0, tecladoAplicado = 0;
  // QUITAR DIFUMINADO DEL SCROLL (todos los niveles; clave geminiSinFade; por defecto apagado): no hay ningún fade arriba/abajo del chat
  const SINFADE_CLAVE_LS = 'tg-sin-fade';
  let sinFadeScroll = false;
  try {
    const fg = localStorage.getItem(SINFADE_CLAVE_LS), fi = PREFS_INICIALES.geminiSinFade;
    if (fg === '0' || fg === '1') sinFadeScroll = fg === '1';
    else if (fi === true || fi === 'true') sinFadeScroll = true;
  } catch (e) { /* sin localStorage */ }
  function cambiarSinFade(v) {
    sinFadeScroll = !!v;
    try { localStorage.setItem(SINFADE_CLAVE_LS, sinFadeScroll ? '1' : '0'); } catch (e) { /* sin localStorage */ }
    prefsGuardar({ geminiSinFade: sinFadeScroll });
    try { Tareas.marcar('layout'); } catch (e) { /* aún no está todo creado */ }
  }
  function aplicarNivelBlur() {
    const r = document.documentElement;
    sinBlur = nivelBlur === 'baja';
    r.classList.toggle('tg-blur-baja', nivelBlur === 'baja');
    r.classList.toggle('tg-blur-media', nivelBlur === 'media');
    if (nivelBlur === 'baja') r.style.setProperty('--tg-sb-extra', String(BLUR_OPACIDAD_EXTRA)); else r.style.removeProperty('--tg-sb-extra');
    if (nivelBlur === 'baja') r.style.setProperty('--tg-sb-extra-ctl', String(BLUR_OPACIDAD_EXTRA + BLUR_OPACIDAD_CONTROLES_BAJA)); else r.style.removeProperty('--tg-sb-extra-ctl');
    if (nivelBlur !== 'alta') r.style.setProperty('--tg-sb-extra-nb', String(BLUR_OPACIDAD_EXTRA)); else r.style.removeProperty('--tg-sb-extra-nb');
    if (alCambiarNivelBlur) alCambiarNivelBlur();
  }
  function cambiarNivelBlur(n) {
    if (NIVELES_BLUR.indexOf(n) < 0) return;
    nivelBlur = n; nivelBlurExplicito = true;
    try { localStorage.setItem(BLUR_NIVEL_LS, n); } catch (e) { /* sin localStorage */ }
    prefsGuardar({ geminiBlurNivel: n });
    aplicarNivelBlur();

    try { Tareas.marcar('layout'); Tareas.marcar('menuLateral'); } catch (e) { /* aún no está todo creado */ }
  }
  (function () {
    // elementos que SÍ conservan su blur en el nivel "media" (el resto pierde el backdrop-filter)
    const PERMITIDOS = [
      '.user-query-bubble-with-background',
      '.response-container',
      'gem-attachment',
      '.new-file-preview-file',
      'thinking-dots-animation:not(.response-container-header *, [data-tg-burbuja] *)',
      '[data-tg-puntos][data-tg-burbuja]',
      '[data-tg-creando-burbuja]',
      '[data-tg-creando-caja]:not([data-tg-creando-unica])',
      'input-area-v2 .text-input-field',
      '.submitted-quote-container',
      'input-area-v2 .input-area-fieldset > .text-input-field',
      'immersive-panel button.option',
      // cápsulas del visor de documentos (arriba y barra de página/zoom): conservan el blur en Media
      '.drive-viewer-close-button', '.drive-viewer-toolstrip-metadata', '.drive-viewer-toolstrip-rgt-panel', '.drive-viewer-toolchest',
      // botones de arriba (pantalla): conservan el blur en Media
      'top-bar-actions button.mat-mdc-icon-button',
      '.side-nav-menu-button button.mat-mdc-icon-button',
      'chat-app-side-nav-menu-button button.mat-mdc-icon-button',
      'top-bar-actions .left-section button.mat-mdc-button',
      'top-bar-actions .center-section button.mat-mdc-button',
      'bard-mode-switcher:not(:is(input-area-v2 *)) button',
      // notificaciones (tarjeta y botón X): conservan el blur en Media
      '#tg-notis .tg-noti',
      '#tg-notis .tg-notis-x',
      // capa de blur del fondo del cubo (Alt + Q): conserva el blur en Media para tener las 2 capas como en Alta
      '#tg-cubo .tgc-velo',
      // reproductor flotante de música (cápsula, disco y aviso): conservan el blur en Media
      '.tg-rp-in', '.tg-rp-disco', '.tg-rp-aviso',
      // ventana del reproductor grande (abre al tocar el mini del menú lateral): el marco conserva el blur en Media; el fondo de atrás (.tg-mm) solo en Alta
      '.tg-mm-card',
      // globo de «Gemini mencionó una canción» y el gestor de canciones reconocidas
      '.tg-mg-globo', '.tg-gc', '.tg-gc-velo', '.tgm-panel .tg-gc',
    ];
    // SOLO EN PC (extensión de Chrome): la barra lateral y los menús contextuales también conservan el blur en Media.
    // En la app móvil (ES_APP_FLUTTER) no se añaden: ahí Media sigue desenfocando solo burbujas, caja de escribir y botones.
    if (!ES_APP_FLUTTER) {
      PERMITIDOS.push(
        'bard-sidenav', 'mat-sidenav', '.mat-drawer.mat-sidenav', 'side-navigation-content', '.sidenav-with-history-container', '[data-tg-capa]',
        '[data-tg-menu-capa="blur"]', '.desktop-settings-menu:not([data-tg-menu-capa])',
        '.drive-viewer-paginated-page', // hojas del documento: conservan el blur en Media solo en PC (en móvil pesa)
        '.tg-txt-hoja'
      );
    }
    const PERMITIDOS_SEL = PERMITIDOS.join(', ');
    const est = document.createElement('style');
    est.id = 'tg-blur-style'; // no está en VIBES_ESTILOS: funciona con Vibes encendido o apagado
    est.textContent = `
      @layer tg-blur {
        /* BAJA: ningún backdrop-filter en ningún elemento */
        html.tg-blur-baja *, html.tg-blur-baja *::before, html.tg-blur-baja *::after {
          -webkit-backdrop-filter: none !important; backdrop-filter: none !important;
        }
        /* BAJA: sin filter(blur) en el fondo del PIN (queda solo oscurecido) ni en los puntitos de "pensando" */
        html.tg-blur-baja #tg-pin .tg-pin-fondo { filter: brightness(0.5) saturate(1.1) !important; inset: 0 !important; }
        html.tg-blur-baja body [data-tg-puntos-retraso="oculto"] { filter: none !important; }
        /* BAJA: sin blur, el marco de Personalizar pasa a fondo OPACO (translúcido sin blur se lee mal) */
        html.tg-blur-baja html.tg-blur-media #tg-personalizar-panel {
          background-color: rgb(32, 33, 36) !important;
        }
        html[data-tema="claro"].tg-blur-baja #tg-personalizar-panel {
          background: rgb(244, 246, 251) !important; background-color: rgb(244, 246, 251) !important;
        }
        /* BAJA: TODOS los menús contextuales llevan la MISMA opacidad que las burbujas de respuesta de Gemini (--tg-resp-bg) */
        html.tg-blur-baja [data-tg-menu-capa="blur"],
        html.tg-blur-baja .desktop-settings-menu:not([data-tg-menu-capa]) {
          background: var(--tg-resp-bg) !important; background-color: var(--tg-resp-bg) !important; background-image: none !important;
        }
        /* BAJA: la barra lateral también usa la opacidad de la burbuja de respuesta, en UNA sola capa (las de dentro quedan transparentes para no sumarse) */
        html.tg-blur-baja bard-sidenav, html.tg-blur-baja mat-sidenav, html.tg-blur-baja .mat-drawer.mat-sidenav, html.tg-blur-baja [data-tg-capa="blur"] {
          --tg-sidebar-bg: var(--tg-resp-bg);
        }
        html.tg-blur-baja side-navigation-content:not([data-tg-capa="blur"]),
        html.tg-blur-baja .sidenav-with-history-container:not([data-tg-capa="blur"]) {
          background: transparent !important; background-color: transparent !important;
        }
        /* BAJA y MEDIA: el subtítulo alterno de la BIENVENIDA no usa filter(blur) al cruzarse (solo opacidad + desplazamiento) */
        html.tg-blur-baja #tg-bloqueo .tg-b-bv-sub > span, html.tg-blur-baja #tg-bloqueo .tg-b-bv-sub > span.tg-off,
        html.tg-blur-media #tg-bloqueo .tg-b-bv-sub > span, html.tg-blur-media #tg-bloqueo .tg-b-bv-sub > span.tg-off {
          filter: none !important; transition-property: opacity, transform !important;
        }
        /* MEDIA: todo pierde el backdrop-filter MENOS burbujas, caja de escribir, botones de arriba, barra lateral y fondo del inicio.
           La pantalla de bloqueo solo conserva el filter(blur) del fondo del PIN (.tg-pin-fondo), que no es backdrop-filter. */
        html.tg-blur-media *:not(${PERMITIDOS_SEL}),
        html.tg-blur-media *:not(${PERMITIDOS_SEL})::before,
        html.tg-blur-media *:not(${PERMITIDOS_SEL})::after {
          -webkit-backdrop-filter: none !important; backdrop-filter: none !important;
        }
        /* MEDIA: la tarjeta «Preguntar a Gemini» y el menú de tres puntitos del visor conservan su blur */
        html.tg-blur-media #tg-flot-resp:not(#_):not(#__) {
          -webkit-backdrop-filter: blur(10px) saturate(140%) !important; backdrop-filter: blur(10px) saturate(140%) !important;
        }
        html.tg-blur-media #tg-dv-menu:not(#_):not(#__) {
          -webkit-backdrop-filter: blur(14px) !important; backdrop-filter: blur(14px) !important;
        }
        html.tg-blur-media:not([data-tema="claro"]) #tg-dv-menu:not(#_):not(#__) { background: rgba(20, 20, 24, 0.6) !important; }
        html.tg-blur-media #tg-flot-resp .tg-fr-tope button:not(#_):not(#__) { -webkit-backdrop-filter: blur(10px) !important; backdrop-filter: blur(10px) !important; }
        html.tg-blur-media #tg-flot-resp .tg-fr-pq:not(#_):not(#__) { -webkit-backdrop-filter: blur(8px) !important; backdrop-filter: blur(8px) !important; }
        /* MEDIA: fondo del panel inmersivo con el mismo blur y brillo que ALTA, sin degradado (va dentro de esta capa para ganarle a la regla de arriba) */
        html.tg-panel-seguro.tg-blur-media immersive-panel:not(#_):not(#__)::before {
          -webkit-backdrop-filter: blur(5px) brightness(0.7) !important; backdrop-filter: blur(5px) brightness(0.7) !important;
          -webkit-mask-image: none !important; mask-image: none !important;
        }
      }

      @media (orientation: portrait) and (max-width: 700px) {
  html.tg-panel-seguro immersive-panel .drive-viewer::before,
  html.tg-panel-seguro immersive-panel .drive-viewer::after {
    content: '' !important;
    position: fixed !important;
    left: 0 !important;
    right: 0 !important;
    z-index: 4 !important;
    pointer-events: none !important;
  }

  html.tg-panel-seguro immersive-panel .drive-viewer::before {
    top: 0 !important;
   height: calc(max(env(safe-area-inset-top, 0px), var(--tg-safe-top, 0px)) + 36px) !important;
background: linear-gradient(
  to bottom,
  rgba(0, 0, 0, 0.45) 0%,
  rgba(0, 0, 0, 0.20) 45%,
  transparent 100%
) !important;
  }

  html.tg-panel-seguro immersive-panel .drive-viewer::after {
    bottom: 0 !important;
    height: calc(env(safe-area-inset-bottom, 0px) + 40px) !important;
background: linear-gradient(to top, rgba(0, 0, 0, 0.35) 0%, rgba(0, 0, 0, 0.15) 45%, transparent 100%) !important;
  }
}

    `;
    (document.head || document.documentElement).appendChild(est);
  })();   // la pantalla actual es la BIENVENIDA: su fondo es el de Gemini difuminado
  let bvFondoGemini = { url: '', tipo: 'imagen' };

  // El video de fondo de la bienvenida / bloqueo / PIN y el video de fondo de Gemini son elementos DISTINTOS con el mismo archivo. Mientras
  // la pantalla está bloqueada el de Gemini está en pausa (en el segundo donde se quedó, normalmente el 0) y al desbloquear arrancaba de ahí,
  // mientras el de la bienvenida seguía por su segundo N: se veía el reinicio. Aquí, justo antes de reanudarlo, el de Gemini se pone en el
  // MISMO instante que el de la bienvenida (así el cambio de uno a otro no se nota).
  function alinearVideoFondoGemini() {
    try {
      const main = document.querySelector('#tg-fondo-video video.tg-medio-video');
      if (!main) return;
      const src = main.currentSrc || main.src;
      const cands = Array.from(document.querySelectorAll('#tg-bloqueo video.tg-medio-video, #tg-bloqueo-fondo video.tg-medio-video, #tg-pin video.tg-medio-video'))
        .filter((v) => v.readyState >= 2 && isFinite(v.currentTime));
      // el mismo archivo (misma url) o, si la url cambió de forma, uno de la misma duración
      const orig = cands.find((v) => (v.currentSrc || v.src) === src) ||
        cands.find((v) => isFinite(v.duration) && isFinite(main.duration) && Math.abs(v.duration - main.duration) < 0.05);
      if (!orig) return;
      let t = orig.currentTime;
      const dur = isFinite(main.duration) && main.duration > 0 ? main.duration : orig.duration;
      if (isFinite(dur) && dur > 0) t = t % dur;
      if (Math.abs(main.currentTime - t) > 0.05) main.currentTime = t;
    } catch (e) { /* sin alinear: queda como antes */ }
  }

  // MODO OSCURO / CLARO
  let temaActual = 'oscuro';
  function aplicarTema(tema) {
    temaActual = tema;
    document.documentElement.setAttribute('data-tema', tema);
  }
  aplicarTema('oscuro');

  // BURBUJA PERSONALIZADA (color, tono y transparencia de TUS mensajes; se guarda en chrome.storage)
  const BURBUJA_BASE = { h: 221, s: 100, tono: 50, alfa: 70 }; // = azul original rgba(0, 89, 255, 0.7)
  let burbuja = Object.assign({}, BURBUJA_BASE);
  let fondoGeminiActual = '';
  let fondoGeminiTipo = 'imagen';   // 'imagen' | 'video' (en video, fondoGeminiActual es una blob URL)
  // FONDO POR DEFECTO (adaptativo): mientras el usuario no haya puesto uno propio se usa Gemini-wallpaper-default.png (horizontal)
  // o Gemini-wallpaper-default-mobil.png (vertical), y cambia solo al girar la pantalla. No se guarda en las preferencias.
  let fondoPorDefecto = false;      // true = el fondo actual es el de por defecto
  let fondoDefectoUrl = '';         // URL pedida del fondo por defecto (para no re-aplicar lo mismo)
  let fondoDefectoVertical = false; // orientación con la que se aplicó
  function avisarCambioFondos() { document.dispatchEvent(new Event('tg-fondos-cambiados')); }
  // tono: 0 = oscuro, 50 = color puro, 100 = blanco
  function burbujaL(b) { return b.tono <= 50 ? 12 + (b.tono / 50) * 38 : 50 + ((b.tono - 50) / 50) * 46; }
  // NIVEL BAJA: la transparencia de tu burbuja queda BLOQUEADA en 10 % (opacidad 90 %); el valor elegido no se pierde: al subir de nivel vuelve
  const ALFA_BAJA = 90;
  function alfaBurbuja(b) { return nivelBlur === 'baja' ? ALFA_BAJA : b.alfa; }
  function burbujaCSS(b, conAlfa) { return 'hsla(' + b.h + ', ' + b.s + '%, ' + burbujaL(b).toFixed(1) + '%, ' + 'calc(' + (conAlfa === false ? 1 : b.alfa / 100) + (nivelBlur === 'baja' ? '' : ' + var(--tg-sb-extra, 0)') + '))'; }
  function burbujaTexto(b) { return burbujaL(b) > 68 ? '#1f1f1f' : '#ffffff'; }
  document.addEventListener('touchstart', () => { if (colaDiferida.length && !colaPlanificada) { colaPlanificada = true; requestAnimationFrame(() => vaciarColaDiferida(false)); } }, { once: true, capture: true, passive: true });
  document.addEventListener('tg-bloqueo-cambio', (e) => { if (e.detail && e.detail.bloqueado === false) vaciarColaDiferida(true); });
  let burbujaPers = false; // true si el usuario personalizó la burbuja
  // pinta las variables de la burbuja: personalizada → con su color; sin personalizar pero en "baja" → azul original con 10 % de transparencia
  function pintarVarsBurbuja() {
    const raiz = document.documentElement;
    if (burbujaPers || nivelBlur === 'baja') {
      raiz.style.setProperty('--tg-burbuja-bg', burbujaCSS(Object.assign({}, burbuja, { alfa: alfaBurbuja(burbuja) })));
      raiz.style.setProperty('--tg-burbuja-texto', burbujaTexto(burbuja));
      raiz.classList.add('tg-burbuja-pers');
    } else {
      raiz.classList.remove('tg-burbuja-pers');
      raiz.style.removeProperty('--tg-burbuja-bg');
      raiz.style.removeProperty('--tg-burbuja-texto');
    }
    document.dispatchEvent(new Event('tg-cubo-estilo')); // si el cubo está abierto, toma el color / nivel de blur nuevo al instante
  }
  function aplicarBurbuja(guardar) {
    burbujaPers = true;
    pintarVarsBurbuja();
    if (guardar) guardarBurbujaDebounce();
  }
  alCambiarNivelBlur = pintarVarsBurbuja; // al cambiar de nivel se re-pinta (el valor guardado de alfa nunca se toca)
  pintarVarsBurbuja();
  // los sliders disparan decenas de eventos por segundo: se guarda solo al soltar/pausar
  const guardarBurbujaDebounce = (function () {
    let t = null;
    return function () { clearTimeout(t); t = setTimeout(() => prefsGuardar({ geminiBurbuja: Object.assign({}, burbuja) }), 300); };
  })();
  function restablecerBurbuja() {
    burbuja = Object.assign({}, BURBUJA_BASE);
    burbujaPers = false;
    pintarVarsBurbuja();
    prefsBorrar('geminiBurbuja');
  }
  // (el tema ya no tiene botón propio: se sigue automáticamente desde el menú "Tema" de Gemini,
  //  ver detectarTemaDelBody más abajo)


  // IMÁGENES DE FONDO: se guardan en su calidad y tamaño originales (sin reducir ni recomprimir).
  function optimizarYLeer(file, reader) { reader['readAsDataURL'](file); }
  // data URL -> blob URL (la regla CSS queda de pocos bytes y el navegador no reparsea megas de texto)
  let ultimoBlobFondo = null;
  function dataUrlABlobUrl(d) {
    try {
      const coma = d.indexOf(',');
      const mime = (d.slice(5, coma).split(';')[0]) || 'image/png';
      const bin = atob(d.slice(coma + 1));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
      if (ultimoBlobFondo) { const vieja = ultimoBlobFondo; setTimeout(() => URL.revokeObjectURL(vieja), 3000); }
      ultimoBlobFondo = url;
      return url;
    } catch (e) { return null; }
  }

  // Función para aplicar el fondo y ordenar los mensajes
  function aplicarFondo(base64Data, tipo, sinBlob, esDefecto) {
    tipo = tipo === 'video' ? 'video' : 'imagen';
    let urlImg = base64Data;
    if (tipo === 'imagen' && !sinBlob && typeof base64Data === 'string' && base64Data.indexOf('data:') === 0) {
      const b = dataUrlABlobUrl(base64Data);
      if (b) { urlImg = b; const sonda = new Image(); sonda.onerror = () => aplicarFondo(base64Data, 'imagen', true, esDefecto); sonda.src = b; } // si la página bloquea blob:, vuelve al data URL
    }
    fondoGeminiActual = urlImg;
    fondoGeminiTipo = tipo;
    fondoPorDefecto = !!esDefecto; // cualquier fondo elegido por el usuario (imagen o video) deja de ser el de por defecto
    bvFondoGemini = { url: urlImg, tipo: tipo };
    aplicarFondoBloqueo(document.getElementById('tg-bloqueo-fondo')); // si la bienvenida está en pantalla, toma el fondo nuevo
    gestionarVideoGemini(base64Data, tipo);
    avisarCambioFondos();
    // imagen: se pinta en body/.main-container; video: esos quedan transparentes y el <video> fijo se ve detrás
    const reglaFondoBody = tipo === 'video'
      ? `
      html.tg-fondo-video, html.tg-fondo-video body, html.tg-fondo-video .mat-app-background, html.tg-fondo-video .main-container {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
      }`
      : `
      body, .mat-app-background, .main-container {
        background-image: url('${urlImg}') !important;
        background-size: cover !important;
        background-position: center !important;
        background-repeat: no-repeat !important;
      }`;
    let styleTag = document.getElementById('gemini-custom-bg-style');
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'gemini-custom-bg-style';
      if (!vibesOn) styleTag.setAttribute('media', 'not all');
      document.head.appendChild(styleTag);
    }
    styleTag.textContent = `

      /* TEMA: variables (oscuro por defecto) */

      /* Forzar contenedor y carrusel para que muestren la imagen grande */
     
    
      :root {
        --tg-sidebar-bg: rgba(0, 0, 0, calc(0.2 + var(--tg-sb-extra-nb, 0)));
        --tg-resp-bg: rgba(0, 0, 0, calc(0.8 + var(--tg-sb-extra, 0)));
        --tg-input-bg: rgba(0, 0, 0, calc(0.55 + var(--tg-sb-extra-ctl, var(--tg-sb-extra, 0))));
        --tg-texto: #ffffff;
        --tg-texto-suave: rgba(255, 255, 255, 0.7);
      }
      html[data-tema="claro"] {
        --tg-sidebar-bg: rgba(255, 255, 255, calc(0.35 + var(--tg-sb-extra-nb, 0)));
        --tg-resp-bg: rgba(255, 255, 255, calc(0.78 + var(--tg-sb-extra, 0)));
        --tg-input-bg: rgba(255, 255, 255, calc(0.65 + var(--tg-sb-extra-ctl, var(--tg-sb-extra, 0))));
        --tg-texto: #1f1f1f;
        --tg-texto-suave: rgba(31, 31, 31, 0.6);
      }

      /* TEMA CLARO: texto oscuro (tu burbuja azul y el código no se tocan) */
      html[data-tema="claro"] bard-sidenav,
      html[data-tema="claro"] bard-sidenav :where(div, span, a, button, mat-icon, gem-icon) {
        color: var(--tg-texto) !important;
      }
      html[data-tema="claro"] .response-container,
      html[data-tema="claro"] .response-container :where(p, li, h1, h2, h3, h4, h5, h6, strong, em, span, a, td, th, blockquote, button, mat-icon, gem-icon):not(code *):not(code-block *) {
        color: var(--tg-texto) !important;
      }
      html[data-tema="claro"] input-area-v2 :where(.picker-primary-text, .picker-secondary-text, button, mat-icon, gem-icon) {
        color: var(--tg-texto) !important;
      }

      /* ANIMACIONES DE BURBUJAS */
      @keyframes burbujaUsuarioEntrada {
        0%   { opacity: 0; transform: translateX(40px) scale(0.85); }
        60%  { transform: translateX(-4px) scale(1.02); }
        100% { opacity: 1; transform: translateX(0) scale(1); }
      }
      @keyframes burbujaRespuestaEntrada {
        0%   { opacity: 0; transform: translateX(-40px) scale(0.85); }
        60%  {transform: translateX(4px) scale(1.02); }
        100% { opacity: 1; transform: translateX(0) scale(1); }
      }

      

      @keyframes fotoEntrada {
        /* SIN fade: la foto va de invisible (visibility) a 100% opaca de golpe y se anima solo con movimiento/escala */
        0% {
            opacity: 0;
            transform: scale(0.01) translateY(30px);
            
          }
          60% {
            opacity: 1;
            transform: scale(1.02) translateY(-8px);
            
          }
          80% {
            transform: scale(0.98) translateY(2px);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          
          }
      }

      /* Ocultas hasta que entren en pantalla (el JS les pone data-anim="in") */
      [data-anim="wait"] {
        opacity: 0 !important;
        /* fuera de pantalla / escondidas: sin blur de fondo (no se ve y cuesta pintar) */
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }

      /* BLUR DE BURBUJAS SOLO EN PANTALLA: nacen SIN blur; el observador de visibilidad les pone data-tg-blur al aparecer en pantalla y se lo quita al salir.
         (:not([data-tg-blur]) suma especificidad: gana al backdrop-filter !important de la burbuja sin tocar nada más) */
      html.tg-movil .user-query-bubble-with-background:not([data-tg-blur]),
      html.tg-movil .response-container:not([data-tg-blur]) {
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
      }

      /* entró a pantalla durante el envío de un prompt: aparece sin repetir su animación */
      html body [data-anim][data-sin-anim][data-sin-anim] { animation: none !important; opacity: 1 !important; visibility: visible !important; }

      /* Tu mensaje: entra desde la derecha con un pequeño rebote */
      .user-query-bubble-with-background {
        transform-origin: bottom right !important;
        transition: transform 0.25s ease, background-color 0.25s ease !important;
      }
      .user-query-bubble-with-background[data-anim="in"] {
        animation: burbujaUsuarioEntrada 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) both !important;
        
      }

      /* Tu mensaje RECIÉN ENVIADO: ya NO se anima con CSS; sale volando un clon desde la caja de escribir (ver volarDesdeInput en el JS) */

      /* Fotos adjuntas: aparecen UNA POR UNA (--i = posición, lo pone el JS) */
      .query-file-carousel .scrollable-area > * {
        transform-origin: bottom right !important;
      }
      /* mientras espera su turno: oculta con visibility (nunca con opacity) */
      .query-file-carousel .scrollable-area > [data-anim="wait"] {
        opacity: 1 !important;
        visibility: hidden !important;
      }
      /* ninguna parte de la foto tiene fade ni transición de opacidad */
      .query-file-carousel .scrollable-area > * {
        opacity: 1 !important;
      }
      .query-file-carousel .scrollable-area > * *:not(.file-preview-container) {
        opacity: 1 !important;
        transition-property: none !important;
        animation: none !important;
      }
      .query-file-carousel .scrollable-area > [data-anim="in"] {
        animation: fotoEntrada 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) both !important;
        animation-delay: calc(var(--i, 0) * 140ms) !important;
      }

      /* Respuesta: sube suavemente desde abajo */
      .response-container {
        transform-origin: bottom left !important;
        transition: transform 0.3s ease, background-color 0.3s ease !important;
      }
      .response-container[data-anim="in"] {
        animation: burbujaRespuestaEntrada 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.1s both !important;
      }

      /* Respeta a quien tiene desactivadas las animaciones en su sistema */
      @media (prefers-reduced-motion: reduce) {
        [data-anim="wait"] { opacity: 1 !important; }
        .query-file-carousel .scrollable-area > [data-anim="wait"] { visibility: visible !important; }
        .user-query-bubble-with-background,
        .query-file-carousel .scrollable-area > *,
        .response-container {
          animation: none !important;
          transition: none !important;
        }
      }

      ${reglaFondoBody}

      /* Quitar fondos negros, sombras y degradados del contenedor inferior */
      chat-app, .chat-container, 
      infinite-scroller, .infinite-scroller,
      .bottom-container,  .input-gradient {
        background-color: transparent !important;
        background: transparent !important;
        background-image: none !important;
        box-shadow: none !important;
      }

      /* TUS MENSAJES (PROMPTS) PEGADOS A LA DERECHA DEL TODO */
      user-query, 
      .user-query-container, 
      .query-bubble-with-status {
      color: #ffff !important;
        display: flex !important;
        justify-content: flex-end !important;
        align-items: flex-end !important;
        width: 100% !important;
        margin-left: auto !important;
        margin-right: 0 !important;
      }

      /* EFECTO BLUR EN LA BARRA LATERAL (SIDENAV) */
      bard-sidenav, side-navigation-content, .sidenav-with-history-container {
        background-color: var(--tg-sidebar-bg) !important;
        backdrop-filter: blur(var(--tg-bf14, 14px)) !important;
        -webkit-backdrop-filter: blur(var(--tg-bf14, 14px)) !important;
      }

      .user-query-bubble-with-background {
        background-color: rgba(0, 89, 255, calc(0.7 + var(--tg-sb-extra, 0))) !important;
        backdrop-filter: blur(8px) !important;
        -webkit-backdrop-filter: blur(8px) !important;
        border-radius: 18px 18px 4px 18px !important;

        margin-left: auto !important;
        margin-right: 0 !important;
        padding: 12px 16px !important;
        display: inline-block !important;
      }

      /* SEPARACIÓN ENTRE BLOQUES: el hueco entre la respuesta y tu siguiente mensaje = margen de la respuesta (16px) + este relleno.
         8px es lo que trae Gemini; súbelo (--tg-sep-bloques) para separar más los bloques o bájalo para juntarlos. */
      .conversation-container ~ .conversation-container user-query { padding-top: var(--tg-sep-bloques, 8px); }

      /* MIS RESPUESTAS A LA IZQUIERDA */
      model-response, .model-response-container {
        align-items: flex-start !important;
        width: 100% !important;
      }
      /* separación con TU burbuja (menor = más cerca). Se aplica a model-response y NO a la burbuja de dentro: en móvil model-response tiene
         content-visibility:auto (contención de pintura) y un margen negativo en la burbuja le recortaba el borde de arriba (esquinas cuadradas) */
      model-response { margin-top: var(--tg-sep-burbujas, -6px) !important; }

      .response-container {
        background-color: var(--tg-resp-bg) !important;
        backdrop-filter: blur(8px) !important;
        -webkit-backdrop-filter: blur(8px) !important;
        border-radius: 18px 18px 18px 4px !important;
        max-width: 800px !important;
        margin: 0 auto 16px 0 !important;
        padding: 24px !important;
        box-sizing: border-box !important;
      }

      /* QUITAR DEGRADADOS DE LA BARRA LATERAL */
      .top-gradient-container,
      .top-gradient,
      .bottom-gradient-container,
      .bottom-gradient {
        display: none !important;
        background: none !important;
        background-image: none !important;
        box-shadow: none !important;
        opacity: 0 !important;
        pointer-events: none !important;
      }

      /* Quitar máscaras de desvanecido (fade).
         En vista angosta (media query) Gemini desvanece la parte de arriba del chat con un mask-image en
         .chat-history-scroll-container: ese degradado tapaba lo que hay detrás del header, así que los
         botones y la etiqueta "Gemini Automático" no tenían nada que difuminar (blur). */
      .chat-history-scroll-container,
      .chat-history-scroll-container.lm,
      .chat-history-scroll-container.lm.remove-desktop-scroll-mask,
      .chat-app:has(> top-bar-actions:not(.shrink-to-fit)) .chat-history-scroll-container.lm.remove-desktop-scroll-mask,
      chat-window,
      infinite-scroller,
      .infinite-scroller,
      .overflow-container,
      .chat-history,
      .expandable-section-content,
      side-navigation-content,
      bard-sidenav {
        -webkit-mask-image: none !important;
        mask-image: none !important;
      }

      /* Degradado del área inferior del chat: solo transparente, sin ocultar el input */
      .bottom-container::before,
      .bottom-container::after,
      .input-gradient::before,
      .input-gradient::after {
        background: none !important;
        background-image: none !important;
        box-shadow: none !important;
      }

      /* BLUR EN LA CAJA DE ESCRIBIR (todos los estados: vacío y escribiendo) */
      input-area-v2 .text-input-field,
      input-area-v2 .input-area-fieldset > .text-input-field {
        background: var(--tg-input-bg) !important;
        background-color: var(--tg-input-bg) !important;
        backdrop-filter: blur(10px) !important;
        -webkit-backdrop-filter: blur(10px) !important;
        border-radius: 28px !important;
        box-shadow: 0 4px 14px 0 rgba(0, 0, 0, 0.4) !important; /* sombra corta: cabe dentro del contenedor y no se recorta con borde duro */
      }

      html.tg-blur-baja input-area-v2 .text-input-field:focus-within {
  background: rgba(0, 0, 0, 0.95) !important;
  background-color: rgba(0, 0, 0, 0.95) !important;
}

html[data-tema="claro"].tg-blur-baja input-area-v2 .text-input-field:focus-within {
  background: rgba(255, 255, 255, 0.95) !important;
  background-color: rgba(255, 255, 255, 0.95) !important;
}

      /* Texto legible sobre fondos claros */
      input-area-v2 .ql-editor {
        color: var(--tg-texto) !important;
      }
      input-area-v2 .ql-editor.ql-blank::before {
        color: var(--tg-texto-suave) !important;
      }

      /* BLUR EN ADJUNTOS / CHIPS (gem-attachment) Y ARCHIVOS (new-file-preview-file) */
      gem-attachment,
      gem-attachment.gem-attachment-tile {
        overflow: hidden !important;
        border-radius: 20px !important;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25) !important;
        background: transparent !important;
      }
      .new-file-preview-file, .new-file-preview-container {
        Z-index: -1 !important;
        overflow: hidden !important;
        border-radius: 20px !important;
        box-shadow: 0 0 30px 10px rgba(0, 0, 0, 0.3) !important;
        background: rgba(255, 255, 255, 0.05) !important;
        backdrop-filter: blur(20px) saturate(1.2) !important;
        -webkit-backdrop-filter: blur(20px) saturate(1.2) !important;
        border: 0 !important;
      }

      /* CALIDAD BAJA (sin blur): efecto cristal falso en archivos adjuntos y chips.
         Base azul grisácea más opaca (no blanca) + brillo diagonal + borde de luz arriba, que simulan el vidrio sin backdrop-filter. */
      html.tg-blur-baja .new-file-preview-file,
      html.tg-blur-baja .new-file-preview-container,
      html.tg-blur-baja gem-attachment,
      html.tg-blur-baja gem-attachment.gem-attachment-tile {
        background: linear-gradient(180deg,
          rgba(196, 202, 212, calc(0.80 + var(--tg-sb-extra, 0))) 0%,
          rgba(160, 168, 181, calc(0.80 + var(--tg-sb-extra, 0))) 55%,
          rgba(116, 125, 141, calc(0.84 + var(--tg-sb-extra, 0))) 100%) !important;
        box-shadow:
          inset 0 1px 0 rgba(255, 255, 255, 0.55),
          inset 0 0 0 1px rgba(255, 255, 255, 0.28),
          0 8px 24px rgba(0, 0, 0, 0.26) !important;
        -webkit-backdrop-filter: saturate(1.2) !important;
        backdrop-filter: saturate(1.2) !important;
      }
      /* lo de adentro no repite el fondo (si no, el vidrio se duplica y se ve más claro) */
      html.tg-blur-baja .new-file-preview-container .new-file-preview-file,
      html.tg-blur-baja gem-attachment mat-basic-chip,
      html.tg-blur-baja gem-attachment .mat-mdc-chip {
        background: transparent !important;
        box-shadow: none !important;
      }
      /* lo de adentro (ícono, nombre, etiqueta) siempre al frente y a opacidad completa sobre el degradado */
      .new-file-preview-file > *,
      .new-file-preview-file .luminous-file-icon,
      .new-file-preview-file .filename-label,
      .new-file-preview-file .extension-label {
        position: relative !important;
        z-index: 2 !important;
        opacity: 1 !important;
        visibility: visible !important;
        filter: none !important;
        color: #ffffff !important;
      }
      .new-file-preview-file .luminous-file-icon { filter: drop-shadow(0 2px 5px rgba(0, 0, 0, 0.45)) !important; }
      /* FIX: el botón del archivo tenía z-index:-1 y quedaba DETRÁS del fondo del contenedor (por eso ícono y nombre se veían apagados).
         Ahora va al frente del fondo. */
      .new-file-preview-file {
        position: relative !important;
        z-index: 1 !important;
      }
      /* calidad BAJA, vidrio gris claro: texto blanco con sombra amplia y suave (varias capas, de cerca a lejos) */
      html.tg-blur-baja .new-file-preview-file .filename-label,
      html.tg-blur-baja .new-file-preview-file .extension-label {
        color: #ffffff !important;
        text-shadow:
          0 1px 2px rgba(0, 0, 0, 0.30),
          0 2px 8px rgba(0, 0, 0, 0.40),
          0 4px 18px rgba(0, 0, 0, 0.40),
          0 0 30px rgba(0, 0, 0, 0.28) !important;
        font-weight: 500 !important;
      }

      gem-attachment mat-basic-chip,
      gem-attachment .mat-mdc-chip {
        overflow: hidden !important;
        border-radius: inherit !important;
        backdrop-filter: blur(20px)  !important;
        -webkit-backdrop-filter: blur(20px)  !important;
        box-shadow: none !important;
      }
      gem-attachment .mat-mdc-chip-focus-overlay,
      gem-attachment .mat-mdc-chip-action,
      gem-attachment .mat-ripple {
        border-radius: inherit !important;
        overflow: hidden !important;
      }
      gem-attachment .gem-attachment-icon,
      gem-attachment .gem-attachment-icon img,
      gem-attachment gem-icon {
        filter: drop-shadow(0 2px 5px rgba(0, 0, 0, 0.45)) !important;
      }
      gem-attachment .gem-attachment-text,
      .new-file-preview-file .extension-label,
      .new-file-preview-file .filename-label {
        text-shadow: 0 2px 4px rgba(0, 0, 0, 0.6) !important;
      }

      /* Contenedores externos e internos transparentes para no tapar el blur */
      .input-area-container,
      input-area-v2,
      input-area-v2 .input-area,
      .input-area-fieldset,
      .text-input-field-main-area,
      .text-input-field_textarea-inner,
      .textarea-wrapper,
      rich-textarea,
      .ql-editor,
      .leading-actions-wrapper,
      .trailing-actions-wrapper,
      .model-picker-container,
      new-model-picker-glow,
      .glow-content,
      .input-buttons-wrapper-bottom {
        background: transparent !important;
        background-color: transparent !important;
        box-shadow: none !important;
      }

    /* EDITOR DE MENSAJE: 1 línea, varias líneas o con adjuntos.
       El azul con blur es UNA sola capa; la capa oscura de adentro va dibujada con ::after DENTRO de esa misma caja
       (inset fijo), así nunca puede sobresalir. El .edit-form de Gemini queda transparente y sin margen. */
user-query .query-content.edit-mode {
  position: relative !important;
  isolation: isolate !important;
  /* mismo color que la burbuja: si el usuario la personalizó usa --tg-burbuja-bg; si no, el azul original */
  background-color: var(--tg-burbuja-bg, rgba(0, 89, 255, calc(0.7 + var(--tg-sb-extra, 0)))) !important;
  color: var(--tg-burbuja-texto, #fff) !important;
  -webkit-backdrop-filter: blur(8px) !important;
  backdrop-filter: blur(8px) !important;
  border-radius: 18px 18px 4px 18px !important;
  border: 0 !important;
  box-shadow: none !important;
  overflow: hidden !important;
  box-sizing: border-box !important;
  max-width: 100% !important;
}
user-query .query-content.edit-mode::after {
  content: '' !important;
  position: absolute !important;
  inset: 6px !important;
  z-index: -1 !important;
  pointer-events: none !important;
  background: rgba(0, 0, 0, 0.25) !important;
  border-radius: 14px 14px 2px 14px !important;
}
/* calidad BAJA (sin blur): la capa de adentro más opaca */
html.tg-blur-baja user-query .query-content.edit-mode::after {
  background: rgba(0, 0, 0, 0.45) !important;
}
user-query .query-content.edit-mode .edit-form,
user-query .edit-form.rich-edit-form {
  background: transparent !important;
  background-color: transparent !important;
  border: 0 !important;
  outline: 0 !important;
  box-shadow: none !important;
  border-radius: inherit !important;
  margin: 0 !important;
  padding: clamp(10px, 1.7vh, 16px) clamp(14px, 4vw, 18px) !important; /* aire dinámico arriba/abajo y a los lados */
  max-width: 100% !important;
  box-sizing: border-box !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}
/* ALINEACIÓN Y TAMAÑO DEL EDITOR (todas las vistas):
   - texto SIEMPRE a la izquierda
   - la caja se ajusta al contenido (mínimo cómodo, máximo = ancho disponible)
   - con textos largos NO crece sin límite: tope de ~6 líneas / 34% de la pantalla y el texto scrollea por dentro (sin barra) */
user-query .query-content.edit-mode {
  width: fit-content !important;
  min-width: min(280px, 100%) !important;
  max-width: 100% !important;
  align-self: flex-end !important;
}
user-query .query-content.edit-mode :is(.edit-container, .edit-form, rich-textarea, .ql-editor, .ql-editor p) {
  text-align: left !important;
  justify-content: flex-start !important;
  align-items: flex-start !important;
}
user-query .query-content.edit-mode rich-textarea.edit-rich-textarea {
  --textarea-max-rows: 6 !important;
  display: block !important;
  width: 100% !important;
  min-height: 0 !important;
}
user-query .query-content.edit-mode .ql-editor {
  min-height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  line-height: 1.45 !important;
  font-size: clamp(14px, 3.9vw, 16px) !important;
  max-height: min(34vh, 240px) !important;
  overflow-y: auto !important;
  overflow-x: hidden !important;
  overflow-wrap: anywhere !important;
  scrollbar-width: none !important;
}
user-query .query-content.edit-mode .ql-editor::-webkit-scrollbar { display: none !important; }
user-query .query-content.edit-mode .ql-editor p { margin: 0 !important; }
user-query .query-content.edit-mode .edit-form { min-height: 0 !important; overflow: visible !important; }
/* SIN ESPACIO VACÍO A LA IZQUIERDA DEL TEXTO: se anula cualquier sangría, margen o relleno heredado de Gemini/Quill
   (el único relleno es el del .edit-form, que es simétrico) */
user-query .query-content.edit-mode,
user-query .query-content.edit-mode :is(.edit-container, rich-textarea, .ql-editor, .ql-editor p, .ql-clipboard) {
  margin-left: 0 !important;
  margin-inline-start: 0 !important;
  padding-left: 0 !important;
  padding-inline-start: 0 !important;
  text-indent: 0 !important;
}
user-query .query-content.edit-mode .edit-form :is(*) {
  margin-inline-start: 0 !important;
  padding-inline-start: 0 !important;
  text-indent: 0 !important;
}
user-query .query-content.edit-mode::after { inset: clamp(3px, 0.7vh, 6px) !important; }

/* ESPACIADO DINÁMICO ENTRE ADJUNTOS, EDITOR Y BOTONES: nada queda pegado (el espacio crece o se achica con el alto de la pantalla) */
user-query-content .user-query-container.edit-mode {
  display: flex !important;
  flex-direction: column !important;
  align-items: flex-end !important;
  gap: clamp(10px, 1.8vh, 18px) !important;
  width: 100% !important;
  box-sizing: border-box !important;
  padding-bottom: clamp(8px, 1.5vh, 16px) !important;
  padding-inline: clamp(12px, 4vw, 20px) !important; /* margen a AMBOS lados: el editor ya no topa con el borde izquierdo */
}
user-query-content .user-query-container.edit-mode > .edit-container { align-self: flex-end !important; max-width: 100% !important; }
/* texto (y cursor) del editor con el color de texto de la burbuja personalizada */
user-query .query-content.edit-mode .edit-form *:not(button):not(button *):not(svg):not(path):not(img) {
  color: var(--tg-burbuja-texto, #fff) !important;
  caret-color: var(--tg-burbuja-texto, #fff) !important;
}
/* BOTONES DEL EDITOR (Cancelar / Actualizar): píldoras con el estilo de la interfaz de la extensión, un poco más abajo */
.edit-container,
.edit-container .edit-button-area {
  background: transparent !important;
  background-color: transparent !important;
  box-shadow: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}
.edit-container .edit-button-area {
  margin-top: 0 !important; /* el espacio lo da el gap del contenedor */
  display: flex !important;
  justify-content: flex-end !important;
  flex-wrap: wrap !important;
  gap: clamp(6px, 1.2vh, 10px) clamp(8px, 2.2vw, 12px) !important;
}
.edit-container .edit-button-area gem-button,
.edit-container .edit-button-area gem-button .mdc-button__label {
  background: transparent !important;
  background-color: transparent !important;
}
.edit-container .edit-button-area gem-button button.mdc-button {
  min-height: clamp(34px, 5.2vh, 40px) !important;
  height: clamp(34px, 5.2vh, 40px) !important;
  padding: 0 clamp(12px, 3.6vw, 18px) !important;
  font-size: clamp(13px, 3.5vw, 14px) !important;
  border-radius: 9999px !important;
  border: 0 !important;
  background: var(--tg-input-bg) !important;
  background-color: var(--tg-input-bg) !important;
  -webkit-backdrop-filter: blur(10px) !important;
  backdrop-filter: blur(10px) !important;
  box-shadow: none !important;
  overflow: hidden !important;
}
.edit-container .edit-button-area gem-button button.mdc-button :where(.mdc-button__label, .gem-button-content, .gds-body-m, span) {
  color: var(--tg-texto) !important;
}
.edit-container .edit-button-area gem-button button.mdc-button :is(.mdc-button__ripple, .mat-mdc-button-ripple, .mat-mdc-button-persistent-ripple) {
  border-radius: 9999px !important;
}
/* Actualizar deshabilitado: se ve apagado, pero con el mismo estilo */
.edit-container .edit-button-area gem-button.gem-button-disabled button.mdc-button {
  opacity: 0.55 !important;
}

      /* ============================================================
   FIX: imágenes adjuntas encimadas con la burbuja azul
   Reemplaza el bloque viejo:
     .query-file-carousel, .scrollable-area { transform: scale(1.5) ... }
   (ese scale se aplicaba 2 veces, porque .scrollable-area está dentro del carrusel,
    y además no ocupaba espacio real, por eso se montaba sobre el texto)
   ============================================================ */

/* 1) Los contenedores .user-query-container (hay 3 anidados) estaban en fila:
      ahora van en columna -> primero las fotos, debajo la burbuja, todo a la derecha */
user-query,
user-query .user-query-container {
  flex-direction: column !important;
  align-items: flex-end !important;
  justify-content: flex-start !important;
}

/* 2) Envoltorio externo de las fotos: ancho completo y sin recorte de 112px */
user-query .file-preview-container:has(> .query-file-carousel) {
  width: 100% !important;
  height: auto !important;
  overflow: visible !important;
  border-radius: 0 !important;
  padding-top: 6px !important;
}

/* 3) Carrusel: SIN transform, ocupa su espacio real */
.query-file-carousel,
.query-file-carousel .scrollable-area {
  transform: none !important;
  overflow: visible !important;
}
/* 3b) NADA RECORTA LA ANIMACIÓN DE LAS FOTOS/VIDEOS GRANDES.
       Gemini le pone a cada turno de la conversación content-visibility: auto (+ contain-intrinsic-size), y eso activa
       "paint containment": todo lo que se sale de la caja del turno se recorta. La animación de entrada (fotoEntrada: rebote
       con scale 1.02 / translateY(-8px) y arranque desde abajo) sale unos píxeles de esa caja, y mientras más grande es la foto
       más se nota el corte (sobre todo arriba). Solo se quita en los turnos que traen fotos/videos (así los chats largos sin
       multimedia conservan la optimización de Gemini). */
.conversation-container[data-tg-media],
.conversation-container.turn-content-visibility[data-tg-media] {
  content-visibility: visible !important;
  contain: none !important;
  overflow: visible !important;
}
/* y los contenedores del mensaje que envuelven al carrusel tampoco recortan (la foto con su caja redonda sigue en
   .file-preview-container, que conserva su overflow: hidden para el borde redondeado) */
user-query[data-tg-media],
user-query[data-tg-media] user-query-content,
user-query[data-tg-media] .user-query-container,
user-query[data-tg-media] .query-content,
.query-file-carousel,
user-query-file-carousel,
user-query-file-preview {
  overflow: visible !important;
  contain: none !important;
  content-visibility: visible !important;
}
.query-file-carousel {
  display: flex !important;
  justify-content: flex-end !important;
  width: 100% !important;
  margin: 0 0 10px 0 !important;
}
.query-file-carousel .scrollable-area {
  display: flex !important;
  flex-wrap: wrap !important;          /* si no caben, bajan de línea en vez de montarse */
  justify-content: flex-end !important;
  align-items: flex-end !important;
  gap: 10px !important;
  padding-top: 6px !important;
  white-space: normal !important;
  max-width: 100% !important;
}
.query-file-carousel .scrollable-area > * {
  flex: 0 0 auto !important;
}

/* 4) TAMAÑO ADAPTATIVO: pocas fotos = grandes, muchas fotos = más pequeñas.
      El JS (ajustarCarruseles) calcula --tam para cada carrusel según cuántas fotos
      tiene y cuánto ancho hay disponible. Si aun así no caben, bajan de línea. */
.query-file-carousel user-query-file-preview .file-preview-container {
  max-width: calc(100vw - 24px) !important;
  width: var(--tam, 168px) !important;
  height: var(--tam, 168px) !important;
  border-radius: 16px !important;
  overflow: hidden !important;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25) !important;
  transition: width 0.25s ease, height 0.25s ease !important;
}
/* 4a) UNA SOLA foto/video: se muestra completa, con su proporción real (sin recortar) y del mayor tamaño que cabe en la interfaz.
       El JS (ajustarCarrusel) mide la imagen y pone --tam-w / --tam-h en el carrusel; mientras no se sabe su medida, queda el cuadrado normal. */
.query-file-carousel .scrollable-area[data-tg-unica] > * {
  max-width: 100% !important;
}
.query-file-carousel .scrollable-area[data-tg-unica] user-query-file-preview .file-preview-container {
  width: var(--tam-w, var(--tam, 168px)) !important;
  height: var(--tam-h, var(--tam, 168px)) !important;
  max-width: 100% !important;
  border-radius: 20px !important;
}
.query-file-carousel .preview-image-button,
.query-file-carousel .preview-image-button.large-preview-image {
  width: 100% !important;
  height: 100% !important;
  max-width: none !important;
  max-height: none !important;
  padding: 0 !important;
  border: 0 !important;
  background: none !important;
  display: block !important;
}
.query-file-carousel .preview-image {
  width: 100% !important;
  height: 100% !important;
  max-height: none !important;
  object-fit: cover !important;
  display: block !important;
}

/* 4b) VIDEOS / FOTOS: quitar el degradado oscuro (fade) y la franja cortada.
       Gemini pone encima de la miniatura un ::before con degradado negro y un
       overlay al pasar el mouse; con el tamaño forzado quedaba a medias.
       Aquí se eliminan todos los overlays y el video/miniatura rellena el cuadro completo. */
.query-file-carousel :is(.file-preview-container, .preview-video-button, .preview-image-button,
                         .video-preview-img-container, .new-file-preview-file, .embedded-video-thumbnail)::before,
.query-file-carousel :is(.file-preview-container, .preview-video-button, .preview-image-button,
                         .video-preview-img-container, .new-file-preview-file, .embedded-video-thumbnail)::after {
  content: none !important;
  display: none !important;
  background: none !important;
  transition: none !important;
}
.query-file-carousel .scrollable-area *:not(.new-file-preview-file, .new-file-preview-file *) {
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  filter: none !important;
  -webkit-mask-image: none !important;
  mask-image: none !important;
}
.query-file-carousel .preview-video-button,
.query-file-carousel .preview-video-button.large-preview-video {
  width: 100% !important;
  height: 100% !important;
  max-width: none !important;
  max-height: none !important;
  padding: 0 !important;
  border: 0 !important;
  background: none !important;
  display: block !important;
  position: relative !important;
  overflow: hidden !important;
}
.query-file-carousel .video-preview-img-container {
  display: block !important;
  position: relative !important;
  width: 100% !important;
  height: 100% !important;
}
.query-file-carousel .video-preview-img-container img,
.query-file-carousel .preview-video-button > img,
.query-file-carousel .preview-video-button video {
  width: 100% !important;
  height: 100% !important;
  max-height: none !important;
  object-fit: cover !important;
  display: block !important;
  border-radius: 0 !important;
}

/* 4c) MENSAJES LARGOS (colapsados): camuflar el degradado y el botón de "expandir".
       Gemini tapa el final de la última línea con un degradado oscuro (.luminous-expand-fade)
       y un botón con fondo oscuro (.luminous-toggle-pill). Aquí:
       - se quita el degradado y el fondo del botón (queda solo la flechita)
       - el texto de la última línea se desvanece hacia el color REAL de la burbuja con una máscara,
         así no hay ningún bloque de otro color encima. */
.user-query-bubble-with-background .luminous-expand-fade {
  display: none !important;
}
.user-query-bubble-with-background .luminous-toggle-pill,
.user-query-bubble-with-background .luminous-toggle-button {
  background: transparent !important;
  background-color: transparent !important;
  box-shadow: none !important;
  color: #ffffff !important;
}
.user-query-bubble-with-background .luminous-toggle-pill gem-icon,
.user-query-bubble-with-background .luminous-toggle-pill mat-icon {
  color: #ffffff !important;
}
.user-query-bubble-with-background:has(.luminous-toggle-container) .query-text.collapsed {
  -webkit-mask-image:
    linear-gradient(#000, #000),
    linear-gradient(to right, #000 calc(100% - 5.5rem), transparent calc(100% - 2.2rem));
  mask-image:
    linear-gradient(#000, #000),
    linear-gradient(to right, #000 calc(100% - 5.5rem), transparent calc(100% - 2.2rem));
  -webkit-mask-size: 100% calc(100% - var(--line-height, 1.5em)), 100% var(--line-height, 1.5em);
  mask-size: 100% calc(100% - var(--line-height, 1.5em)), 100% var(--line-height, 1.5em);
  -webkit-mask-position: top, bottom;
  mask-position: top, bottom;
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
}

/* 6) BARRA SUPERIOR DERECHA
       - se oculta el botón "Actualizar" (upsell)
       - el botón de los 3 puntitos recibe fondo redondo con blur, igual que la caja de escribir */
top-bar-actions .buttons-container.adv-upsell,
top-bar-actions g1-dynamic-upsell-button {
  display: none !important;
}
/* mismo estilo redondo para TODOS los botones de icono de la barra superior:
   3 puntitos, lápiz de "nuevo chat" y menú hamburguesa (esquina izquierda en ventana angosta) */
.top-bar-actions:not(.lm-enabled) button.mat-mdc-icon-button:not(.lm-enabled),
.side-nav-menu-button:not(.lm-enabled) button.mat-mdc-icon-button:not(.lm-enabled),
chat-app-side-nav-menu-button:not(.lm-enabled) button.mat-mdc-icon-button:not(.lm-enabled) {
  width: 44px !important;
  height: 44px !important;
  padding: 0 !important;
  border-radius: 50% !important;
  background: var(--tg-input-bg) !important;
  background-color: var(--tg-input-bg) !important;
  backdrop-filter: blur(10px) !important;
  -webkit-backdrop-filter: blur(10px) !important;
  box-shadow: none !important;
  overflow: hidden !important;
  align-items: center !important;
  justify-content: center !important;
  transition: transform 0.2s ease !important;
}
/* (sin display: Gemini oculta algunos de estos botones con display:none y así se respeta) */
top-bar-actions conversation-actions-icon button.mat-mdc-icon-button {
  display: inline-flex !important;
}

top-bar-actions button.mat-mdc-icon-button .mat-mdc-button-persistent-ripple,
top-bar-actions button.mat-mdc-icon-button .mat-mdc-button-ripple,
.side-nav-menu-button button.mat-mdc-icon-button .mat-mdc-button-persistent-ripple,
.side-nav-menu-button button.mat-mdc-icon-button .mat-mdc-button-ripple {
  border-radius: 50% !important;
}
top-bar-actions button.mat-mdc-icon-button mat-icon,
top-bar-actions button.mat-mdc-icon-button gem-icon,
.side-nav-menu-button button.mat-mdc-icon-button mat-icon,
.side-nav-menu-button button.mat-mdc-icon-button gem-icon {
  color: var(--tg-texto) !important;
}

/* 6b) ETIQUETA "Gemini Automático" (selector de modo de la barra superior, vista angosta):
       misma píldora redonda translúcida que los botones de arriba */

top-bar-actions .left-section button.mat-mdc-button,
top-bar-actions .center-section button.mat-mdc-button {
  min-height: 44px !important;
  height: 44px !important;
  padding: 0 16px !important;
  border-radius: 9999px !important;
  background: var(--tg-input-bg) !important;
  background-color: var(--tg-input-bg) !important;
  backdrop-filter: blur(10px) !important;
  -webkit-backdrop-filter: blur(10px) !important;
  box-shadow: none !important;
  overflow: hidden !important;
  transition: transform 0.2s ease !important;
}
@media (hover: hover) {
top-bar-actions bard-mode-switcher button:hover,
top-bar-actions [data-test-id="bard-mode-menu-button"]:hover {
  transform: scale(1.04) !important;
}
}
top-bar-actions bard-mode-switcher button .mat-mdc-button-persistent-ripple,
top-bar-actions bard-mode-switcher button .mat-mdc-button-ripple {
  border-radius: 9999px !important;
}
top-bar-actions bard-mode-switcher button,
top-bar-actions bard-mode-switcher button :where(span, mat-icon, gem-icon) {
  color: var(--tg-texto) !important;
}

/* 6c) ETIQUETA "Gemini Automático" DEL HEADER (vista angosta): el selector de modo aparece fuera de la caja de escribir
       (junto al menú hamburguesa). Todo selector de modo que NO esté dentro de input-area-v2 recibe la misma píldora
       redonda con fondo translúcido y blur que los demás botones del header. */
bard-mode-switcher:not(:is(input-area-v2 *)) :is(.pill-ui-logo-container, .gem-menu-redesign) {
  background: transparent !important;
  background-color: transparent !important;
  box-shadow: none !important;
  border: 0 !important;
}
bard-mode-switcher:not(:is(input-area-v2 *)) button
 {
  display: inline-flex !important;
  align-items: center !important;
  min-height: 44px !important;
  height: 44px !important;
  padding: 0 16px !important;
  border-radius: 9999px !important;
  border: 0 !important;
  background: var(--tg-input-bg) !important;
  background-color: var(--tg-input-bg) !important;
  background-image: none !important;
  backdrop-filter: blur(10px) !important;
  -webkit-backdrop-filter: blur(10px) !important;
  box-shadow: none !important;
  overflow: hidden !important;
  transition: transform 0.2s ease !important;
}
@media (hover: hover) {
bard-mode-switcher:not(:is(input-area-v2 *)) button:hover {
  transform: scale(1.04) !important;
}
}
bard-mode-switcher:not(:is(input-area-v2 *)) button :is(.mat-mdc-button-persistent-ripple, .mdc-button__ripple, .mat-mdc-button-ripple) {
  border-radius: 9999px !important;
}
bard-mode-switcher:not(:is(input-area-v2 *)) button :is(.picker-primary-text, .picker-secondary-text, span, mat-icon, gem-icon) {
  color: var(--tg-texto) !important;
}
bard-mode-switcher:not(:is(input-area-v2 *)) button .picker-secondary-text {
  opacity: 0.7;
}

/* 6d) VISTA ANGOSTA (media query de Gemini): header y menú lateral */
/* una sola capa de fondo en la etiqueta: todo lo que la rodea queda sin fondo (el JS marca además cualquier capa opaca extra) */
.side-nav-menu-button,
.side-nav-menu-button.with-pill-ui,
top-bar-actions,
top-bar-actions .top-bar-actions,
top-bar-actions .left-section,
top-bar-actions .center-section,
bard-mode-switcher:not(:is(input-area-v2 *)),
bard-mode-switcher:not(:is(input-area-v2 *)) :is(.mdc-button__label, .logo-pill-label-container, .input-area-switch-label) {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  box-shadow: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}
[data-tg-sin-fondo] {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  box-shadow: none !important;
  border-color: transparent !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}
/* MENÚ LATERAL: estas reglas SOLO aplican en escritorio; en vista angosta (9:16) no se toca el menú lateral */
@media (min-width: 960px) {
.mat-drawer.mat-sidenav,
mat-sidenav,
[data-tg-capa="blur"] {
  background: var(--tg-sidebar-bg) !important;
  background-color: var(--tg-sidebar-bg) !important;
  background-image: none !important;
  -webkit-backdrop-filter: blur(var(--tg-bf14, 14px)) !important;
  backdrop-filter: blur(var(--tg-bf14, 14px)) !important;
}
/* una sola capa con blur: las de dentro quedan sin fondo (un blur dentro de otro no ve la imagen de fondo) */
.mat-drawer.mat-sidenav .mat-drawer-inner-container,
.mat-drawer.mat-sidenav bard-sidenav,
.mat-drawer.mat-sidenav side-navigation-content,
.mat-drawer.mat-sidenav .sidenav-with-history-container,
mat-sidenav bard-sidenav,
mat-sidenav side-navigation-content,
mat-sidenav .sidenav-with-history-container,
[data-tg-capa="limpia"] {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}
}
/* DIVS DE GEMINI QUE TAPAN EL FADE: sin fondo ni degradé propio (los botones sí se quedan, solo se les quita lo de los contenedores) */
.lm-glow { display: none !important; }
top-bar-actions, top-bar-actions .top-bar-actions, top-bar-actions .left-section, top-bar-actions .center-section,
top-bar-actions .right-section, top-bar-actions .buttons-container,
.side-nav-menu-button, .side-nav-menu-button .menu-button-wrapper, chat-app-side-nav-menu-button, side-nav-menu-button,
.top-bar-actions::before, .top-bar-actions::after, top-bar-actions::before, top-bar-actions::after {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  box-shadow: none !important;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  -webkit-mask-image: none !important;
  mask-image: none !important;
}
/* botones del header POR ENCIMA del fade (el fade queda detrás) */
.side-nav-menu-button, top-bar-actions { z-index: 6 !important; }

/* HEADER EN VISTA ANGOSTA: todo en una fila, centrado vertical, mismo margen a izquierda y derecha y mismo espacio entre piezas */
@media (max-width: 959.98px) {
  top-bar-actions .top-bar-actions {
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    column-gap: 12px !important;
    padding-inline: 12px !important;
    box-sizing: border-box !important;
  }
  top-bar-actions .left-section {
    display: flex !important;
    align-items: center !important;
    gap: 12px !important;
    margin: 0 !important;
  }
  top-bar-actions .left-section > *,
  top-bar-actions .right-section > * { margin-block: 0 !important; align-self: center !important; }
  top-bar-actions .left-section bard-mode-switcher,
  .side-nav-menu-button bard-mode-switcher { margin-inline-start: 0 !important; }
  .side-nav-menu-button {
    display: flex !important;
    align-items: center !important;
    gap: 12px !important;
    margin: 0 !important;
  }
  /* el aro blanco de foco del botón de menú no debe verse pegado a la píldora */
  .side-nav-menu-button button:focus, .side-nav-menu-button button:focus-visible { outline: none !important; }
  top-bar-actions .right-section {
    display: flex !important;
    align-items: center !important;
    gap: 12px !important;
    margin: 0 !important;
  }
  /* sin barra de scroll visible en vista angosta: reserva ~15px a la derecha, recorta los botones del header y se les monta encima */
  html, body, chat-window, main, infinite-scroller, #chat-history, .chat-history, .chat-history-scroll-container {
    scrollbar-width: none !important;
    -ms-overflow-style: none !important;
  }
  html::-webkit-scrollbar, body::-webkit-scrollbar, chat-window::-webkit-scrollbar, main::-webkit-scrollbar,
  infinite-scroller::-webkit-scrollbar, #chat-history::-webkit-scrollbar, .chat-history::-webkit-scrollbar,
  .chat-history-scroll-container::-webkit-scrollbar { width: 0 !important; height: 0 !important; display: none !important; }
  /* el header no debe recortar a sus botones */
  top-bar-actions, top-bar-actions .top-bar-actions, top-bar-actions .right-section, top-bar-actions .left-section { overflow: visible !important; }
  top-bar-actions .right-section .buttons-container:not(:has(button)),
  top-bar-actions .right-section .buttons-container.hidden { display: none !important; }
  /* sin aro blanco de foco en los botones del header */
  top-bar-actions button:focus-visible, top-bar-actions button:focus { outline: none !important; box-shadow: none !important; }
  top-bar-actions .mat-focus-indicator::before, top-bar-actions .mat-focus-indicator::after { border: 0 !important; display: none !important; }
  top-bar-actions .buttons-container:not(.hidden):not(:empty) {
    display: flex !important;
    align-items: center !important;
    gap: 12px !important;
    margin: 0 !important;
  }
  /* VISTA ANGOSTA: el chat sube hasta topar arriba del todo (top: 0).
     Gemini deja 68px de padding-top en <chat-app> para el header, pero el header (botón de menú y botones de arriba) ya es
     position:fixed, así que flota encima del chat y no necesita ese hueco. Se quita el hueco y esos 68px pasan al scroller
     del chat: el primer mensaje arranca debajo del header y, al hacer scroll, los mensajes se pierden por detrás de él (con el fade).
     OJO: NO se toca la altura de mat-sidenav-container / side-navigation-v2: Gemini los deja colapsados (height:0; z-index:987) y con
     fondo opaco, y si se estiran tapan TODA la pantalla (pantalla negra). Tampoco se cambia el position del header (ya es fixed). */
  chat-app { padding-top: 0 !important; }
  infinite-scroller.chat-history { padding-top: 68px !important; scroll-padding-top: 68px !important; }
}

/* 7) IA PROCESANDO EL PROMPT: sin la caja grande oscura.
       "Procesando" = el contenedor aún no tiene texto de respuesta ni el pie .response-footer.complete.
       Mientras tanto la caja desaparece y solo queda una pastillita pequeña con los tres puntitos
       animados, pegada a la izquierda (donde irá la respuesta). Cuando llega el texto, la caja
       normal de la respuesta vuelve a aparecer sola. */
.response-container[data-tg-cargando][data-tg-cargando] {
  background: transparent !important;
  background-color: transparent !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  box-shadow: none !important;
  border: 0 !important;
  padding: 0 !important;
  width: fit-content !important;
  max-width: 100% !important;
  min-height: 0 !important;
  margin: 12px auto 12px 0 !important;
}
/* LOS TRES PUNTITOS DE CARGA: se buscan donde estén (no dependen de .response-container).
   - el propio <thinking-dots-animation> es la burbuja: mismo estilo que las respuestas, a la izquierda
   - el JS (marcarPuntosCarga) marca con data-tg-puntos a todos sus contenedores para quitarles el centrado
     de Gemini (margin auto / max-width) y pegarlos a la izquierda; al desaparecer los puntos se desmarcan */
thinking-dots-animation:not(.response-container-header *) {
  display: inline-flex !important;
  flex: 0 0 auto !important;
  width: max-content !important;
  min-width: 72px !important;
  max-width: 100% !important;
  height: auto !important;
  align-items: center !important;
  justify-content: center !important;
  align-self: flex-start !important;
  position: static !important;
  transform: none !important;
  opacity: 1 !important;
  visibility: visible !important;
  margin: 12px auto 12px 0 !important;
  padding: 16px 22px !important;
  box-sizing: border-box !important;
  border-radius: 18px 18px 18px 4px !important;
  background: var(--tg-resp-bg) !important;
  backdrop-filter: blur(8px) !important;
  -webkit-backdrop-filter: blur(8px) !important;
  color: var(--tg-texto) !important;
}
[data-tg-puntos] {
  display: flex !important;
  flex-direction: row !important;
  align-items: center !important;
  justify-content: flex-start !important;
  width: fit-content !important;
  max-width: 100% !important;
  height: auto !important;
  min-height: 0 !important;
  margin: 0 auto 0 0 !important;
  padding: 0 !important;
  overflow: visible !important;
  opacity: 1 !important;
  visibility: visible !important;
  transform: none !important;
  background: none !important;
  box-shadow: none !important;
  border: 0 !important;
  -webkit-mask-image: none !important;
  mask-image: none !important;
}

/* TEXTO DE ESTADO JUNTO A LOS PUNTITOS ("Organizing project focus shift"...): todo va DENTRO de una sola burbuja.
   El JS marca con data-tg-burbuja al contenedor más chico que trae los puntitos y el texto. */
[data-tg-puntos][data-tg-burbuja] {
  display: inline-flex !important;
  flex-direction: row !important;
  align-items: center !important;
  justify-content: flex-start !important;
  gap: 14px !important;
  width: fit-content !important;
  max-width: min(100%, 640px) !important;
  margin: 12px auto 12px 0 !important;
  padding: 16px 22px !important;
  box-sizing: border-box !important;
  border-radius: 18px 18px 18px 4px !important;
  background: var(--tg-resp-bg) !important;
  backdrop-filter: blur(8px) !important;
  -webkit-backdrop-filter: blur(8px) !important;
  color: var(--tg-texto) !important;
  white-space: nowrap !important;
  flex-wrap: nowrap !important;
}
[data-tg-burbuja] *:not(thinking-dots-animation *) {
  white-space: nowrap !important;
  width: auto !important;
  max-width: none !important;
  min-width: 0 !important;
  flex: 0 0 auto !important;
}
[data-tg-burbuja] thinking-dots-animation:not(.response-container-header *) {
  background: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  padding: 0 !important;
  margin: 0 !important;
  min-width: 0 !important;
  flex: 0 0 auto !important;
}
[data-tg-burbuja] :not(thinking-dots-animation):not(thinking-dots-animation *) {
  color: var(--tg-texto) !important;
  -webkit-text-fill-color: var(--tg-texto) !important;
  text-align: left !important;
  margin-top: 0 !important;
  margin-bottom: 0 !important;
}
/* contenedores de controles/estado vacíos: que no ocupen espacio */
.response-container[data-tg-cargando][data-tg-cargando] .response-container-header-controls {
  display: none !important;
}
/* contenido vacío de la respuesta: que no ocupe espacio ni muestre nada hasta que llegue el texto */
.response-container[data-tg-cargando][data-tg-cargando] :is(.presented-response-container, .response-container-content) {
  margin: 0 !important;
  padding: 0 !important;
  min-height: 0 !important;
}

/* 8) "Gemini Automático" (selector de modo dentro de la caja de escribir): sin fondo ni blur propio */
input-area-v2 bard-mode-switcher button,
input-area-v2 bard-mode-switcher .pill-ui-logo-container,
input-area-v2 bard-mode-switcher .mdc-button__ripple,
input-area-v2 bard-mode-switcher .mat-mdc-button-persistent-ripple,
input-area-v2 .model-picker-container button,
input-area-v2 new-model-picker-glow .glow-content {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  box-shadow: none !important;
  border: 0 !important;
}

/* 9) BOTONES COPIAR Y EDITAR DEBAJO DE TU MENSAJE: mismo fondo redondo con blur que los botones de la barra superior */
.luminous-actions-container {
  display: flex !important;
  align-items: center !important;
  justify-content: flex-end !important;
  gap: 8px !important;
  /* aparecen/desaparecen con escala desde la derecha */
  transform-origin: right center !important;
  transform: scale(0) !important;
  opacity: 0 !important;
  visibility: visible !important;
  pointer-events: none !important;
  transition: transform 0.28s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease !important;
}
user-query:hover .luminous-actions-container,
.luminous-actions-container:hover,
.luminous-actions-container:focus-within {
  transform: scale(1) !important;
  opacity: 1 !important;
  pointer-events: auto !important;
}
/* en pantallas táctiles (sin hover) se quedan siempre visibles */
@media (hover: none) {
  .luminous-actions-container { transform: scale(1) !important; opacity: 1 !important; pointer-events: auto !important; }
}
@media (prefers-reduced-motion: reduce) {
  .luminous-actions-container { transition: none !important; }
}
gem-icon-button[data-test-id="prompt-copy-button"],
gem-icon-button[data-test-id="prompt-edit-button"] {
  width: 36px !important;
  height: 36px !important;
  min-width: 36px !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  border-radius: 50% !important;
  background: var(--tg-input-bg) !important;
  background-color: var(--tg-input-bg) !important;
  backdrop-filter: blur(10px) !important;
  -webkit-backdrop-filter: blur(10px) !important;
  box-shadow: none !important;
  overflow: hidden !important;
  transition: transform 0.2s ease !important;
}
gem-icon-button[data-test-id="prompt-copy-button"] button,
gem-icon-button[data-test-id="prompt-edit-button"] button {
  width: 36px !important;
  height: 36px !important;
  padding: 0 !important;
  border-radius: 50% !important;
  background: transparent !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
}
@media (hover: hover) {
gem-icon-button[data-test-id="prompt-copy-button"]:hover,
gem-icon-button[data-test-id="prompt-edit-button"]:hover {
  transform: scale(1.08) !important;
}
}
gem-icon-button[data-test-id="prompt-copy-button"] .mat-mdc-button-persistent-ripple,
gem-icon-button[data-test-id="prompt-copy-button"] .mat-mdc-button-ripple,
gem-icon-button[data-test-id="prompt-edit-button"] .mat-mdc-button-persistent-ripple,
gem-icon-button[data-test-id="prompt-edit-button"] .mat-mdc-button-ripple {
  border-radius: 50% !important;
}
gem-icon-button[data-test-id="prompt-copy-button"] :where(mat-icon, gem-icon),
gem-icon-button[data-test-id="prompt-edit-button"] :where(mat-icon, gem-icon) {
  color: var(--tg-texto) !important;
}

/* 10) "CREANDO TU IMAGEN…": texto en UNA sola línea y dentro de la burbuja (junto al indicador de carga).
       El JS (marcarCreando) marca el texto con data-tg-creando-texto y su contenedor con data-tg-creando-caja. */
[data-tg-creando-caja] {
  display: inline-flex !important;
  flex-direction: row !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  justify-content: flex-start !important;
  gap: 12px !important;
  width: max-content !important;
  max-width: 100% !important;
  height: auto !important;
  padding: 10px 20px 10px 12px !important;
  box-sizing: border-box !important;
  border-radius: 18px 18px 18px 4px !important;
  background: var(--tg-resp-bg) !important;
  backdrop-filter: blur(8px) !important;
  -webkit-backdrop-filter: blur(8px) !important;
  color: var(--tg-texto) !important;
}
/* con la burbuja de los puntitos ya identificada: la caja no pinta nada y la burbuja contiene punto(s) + texto en una línea */
[data-tg-creando-caja][data-tg-creando-unica] {
  background: transparent !important;
  background-color: transparent !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  padding: 0 !important;
  gap: 0 !important;
  border-radius: 0 !important;
}
[data-tg-creando-burbuja] {
  display: inline-flex !important;
  flex-direction: row !important;
  flex-wrap: nowrap !important;
  align-items: center !important;
  justify-content: flex-start !important;
  gap: 12px !important;
  width: max-content !important;
  max-width: 100% !important;
  height: auto !important;
  padding: 14px 22px 14px 18px !important;
  box-sizing: border-box !important;
  border-radius: 18px 18px 18px 4px !important;
  background: var(--tg-resp-bg) !important;
  background-color: var(--tg-resp-bg) !important;
  backdrop-filter: blur(8px) !important;
  -webkit-backdrop-filter: blur(8px) !important;
  box-shadow: none !important;
  color: var(--tg-texto) !important;
}
[data-tg-creando-caja]:not([data-tg-creando-unica]) > :not([data-tg-creando-texto]) {
  background: transparent !important;
  background-color: transparent !important;
  box-shadow: none !important;
  flex: 0 0 auto !important;
}
[data-tg-creando-texto],
[data-tg-creando-texto] * {
  white-space: nowrap !important;
  width: auto !important;
  max-width: none !important;
  margin: 0 !important;
  color: var(--tg-texto) !important;
}
[data-tg-creando-texto] { flex: 0 0 auto !important; }

/* 5) La burbuja azul nunca se sale de la pantalla */
.user-query-bubble-with-background {
  max-width: min(85%, 640px) !important;
  overflow-wrap: anywhere !important;
}

/* CITA ENVIADA dentro de tu mensaje: mismo fondo que la burbuja de respuesta, todo redondeado */
.submitted-quote-in-query .submitted-quote-container {
  background-color: rgba(0, 0, 0, 0.5) !important;
  backdrop-filter: blur(8px) !important;
  -webkit-backdrop-filter: blur(8px) !important;
  border: 0 !important;
  border-radius: 18px !important;
  box-shadow: none !important;
  margin: 0 0 0 auto !important;
  padding: 10px 14px !important;
  width: max-content !important; /* se ajusta al texto: corto = cajita, largo = varias líneas */
  min-width: 0 !important;
  height: auto !important;
  max-width: min(76vw, 520px) !important; /* en vw: un % de una caja que se encoge partía palabras («ing / lés») */
  position: relative !important;
  animation: tg-cita-sube 0.55s cubic-bezier(0.22, 0.8, 0.24, 1) 0.2s backwards; /* sale desde detrás de tu burbuja */
  box-sizing: border-box !important;
  display: flex !important;
  align-items: flex-start !important;
  gap: 10px !important;
  overflow: hidden !important;
}
.submitted-quote-in-query .submitted-quote-container::before,
.submitted-quote-in-query .submitted-quote-container::after {
  content: none !important; /* quita la barrita lateral de la cita, si la trae */
}
.submitted-quote-in-query .submitted-quote-icon,
.submitted-quote-in-query .submitted-quote-icon mat-icon,
.submitted-quote-in-query .submitted-quote-text {
  color: var(--tg-texto) !important;
}

/* la cita queda cerquita de tu burbuja (--tg-sep-cita, con px: más grande = más separada) y la burbuja la tapa mientras sube */
.submitted-quote-in-query:not(:has(.user-query-bubble-with-background)) {
  display: flex !important;
  flex-direction: column !important;
  align-items: flex-end !important;
  align-self: stretch !important;
  width: 100% !important;
  padding: 0 !important;
  margin: 0 !important;
}
/* la separación se pone en la caja de adjuntos de Gemini que envuelve la cita (sin alto fijo ni recorte) */
.file-preview-container:has(> .submitted-quote-in-query) {
  width: 100% !important;
  height: auto !important;
  min-height: 0 !important;
  max-height: none !important;
  overflow: visible !important;
  border-radius: 0 !important;
  padding: 0 !important;
  margin: 0 0 var(--tg-sep-cita, 8px) 0 !important;
}
.submitted-quote-in-query ~ * .user-query-bubble-with-background,
user-query:has(.submitted-quote-in-query) .user-query-bubble-with-background {
  position: relative !important;
  z-index: 1 !important;
}
.submitted-quote-in-query .submitted-quote-icon { flex: 0 0 auto !important; }
.submitted-quote-in-query .submitted-quote-text {
  flex: 0 1 auto !important;
  min-width: 0 !important;
  margin: 0 !important;
  overflow-wrap: break-word !important;
  word-break: normal !important;
}
@keyframes tg-cita-sube {
  from { transform: translateY(calc(100% + 8px)); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .submitted-quote-in-query .submitted-quote-container { animation: none !important; }
}

/* VISTA ANGOSTA: la burbuja de respuesta no debe quedar pegada a los bordes */
@media (max-width: 959.98px) {
  /* ANCHO MÁXIMO DE LAS BURBUJAS EN VISTA ANGOSTA (cambia estos dos números para ajustarlo) */
  :root {
    --tg-ancho-usuario: 76%;   /* tus mensajes: % del ancho del chat */
    --tg-ancho-ia: 86%;        /* respuestas de la IA */
    --tg-sep-bloques: 8px;     /* relleno sobre tu mensaje = espacio entre un bloque y el anterior (8px = como Gemini; hueco total = 16px + este valor) */
    --tg-sep-burbujas: -6px;   /* separación entre tu burbuja y la respuesta (más negativo = más cerca; 16px = como antes) */
  }
  .response-container {
     width: calc(100% - 24px) !important;
  max-width: 100% !important;
  min-width: 0 !important;

  margin: 12px auto 16px !important;
  padding: 16px !important;

  box-sizing: border-box !important;
  overflow-wrap: anywhere !important;
}

/* TUS MENSAJES: alineados a la derecha, sin quedar pegados al borde */
.user-query-bubble-with-background {
  width: fit-content !important;
  max-width: 82% !important;

  margin-left: auto !important;
  margin-right: 12px !important;

  box-sizing: border-box !important;
  overflow-wrap: anywhere !important;
}
  /* la burbuja de los tres puntitos también con su margen izquierdo */
  thinking-dots-animation:not(.response-container-header *) {
    margin: 12px 12px 12px 12px !important;
  }
  [data-tg-puntos][data-tg-burbuja] { margin: 12px 12px 12px 12px !important; }
  /* imágenes y contenido multimedia: se alinean con la burbuja del mensaje (lo hace el JS alinearMultimedia, midiendo) */
  /* el prompt, un poco más abajo en vista angosta */
  html input-container { padding-bottom: 8px !important; }
}

p.gds-body-s.ng-star-inserted {
    text-shadow: 3px 3px 10px #000000;
    color: white;
}

/* ==========================================================================
   LIMPIEZA Y OPTIMIZACIÓN DEL HISTORIAL DE CHATS (DOM ESENCIAL Y AJUSTABLE)
   Oculta elementos prescindibles de Gemini para dejar solo las burbujas
   esenciales del usuario (con multimedia) y las respuestas de la IA ajustables.
   ========================================================================== */
.conversation-container :is(
  .response-container-header,
  .response-container-footer,
  .response-footer,
  message-actions,
  .restart-chat-button-scroll-placeholder,
  model-response-disclaimers,
  election-info-disclaimer,
  finance-info-disclaimer,
  freemium-rag-disclaimer,
  sensitive-memories-banner,
  sources-list,
  sources-carousel-inline,
  response-element:has(source-footnote),
  .model-response-label-announcer,
  thinking-overlay
) {
  display: none !important;
}

/* Ancho y márgenes totalmente ajustables mediante variables */
:root {
  --tg-chat-ancho-max: 850px;
  --tg-chat-ancho-usuario: 80%;
  --tg-chat-ancho-ia: 88%;
}

.conversation-container {
  max-width: var(--tg-chat-ancho-max) !important;
  width: 100% !important;
  margin-left: auto !important;
  margin-right: auto !important;
}

user-query .user-query-bubble-with-background {
  max-width: var(--tg-chat-ancho-usuario, 80%) !important;
}

model-response .response-container {
  max-width: var(--tg-chat-ancho-ia, 88%) !important;
  width: 100% !important;
  min-width: 0 !important;
  box-sizing: border-box !important;
}

/* ==========================================================================
   AJUSTE DE LAYOUT PARA PANTALLAS ANCHAS / 16:9 (ESCRITORIO)
   Alineación según imagen:
   - Contenedor del chat expandido aprovechando el ancho entre la barra lateral
     y el borde derecho.
   - Respuestas de Gemini alineadas a la izquierda (línea verde izquierda).
   - Burbujas de usuario y carruseles alineados a la derecha (línea verde derecha).
   ========================================================================== */
@media (min-width: 960px) {
  :root {
    --tg-chat-ancho-max: 100%;
    --tg-desktop-aire-lateral: 40px;
    --tg-desktop-ancho-resp: 640px;
    --tg-desktop-ancho-user: 560px;
  }

  .conversation-container {
    max-width: 100% !important;
    width: 100% !important;
    padding-left: var(--tg-desktop-aire-lateral, 40px) !important;
    padding-right: var(--tg-desktop-aire-lateral, 40px) !important;
    box-sizing: border-box !important;
    margin: 0 !important;
  }

  /* Respuestas a la izquierda */
  model-response,
  .model-response-container {
    display: flex !important;
    justify-content: flex-start !important;
    align-items: flex-start !important;
    width: 100% !important;
    margin-right: auto !important;
    margin-left: 0 !important;
  }

  model-response .response-container {
  max-width: min(var(--tg-desktop-ancho-resp, 640px), 100%) !important;
  width: 100% !important;
  min-width: 0 !important;
  box-sizing: border-box !important;
  margin: 0 0 16px 0 !important;
  align-self: flex-start !important;
}

  /* Mensajes del usuario y multimedia pegados a la derecha */
  user-query,
  .user-query-container {
    display: flex !important;
    align-items: flex-end !important;
    justify-content: flex-end !important;
    width: 100% !important;
    margin-left: auto !important;
    margin-right: 0 !important;
  }

  user-query .user-query-bubble-with-background {
    max-width: var(--tg-desktop-ancho-user, 560px) !important;
    margin-left: auto !important;
    margin-right: 0 !important;
    align-self: flex-end !important;
  }

  user-query-file-carousel,
  .query-file-carousel {
    display: flex !important;
    justify-content: flex-end !important;
    width: 100% !important;
    margin-left: auto !important;
    margin-right: 0 !important;
    align-self: flex-end !important;
  }
}
/* ==========================================================================
   TUS MENSAJES A LA DERECHA Y LAS RESPUESTAS A LA IZQUIERDA (todas las vistas)
   Margen pequeño en las esquinas y todo alineado. Ajusta estas variables:
   ========================================================================== */
:root { --tg-lado-margen: 12px; --tg-lado-ancho-usuario: 80%; --tg-lado-ancho-ia: 86%; --tg-lado-tope-usuario: 560px; --tg-lado-tope-ia: 640px; }
html:root .conversation-container { max-width: 100% !important; width: 100% !important; margin-left: 0 !important; margin-right: 0 !important; padding-left: var(--tg-lado-margen) !important; padding-right: var(--tg-lado-margen) !important; box-sizing: border-box !important; }
html:root :is(user-query, .user-query-container, .query-bubble-with-status, user-query-file-carousel, .query-file-carousel) {
  justify-content: flex-end !important; align-items: flex-end !important; align-self: flex-end !important; margin-left: auto !important; margin-right: 0 !important;
}
html:root user-query .user-query-bubble-with-background {
  margin-left: auto !important; margin-right: 0 !important; align-self: flex-end !important; width: fit-content !important;
  max-width: min(var(--tg-lado-ancho-usuario), var(--tg-lado-tope-usuario)) !important; border-radius: 18px 18px 4px 18px !important;
}
html:root :is(model-response, .model-response-container) { display: flex !important; justify-content: flex-start !important; align-items: flex-start !important; width: 100% !important; margin-left: 0 !important; margin-right: auto !important; }
html:root model-response .response-container {
  margin: 0 auto 16px 0 !important; align-self: flex-start !important; width: 100% !important;
  max-width: min(var(--tg-lado-ancho-ia), var(--tg-lado-tope-ia)) !important; border-radius: 18px 18px 18px 4px !important;
}


    `;
  }

  const VIBES_ESTILOS = ['tg-bloqueo-style', 'gemini-custom-bg-style', 'tg-burbuja-style', 'tg-vp-style',
    'tg-puntos-retraso-style', 'tg-fade-style', 'tg-fondo-cero-style', 'tg-menus-style', 'tg-colapso-style']; // (tg-lenis-style NO va aquí: el scroll suave no depende de Vibes)
  function aplicarVibes() {
    document.documentElement.classList.toggle('tg-vibes-off', !vibesOn);
    VIBES_ESTILOS.forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (vibesOn) el.removeAttribute('media'); else el.setAttribute('media', 'not all');
    });
    try {
      destruirLenis(); mantenerLenis(); // el scroller real cambia según Vibes: se vuelve a elegir (Lenis depende solo de su propio interruptor)
      if (!vibesOn) {
        document.querySelectorAll('[data-tg-burbuja]').forEach((e) => e.style.removeProperty('translate'));
        document.querySelectorAll('video.tg-medio-video').forEach((v) => { if (v.closest('#tg-fondo-video')) v.pause(); });
      } else {
        registrarBurbujas(document.body);
        document.querySelectorAll('#tg-fondo-video video.tg-medio-video').forEach((v) => { const pr = v.play(); if (pr && pr.catch) pr.catch(() => { }); });
      }
      Tareas.marcar('layout'); Tareas.marcar('cero'); Tareas.marcar('menuLateral'); Tareas.marcar('colapso');
    } catch (e) { /* aún no está todo creado: se vuelve a llamar al final de la carga */ }
  }
  function cambiarVibes(v) {
    vibesOn = !!v;
    try { localStorage.setItem(VIBES_CLAVE_LS, vibesOn ? '1' : '0'); } catch (e) { /* sin localStorage */ }
    prefsGuardar({ geminiVibesActivo: vibesOn });
    aplicarVibes();
  }

  // Aplica preferencias (las guardadas, las inyectadas por Dart al inicio o las que Dart mande después con tgAplicarPreferencias).
  // Acepta valores parciales: solo toca lo que viene en el objeto.
  function aplicarPreferencias(result) {
    if (!result || typeof result !== 'object') return;
    if (result.geminiPinBloqueo) {
      bloqueoPinHash = String(result.geminiPinBloqueo);
    }
    if (result.geminiVibesActivo === true || result.geminiVibesActivo === false || result.geminiVibesActivo === 'true' || result.geminiVibesActivo === 'false') {
      const nv = result.geminiVibesActivo === true || result.geminiVibesActivo === 'true';
      if (nv !== vibesOn) {
        vibesOn = nv;
        try { localStorage.setItem(VIBES_CLAVE_LS, nv ? '1' : '0'); } catch (e) { /* sin localStorage */ }
        aplicarVibes();
      }
    }
    const bvAct = result.geminiBienvenidaActiva;
    if (bvAct === true || bvAct === false || bvAct === 'true' || bvAct === 'false') {
      try { localStorage.setItem(BIENVENIDA_CLAVE_LS, (bvAct === true || bvAct === 'true') ? '1' : '0'); } catch (e) { /* sin localStorage */ }
    }
    const activo = result.geminiBloqueoActivo;
    if (activo === true || activo === false || activo === 'true' || activo === 'false') {
      try { localStorage.setItem(BLOQUEO_CLAVE_LS, (activo === true || activo === 'true') ? '1' : '0'); } catch (e) { /* sin localStorage */ }
    }
    if (result.geminiTema === 'claro' || result.geminiTema === 'oscuro') {
      aplicarTema(result.geminiTema);
    }
    {
      let n = null;
      if (NIVELES_BLUR.indexOf(result.geminiBlurNivel) >= 0) n = result.geminiBlurNivel;
      else if (!nivelBlurExplicito) { // ajustes antiguos: "Desactivar desenfoque" → baja; perfil "Ligero" → media
        if (result.geminiSinBlur === true || result.geminiSinBlur === 'true') n = 'baja';
        else if (result.geminiPerfil === 'ligero') n = 'media';
      }
      if (n && n !== nivelBlur) {
        nivelBlur = n;
        try { localStorage.setItem(BLUR_NIVEL_LS, n); } catch (e) { /* sin localStorage */ }
        aplicarNivelBlur();
        try { Tareas.marcar('layout'); Tareas.marcar('menuLateral'); } catch (e) { /* aún no está todo creado */ }
      }
      if (NIVELES_BLUR.indexOf(result.geminiBlurNivel) >= 0) nivelBlurExplicito = true;
    }
    if (result.geminiSinFade === true || result.geminiSinFade === false || result.geminiSinFade === 'true' || result.geminiSinFade === 'false') {
      sinFadeScroll = result.geminiSinFade === true || result.geminiSinFade === 'true';
      try { localStorage.setItem(SINFADE_CLAVE_LS, sinFadeScroll ? '1' : '0'); } catch (e) { /* sin localStorage */ }
      try { Tareas.marcar('layout'); } catch (e) { /* aún no está todo creado */ }
    }
    if (result.geminiLenis === true || result.geminiLenis === false || result.geminiLenis === 'true' || result.geminiLenis === 'false') {
      const v = result.geminiLenis === true || result.geminiLenis === 'true';
      if (v !== lenisUsuario) {
        lenisUsuario = v;
        try { localStorage.setItem(LENIS_CLAVE_LS, v ? '1' : '0'); } catch (e) { /* sin localStorage */ }
        if (!v) { try { destruirLenis(); } catch (e) { /* aún no iniciado */ } }
      }
    }
    let b = result.geminiBurbuja;
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } } // Dart puede mandarla como texto JSON
    if (b && typeof b === 'object') {
      burbuja = Object.assign({}, BURBUJA_BASE, b);
      aplicarBurbuja(false);
    }
    if (result.geminiFondoTipo === 'video') {
      bdLeer('gemini').then((blob) => {
        if (blob) aplicarFondo(nuevaUrlVideo('gemini', blob), 'video');
        else asegurarFondoPorDefecto(); // el video ya no está en IndexedDB: vuelve el fondo por defecto
      }).catch((err) => { console.error('No se pudo leer el video de fondo de Gemini:', err); asegurarFondoPorDefecto(); });
    } else if (result.geminiFondo) {
      aplicarFondo(result.geminiFondo);
    }
    if (result.geminiFondoBloqueoTipo === 'video') {
      bdLeer('bloqueo').then((blob) => {
        if (!blob) return;
        bloqueoFondoPersonalizado = nuevaUrlVideo('bloqueo', blob);
        bloqueoFondoTipo = 'video';
        avisarCambioFondos();
        aplicarFondoBloqueo(document.getElementById('tg-bloqueo-fondo'));
      }).catch((err) => console.error('No se pudo leer el video de fondo del bloqueo:', err));
    } else if (result.geminiFondoBloqueo) {
      bloqueoFondoPersonalizado = result.geminiFondoBloqueo;
      bloqueoFondoTipo = 'imagen';
      avisarCambioFondos();
      aplicarFondoBloqueo(document.getElementById('tg-bloqueo-fondo'));
    }
  }
  // para que Dart mande valores en cualquier momento: controller.evaluateJavascript(source: 'window.tgAplicarPreferencias({...})')
  window.tgAplicarPreferencias = function (obj) {
    try { aplicarPreferencias(typeof obj === 'string' ? JSON.parse(obj) : obj); } catch (e) { console.warn('[tg] tgAplicarPreferencias:', e); }
  };

  // ---- FONDO POR DEFECTO ADAPTATIVO ----
  //  - extensión de Chrome: Gemini-wallpaper-default.png y Gemini-wallpaper-default-mobil.png en la RAÍZ de la extensión (como Gemini.png;
  //    cubiertos por "*.png" en web_accessible_resources)
  //  - app Flutter: Dart los inyecta (data URL o URL) en window.TG_FONDO_DEFECTO (horizontal) y window.TG_FONDO_DEFECTO_MOVIL (vertical),
  //    igual que TG_LOGO_GEMINI. Si Dart no los manda, simplemente no hay fondo por defecto (todo sigue como antes).
  const FONDO_DEFECTO_H = 'Gemini-wallpaper-default.png';
  const FONDO_DEFECTO_V = 'Gemini-wallpaper-default-mobil.png';
  function esPantallaVertical() {
    try { return window.matchMedia ? window.matchMedia('(orientation: portrait)').matches : window.innerHeight > window.innerWidth; } catch (e) { return false; }
  }
  function urlFondoDefecto(vertical) {
    try {
      const v = vertical ? window.TG_FONDO_DEFECTO_MOVIL : window.TG_FONDO_DEFECTO;
      if (typeof v === 'string' && v) return v;
      const p = vertical ? PREFS_INICIALES.geminiFondoDefectoMovil : PREFS_INICIALES.geminiFondoDefecto;
      if (typeof p === 'string' && p) return p;
    } catch (e) { /* sin window */ }
    try {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
        const u = chrome.runtime.getURL(vertical ? FONDO_DEFECTO_V : FONDO_DEFECTO_H);
        return /^chrome-extension:\/\/invalid\//.test(u) ? '' : u; // extensión recargada: hay que refrescar la pestaña
      }
    } catch (e) { /* no es una extensión */ }
    return '';
  }
  function hayFondoDefecto() { return !!(urlFondoDefecto(false) || urlFondoDefecto(true)); }
  // forzar = true: aplica aunque ya hubiera un fondo (botón "Fondo por defecto"). Sin forzar solo actúa si no hay ningún fondo del usuario.
  function aplicarFondoPorDefecto(forzar) {
    if (!forzar && fondoGeminiActual && !fondoPorDefecto) return; // hay un fondo del usuario: no se toca
    const vertical = esPantallaVertical();
    const url = urlFondoDefecto(vertical) || urlFondoDefecto(!vertical); // si falta la de esta orientación, se usa la otra
    if (!url) return;
    if (fondoPorDefecto && fondoDefectoUrl === url) return;           // ya está puesto
    fondoDefectoUrl = url; fondoDefectoVertical = vertical;
    aplicarFondo(url, 'imagen', false, true);
    if (url.indexOf('data:') !== 0) { // si la página no deja cargar la URL de la extensión como fondo, se intenta por fetch -> blob
      const sonda = new Image();
      sonda.onerror = () => {
        fetch(url).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); })
          .then((b) => { if (fondoPorDefecto && fondoDefectoUrl === url) aplicarFondo(URL.createObjectURL(b), 'imagen', true, true); })
          .catch((e) => console.warn('[tg] no se pudo cargar el fondo por defecto:', e));
      };
      sonda.src = url;
    }
  }
  function restablecerFondoGemini() { // botón "Fondo por defecto": borra el fondo propio (imagen o video) y vuelve al adaptativo
    bdBorrar('gemini').catch(() => { });
    liberarUrlVideo('gemini');
    const alm = almacenLocal();
    if (alm) alm.remove(['geminiFondo', 'geminiFondoTipo']);
    aplicarFondoPorDefecto(true);
  }
  // al girar la pantalla, el fondo por defecto cambia a la otra versión
  window.addEventListener('resize', () => {
    if (fondoPorDefecto && esPantallaVertical() !== fondoDefectoVertical) aplicarFondoPorDefecto(true);
  }, { passive: true });
  // tras leer las preferencias: si el usuario no tiene fondo propio, entra el de por defecto (el video llega asíncrono: ahí se decide después)
  function asegurarFondoPorDefecto(r) {
    if (fondoGeminiActual) return;
    if (r && (r.geminiFondo || r.geminiFondoTipo === 'video')) return;
    aplicarFondoPorDefecto(false);
  }

  // Evento al seleccionar imagen o video
  const esVideoArchivo = (f) => !!f && (/^video\//i.test(f.type) || /\.(mp4|webm|mov|m4v|ogv)$/i.test(f.name || ''));
  const almacenLocal = () => almacenPrefs; // siempre existe: guarda en Flutter y/o chrome.storage

  // video: el archivo va a IndexedDB; en chrome.storage solo queda la marca del tipo (y se borra la imagen anterior)
  async function cambiarFondoVideo(file, destino) {
    if (file.size > VIDEO_MAX_MB * 1024 * 1024) {
      avisarTg('El video pesa más de ' + VIDEO_MAX_MB + ' MB. Elige uno más liviano (por ejemplo, comprímelo o recórtalo).');
      return;
    }
    try {
      await bdGuardar(destino, file);
    } catch (err) {
      console.error('No se pudo guardar el video de fondo:', err);
      avisarTg('No se pudo guardar el video (¿falta espacio en el navegador?).');
      return;
    }
    const url = nuevaUrlVideo(destino, file, true); // forzar: es un archivo nuevo elegido por el usuario
    const alm = almacenLocal();
    if (destino === 'gemini') {
      aplicarFondo(url, 'video');
      if (alm) { alm.set({ geminiFondoTipo: 'video' }); alm.remove('geminiFondo'); }
    } else {
      bloqueoFondoPersonalizado = url;
      bloqueoFondoTipo = 'video';
      avisarCambioFondos();
      aplicarFondoBloqueo(document.getElementById('tg-bloqueo-fondo'));
      if (alm) { alm.set({ geminiFondoBloqueoTipo: 'video' }); alm.remove('geminiFondoBloqueo'); }
    }
  }

  // ANIMAR BURBUJAS CADA VEZ QUE ENTRAN EN PANTALLA
  // - al salir por completo del campo de la pantalla (scroll) se ocultan (data-anim="wait")
  // - al volver a entrar, tras ESPERA_VISIBLE_MS, se repite su animación de entrada (data-anim="in")
  const SELECTOR_BURBUJAS = '.user-query-bubble-with-background, .response-container, .query-file-carousel .scrollable-area > *';
  const ESPERA_VISIBLE_MS = 150; // debe seguir visible este tiempo (evita gastar la animación en saltos de scroll)
  const temporizadores = new WeakMap();

  // FOTOS/VIDEOS DE UN MENSAJE RECIÉN ENVIADO: su animación de entrada empieza DESPUÉS de que la burbuja del mensaje termina la suya
  // (el vuelo desde la caja de escribir). Si la burbuja aún vuela, se vuelve a preguntar cada pocos ms; al aterrizar se espera
  // una pausa corta y entonces arranca la animación de las fotos (con su escalonado --i).
  const SELECTOR_MEDIA = '.query-file-carousel .scrollable-area > *';
  const PAUSA_TRAS_BURBUJA_MS = 140;
  function retrasoPorBurbuja(el) {
    if (!el.matches || !el.matches(SELECTOR_MEDIA) || !enEnvio()) return 0;
    const mensaje = el.closest('user-query');
    const burbuja = mensaje && mensaje.querySelector('.user-query-bubble-with-background');
    if (!burbuja) return 0; // mensaje solo con fotos: no hay burbuja que esperar
    if (burbuja._vuelo) return 80; // la burbuja todavía está volando
    // el vuelo de este envío aún no arrancó (la burbuja está por salir): se espera, el límite lo pone enEnvio()
    if (ultimoEnvio && !ultimoEnvio.usado && !sinMovimiento() && burbuja.getAttribute('data-anim') === 'wait') {
      const todos = document.querySelectorAll('user-query');
      if (!todos.length || todos[todos.length - 1] === mensaje) return 80;
    }
    if (burbuja._aterrizoEn) { // ya aterrizó: pausa corta antes de las fotos
      const falta = burbuja._aterrizoEn + PAUSA_TRAS_BURBUJA_MS - performance.now();
      if (falta > 0) return falta;
    }
    return 0;
  }

  // ENVÍO DE UN PROMPT: se guarda dónde estaba la caja de escribir; la burbuja nueva sale desde ahí (una sola vez por envío)
  let ultimoEnvio = null;
  function marcarEnvio() {
    const p = document.querySelector('input-area-v2 .text-input-field') || document.querySelector('input-area-v2');
    if (!p) return;
    const r = p.getBoundingClientRect();
    if (r.width < 1) return;
    if (!document.documentElement.classList.contains('tg-flotante-doc')) { // en la vista angosta con documento no hay animación de envío (ahorra recursos)
      envioHasta = performance.now() + DURACION_ENVIO_MS;
      ultimoEnvio = { t: performance.now(), x: r.left + Math.min(180, r.width / 3), y: r.top + r.height / 2, usado: false };
    }
    puntosInicio = 0; puntosSinVerDesde = 0; envioParaScroll = performance.now(); usuarioMovioScroll = false; // nuevo envío: se vuelve a seguir mensaje y respuesta
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
    if (e.target && e.target.closest && e.target.closest('input-area-v2, rich-textarea')) marcarEnvio();
  }, true);
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('button.send-button, button[aria-label*="Enviar"], button[aria-label*="Send"]');
    if (b && b.closest('input-area-v2')) marcarEnvio();
  }, true);
  // ============================================================================================
  // SALIDA DESDE LA CAJA DE ESCRIBIR (con un CLON "fantasma", animado 100 % con JS, sin CSS)
  // Por qué no se anima la burbuja real: vive metida dentro de infinite-scroller > ... > user-query > ... > span, y esos
  // contenedores recortan lo que sale de ellos (overflow); además la caja de escribir está en OTRA rama del DOM
  // (input-container), así que la burbuja real nunca puede "viajar" hasta ahí sin cortarse. Y como Gemini hace scroll justo
  // después de enviar, el destino se mueve mientras la animación corre.
  // Solución: se clona la burbuja, el clon vuela en position:fixed colgado de <html> (nada lo recorta, queda por encima de
  // todo) y en CADA fotograma se vuelve a medir dónde está la burbuja real (así sigue el scroll) y se calcula la posición,
  // la escala y el blur del clon a partir de VUELO_KEYFRAMES. Al llegar, el clon se quita y se muestra la real en el mismo
  // instante, sin repetir ninguna animación.
  // ============================================================================================
  const VUELO_MS = 1400;                        // duración total del vuelo (ms)
  const VUELO_EASING = [0.34, 1.56, 0.64, 1];   // cubic-bezier que se aplica ENTRE cada par de keyframes (igual que en CSS)
  const VUELO_Z = '2147482000';                 // por encima del chat, del fade y de la caja de escribir (debajo de bloqueo/panel)
  // KEYFRAMES (equivalen a 0% / 40% / 60% / 100% del @keyframes de CSS):
  //   t       punto de la línea de tiempo (0 a 1)
  //   origen  true = sale de la caja de escribir (el desplazamiento es el vector hasta el input; sigue al input aunque haya scroll)
  //   dx, dy  desplazamiento respecto a donde queda la burbuja, como FRACCIÓN de su ancho / alto (0.3 = 30 %). Si falta = 0
  //   escala  tamaño (1 = el final)
  //   blur    desenfoque en px
  // El último keyframe es donde queda la burbuja real (dx = dy = 0, escala 1, blur 0).
  const VUELO_KEYFRAMES = (typeof window !== 'undefined' && window.VUELO_KEYFRAMES)
    ? window.VUELO_KEYFRAMES
    : ([
      // 0%: translate(var(--tg-dx, 0px), var(--tg-dy, 80px)) scaleX(120%) scaleY(120%); filter: blur(50px);
      { t: 0, origen: true, dx: 0, dy: 0.8, scaleX: 2, scaleY: 0.3, blur: 40, backdropFilter: 0 },

      // 40%: translate(30%, 80%) scaleX(30%) scaleY(30%); filter: blur(100px);
      { t: 0.4, dx: -0.01, dy: -0.1, scaleX: 1, scaleY: 1, blur: 20, },
      { t: 0.41, dx: -.01, dy: 0.2, scaleX: 1, scaleY: 1, blur: 20, },
      { t: 0.43, dx: 0, dy: -0.1, scaleX: 1, scaleY: 1, blur: 10, },
      // 100%: destino final
      { t: 0.7, dx: -.05, dy: 0, scaleX: 1.1, scaleY: 1, blur: 0 },

      { t: 1, dx: 0, dy: 0, scaleX: 1, scaleY: 1, blur: 0 }
    ]);

  // cubic-bezier(x1, y1, x2, y2) como función (igual que la de CSS: x = tiempo, y = progreso, puede pasarse de 1 = rebote)
  function cubicBezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (s) => ((ax * s + bx) * s + cx) * s;
    const Y = (s) => ((ay * s + by) * s + cy) * s;
    const dX = (s) => (3 * ax * s + 2 * bx) * s + cx;
    return (x) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      let s = x;
      for (let i = 0; i < 8; i++) { // Newton
        const e = X(s) - x;
        if (Math.abs(e) < 1e-6) return Y(s);
        const d = dX(s);
        if (Math.abs(d) < 1e-6) break;
        s -= e / d;
      }
      let lo = 0, hi = 1; // bisección de respaldo
      for (let i = 0; i < 30; i++) { s = (lo + hi) / 2; if (X(s) < x) lo = s; else hi = s; }
      return Y(s);
    };
  }
  const vueloEase = cubicBezier(VUELO_EASING[0], VUELO_EASING[1], VUELO_EASING[2], VUELO_EASING[3]);

  // estado del clon en el instante t (0-1): desplazamiento (px), escala, blur y backdrop-filter. vx/vy = vector hasta la caja de escribir; w/h = tamaño de la burbuja
  function vueloEstado(t, vx, vy, w, h, origBF) {
    const K = (typeof window !== 'undefined' && window.VUELO_KEYFRAMES) ? window.VUELO_KEYFRAMES : VUELO_KEYFRAMES;
    let i = 0;
    while (i < K.length - 2 && t > K[i + 1].t) i++;
    const a = K[i], b = K[i + 1];
    const e = vueloEase(Math.min(1, Math.max(0, (t - a.t) / ((b.t - a.t) || 1))));
    const pos = (k) => {
      if (k.origen) {
        return {
          x: vx + (k.dx ? k.dx * w : 0),
          y: vy + (k.dy ? k.dy * h : 0)
        };
      }
      return {
        x: (k.dx || 0) * w,
        y: (k.dy || 0) * h
      };
    };
    const pa = pos(a), pb = pos(b);
    const L = (u, v) => u + (v - u) * e;
    const getSX = (k) => k.scaleX ?? k.escalaX ?? k.scale ?? k.escala ?? 1;
    const getSY = (k) => k.scaleY ?? k.escalaY ?? k.scale ?? k.escala ?? 1;
    const sX = L(getSX(a), getSX(b));
    const sY = L(getSY(a), getSY(b));

    // Control de backdropFilter / backdrop-filter
    let backdropFilterVal = undefined;
    const hasBF = K.some((k) => k.backdropFilter !== undefined || k['backdrop-filter'] !== undefined || k.backdropBlur !== undefined);
    if (hasBF) {
      const parseBF = (val, fbBlur, fbExtra) => {
        if (val === undefined || val === null) return { blur: fbBlur, extra: fbExtra };
        if (typeof val === 'number') return { blur: val, extra: fbExtra };
        const s = String(val).trim();
        if (!s || s === 'none') return { blur: 0, extra: '', isNone: true };
        const m = s.match(/blur\(\s*([\d.]+)\s*px\s*\)/i);
        if (m) {
          const r = s.replace(/blur\(\s*[\d.]+\s*px\s*\)/i, '').trim();
          return { blur: parseFloat(m[1]), extra: r || fbExtra };
        }
        return { blur: fbBlur, extra: s };
      };
      const defBF = parseBF(origBF, 0, '');
      const aBF = parseBF(a.backdropFilter ?? a['backdrop-filter'] ?? a.backdropBlur, defBF.blur, defBF.extra);
      const bBF = parseBF(b.backdropFilter ?? b['backdrop-filter'] ?? b.backdropBlur, defBF.blur, defBF.extra);
      if (aBF.isNone && bBF.isNone) {
        backdropFilterVal = 'none';
      } else {
        const bfBlur = Math.max(0, L(aBF.blur, bBF.blur));
        const extra = bBF.extra || aBF.extra || '';
        const paso = ES_APP_FLUTTER ? 4 : 1; // en el móvil el blur del fondo cambia en saltos de 4px: muchos menos re-pintados
        backdropFilterVal = `blur(${Math.round(bfBlur / paso) * paso}px)${extra ? ' ' + extra : ''}`;
      }
    }

    return {
      x: L(pa.x, pb.x),
      y: L(pa.y, pb.y),
      scaleX: sX,
      scaleY: sY,
      escalaX: sX,
      escalaY: sY,
      blur: nivelBlur !== 'alta' ? 0 : Math.max(0, L(a.blur ?? 0, b.blur ?? 0)), // media y baja: sin filter(blur) en el vuelo
      backdropFilter: sinBlur ? 'none' : backdropFilterVal
    };
  }

  function prepararSalidaDesdeInput(el) {
    if (!ultimoEnvio || ultimoEnvio.usado || performance.now() - ultimoEnvio.t > 6000) return;
    if (!el.matches('.user-query-bubble-with-background')) return;
    if (!vibesOn || sinMovimiento()) return; // sin animaciones: entra con la animación normal (o sin ninguna)
    // solo la burbuja del ÚLTIMO mensaje (al cargar mensajes viejos arriba no debe volar nada)
    const mensaje = el.closest('user-query');
    if (mensaje) {
      const todos = document.querySelectorAll('user-query');
      if (todos.length && todos[todos.length - 1] !== mensaje) return;
    }
    if (!(el.textContent || '').trim()) return; // aún sin contenido: se reintenta (el clon saldría vacío)
    if (window.matchMedia && window.matchMedia('(max-width: 959.98px)').matches) alinearBurbujaUsuario(el);
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    ultimoEnvio.usado = true;
    el.setAttribute('data-origen', 'input'); // marca: "esta burbuja salió del input" (la usa el observador de visibilidad)
    volarDesdeInput(el, r, ultimoEnvio);
  }

  // contenedor que hace scroll del chat (se usa para seguir el destino sin medir el layout en cada fotograma)
  function contenedorScroll(el) {
    let p = el.parentElement, primero = null;
    while (p && p !== document.body && p !== document.documentElement) {
      const oy = getComputedStyle(p).overflowY;
      if (oy === 'auto' || oy === 'scroll') { if (p.scrollHeight > p.clientHeight + 1) return p; if (!primero) primero = p; }
      p = p.parentElement;
    }
    return primero || document.scrollingElement || document.documentElement;
  }

  function volarDesdeInput(el, r0, origen) {
    // 1) clon de la burbuja, sin ids ni marcas de animación, fuera del scroller
    const g = el.cloneNode(true);
    ['id', 'data-anim', 'data-origen', 'data-sin-anim', 'style'].forEach((a) => g.removeAttribute(a));
    g.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
    g.querySelectorAll('[data-anim], [data-sin-anim]').forEach((e) => { e.removeAttribute('data-anim'); e.removeAttribute('data-sin-anim'); });
    g.setAttribute('aria-hidden', 'true');
    g.inert = true;
    const cs = getComputedStyle(el);
    const origBF = cs.getPropertyValue('backdrop-filter') || cs.getPropertyValue('-webkit-backdrop-filter') || '';
    const movil = !!ES_APP_FLUTTER;
    // !important inline: vence a los !important de la hoja (margin, max-width, transform-origin, transition...)
    const fijar = (k, v) => g.style.setProperty(k, v, 'important');
    fijar('position', 'fixed'); fijar('left', '0'); fijar('top', '0'); fijar('right', 'auto'); fijar('bottom', 'auto');
    fijar('margin', '0'); fijar('box-sizing', 'border-box'); fijar('max-width', 'none'); fijar('max-height', 'none');
    fijar('width', r0.width + 'px'); fijar('height', r0.height + 'px');
    fijar('z-index', VUELO_Z); fijar('pointer-events', 'none');
    fijar('transform-origin', 'center center'); fijar('transition', 'none'); fijar('animation', 'none');
    // móvil: solo transform y filter van a la GPU (backdrop-filter en will-change obligaba a recomponer el fondo en cada fotograma)
    fijar('will-change', movil ? 'transform, filter' : 'transform, filter, backdrop-filter'); fijar('contain', 'layout paint');
    // fuera de user-query el clon ya no hereda la tipografía/color: se copian tal cual los tiene la real
    ['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'color'].forEach((p) => fijar(p, cs.getPropertyValue(p)));

    let w = r0.width, h = r0.height;
    let destino = { left: r0.left, top: r0.top };
    // móvil: el destino se calcula con el scroll (barato) y solo se mide el layout de verdad cada 8 fotogramas
    const scroller = movil ? contenedorScroll(el) : null;
    let stBase = scroller ? scroller.scrollTop : 0;
    let frame = 0;
    function medir() {
      const rt = el.getBoundingClientRect(); // Gemini hace scroll y mueve el layout mientras vuela
      if (rt.width < 1 || rt.height < 1) return;
      destino = { left: rt.left, top: rt.top };
      stBase = scroller ? scroller.scrollTop : 0;
      if (Math.abs(rt.width - w) > 0.5 || Math.abs(rt.height - h) > 0.5) {
        w = rt.width; h = rt.height;
        fijar('width', w + 'px'); fijar('height', h + 'px');
      }
    }
    // pinta el clon para el instante p (0-1) de la animación
    function pintar(p) {
      if (!movil || frame % 8 === 0) medir();
      frame++;
      const top = scroller ? destino.top - (scroller.scrollTop - stBase) : destino.top;
      const st = vueloEstado(p, origen.x - (destino.left + w / 2), origen.y - (top + h / 2), w, h, origBF);
      // solo se escribe lo que cambió respecto al fotograma anterior
      const tr = `translate(${(destino.left + st.x).toFixed(2)}px, ${(top + st.y).toFixed(2)}px) scaleX(${st.scaleX.toFixed(4)}) scaleY(${st.scaleY.toFixed(4)})`;
      if (tr !== g._tgTr) { g._tgTr = tr; fijar('transform', tr); }
      // móvil: el blur cambia de 2 en 2 px (el ojo no lo nota y el navegador no repinta el filtro en cada fotograma)
      const fl = nivelBlur !== 'alta' ? 'none' : (movil ? `blur(${Math.round(st.blur / 2) * 2}px)` : `blur(${st.blur.toFixed(1)}px)`); // media y baja: ningún filter en la animación de vuelo
      if (fl !== g._tgFl) { g._tgFl = fl; fijar('filter', fl); }
      if (st.backdropFilter !== undefined && st.backdropFilter !== g._tgBf) {
        g._tgBf = st.backdropFilter;
        fijar('backdrop-filter', st.backdropFilter);
        fijar('-webkit-backdrop-filter', st.backdropFilter);
      }
    }
    pintar(0); // ya en su sitio (en la caja de escribir) antes de aparecer: sin parpadeo en la esquina
    document.documentElement.appendChild(g); // colgado de <html>: ningún transform/overflow del body o del chat lo afecta

    // 2) la burbuja real se queda escondida (data-anim="wait" -> opacity 0) hasta que el clon aterriza
    el._vuelo = g;
    const t0 = performance.now();
    vueloHasta = t0 + VUELO_MS + 300; // el planificador (layout, header, fade, menú) espera mientras el clon vuela

    function fin() {
      vueloHasta = 0;
      try { Tareas.marcar('layout'); Tareas.marcar('menuLateral'); } catch (e) { /* aún no está todo creado */ }
    }
    function aterrizar() {
      if (el._vuelo !== g) { fin(); return; }
      el._vuelo = null;
      el._aterrizoEn = performance.now(); // las fotos del mismo mensaje esperan a este momento (ver retrasoPorBurbuja)
      g.remove();
      fin();
      if (!el.isConnected) return;
      el._animado = true;
      el.setAttribute('data-sin-anim', ''); // aparece tal cual, sin repetir animación (el clon ya hizo el trabajo)
      el.setAttribute('data-anim', 'in');
    }
    function cuadro(ahora) {
      if (el._vuelo !== g) { g.remove(); fin(); return; }
      if (!el.isConnected) { el._vuelo = null; g.remove(); fin(); return; }
      const p = Math.min(1, Math.max(0, (ahora - t0) / VUELO_MS));
      pintar(p);
      if (p >= 1) { aterrizar(); return; }
      requestAnimationFrame(cuadro);
    }
    requestAnimationFrame(cuadro);
    setTimeout(aterrizar, VUELO_MS + 1500); // seguro: si la pestaña estaba en segundo plano (rAF pausado) no se queda escondida
  }

  const entradasVisPendientes = []; // avisos recibidos con la pantalla bloqueada: se procesan al desbloquear
  const alCambiarVisibilidad = (entradasNuevas) => {
    if (pantallaBloqueada) { entradasVisPendientes.push(...entradasNuevas); return; }
    const entradas = entradasVisPendientes.length ? entradasVisPendientes.splice(0).concat(entradasNuevas) : entradasNuevas;
    entradas.forEach((entrada) => {
      const el = entrada.target;
      if (!el.isConnected) { // Gemini lo quitó del DOM: se deja de vigilar
        if (temporizadores.has(el)) { clearTimeout(temporizadores.get(el)); temporizadores.delete(el); }
        observadorVisibilidad.unobserve(el);
        return;
      }
      if (entrada.isIntersecting) {
        el._visto = true;
        if (el._vuelo) return; // está volando desde la caja de escribir: el clon se encarga de mostrarla
        if (temporizadores.has(el) || el.getAttribute('data-anim') === 'in') return;
        temporizadores.set(el, setTimeout(() => {
          temporizadores.delete(el);
          prepararSalidaDesdeInput(el);
          if (el._vuelo) return; // arrancó el vuelo: no se programa la animación normal

          const activarAnimacion = () => {
            temporizadores.delete(el);
            if (!el.isConnected || el.getAttribute('data-anim') !== 'wait') return;

            const espera = retrasoPorBurbuja(el); // fotos/videos: esperan a que termine la animación de la burbuja
            if (espera > 0) { temporizadores.set(el, setTimeout(activarAnimacion, espera)); return; }

            if ((enEnvio() || enPausaColapso()) && el._animado && !el.hasAttribute('data-origen')) {
              el.setAttribute('data-sin-anim', '');
            }

            el._animado = true;
            el.setAttribute('data-anim', 'in');
          };

          activarAnimacion();

        }, ESPERA_VISIBLE_MS));
      } else {
        if (temporizadores.has(el)) {
          clearTimeout(temporizadores.get(el));
          temporizadores.delete(el);
        }
        if (el._vuelo) return; // volando: se queda escondida hasta aterrizar
        if (!REANIMAR_AL_ENTRAR || enEnvio() || enPausaColapso()) return; // durante el envío (o al expandir/contraer una respuesta): sin esconder/reaparecer, se queda como está
        // una burbuja recién enviada que ya arrancó NO se reinicia por el primer aviso "no visible" (aún sin posición calculada)
        if (el.hasAttribute('data-origen') && !el._visto) return;
        // salió de la pantalla: se esconde hasta que vuelva a aparecer
        if (el.getAttribute('data-anim') === 'in') { el.removeAttribute('data-origen'); el.removeAttribute('data-sin-anim'); el._visto = false; el.setAttribute('data-anim', 'wait'); }
      }
    });
  };
  const observadorVisibilidad = new IntersectionObserver(alCambiarVisibilidad, { threshold: 0 });
  // BLUR SOLO EN PANTALLA (solo móvil): observador propio con margen de 200 px arriba y abajo. El blur se pone un poco ANTES de que la burbuja
  // entre y se quita un poco DESPUÉS de que salga: sin saltos visibles al hacer scroll y menos activaciones/desactivaciones por segundo.
  const observadorBlur = ES_APP_FLUTTER ? new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (!e.target.isConnected) { observadorBlur.unobserve(e.target); return; }
      if (e.isIntersecting) { if (!e.target.hasAttribute('data-tg-blur')) e.target.setAttribute('data-tg-blur', ''); }
      else if (e.target.hasAttribute('data-tg-blur')) e.target.removeAttribute('data-tg-blur');
    });
  }, { rootMargin: '200px 0px 200px 0px', threshold: 0 }) : null;
  document.addEventListener('tg-bloqueo-cambio', () => { if (!pantallaBloqueada && entradasVisPendientes.length) alCambiarVisibilidad([]); });

  function registrarBurbujas(raiz) {
    if (!vibesOn || !raiz.querySelectorAll) return;
    const lista = raiz.matches && raiz.matches(SELECTOR_BURBUJAS)
      ? [raiz, ...raiz.querySelectorAll(SELECTOR_BURBUJAS)]
      : raiz.querySelectorAll(SELECTOR_BURBUJAS);
    lista.forEach((el) => {
      if (el.hasAttribute('data-anim')) return;
      el.setAttribute('data-anim', 'wait');
      observadorVisibilidad.observe(el);
      if (observadorBlur) observadorBlur.observe(el);
      // mensaje recién enviado: sale desde el input de inmediato, sin esperar los 150 ms del observador
      if (ultimoEnvio && !ultimoEnvio.usado && el.matches('.user-query-bubble-with-background')) {
        prepararSalidaDesdeInput(el);

      }
    });
  }


  // ÍTEM "CAMBIAR FONDO" DENTRO DEL MENÚ DE AJUSTES DE GEMINI
  const ID_ITEM_FONDO = 'tg-item-cambiar-fondo';
  const ETIQUETA_FONDO = 'Cambiar fondo';
  const ID_ITEM_PERSONALIZAR = 'tg-item-personalizar';
  const ETIQUETA_PERSONALIZAR = 'Personalizar';
  const ICONO_FONDO = 'wallpaper';

  const SVG_MENU = {
    personalizar: () => hs('svg', { viewBox: '0 0 24 24' },
      hs('path', { d: 'M4 7h9M17 7h3M4 17h3M11 17h9' }), hs('circle', { cx: 15, cy: 7, r: 2 }), hs('circle', { cx: 9, cy: 17, r: 2 })),
    fondo: () => hs('svg', { viewBox: '0 0 24 24' },
      hs('rect', { x: 3, y: 4, width: 18, height: 16, rx: 3 }), hs('circle', { cx: 9, cy: 10, r: 1.8 }), hs('path', { d: 'M21 16l-5-5-8 9' })),
    bloqueo: () => hs('svg', { viewBox: '0 0 24 24' },
      hs('rect', { x: 5, y: 11, width: 14, height: 9, rx: 2.5 }), hs('path', { d: 'M8 11V8a4 4 0 0 1 8 0v3' }), hs('circle', { cx: 12, cy: 15.5, r: 1 })),
    actualizar: () => hs('svg', { viewBox: '0 0 24 24' },
      hs('path', { d: 'M12 4v11M7.5 11 12 15.5 16.5 11' }), hs('path', { d: 'M5 19h14' }))
  };
  function ponerIcono(item, tipo) {
    let icono = item.querySelector('mat-icon, gem-icon');
    if (!icono) {
      icono = document.createElement('mat-icon');
      item.insertBefore(icono, item.firstChild);
    }
    ['fonticon', 'data-mat-icon-name', 'data-mat-icon-type', 'ng-reflect-font-icon'].forEach((a) => icono.removeAttribute(a));
    icono.classList.remove('lumi-symbols', 'mat-ligature-font');
    icono.classList.add('tg-menu-ico');
    icono.textContent = '';
    icono.appendChild((SVG_MENU[tipo] || SVG_MENU.fondo)());
  }

  function ponerTexto(item, texto) {
    const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
    const nodos = [];
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (n.textContent.trim() && !n.parentElement.closest('mat-icon')) nodos.push(n);
    }
    if (nodos.length) {
      nodos[0].textContent = texto;
      nodos.slice(1).forEach((n) => n.remove());
    } else {
      item.appendChild(document.createTextNode(texto));
    }
  }

  function crearItemFondo(menu, id, etiqueta, input) {
    const items = [...menu.querySelectorAll('.mat-mdc-menu-item')];
    // plantilla: un ítem normal (sin submenú) para heredar exactamente el estilo de Gemini
    const plantilla =
      items.find((i) => !i.hasAttribute('aria-haspopup') && !i.querySelector('.mat-mdc-menu-submenu-icon, .gem-menu-item-trailing-icon')) ||
      items.find((i) => !i.hasAttribute('aria-haspopup'));
    let item;
    if (plantilla) {
      item = plantilla.cloneNode(true);
      ['id', 'jslog', 'data-test-id', 'aria-describedby', 'cdk-describedby-host', 'aria-controls',
        'aria-haspopup', 'aria-expanded', 'href', 'target', 'data-ved', 'data-hveid', 'decode-data-ved']
        .forEach((a) => item.removeAttribute(a));
      item.querySelectorAll('[id], [jslog]').forEach((e) => { e.removeAttribute('id'); e.removeAttribute('jslog'); });
      item.querySelectorAll('.gem-menu-item-trailing-icon, .gem-menu-item-hover-trailing-icon, .mat-mdc-menu-submenu-icon')
        .forEach((e) => e.remove());
      ponerTexto(item, etiqueta);
    } else {
      // sin plantilla: ítem mínimo con las mismas clases
      item = document.createElement('button');
      item.className = 'mat-mdc-menu-item mat-focus-indicator lm-menu-item-theme';
      item.setAttribute('role', 'menuitem');
      item.appendChild(h('mat-icon', {
        role: 'img', class: 'mat-icon notranslate lm-icon-m lumi-symbols mat-ligature-font mat-icon-no-color', 'aria-hidden': 'true',
        'data-mat-icon-type': 'font', fonticon: ICONO_FONDO, 'data-mat-icon-name': ICONO_FONDO
      }));
      item.appendChild(h('span', { class: 'mat-mdc-menu-item-text' }, etiqueta));
    }
    item.id = id;
    ponerIcono(item, id === ID_ITEM_FONDO_BLOQUEO ? 'bloqueo' : 'fondo');
    item.setAttribute('type', 'button');
    item.removeAttribute('disabled');
    item.setAttribute('aria-disabled', 'false');
    item.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (input) input.click();
      cerrarMenuAjustes();
    });
    return item;
  }

  function agregarItemFondo(menu) {
    if (!menu) return;
    const items = [...menu.querySelectorAll('.mat-mdc-menu-item')];
    if (!items.length) return; // los ítems aún no se han dibujado; se reintenta cuando aparezcan
    const tema = items.find((i) => /\b(tema|theme)\b/i.test(i.textContent));
    let ancla = menu.querySelector('#' + ID_ITEM_PERSONALIZAR) || menu.querySelector('#' + ID_ITEM_FONDO) || tema || items[items.length - 1];

    if (!menu.querySelector('#' + ID_ITEM_PERSONALIZAR)) {
      const itemPersonalizar = crearItemPersonalizar(menu);
      ancla.parentElement.insertBefore(itemPersonalizar, ancla.nextSibling);
      ancla = itemPersonalizar;
    }

    // (los ítems "Cambiar fondo" y "Cambiar fondo del bloqueo" ya no van en el menú: ahora se cambian desde el panel Personalizar)
    menu.querySelectorAll('#' + ID_ITEM_FONDO + ', #' + ID_ITEM_FONDO_BLOQUEO).forEach((e) => e.remove());
  }

  // El menú lateral apila varias capas translúcidas (bard-sidenav + side-navigation-content + ...): el color que
  // se ve es la suma de todas. Se calcula ese color real y se usa en el menú de ajustes y en el panel Personalizar,
  // así los tres se ven IGUAL de oscuros.
  function actualizarFondoMenuLateral() {
    try {
      const capas = [...document.querySelectorAll('mat-sidenav, .mat-drawer.mat-sidenav, bard-sidenav, side-navigation-content, .sidenav-with-history-container')];
      if (!capas.length) { document.documentElement.style.removeProperty('--tg-sidebar-efectivo'); return; }
      const prof = (e) => { let n = 0; while (e.parentElement) { e = e.parentElement; n++; } return n; };
      capas.sort((a, b) => prof(a) - prof(b)); // de afuera hacia adentro
      let r = 0, g = 0, b = 0, a = 0;
      capas.forEach((el) => {
        const c = parsearColor(getComputedStyle(el).backgroundColor);
        if (!c || c.a <= 0) return;
        const sa = c.a, oa = sa + a * (1 - sa);
        r = (c.r * sa + r * a * (1 - sa)) / oa; g = (c.g * sa + g * a * (1 - sa)) / oa; b = (c.b * sa + b * a * (1 - sa)) / oa; a = oa;
      });
      if (a > 0) document.documentElement.style.setProperty('--tg-sidebar-efectivo', 'rgba(' + Math.round(r) + ', ' + Math.round(g) + ', ' + Math.round(b) + ', ' + a.toFixed(3) + ')');
    } catch (e) { /* nunca debe romper la página */ }
  }     // alto de la respuesta contraída
  const COLAPSO_FADE_PX = 55;

  // AUTO-SCROLL SUAVE: CALCULA HASTA DÓNDE LLEGA CADA MENSAJE Y DEJA SU FINAL JUSTO ENCIMA DE LA CAJA DE ESCRIBIR
  // - al enviar tu prompt: el final de tu burbuja queda justo encima de la caja de escribir
  // - al responder la IA: mide la respuesta, la sigue mientras crece y su final queda justo encima de la caja
  // - el movimiento es un desplazamiento suave por fotograma (sube o baja según haga falta)
  // - si mueves el scroll tú mismo (rueda/táctil/teclado) deja de seguir hasta el siguiente mensaje
  const AUTO_SCROLL = true;         // true = al ENVIAR un prompt el chat se desplaza suavemente hasta tu mensaje; false = desactivado
  const MARGEN_SCROLL = 24;         // px libres entre el final del mensaje y la caja de escribir
  const SUAVIDAD_SCROLL = 0.14;     // 0-1: menor = más lento y suave
  const ESTABLE_MS = 1500;          // tras este tiempo alineado y sin cambios, se deja de vigilar
  let siguiendoMensaje = false;
  let mensajeSeguido = null;
  let observadorTamano = null;
  let cuadroScroll = null;
  let desdeEstable = 0;

  function contenedorScroll(desde) {
    let el = desde && desde.parentElement;
    while (el && el !== document.body && el !== document.documentElement) {
      const o = getComputedStyle(el).overflowY;
      if ((o === 'auto' || o === 'scroll') && el.scrollHeight > el.clientHeight + 1) return el;
      el = el.parentElement;
    }
    return document.querySelector('#chat-history') || document.scrollingElement || document.documentElement;
  }

  // (los nodos nuevos los procesa el observer único de arriba: procesarLote)

  // si la persona sube con el scroll, se deja de seguir el mensaje
  const pararSeguimiento = () => { siguiendoMensaje = false; usuarioMovioScroll = true; };
  window.addEventListener('wheel', (e) => { pararSeguimiento(); }, { passive: true, capture: true });
  window.addEventListener('touchmove', pararSeguimiento, { passive: true, capture: true });
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'PageUp', 'Home'].includes(e.key) && !/^(INPUT|TEXTAREA)$/.test((e.target || {}).tagName) && !(e.target && e.target.isContentEditable)) pararSeguimiento();
  }, true);

  // CAPAS EXTRA EN VISTA ANGOSTA (no se conoce el DOM exacto de ese estado, así que se detectan por su fondo real)
  // 1) etiqueta "Gemini Automático": cualquier capa con fondo/blur alrededor de su botón se deja sin fondo (queda solo la píldora)
  // 2) menú lateral: la capa opaca más externa se vuelve translúcida con blur y las de dentro quedan limpias
  function tieneFondo(el) {
    const cs = getComputedStyle(el);
    const c = parsearColor(cs.backgroundColor);
    return (c && c.a > 0.02) || (cs.backdropFilter && cs.backdropFilter !== 'none') || (cs.boxShadow && cs.boxShadow !== 'none') ||
      (cs.backgroundImage && cs.backgroundImage !== 'none');
  }
  // FADE "GLASS" ARRIBA Y ABAJO DEL CHAT (blur progresivo, como en iOS)
  // El texto que pasa por detrás de la barra superior y de la caja de escribir se va difuminando poco a poco hacia el borde
  // de la pantalla y se vela con un tinte suave. Son varias capas con backdrop-filter de blur creciente (0.5px -> 16px), cada una
  // con una máscara en degradé, más una capa de tinte.
  // IMPORTANTE: las capas NO forman parte del layout del chat. Van en UN solo elemento flotante (position: fixed) que se coloca encima
  // de #chat-history con medidas calculadas en JS: no ocupa espacio, no mueve ni toca ningún mensaje. Se agrega dentro de
  // chat-window-content, después de #chat-history, para que quede encima de los mensajes y por debajo de la barra superior y de la
  // caja de escribir (que están después en el DOM / con más z-index). Ajustes rápidos: FADE_CHAT (apagar), FADE_CAPAS (suavidad),
  // y las variables --tg-fade-tinte / --tg-fade-rgb.
  const FADE_CHAT = true;
  const FADE_CAPAS = 2;
  const FADE_LITE_ALTO_EXTRA_ABAJO = 70; // px extra hacia ARRIBA del fade lite de abajo (para que llegue a la altura del blur fade)
  // fade lite de Media y Baja: cuánto del fondo se ve en el borde de la pantalla (1 = el mensaje desaparece del todo)
  const FADE_LITE_ALFA = 0.92;        // fade de ARRIBA
  const FADE_LITE_ALFA_ABAJO = 1;     // fade de ABAJO (más opaco)
  // curva del degradado (de adentro hacia el borde): números más altos = el fondo aparece antes / más fuerte
  const FADE_LITE_CURVA = [0, 0.04, 0.12, 0.26, 0.46, 0.7, 1];             // arriba
  const FADE_LITE_CURVA_ABAJO = [0, 0.1, 0.26, 0.46, 0.68, 0.88, 1];       // abajo (sube antes: se nota más opaco)
  const FADE_BLURS = [4, 10]; // px por capa (menos capas = menos pasadas de backdrop-filter por fotograma)
  (function () {
    if (!FADE_CHAT) return;
    const est = document.createElement('style');
    est.id = 'tg-fade-style';
    est.textContent = `
      hallucination-disclaimer, condensed-tos-disclaimer { display: none !important; }
      
      /* UN SOLO SCROLLER: La página y todos los contenedores exteriores quedan bloqueados sin scroll */
      html, body, chat-app, chat-app-orchestrator, main.chat-app, .main-container,
      bard-sidenav-container, bard-sidenav-content, chat-window, chat-window-content,
      .content-container {
        overflow: hidden !important;
        max-height: 100vh !important;
        scrollbar-width: none !important;
        -ms-overflow-style: none !important;

      
      }

     
      html::-webkit-scrollbar, body::-webkit-scrollbar, chat-app::-webkit-scrollbar,
      chat-app-orchestrator::-webkit-scrollbar, main.chat-app::-webkit-scrollbar,
      .main-container::-webkit-scrollbar, bard-sidenav-container::-webkit-scrollbar,
      bard-sidenav-content::-webkit-scrollbar, chat-window::-webkit-scrollbar,
      chat-window-content::-webkit-scrollbar, .content-container::-webkit-scrollbar {
        display: none !important;
        width: 0 !important;
        height: 0 !important;
      }

      /* El contenedor padre del historial NO debe generar scroll secundario */
      #chat-history, .chat-history-scroll-container {
        overflow: hidden !important;
        scrollbar-width: none !important;
        -ms-overflow-style: none !important;
      }
      #chat-history::-webkit-scrollbar, .chat-history-scroll-container::-webkit-scrollbar {
        display: none !important;
        width: 0 !important;
        height: 0 !important;
      }

      /* ÚNICO SCROLLER: Donde están las burbujas de los mensajes.
         Sin barrita visible (el scroll sigue funcionando siempre: rueda, touch y teclado) y con 12px de margen a la derecha
         para que el contenido quede donde estaba cuando la barra ocupaba ese espacio. */
      infinite-scroller.chat-history,
      infinite-scroller {
        overflow-y: scroll !important;
        overflow-x: hidden !important;
        scrollbar-width: none !important;
        -ms-overflow-style: none !important;
        padding-right: 12px !important;
        padding-bottom: 120px !important;
        box-sizing: border-box !important;
      }
      infinite-scroller::-webkit-scrollbar,
      infinite-scroller.chat-history::-webkit-scrollbar {
        display: none !important;
        width: 0 !important;
        height: 0 !important;
        background: transparent !important;
      }

      input-container { padding-bottom: 40px !important; }
      #tg-fade-chat {
        position: fixed; left: 0; top: 0; width: 0; height: 0; margin: 0; padding: 0; border: 0;
        pointer-events: none; user-select: none; contain: none;
        /* z-index: las burbujas (con transform/backdrop-filter/animaciones) crean sus propias capas y se pintaban
           POR ENCIMA del fade; con z-index el fade queda sobre mensajes, burbujas, fotos y botones del chat */
        z-index: 3; isolation: auto;
        --tg-fade-rgb: 0, 0, 0; --tg-fade-tinte: 0;
      }
      
      #tg-fade-chat .tg-fade-caja { position: absolute; left: 0; right: 0; height: var(--tg-fade-h, 120px); pointer-events: none; }
      #tg-fade-chat .tg-fade-arriba { top: 0; }
      #tg-fade-chat .tg-fade-abajo { bottom: 0; }
      #tg-fade-chat .tg-fade-caja > i { position: absolute; inset: 0; display: block; pointer-events: none; }
      /* FADE LITE (niveles Media y Baja): SIN backdrop-filter. Es tu propio fondo de pantalla pintado encima de los mensajes con una
         máscara en degradé: los mensajes se disuelven en el fondo hacia el borde. Cada caja lleva una copia del fondo del tamaño de
         la ventana, desplazada para que coincida con el fondo real (el JS pone left/top/width/height). */
      #tg-fade-chat .tg-fade-caja > i.tg-fade-fondo { inset: auto; background: rgb(var(--tg-fade-rgb)); }
      #tg-fade-chat.tg-fade-imagen .tg-fade-caja > i.tg-fade-fondo { background: var(--tg-fade-fondo) center / cover no-repeat; }
      html[data-tema="claro"] #tg-fade-chat.tg-fade-lite { --tg-fade-rgb: 255, 255, 255; }
      /* fondo de VIDEO: cada caja copia su trozo del cuadro actual del video en un <canvas> (sin decodificar el video otra vez) */
      #tg-fade-chat .tg-fade-canvas { position: absolute; left: 0; top: 0; width: 100%; height: 100%; display: none; pointer-events: none; }
      #tg-fade-chat.tg-fade-video .tg-fade-canvas { display: block; }
      #tg-fade-chat.tg-fade-video .tg-fade-caja > i.tg-fade-fondo { display: none; }
      /* VISTA ANGOSTA (media query de Gemini): tinte suave y chat escalado hasta topar arriba */
      @media (max-width: 959.98px) {
        #tg-fade-chat { --tg-fade-tinte: 0; }
      }
      @media print { #tg-fade-chat { display: none !important; } }
    `;
    (document.head || document.documentElement).appendChild(est);
  })();

  function crearCajaFade(clase, dir, lite) {
    const caja = document.createElement('div');
    caja.className = 'tg-fade-caja tg-fade-' + clase;
    if (lite) { // versión lite: el FONDO de pantalla con máscara en degradé (curva ease-in), sin ningún blur
      const paso = clase === 'abajo' ? FADE_LITE_CURVA_ABAJO : FADE_LITE_CURVA;
      const alfaMax = clase === 'abajo' ? FADE_LITE_ALFA_ABAJO : FADE_LITE_ALFA;
      const mascara = 'linear-gradient(to ' + dir + ', ' + paso.map((a, i) =>
        'rgba(0,0,0,' + (a * alfaMax).toFixed(3) + ') ' + Math.round(i / (paso.length - 1) * 100) + '%').join(', ') + ')';
      caja.style.cssText = 'overflow:hidden;-webkit-mask-image:' + mascara + ';mask-image:' + mascara + ';';
      const capa = document.createElement('i');
      capa.className = 'tg-fade-fondo';
      caja.appendChild(capa);
      const lienzo = document.createElement('canvas');
      lienzo.className = 'tg-fade-canvas';
      caja.appendChild(lienzo);
      return caja;
    }
    const n = FADE_CAPAS, s = 100 / (n + 1);
    const blurs = FADE_BLURS;
    const pos = (v) => (Math.round(v * 100) / 100) + '%';
    for (let k = 1; k <= n; k++) {
      // cada capa difumina una franja; la franja de blur más fuerte queda en el borde de la pantalla
      const tramos = k < n ? [[(k - 1) * s, 0], [k * s, 1], [(k + 1) * s, 1], [(k + 2) * s, 0]] : [[(k - 1) * s, 0], [k * s, 1], [100, 1]];
      const mascara = 'linear-gradient(to ' + dir + ', ' + tramos.map((t) => 'rgba(0,0,0,' + t[1] + ') ' + pos(t[0])).join(', ') + ')';
      const blur = 'blur(' + (blurs[k - 1] || 14) + 'px)';
      const capa = document.createElement('i');
      capa.style.cssText = '-webkit-backdrop-filter:' + blur + ';backdrop-filter:' + blur + ';-webkit-mask-image:' + mascara + ';mask-image:' + mascara + ';';
      caja.appendChild(capa);
    }
    const tinte = document.createElement('i');
    tinte.style.background = 'linear-gradient(to ' + dir + ', rgba(var(--tg-fade-rgb), 0) 0%, ' +
      'rgba(var(--tg-fade-rgb), calc(var(--tg-fade-tinte) * 0.35)) 45%, rgba(var(--tg-fade-rgb), var(--tg-fade-tinte)) 100%)';
    caja.appendChild(tinte);
    return caja;
  }

  // fade lite: coloca la copia del fondo de cada caja para que coincida con el fondo real de la ventana
  function ajustarFondoLite(raiz) {
    raiz.querySelectorAll('.tg-fade-caja').forEach((caja) => {
      const f = caja.querySelector('.tg-fade-fondo'); if (!f) return;
      const r = caja.getBoundingClientRect();
      f.style.left = (-r.left) + 'px'; f.style.top = (-r.top) + 'px';
      f.style.width = window.innerWidth + 'px'; f.style.height = window.innerHeight + 'px';
      const lz = caja.querySelector('.tg-fade-canvas'); // video: el canvas mide lo que la caja; se guarda dónde está para recortar el cuadro
      if (lz) {
        const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
        if (lz.width !== w) lz.width = w;
        if (lz.height !== h) lz.height = h;
        lz._r = { left: r.left, top: r.top, width: w, height: h };
      }
    });
  }
  // FADE LITE con fondo de VIDEO: copia en cada caja el trozo que le toca del cuadro actual del video (object-fit: cover, como el video real).
  // Se redibuja solo cuando el video tiene un cuadro nuevo (requestVideoFrameCallback) y se detiene solo si el fade o el video dejan de existir.
  function videoFondoGemini() { return document.querySelector('#tg-fondo-video video.tg-medio-video'); }
  function pintarVideoFade(raiz, v) {
    const vw = v.videoWidth, vh = v.videoHeight;
    if (!vw || !vh || v.readyState < 2) return;
    const W = window.innerWidth, H = window.innerHeight;
    const esc = Math.max(W / vw, H / vh);
    const ox = (W - vw * esc) / 2, oy = (H - vh * esc) / 2;
    raiz.querySelectorAll('.tg-fade-canvas').forEach((lz) => {
      const r = lz._r; if (!r) return;
      const ctx = lz._ctx || (lz._ctx = lz.getContext('2d')); if (!ctx) return;
      try { ctx.drawImage(v, (r.left - ox) / esc, (r.top - oy) / esc, r.width / esc, r.height / esc, 0, 0, r.width, r.height); } catch (e) { /* cuadro no disponible */ }
    });
  }
  function iniciarVideoFade(raiz) {
    if (raiz._tgVideoFade) return;
    raiz._tgVideoFade = true;
    const paso = () => {
      const v = videoFondoGemini();
      if (!raiz.isConnected || !raiz.classList.contains('tg-fade-video') || !v) { raiz._tgVideoFade = false; return; }
      // móvil: tope ~30 redibujos/s (28 ms): un video de 60 fps pinta cada 2 cuadros; uno de 30 fps o menos se pinta en todos (sin pérdida visible)
      const ahoraFade = performance.now();
      if (!document.hidden && (!ES_APP_FLUTTER || ahoraFade - (raiz._tgVfT || 0) >= 28)) { raiz._tgVfT = ahoraFade; pintarVideoFade(raiz, v); }
      if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(paso); else requestAnimationFrame(paso);
    };
    paso();
  }
  // si cambia el fondo de pantalla, el fade lite se actualiza
  document.addEventListener('tg-fondos-cambiados', () => { try { Tareas.marcar('layout'); } catch (e) { /* aún no está todo creado */ } });
  let fadeModo = null; // 'completo' (alta) | 'lite' (media y baja) | 'nada' (quitar difuminado del scroll)
  function asegurarFadeChat() {
    if (!FADE_CHAT) return;
    if (!vibesOn) { const apagado = document.getElementById('tg-fade-chat'); if (apagado) apagado.style.display = 'none'; return; }
    if (document.documentElement.classList.contains('tg-cero')) { // en «¿Por dónde empezamos?» no va fade (ni completo ni lite)
      const sinFade = document.getElementById('tg-fade-chat'); if (sinFade) sinFade.style.display = 'none';
      return;
    }
    // alta: blur fade completo · media y baja: fade lite (degradado sin blur) · "quitar difuminado del scroll": ninguno
    const modoFade = sinFadeScroll ? 'nada' : (nivelBlur === 'alta' ? 'completo' : 'lite');
    const conFade = modoFade !== 'nada';
    if (fadeModo !== modoFade) { // cambió el modo: se reconstruyen (o se quitan) las capas del fade
      fadeModo = modoFade;
      const viejo = document.getElementById('tg-fade-chat'); if (viejo) viejo.remove();
    }
    const hist = document.querySelector('#chat-history');
    const contenido = hist && hist.closest('chat-window-content');
    let raiz = document.getElementById('tg-fade-chat');
    if (!hist || !contenido) { if (raiz) raiz.style.display = 'none'; return; }
    if (!raiz && conFade) {
      raiz = document.createElement('div');
      raiz.id = 'tg-fade-chat';
      raiz.setAttribute('aria-hidden', 'true');
      if (modoFade === 'lite') raiz.classList.add('tg-fade-lite');
      raiz.appendChild(crearCajaFade('arriba', 'top', modoFade === 'lite'));
      raiz.appendChild(crearCajaFade('abajo', 'bottom', modoFade === 'lite'));
    }
    // dentro de chat-window-content y DESPUÉS de #chat-history (encima de los mensajes, debajo de lo que va después)
    if (raiz && (raiz.parentElement !== contenido || raiz.previousElementSibling !== hist)) contenido.insertBefore(raiz, hist.nextSibling);

    // Limpieza de propiedades intrusivas: UNA sola vez por elemento (antes se repetía en cada ciclo, ~20 escrituras al DOM)
    const scroller = hist.querySelector(':scope > infinite-scroller') || hist.querySelector('infinite-scroller');
    if (hist._tgLimpioDe !== scroller) {
      hist._tgLimpioDe = scroller;
      // limpieza de la versión anterior (cajas metidas dentro del chat): no deben existir
      hist.querySelectorAll(':scope > .tg-fade').forEach((e) => e.remove());
      hist.style.removeProperty('margin-bottom');
      hist.style.removeProperty('height');
      hist.style.removeProperty('flex');
      hist.style.removeProperty('max-height');
      hist.style.removeProperty('min-height');
      const principal = document.querySelector('main.chat-app');
      if (principal) {
        ['margin-top', 'height', 'flex', 'max-height'].forEach((p) => principal.style.removeProperty(p));
      }
      const cc = hist.closest('.content-container');
      if (cc) {
        ['margin-top', 'height', 'flex', 'min-height', 'max-height'].forEach((p) => cc.style.removeProperty(p));
      }
      if (scroller) {
        scroller.style.removeProperty('padding-top');
      }
      for (let p = hist.parentElement, n = 0; p && p !== document.body && n < 8; p = p.parentElement, n++) {
        p.style.removeProperty('overflow');
        p.style.removeProperty('clip-path');
        p.style.removeProperty('contain');
      }

      // Máscaras (degradé que desvanece) en el scroller o en sus padres recortan el fondo: se anulan
      const cadena = [scroller, hist];
      for (let p = hist.parentElement, n = 0; p && p !== document.body && n < 8; p = p.parentElement, n++) cadena.push(p);
      cadena.forEach((e) => { if (!e) return; e.style.setProperty('-webkit-mask-image', 'none', 'important'); e.style.setProperty('mask-image', 'none', 'important'); });
    } // fin de la limpieza de una sola vez

    if (!raiz) return; // "quitar difuminado del scroll": sin capas de fade
    let cr = hist.getBoundingClientRect();
    if (cr.width < 1 || cr.height < 1) { raiz.style.display = 'none'; return; }
    raiz.style.display = '';
    let crW = cr.width; // el fade llega solo hasta la ventana del chat: con el panel de documento al lado no lo invade
    { const pan = document.querySelector('immersive-panel'); if (pan) { const pr = pan.getBoundingClientRect(); if (pr.width > 0 && pr.left > cr.left + 100 && pr.left < cr.right) crW = pr.left - cr.left; } }
    // alturas: la barra superior y la caja de escribir pueden cambiar de alto (caja multilínea, vista angosta...)
    const barra = document.querySelector('top-bar-actions');
    const entrada = document.querySelector('input-container');
    // la "píldora" visible de la caja de escribir (sin el aviso de "Gemini es una IA..." de abajo)
    const pildora = document.querySelector('input-area-v2 .text-input-field') || document.querySelector('input-area-v2') || entrada;
    const angosta = window.matchMedia && window.matchMedia('(max-width: 959.98px)').matches;
    const topBase = angosta ? 0 : cr.top;
    const altoBase = angosta ? (cr.top > 0 ? cr.height + cr.top : cr.height) : cr.height;
    // ARRIBA: más alto que antes, apenas pasa del borde inferior de la barra superior
    let hArriba = angosta ? 110 : 120;
    if (barra) { const r = barra.getBoundingClientRect(); if (r.height > 0) hArriba = Math.min(Math.max(r.bottom - topBase + (angosta ? 20 : 24), angosta ? 95 : 80), 260); }
    // ABAJO: queda POR DETRÁS de la caja de escribir, desde un poco antes de su borde superior hasta el fondo de la pantalla
    const vh = window.innerHeight;
    // con el teclado abierto el fade termina donde EMPIEZA el teclado (lo que queda debajo no se ve) y sigue a la caja de escribir
    const kbEf = tecladoKbEf;
    const vhVis = vh - kbEf;
    let topAbajo = vhVis - (angosta ? 150 : 170);
    if (pildora) {
      const r = pildora.getBoundingClientRect();
      if (r.height > 0) topAbajo = r.top - (angosta ? 28 : 40) - (modoFade === 'lite' ? FADE_LITE_ALTO_EXTRA_ABAJO : 0);
      if (!pildora._tgFadeRO && window.ResizeObserver) { pildora._tgFadeRO = new ResizeObserver(() => Tareas.marcar('layout')); pildora._tgFadeRO.observe(pildora); }
    }
    topAbajo = Math.min(Math.max(topAbajo, topBase + 120), vhVis - 40);
    const hAbajo = Math.max(vhVis - topAbajo, 60);
    const desdeAbajo = cr.bottom - vh; // negativo si el chat termina antes del fondo: el fade llega hasta el borde de la pantalla
    // header y caja de escribir quedan ENCIMA del fade (no se desenfocan). Se hace una sola vez por elemento
    const menuIzq = document.querySelector('.side-nav-menu-button');
    // (incluye la barra de Google con el avatar de la cuenta, que vive fuera del chat y quedaba por debajo del difuminado)
    const gbBarra = document.getElementById('gb');
    [menuIzq, barra, entrada, gbBarra, gbBarra && gbBarra.parentElement].forEach((el) => {
      if (!el || el._tgZ) return;
      el._tgZ = true;
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      el.style.zIndex = '7';
    });
    if (modoFade === 'lite') { // el fondo de pantalla actual (imágenes/GIF por CSS; video por <canvas>; sin fondo se usa el color del tema)
      const img = fondoGeminiTipo === 'imagen' && fondoGeminiActual ? fondoGeminiActual : '';
      const esVideo = fondoGeminiTipo === 'video' && !!videoFondoGemini();
      if (raiz.classList.contains('tg-fade-video') !== esVideo) {
        raiz.classList.toggle('tg-fade-video', esVideo);
        if (esVideo) { ajustarFondoLite(raiz); }
      }
      if (esVideo) iniciarVideoFade(raiz);
      if (raiz._tgFondo !== img) {
        raiz._tgFondo = img;
        if (img) raiz.style.setProperty('--tg-fade-fondo', 'url("' + String(img).replace(/"/g, '%22') + '")'); else raiz.style.removeProperty('--tg-fade-fondo');
        raiz.classList.toggle('tg-fade-imagen', !!img);
      }
    }
    const clave = [cr.left, topBase, crW, altoBase, hArriba, hAbajo, desdeAbajo, kbEf].concat(modoFade === 'lite' ? [window.innerWidth, window.innerHeight] : []).map((v) => Math.round(v * 10) / 10).join('|');
    if (raiz._tgClave === clave) return;
    raiz._tgClave = clave;
    raiz.style.setProperty('--tg-fade-h-a', hArriba + 'px');
    raiz.querySelector('.tg-fade-arriba').style.setProperty('--tg-fade-h', hArriba + 'px');
    const cajaAbajo = raiz.querySelector('.tg-fade-abajo');
    cajaAbajo.style.setProperty('--tg-fade-h', hAbajo + 'px');
    cajaAbajo.style.bottom = (desdeAbajo + kbEf) + 'px';
    raiz.style.left = cr.left + 'px'; raiz.style.top = topBase + 'px';
    raiz.style.width = crW + 'px'; raiz.style.height = altoBase + 'px';
    // calibración: si algún ancestro tiene transform/filter, "fixed" se mide contra él y quedaría corrido; se corrige con lo que se mide
    const rr = raiz.getBoundingClientRect();
    const dx = rr.left - cr.left, dy = rr.top - topBase;
    if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) { raiz.style.left = (cr.left - dx) + 'px'; raiz.style.top = (topBase - dy) + 'px'; }
    if (modoFade === 'lite') ajustarFondoLite(raiz);
  }
  // (el resize lo maneja el planificador Tareas: ver más abajo)

  // ÁREA SEGURA SUPERIOR (notch / barra de estado de Android): SOLO se usa para bajar el header y sus botones.
  // - viewport-fit=cover hace que env(safe-area-inset-top) tenga valor dentro del WebView.
  // - Si el WebView no lo informa (pasa en Flutter), se puede fijar a mano: window.tgSetSafeArea(28)  // px
  (function () {
    try {
      let meta = document.querySelector('meta[name="viewport"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'viewport';
        meta.content = 'width=device-width, initial-scale=1';
        (document.head || document.documentElement).appendChild(meta);
      }
      if (!/viewport-fit\s*=/.test(meta.content)) meta.content = (meta.content ? meta.content + ', ' : '') + 'viewport-fit=cover';
    } catch (e) { /* sin meta viewport: queda como estaba */ }
  })();
  let safeTopManual = 0;
  try { safeTopManual = Number(localStorage.getItem('tg-safe-top')) || 0; } catch (e) { /* sin localStorage */ }
  window.tgSetSafeArea = (top) => {
    safeTopManual = Math.max(0, Number(top) || 0);
    try { localStorage.setItem('tg-safe-top', String(safeTopManual)); } catch (e) { /* sin localStorage */ }
    try { actualizarVarSafeTop(); Tareas.marcar('layout'); } catch (e) { /* aún no está todo creado */ }
  };
  // TECLADO (app móvil): Flutter llama window.tgSetTeclado(px) con la altura del teclado en px CSS (0 = cerrado).
  // OJO: a veces Android YA encoge el WebView por su cuenta (windowSoftInputMode adjustResize) y a veces no. Si aquí se sumara la
  // altura completa del teclado, la caja de escribir se desplazaría dos veces (quedaba pegada arriba de la pantalla). Por eso se mide
  // cuánto se encogió realmente la ventana (alturaBase - innerHeight) y solo se compensa lo que falta.
  let tecladoDart = 0;                     // altura que informa Flutter (px CSS; 0 = cerrado)
  let alturaBase = window.innerHeight;     // alto de la ventana con el teclado cerrado (solo crece; se reinicia al girar)
  let anchoBase = window.innerWidth;
  function aplicarTeclado() {
    if (window.innerWidth !== anchoBase) { anchoBase = window.innerWidth; alturaBase = window.innerHeight; } // giro de pantalla
    else if (window.innerHeight > alturaBase) alturaBase = window.innerHeight;
    const encogido = Math.max(0, alturaBase - window.innerHeight);   // lo que Android ya redujo la página
    let efectivo = Math.max(0, tecladoDart - encogido);
    if (encogido > 0 && efectivo < 40) efectivo = 0;                  // ya se ajustó sola: no se toca (el resto es barra de navegación)
    const r = document.documentElement;
    if (efectivo > 0) {
      const v = Math.round(efectivo) + 'px';
      if (r.style.getPropertyValue('--tg-teclado') !== v) r.style.setProperty('--tg-teclado', v);
      if (!r.hasAttribute('data-tg-teclado')) r.setAttribute('data-tg-teclado', '');
    } else if (r.hasAttribute('data-tg-teclado')) {
      r.removeAttribute('data-tg-teclado'); r.style.removeProperty('--tg-teclado');
    }
    try { Tareas.marcar('layout'); } catch (e) { /* aún no está todo creado */ }
  }
  window.tgSetTeclado = (px) => {
    tecladoDart = Math.max(0, Number(px) || 0);
    aplicarTeclado();
  };
  // si Android redimensiona la página (antes o después de que llegue el aviso de Flutter), se recalcula al instante
  window.addEventListener('resize', aplicarTeclado, { passive: true });
  if (window.visualViewport) window.visualViewport.addEventListener('resize', aplicarTeclado, { passive: true });
  // Cuántos px se SUBE el header y sus botones respecto a la posición calculada (ajustable: window.tgSetHeaderOffset(12))
  let headerSubirPx = 8;
  try { const g = localStorage.getItem('tg-header-subir'); if (g !== null && g !== '') headerSubirPx = Number(g) || 0; } catch (e) { /* sin localStorage */ }
  window.tgSetHeaderOffset = (px) => {
    headerSubirPx = Number(px) || 0;
    try { localStorage.setItem('tg-header-subir', String(headerSubirPx)); } catch (e) { /* sin localStorage */ }
    try { Tareas.marcar('layout'); } catch (e) { /* aún no está todo creado */ }
  };
  let ultimoSafeVar = -1;
  function actualizarVarSafeTop() {
    const v = Math.round(alturaAreaSuperior());
    if (v === ultimoSafeVar) return;
    ultimoSafeVar = v;
    document.documentElement.style.setProperty('--tg-safe-top', v + 'px');
  }
  let sondaSafeTop = null;
  function alturaAreaSuperior() {
    let valor = 0;
    try {
      if (!sondaSafeTop || !sondaSafeTop.isConnected) {
        sondaSafeTop = document.createElement('div');
        sondaSafeTop.setAttribute('aria-hidden', 'true');
        sondaSafeTop.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top, 0px);';
        document.documentElement.appendChild(sondaSafeTop);
      }
      valor = parseFloat(getComputedStyle(sondaSafeTop).paddingTop) || 0;
    } catch (e) { /* sin env(): vale 0 */ }
    return Math.max(valor, safeTopManual);
  }
  function alinearHeaderAngosto() {
    const izq = document.querySelector('.side-nav-menu-button');
    const pildora = document.querySelector('bard-mode-switcher:not(:is(input-area-v2 *))');
    const gb = document.getElementById('gb'); // barra de Google (avatar de la cuenta): vive FUERA de top-bar-actions
    // botones de la derecha (3 puntitos, chat temporal, nuevo chat...): se buscan por componente, no por una sola ruta frágil
    const botonesDer = Array.from(document.querySelectorAll(
      'top-bar-actions .right-section button, top-bar-actions conversation-actions-icon button, top-bar-actions temp-chat-button button, top-bar-actions new-chat-button button'));
    const estrechaH = !!(window.matchMedia && window.matchMedia('(max-width: 959.98px)').matches);
    const angostaH = vibesOn && estrechaH;
    const soloSafe = !vibesOn && estrechaH; // Vibes apagado: el header queda como el de Gemini, pero bajado por la barra de estado
    if (!angostaH && !soloSafe && !headerTocado) return; // vista ancha y nunca se tocó: no hay nada que limpiar ni medir
    headerTocado = angostaH || soloSafe;
    const barraH = document.querySelector('top-bar-actions');
    const hamb = angostaH ? document.querySelector('.side-nav-menu-button button') : null;
    const cuenta = angostaH && gb ? gb.querySelector('a[href*="SignOutOptions"], a[aria-label*="Cuenta de Google"], a[aria-label*="Google Account"]') : null;
    if (angostaH) {
      // firma de lo que afecta a la posición (offsetWidth/Height no se ven alterados por translate): si nada cambió, no se toca el DOM
      const elems = [izq, pildora, hamb, gb, cuenta].concat(botonesDer);
      const clave = [window.innerWidth, document.documentElement.clientWidth, alturaAreaSuperior(), headerSubirPx,
      pildora ? pildora.offsetWidth + ':' + (pildora.textContent || '').trim() : '', hamb ? hamb.offsetWidth : 0,
      cuenta ? cuenta.offsetWidth : 0].concat(botonesDer.map((e) => e.offsetWidth + 'x' + e.offsetHeight)).join('|');
      if (firmaHeader && firmaHeader.clave === clave && firmaHeader.elems.length === elems.length && firmaHeader.elems.every((e, i) => e === elems[i])) return;
      firmaHeader = { clave, elems };
    } else firmaHeader = null;
    // ESCRITURAS de limpieza (una sola tanda) y después TODAS las lecturas juntas: así el navegador calcula el layout una sola vez
    [izq, pildora, gb, barraH].concat(botonesDer).forEach((e) => { if (e && e.style.translate) e.style.removeProperty('translate'); });
    if (soloSafe) {
      const safe = alturaAreaSuperior();
      if (safe > 0) {
        const tops = [izq, barraH, gb].filter(Boolean);
        // si uno contiene a otro solo se mueve el externo (así no se suma dos veces)
        tops.filter((e) => !tops.some((o) => o !== e && o.contains(e)))
          .forEach((e) => e.style.setProperty('translate', '0 ' + safe + 'px', 'important'));
      }
      return;
    }
    if (!angostaH) return;
    const MARGEN = 12;
    const GAP = 8; // aire entre los botones de la derecha
    const objetivoY = MARGEN + 24 + alturaAreaSuperior() - headerSubirPx; // centro de TODOS los botones: baja lo que mida la barra de estado y sube headerSubirPx
    const ver = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? r : null; };
    const ancho = document.documentElement.clientWidth;
    const centroY = (r) => r.top + r.height / 2;
    // --- lecturas ---
    const rh = ver(hamb), rp = ver(pildora);
    const der = [];
    if (cuenta) { const rc = ver(cuenta); if (rc) der.push({ el: gb, r: rc, c: rc }); }
    botonesDer.forEach((bt) => {
      const r = ver(bt);
      if (r) der.push({ el: bt, r, c: ver(bt.closest('gem-icon-button')) || r }); // c = el círculo que se ve (puede ser más grande que el <button>)
    });
    der.sort((x, y) => y.c.right - x.c.right); // de derecha a izquierda según su posición natural
    // --- cálculos (sin tocar el DOM) ---
    const dxL = rh ? MARGEN - rh.left : 0, dyL = rh ? objetivoY - centroY(rh) : 0;
    let cursor = ancho - MARGEN; // borde derecho disponible para el siguiente botón
    const mover = der.map((o) => {
      const dx = cursor - o.c.right;
      cursor = o.c.right + dx - o.c.width - GAP;
      return [o.el, dx, objetivoY - centroY(o.r)];
    });
    let pil = null;
    if (pildora && rh && rp) {
      const dentro = izq && izq.contains(pildora); // si la píldora va dentro del grupo izquierdo, ya se mueve con él
      const px = rp.left + (dentro ? dxL : 0), py = centroY(rp) + (dentro ? dyL : 0);
      const dx = Math.max(0, (rh.right + dxL + MARGEN) - px);
      const dy = objetivoY - py;
      if (dx > 0.5 || Math.abs(dy) > 0.5) pil = [dx, dy];
    }
    // --- escrituras ---
    if (izq && rh) izq.style.setProperty('translate', dxL + 'px ' + dyL + 'px', 'important');
    mover.forEach((m) => { if (Math.abs(m[1]) > 0.5 || Math.abs(m[2]) > 0.5) m[0].style.setProperty('translate', m[1] + 'px ' + m[2] + 'px', 'important'); });
    if (pil) pildora.style.setProperty('translate', pil[0] + 'px ' + pil[1] + 'px', 'important');
  }
  // MULTIMEDIA ALINEADA CON EL MENSAJE (vista angosta): la imagen/video del mensaje termina en el mismo borde derecho que la burbuja de texto
  const MARGEN_DERECHO_MOVIL = 12; // px entre el borde derecho del chat y tus mensajes / multimedia (mantén igual a --tg-lado-margen)
  function bordeDerechoBurbujas() { const h = document.querySelector('#chat-history'); const cw = document.documentElement.clientWidth; return Math.min(cw, h ? h.getBoundingClientRect().right : cw) - MARGEN_DERECHO_MOVIL; }
  // mueve UNA burbuja de usuario para que su borde derecho quede exactamente a MARGEN_DERECHO_MOVIL del borde de la pantalla
  function alinearBurbujaUsuario(b) {
    if (b.style.translate) b.style.removeProperty('translate');
    const r = b.getBoundingClientRect();
    if (r.width < 1) return;
    const dx = bordeDerechoBurbujas() - r.right;
    if (Math.abs(dx) > 0.5) b.style.setProperty('translate', dx + 'px 0', 'important');
  }
  // FONDO DIFUMINADO EN LA PANTALLA DE INICIO ("¿Por dónde empezamos?", chat nuevo sin mensajes)
  // SIN crear ninguna capa ni fondo nuevo: se usa tu mismo fondo del body.
  // - se detecta el estado cero: existe .zero-state-container y todavía no hay ningún user-query / model-response
  // - las capas opacas de Gemini que tapan el fondo en esa pantalla quedan transparentes (data-tg-cero-limpio)
  // - el <chat-window> (la zona de la derecha del menú lateral) recibe un backdrop-filter: difumina lo que tiene DETRÁS (tu fondo)
  // Al enviar el primer mensaje el desenfoque se desvanece y Gemini vuelve a su estilo normal.
  // OJO: el backdrop-filter solo se pone en estado cero (no de forma permanente), porque un elemento con backdrop-filter hace que
  // los blur de sus hijos (burbujas, caja de escribir) ya no vean la imagen de fondo.
  const CERO_BLUR_PX = 5;     // desenfoque del fondo
  const CERO_BRILLO = 1;
  function enEstadoCero() {
    return !!document.querySelector('.zero-state-container') && !document.querySelector('#chat-history user-query, #chat-history model-response');
  }
  function actualizarFondoCero() {
    const raiz = document.documentElement;
    const cero = enEstadoCero() && !!fondoGeminiActual;
    if (!cero) {
      if (raiz.classList.contains('tg-cero')) {
        raiz.classList.remove('tg-cero');
        document.querySelectorAll('[data-tg-cero-limpio]').forEach((e) => e.removeAttribute('data-tg-cero-limpio'));
        document.querySelectorAll('[data-tg-cero-pos]').forEach((e) => { e.removeAttribute('data-tg-cero-pos'); e.style.removeProperty('position'); });
      }
      return;
    }
    // capas opacas entre la pantalla de inicio y el body: se dejan transparentes
    const EXCLUIR = 'html, body, .mat-app-background, .main-container';
    const candidatos = new Set(document.querySelectorAll(
      'chat-app-orchestrator, chat-app, main.chat-app, bard-sidenav-container, bard-sidenav-content, chat-window, chat-window-content, ' +
      '.chat-container, #chat-history, infinite-scroller, .zero-state-container, modular-zero-state, .modular-zero-state-container, ' +
      '.blur-bg, .top-section-container, .content-container'));
    for (let el = document.querySelector('.zero-state-container'); el && el !== document.body; el = el.parentElement) candidatos.add(el);
    candidatos.forEach((el) => {
      if (el.matches(EXCLUIR) || el.closest('bard-sidenav, mat-sidenav, input-container, top-bar-actions')) return;
      const cs = getComputedStyle(el);
      if (colorConFondo(cs.backgroundColor) || (cs.backgroundImage && cs.backgroundImage !== 'none')) el.setAttribute('data-tg-cero-limpio', '');
    });
    // la capa ::before es absolute: si <chat-window> está sin posicionar se pone relative (y se devuelve al salir del estado cero)
    const cw = document.querySelector('chat-window');
    if (cw && !cw.hasAttribute('data-tg-cero-pos') && getComputedStyle(cw).position === 'static') {
      cw.setAttribute('data-tg-cero-pos', '');
      cw.style.setProperty('position', 'relative');
    }
    raiz.classList.add('tg-cero');
  }

  // ¿este color de fondo tapa algo? Gemini pinta sus capas con colores relativos (color(from var(...) srgb r g b / .9)),
  // que el navegador devuelve como "color(srgb 0.1 0.1 0.12 / 0.9)". parsearColor() solo entiende rgb()/rgba(), así que esas
  // capas se tomaban por transparentes y NUNCA se limpiaban: esa era la capa gris que tapaba el fondo en la pantalla de inicio.
  function colorConFondo(texto) {
    if (!texto || texto === 'transparent') return false;
    const m = texto.match(/\/\s*([\d.]+)(%?)\s*\)\s*$/);       // alfa explícito: "... / 0.9)" o "... / 90%)"
    if (m) { const a = parseFloat(m[1]) / (m[2] ? 100 : 1); return a > 0.02; }
    const c = parsearColor(texto);                            // rgb()/rgba() normales
    if (c) return c.a > 0.02;
    return /^(color|oklch|oklab|lab|lch|hsl|hwb)\(/i.test(texto); // otro formato sin alfa: se asume opaco
  }

  function detectarTemaDelBody() {
    const raiz = document.documentElement;
    const candidatos = [document.body, document.querySelector('.mat-app-background'), raiz];
    for (const el of candidatos) {
      if (!el) continue;
      if (el === raiz && raiz.classList.contains('tg-bloqueado')) continue; // durante el bloqueo el html lleva un color propio
      const c = parsearColor(getComputedStyle(el).backgroundColor);
      if (c && c.a > 0.5) { // ignora fondos transparentes y prueba el siguiente
        const luminosidad = (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255;
        return luminosidad > 0.5 ? 'claro' : 'oscuro';
      }
    }
    // con un video de fondo el body es transparente: se deduce del color del TEXTO (claro sobre tema oscuro y viceversa)
    if (raiz.classList.contains('tg-fondo-video') && document.body) {
      const t = parsearColor(getComputedStyle(document.body).color);
      if (t) return (0.2126 * t.r + 0.7152 * t.g + 0.0722 * t.b) / 255 > 0.5 ? 'oscuro' : 'claro';
    }
    return null;
  }

  let ultimoTemaBody = null;
  function revisarTemaBody() {
    const tema = detectarTemaDelBody();
    if (!tema || tema === ultimoTemaBody) return;
    ultimoTemaBody = tema;
    if (tema === temaActual) return;
    aplicarTema(tema);
    prefsGuardar({ geminiTema: tema });
  }
