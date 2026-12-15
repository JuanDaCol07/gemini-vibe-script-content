// Parte de Gemini Vibes — módulo agrupado por funcionalidad a partir del content.js original.
// El guard `if (location.hostname !== 'gemini.google.com') return;` del original se omite aquí
// (no es válido `return` a nivel top de script); el manifest.json ya restringe la inyección a
// https://gemini.google.com/* con "matches", así que el efecto es idéntico.
// Todos los módulos de esta extensión se ejecutan en el MISMO mundo aislado y en el orden exacto
// del manifest, así que las `const`/`let`/`function` de nivel superior de un módulo anterior son
// visibles aquí, y las de este módulo lo serán para los que carguen después.

// ============================================================================================
// CORE / ESTADO — kernel, versión, puente de preferencias, utilidades base compartidas por todo lo demás
// ============================================================================================

// igual que el manifest (matches): la extensión solo corre en Gemini, nunca en accounts.google.com

  // ============================================================================================
  // KERNEL (compatibilidad entre este script y la app Flutter)
  // - TG_KERNEL sube (1, 2, 3...) cada vez que un cambio necesita una app nueva (cambia el Dart, un handler, un elemento nuevo...).
  // - content.dart tiene su propio kernel y lo publica en window.TG_KERNEL_DART. Si los dos NO coinciden (o el de la app no existe),
  //   este script NO activa nada: solo muestra un aviso sobre la página de Gemini pidiendo instalar la nueva versión desde GitHub.
  // - Desde el menú "Actualizaciones Gemini Vibes" se compara además el kernel del script NUEVO (remotaKernel) con este.
  // - content.dart lee TG_KERNEL del script descargado: debe seguir en una sola declaración, empezando la línea con const.
  // - Solo aplica dentro de la app móvil; en la extensión de Chrome no hay Dart y no se comprueba nada.
  // ============================================================================================



  const TG_KERNEL = 7; // No cambies esto, YO lo cambiare si es nesesario.

  // ============================================================================================
  // TG_FIX (versión de arreglos: decide cuándo sale la bienvenida de ACTUALIZACIÓN con las novedades)
  // - Sube de 1 en 1 CADA VEZ que se modifica este archivo (es un número, no depende del kernel).
  // - Al entrar a Gemini tras ver la bienvenida se guarda como "fix visto" (geminiFixVisto). Si el "fix visto" es distinto a este
  //   TG_FIX (o no existe: primera instalación) vuelve a salir la bienvenida de actualización.
  // - El TG_KERNEL de arriba YA NO decide la bienvenida: solo sirve para comprobar que el script y la app Flutter son compatibles.
  // - Debe seguir en una sola declaración, empezando la línea con const.
  // ============================================================================================

  const TG_FIX = 0; // Reiniciar a cero si yo cambio TG_KERNEL 



  // ============================================================================================
  // VERSIÓN Y NOTAS DE VERSIÓN (lo primero del script: es lo único que hay que editar en cada release)
  // - TG_VERSION: número que se muestra en el menú "Actualizaciones Gemini Vibes" (app móvil).
  // - TG_NOTAS_VERSION: texto libre de varias líneas; el panel lo muestra con scroll. JavaScript no tiene triple comilla
  //   como Python: el equivalente son las comillas invertidas, que permiten saltos de línea. Dentro de las notas NO uses
  //   comillas invertidas ni el signo de dólar seguido de llave.
  // - content.dart lee ambas variables del script descargado de GitHub (así el panel muestra la versión y las notas NUEVAS
  //   antes de instalarlas). Por eso cada una debe seguir en una sola declaración, empezando la línea con la palabra const.
  // ============================================================================================
  // (una sola declaración: un "const" no se puede reasignar después con +=, eso daba TypeError en cuanto TG_FIX era mayor que 0)
  const TG_VERSION = '0.' + TG_KERNEL + (TG_FIX > 0 ? '.' + TG_FIX : '');
  const TG_NOTAS_VERSION = `
• Beta 0.7
    - Se ha mejorado el codigo interno de Gemini Vibes
`;
  const TG_URL_GITHUB_APP = 'https://github.com/JuanDaCol07/gemini-vibe-script-content/releases'; // <-- pon aquí la página de la app

  window.__tgCargado = 'opt-2'; // marcador: Flutter lo lee para confirmar qué versión del script se inyectó

  // ¿estamos dentro de la app de Flutter? (el user agent del WebView de Android lleva "; wv)")
  const ES_APP_FLUTTER = (function () {
    try {
      return window.TG_ES_MOVIL === true || !!window.flutter_inappwebview || /;\s*wv\)/.test(navigator.userAgent || '');
    } catch (e) { return false; }
  })();
  const KERNEL_DART = (function () {
    const bruto = window.TG_KERNEL_DART;
    if (bruto === undefined || bruto === null || bruto === '') return null;
    const k = Number(bruto);
    return isFinite(k) ? k : null;
  })();
  // solo en la página de Gemini (no en el login de Google ni en otras páginas que cargue el WebView)
  const ES_PAGINA_GEMINI = (function () {
    try { return /(^|\.)gemini\.google\.com$/i.test(location.hostname || ''); } catch (e) { return false; }
  })();
  const KERNEL_INCOMPATIBLE = ES_APP_FLUTTER && ES_PAGINA_GEMINI && KERNEL_DART !== TG_KERNEL;

  // abre la página de la app en el navegador del teléfono: primero por el handler de Flutter (url_launcher); si la app no lo tiene, window.open
  function abrirGithubApp() {
    const respaldo = function () { try { window.open(TG_URL_GITHUB_APP, '_blank'); } catch (e) { /* sin window.open */ } };
    try {
      if (window.flutter_inappwebview && typeof window.flutter_inappwebview.callHandler === 'function') {
        Promise.resolve(window.flutter_inappwebview.callHandler('abrirExterno', TG_URL_GITHUB_APP))
          .then(function (ok) { if (ok !== true) respaldo(); }, respaldo);
        return;
      }
    } catch (e) { /* cae al respaldo */ }
    respaldo();
  }
  // LOGO DE GEMINI: SIEMPRE el archivo Gemini/Gemini.png.
  //  - app Flutter: Dart lo inyecta como data URL en window.TG_LOGO_GEMINI
  //  - extensión de Chrome: chrome.runtime.getURL('Gemini.png') (archivo en la raíz de la extensión; debe estar en web_accessible_resources)
  function urlLogoGemini() {
    try { if (typeof window.TG_LOGO_GEMINI === 'string' && window.TG_LOGO_GEMINI) return window.TG_LOGO_GEMINI; } catch (e) { /* sin window */ }
    try { if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) return chrome.runtime.getURL('Gemini.png'); } catch (e) { /* no es una extensión */ }
    return '';
  }       // mientras dura el vuelo del mensaje enviado
  let escribiendoHasta = 0; // mientras se está escribiendo en la caja
  // true mientras el body está escalado (bloqueado o durante el zoom de entrada/salida): en ese tiempo NO se mide el layout
  // (getBoundingClientRect devolvería medidas escaladas y el header / burbujas quedarían mal colocados)
  let cuerpoEscalado = false;
  function fijarPantallaBloqueada(v) {
    v = !!v;
    if (pantallaBloqueada === v) return;
    pantallaBloqueada = v;
    try { document.dispatchEvent(new CustomEvent('tg-bloqueo-cambio', { detail: { bloqueado: v } })); } catch (e) { /* sin CustomEvent */ }
  }

  // ============================================================================================
  // PUENTE DE PREFERENCIAS (Flutter WebView <-> chrome.storage)
  // GUARDAR: cada cambio (burbuja, tema, PIN, fondos, interruptor del bloqueo...) se envía a Flutter con
  //     window.flutter_inappwebview.callHandler('guardarPreferencia', clave, valor)
  //   y, si además existe chrome.storage (extensión de Chrome), también se guarda ahí. Borrar una clave = valor null.
  //   Los valores van como JSON nativo: geminiBurbuja llega a Dart como Map {h, s, tono, alfa}; geminiBloqueoActivo como bool;
  //   las imágenes de fondo como String (data URL). Los videos NO viajan: van a IndexedDB y solo se envía la marca de tipo.
  //   Los envíos se juntan (250 ms, solo el último valor de cada clave) para no saturar el canal mientras se arrastra un slider,
  //   y si el puente de Flutter aún no está listo se reintentan (~30 s).
  // RECIBIR valores iniciales desde Dart (cualquiera de las dos formas):
  //   a) ANTES de este script (UserScript AT_DOCUMENT_START o initialUserScripts):
  //        window.TG_PREFS_INICIALES = { geminiBurbuja: {h:221,s:100,tono:50,alfa:70}, geminiBloqueoActivo: true,
  //                                      geminiPinBloqueo: '<hash>', geminiFondo: 'data:image/...', geminiTema: 'oscuro', ... };
  //   b) DESPUÉS (por ejemplo en onLoadStop):  window.tgAplicarPreferencias({ geminiBurbuja: {...}, ... })
  //   Claves que entiende: geminiFondo, geminiFondoTipo, geminiFondoBloqueo, geminiFondoBloqueoTipo, geminiTema, geminiPinBloqueo,
  //   geminiBurbuja, geminiBloqueoActivo y geminiFondoBloqueoDefecto (URL/data URL del fondo por defecto del bloqueo,
  //   porque fuera de una extensión no existe chrome.runtime.getURL).
  // ============================================================================================
  const PREFS_INICIALES = (function () {
    try { const p = window.TG_PREFS_INICIALES; return p && typeof p === 'object' ? p : {}; } catch (e) { return {}; }
  })();
  (function () {
    try {
      const vi = PREFS_INICIALES.geminiVibesActivo;
      if (vi === true || vi === false || vi === 'true' || vi === 'false') localStorage.setItem(VIBES_CLAVE_LS, (vi === true || vi === 'true') ? '1' : '0');
      const vg = localStorage.getItem(VIBES_CLAVE_LS);
      if (vg === '0' || vg === '1') vibesOn = vg === '1';
    } catch (e) { /* sin localStorage: queda encendido */ }
  })();

  // (Antes este bloque estaba DENTRO de cambiarNivelBlur: solo se activaba al cambiar el nivel de blur a mano. Ahora corre una vez al cargar.)
  // ===== MODO TÁCTIL RÁPIDO (solo app móvil / ES_APP_FLUTTER) =====
  // 1) toque inmediato en botones (sin espera de doble-toque ni resaltado) · 2) la caja de escribir pierde el blur mientras se escribe
  // 3) los botones de arriba pierden el blur mientras se hace scroll (se re-desenfocaban en cada fotograma) · 4) radio de 14px -> 9px.
  // Todo cuelga de html.tg-movil: en la extensión de Chrome no se activa. Dentro de @layer para ganar a los !important sin capa.
  const MOVIL_OPACIDAD_ESCRIBIENDO = 0.95; // opacidad con la que queda la caja al quitarle el blur (0.95 = casi opaca, sin salto al escribir)
  (function () {
    if (typeof ES_APP_FLUTTER === 'undefined' || !ES_APP_FLUTTER) return;
    if (document.getElementById('tg-movil-rapido')) return; // una sola vez
    const r = document.documentElement;
    r.classList.add('tg-movil');
    const st = document.createElement('style');
    st.id = 'tg-movil-rapido';
    st.textContent = `
      @layer tg-blur {
        html.tg-movil { --tg-bf14: 9px; }
        html.tg-movil user-query, html.tg-movil model-response { content-visibility: auto; contain-intrinsic-size: auto 400px; }
        html.tg-movil.tg-blur-media :is(input-area-v2, bard-sidenav) { will-change: auto !important; }
        html.tg-movil :is(button, [role="button"], [role="menuitem"], a, summary, label, input, textarea, select) {
          touch-action: manipulation !important; -webkit-tap-highlight-color: transparent !important;
        }
        html.tg-movil:not(.tg-blur-baja)[data-tg-teclado] input-area-v2 .text-input-field,
        html.tg-movil:not(.tg-blur-baja)[data-tg-teclado] input-area-v2 .input-area-fieldset > .text-input-field,
        html.tg-movil:not(.tg-blur-baja) input-area-v2 .text-input-field:focus-within,
        html.tg-movil:not(.tg-blur-baja) input-area-v2 .input-area-fieldset > .text-input-field:focus-within {
          -webkit-backdrop-filter: none !important; backdrop-filter: none !important;
          box-shadow: inset 0 0 0 100vmax rgba(0, 0, 0, ${MOVIL_OPACIDAD_ESCRIBIENDO}) !important;
        }
        html[data-tema="claro"].tg-movil:not(.tg-blur-baja)[data-tg-teclado] input-area-v2 .text-input-field,
        html[data-tema="claro"].tg-movil:not(.tg-blur-baja)[data-tg-teclado] input-area-v2 .input-area-fieldset > .text-input-field,
        html[data-tema="claro"].tg-movil:not(.tg-blur-baja) input-area-v2 .text-input-field:focus-within,
        html[data-tema="claro"].tg-movil:not(.tg-blur-baja) input-area-v2 .input-area-fieldset > .text-input-field:focus-within {
          box-shadow: inset 0 0 0 100vmax rgba(255, 255, 255, ${MOVIL_OPACIDAD_ESCRIBIENDO}) !important;
        }
      }
      
      @media (min-width: 701px), (orientation: landscape) {
  html:not(.tg-movil).tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-inner {
    margin-top: calc(var(--tg-visor-top, 44px) - 4px) !important;
  }

  html:not(.tg-movil).tg-panel-seguro immersive-panel .drive-viewer :is(.drive-viewer-paginated-scrollable, .drive-viewer-text-scrollable) {
    padding-top: calc(var(--tg-visor-top, 44px) + 58px) !important;
  }
}

/* Web angosta y vertical */
@media (orientation: portrait) and (max-width: 700px) {
  html:not(.tg-movil).tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-inner {
    margin-top: calc(var(--tg-visor-top, 44px) + 6px) !important;
  }

  html:not(.tg-movil).tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-paginated-scrollable {
    padding-top: calc(var(--tg-visor-top, 44px) + 88px) !important;
  }
}

/* Android: baja solo las herramientas unos 8 px; no mueve el documento */
html.tg-movil.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-toolstrip-inner {
  margin-top: calc(var(--tg-visor-top, 44px) + 22px) !important;
}

html.tg-doc-controles-ocultos immersive-panel .drive-viewer :is(.drive-viewer-toolstrip, .drive-viewer-toolchest),
html.tg-doc-controles-ocultos :is(top-bar-actions, .side-nav-menu-button, chat-app-side-nav-menu-button) {
  visibility: hidden !important;
  opacity: 0 !important;
  pointer-events: none !important;
  transition: opacity 0.25s ease, visibility 0s linear 0.25s !important;
}

/* Visor de documentos: todos los div quedan transparentes (se ve el fondo teñido),
   EXCEPTO botones, cápsulas (título, acciones, página/zoom) y las páginas del documento.
   Solo background-color: así no se pierde el ícono PDF (background-image) ni el degradado ::before/::after */
html.tg-panel-seguro immersive-panel .drive-viewer,
html.tg-panel-seguro immersive-panel .drive-viewer div:not(:is(.drive-viewer-button, [role="button"], .drive-viewer-toolstrip-metadata, .drive-viewer-toolstrip-rgt-panel, .drive-viewer-toolchest, .drive-viewer-paginated-page, .tg-txt-hoja, .drive-viewer-button *, [role="button"] *, .drive-viewer-toolstrip-metadata *, .drive-viewer-toolstrip-rgt-panel *, .drive-viewer-toolchest *, .drive-viewer-paginated-page *, .tg-txt-hoja *)) {
  background-color: transparent !important;
}

/* Hojas del documento: semitransparentes con blur. El blanco de la imagen se funde con el fondo (multiply) y el texto negro se queda negro.
   Opacidad de la hoja: cambia --tg-hoja-op (0 = invisible, 1 = blanco sólido) */
html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-paginated-page {
  --tg-hoja-op: 0.55;
  isolation: isolate !important;
  background-color: rgba(255, 255, 255, var(--tg-hoja-op)) !important;
  -webkit-backdrop-filter: blur(12px) !important; backdrop-filter: blur(12px) !important;
}
html.tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-paginated-page-img {
  mix-blend-mode: multiply !important;
  background: transparent !important;
}
html[data-tema="claro"].tg-panel-seguro immersive-panel .drive-viewer .drive-viewer-paginated-page { --tg-hoja-op: 0.7; }
      `;
    (document.head || document.documentElement).appendChild(st); // a document_start aún puede no existir <head>
  })();
  function esTactil() { return !!(window.matchMedia && window.matchMedia('(hover: none)').matches); }
  // setInterval que no trabaja con la pestaña oculta
  const cada = (fn, ms) => setInterval(() => { if (!document.hidden && !pantallaBloqueada) { try { fn(); } catch (e) { console.warn('[tg] ' + fn.name + ':', e); } } }, ms);
  const LENIS_CLAVE_LS = 'tgLenisActivo';
  let lenisUsuario = true;
  try {
    const lg = localStorage.getItem(LENIS_CLAVE_LS);
    if (lg === '0' || lg === '1') lenisUsuario = lg === '1';
  } catch (e) { /* sin localStorage */ }
  function cambiarLenis(v) {
    lenisUsuario = !!v;
    try { localStorage.setItem(LENIS_CLAVE_LS, lenisUsuario ? '1' : '0'); } catch (e) { /* sin localStorage */ }
    prefsGuardar({ geminiLenis: lenisUsuario });
    if (lenisUsuario) mantenerLenis(); else destruirLenis();
  }
  const REANIMAR_AL_ENTRAR = true;
  const DURACION_ENVIO_MS = 2200;
  let envioHasta = 0;
  const enEnvio = () => performance.now() < envioHasta;
  let colapsoPausaHasta = 0;
  const enPausaColapso = () => performance.now() < colapsoPausaHasta;
  function parsearColor(str) {
    if (!str) return null;
    const m = str.match(/rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)/i);
    if (!m) return null;
    return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] !== undefined ? Number(m[4]) : 1 };
  }
