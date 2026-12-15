// Parte de Gemini Vibes — módulo agrupado por funcionalidad a partir del content.js original.
// El guard `if (location.hostname !== 'gemini.google.com') return;` del original se omite aquí
// (no es válido `return` a nivel top de script); el manifest.json ya restringe la inyección a
// https://gemini.google.com/* con "matches", así que el efecto es idéntico.
// Todos los módulos de esta extensión se ejecutan en el MISMO mundo aislado y en el orden exacto
// del manifest, así que las `const`/`let`/`function` de nivel superior de un módulo anterior son
// visibles aquí, y las de este módulo lo serán para los que carguen después.

// ============================================================================================
// PANTALLA DE BLOQUEO Y BIENVENIDA — fondo/pin de bloqueo, música y video de bienvenida
// ============================================================================================

function pantallaKernelIncompatible() {
    const montar = function () {
      if (document.getElementById('tg-kernel-aviso')) return;
      const pf = (window.TG_PREFS_INICIALES && typeof window.TG_PREFS_INICIALES === 'object') ? window.TG_PREFS_INICIALES : {};
      const claro = pf.geminiTema === 'claro';
      // el botón toma el color de TU burbuja (igual que en el panel de actualizaciones)
      let bb = pf.geminiBurbuja;
      if (typeof bb === 'string') { try { bb = JSON.parse(bb); } catch (e) { bb = null; } }
      bb = Object.assign({ h: 221, s: 100, tono: 50, alfa: 70 }, (bb && typeof bb === 'object') ? bb : {});
      const Lum = bb.tono <= 50 ? 12 + (bb.tono / 50) * 38 : 50 + ((bb.tono - 50) / 50) * 46;
      const acento = 'hsl(' + bb.h + ', ' + bb.s + '%, ' + Lum.toFixed(1) + '%)';
      const acentoTexto = Lum > 68 ? '#1f1f1f' : '#ffffff';
      const imagen = (typeof pf.geminiFondo === 'string' && pf.geminiFondo && pf.geminiFondoTipo !== 'video')
        ? 'url("' + pf.geminiFondo.replace(/"/g, '%22') + '")' : '';

      const est = document.createElement('style');
      est.textContent =
        // se esconde TODO lo de Gemini: solo queda el fondo y este panel
        'html,body{overflow:hidden !important;}' +
        'body > *:not(#tg-kernel-aviso){display:none !important;}' +
        '#tg-kernel-aviso{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:14px;box-sizing:border-box;' +
        'font-family:"Google Sans","Segoe UI",system-ui,-apple-system,sans-serif;background-size:cover;background-position:center;background-repeat:no-repeat;}' +
        '#tg-kernel-aviso *{box-sizing:border-box;}' +
        '#tg-kernel-aviso .tg-k-velo{position:absolute;inset:0;pointer-events:none;background:transparent;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);}' +
        '#tg-kernel-aviso.tg-k-claro .tg-k-velo{background:transparent;}' +
        '#tg-kernel-aviso .tg-k-panel{position:relative;width:min(420px,calc(100vw - 28px));max-height:min(90vh,760px);display:flex;flex-direction:column;overflow:hidden;' +
        'border-radius:28px;background:var(--k-panel);-webkit-backdrop-filter:blur(var(--tg-bf14, 14px));backdrop-filter:blur(var(--tg-bf14, 14px));box-shadow:0 24px 80px rgba(0,0,0,0.45);color:var(--k-texto);}' +
        '#tg-kernel-aviso .tg-k-cab{position:relative;isolation:isolate;flex:none;color:#fff;text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px;' +
        'padding:18px 20px 26px;text-shadow:0 2px 10px rgba(0,0,0,0.45);}' +
        '#tg-kernel-aviso .tg-k-fondos{position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none;' +
        '-webkit-mask-image:linear-gradient(to bottom,#000 0%,#000 52%,rgba(0,0,0,0.55) 80%,transparent 100%);mask-image:linear-gradient(to bottom,#000 0%,#000 52%,rgba(0,0,0,0.55) 80%,transparent 100%);}' +
        '#tg-kernel-aviso .tg-k-fondo{position:absolute;inset:-24px;background:linear-gradient(135deg,#1f2937,#0b1220);background-size:cover;background-position:center;filter:blur(7px) brightness(0.62) saturate(1.2);}' +
        '#tg-kernel-aviso .tg-k-fondo-b{filter:blur(20px) brightness(1) saturate(1.2);-webkit-mask-image:linear-gradient(to bottom,transparent 15%,#000 85%);mask-image:linear-gradient(to bottom,transparent 15%,#000 85%);}' +
        '#tg-kernel-aviso .tg-k-titulo{margin-top:6px;font-size:15px;font-weight:600;letter-spacing:0.01em;padding:0 44px;}' +
        '#tg-kernel-aviso .tg-k-marca{display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:4px;}' +
        '#tg-kernel-aviso .tg-k-logo{display:block;width:72px;height:72px;object-fit:contain;}' +
        '#tg-kernel-aviso .tg-k-nombre{font-size:clamp(26px,8vw,32px);font-weight:500;line-height:1.1;letter-spacing:-0.01em;}' +
        '#tg-kernel-aviso .tg-k-sub{font-size:14px;opacity:0.92;}' +
        '#tg-kernel-aviso .tg-k-cuerpo{flex:1 1 auto;min-height:0;overflow-y:auto;display:flex;flex-direction:column;align-items:center;gap:12px;padding:4px 18px 20px;}' +
        '#tg-kernel-aviso .tg-k-eti{font-size:13px;font-weight:600;color:var(--k-texto);}' +
        '#tg-kernel-aviso .tg-k-notas{width:100%;padding:12px 14px;border-radius:16px;background:var(--k-card);border:1px solid var(--k-borde);color:var(--k-texto);' +
        'font-size:13.5px;line-height:1.45;text-align:left;overflow-wrap:anywhere;}' +
        '#tg-kernel-aviso .tg-k-btn{display:inline-flex;align-items:center;justify-content:center;min-width:220px;height:46px;padding:0 26px;margin-top:4px;border:0;border-radius:9999px;' +
        'cursor:pointer;font:inherit;font-size:15px;font-weight:500;text-decoration:none;background:' + acento + ';color:' + acentoTexto + ';-webkit-tap-highlight-color:transparent;}' +
        '#tg-kernel-aviso .tg-k-btn:active{transform:scale(0.97);}' +
        '#tg-kernel-aviso .tg-k-pie{font-size:11.5px;color:var(--k-suave);text-align:center;line-height:1.35;}';

      const aviso = document.createElement('div');
      aviso.id = 'tg-kernel-aviso';
      if (claro) aviso.className = 'tg-k-claro';
      aviso.style.setProperty('--k-panel', claro ? 'rgba(244,246,251,0.72)' : 'rgba(18,18,20,0.62)');
      aviso.style.setProperty('--k-card', claro ? 'rgba(255,255,255,0.65)' : 'rgba(0,0,0,0.55)');
      aviso.style.setProperty('--k-borde', claro ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.14)');
      aviso.style.setProperty('--k-texto', claro ? '#1f1f1f' : '#ffffff');
      aviso.style.setProperty('--k-suave', claro ? 'rgba(31,31,31,0.6)' : 'rgba(255,255,255,0.7)');
      if (imagen) aviso.style.backgroundImage = imagen;

      const NS = 'http://www.w3.org/2000/svg';
      const el = function (tag, clase, texto) {
        const e = document.createElement(tag);
        if (clase) e.className = clase;
        if (texto) e.textContent = texto;
        return e;
      };
      // estrella de Gemini (la misma que usa el panel cuando no llega el icono)
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'tg-k-logo'); svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true');
      const defs = document.createElementNS(NS, 'defs');
      const grad = document.createElementNS(NS, 'linearGradient');
      grad.setAttribute('id', 'tg-k-grad'); grad.setAttribute('x1', '0'); grad.setAttribute('y1', '1'); grad.setAttribute('x2', '1'); grad.setAttribute('y2', '0');
      [['0%', '#4285f4'], ['50%', '#9b72cb'], ['100%', '#d96570']].forEach(function (p) {
        const s = document.createElementNS(NS, 'stop');
        s.setAttribute('offset', p[0]); s.setAttribute('stop-color', p[1]); grad.appendChild(s);
      });
      defs.appendChild(grad);
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('fill', 'url(#tg-k-grad)');
      path.setAttribute('d', 'M12 1.5c.6 5.6 4.9 9.9 10.5 10.5-5.6.6-9.9 4.9-10.5 10.5C11.4 17 7.1 12.7 1.5 12 7.1 11.4 11.4 7.1 12 1.5z');
      svg.appendChild(defs); svg.appendChild(path);

      const fondos = el('div', 'tg-k-fondos');
      fondos.setAttribute('aria-hidden', 'true');
      const f1 = el('div', 'tg-k-fondo'), f2 = el('div', 'tg-k-fondo tg-k-fondo-b');
      if (imagen) { f1.style.backgroundImage = imagen; f2.style.backgroundImage = imagen; }
      fondos.appendChild(f1); fondos.appendChild(f2);

      const marca = el('div', 'tg-k-marca');
      const urlLogo = urlLogoGemini(); // app vieja sin TG_LOGO_GEMINI: queda la estrella dibujada
      let logoEl = svg;
      if (urlLogo) { logoEl = document.createElement('img'); logoEl.className = 'tg-k-logo'; logoEl.alt = ''; logoEl.src = urlLogo; }
      marca.appendChild(logoEl);
      marca.appendChild(el('span', 'tg-k-nombre', 'Gemini Vibes nueva versión'));
      const cab = el('div', 'tg-k-cab');
      cab.appendChild(fondos);
      cab.appendChild(el('div', 'tg-k-titulo', 'Actualización de la app'));
      cab.appendChild(marca);
      cab.appendChild(el('div', 'tg-k-sub', 'Requiere instalar la nueva versión de la app'));

      const btn = el('a', 'tg-k-btn', 'Ir a GitHub');
      btn.href = TG_URL_GITHUB_APP; btn.target = '_blank'; btn.rel = 'noopener';
      btn.addEventListener('click', function (e) { e.preventDefault(); abrirGithubApp(); });
      const cuerpo = el('div', 'tg-k-cuerpo');
      cuerpo.appendChild(el('div', 'tg-k-eti', 'Notas de versión:'));
      cuerpo.appendChild(el('div', 'tg-k-notas', 'Esta actualización cambia partes internas de la app, por eso no se puede instalar desde aquí. Para seguir actualizando, busca la nueva versión de la app en GitHub, descárgala e instálala.'));
      cuerpo.appendChild(btn);
      cuerpo.appendChild(el('div', 'tg-k-pie', 'Instala la nueva versión de la app para seguir usando Gemini Vibes.'));

      const panel = el('div', 'tg-k-panel');
      panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', 'Actualización de la app');
      panel.appendChild(cab); panel.appendChild(cuerpo);
      aviso.appendChild(est); aviso.appendChild(el('div', 'tg-k-velo')); aviso.appendChild(panel);
      document.documentElement.appendChild(aviso);

      // fondo en VIDEO (si es lo que tiene guardado): se lee de IndexedDB y va detrás de todo
      try {
        if (pf.geminiFondoTipo === 'video') {
          const r = indexedDB.open('tg-fondos-extension', 1);
          r.onsuccess = function () {
            try {
              const bd = r.result;
              if (!bd.objectStoreNames.contains('videos')) { bd.close(); return; }
              const g = bd.transaction('videos', 'readonly').objectStore('videos').get('gemini');
              g.onsuccess = function () {
                const blob = g.result;
                bd.close();
                if (!blob || !aviso.isConnected) return;
                const v = document.createElement('video');
                v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
                v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1;pointer-events:none;';
                v.src = URL.createObjectURL(blob);
                aviso.style.isolation = 'isolate';
                aviso.insertBefore(v, aviso.firstChild);
                const pr = v.play(); if (pr && pr.catch) pr.catch(function () { });
              };
              g.onerror = function () { bd.close(); };
            } catch (e) { /* sin video: queda el fondo normal */ }
          };
        }
      } catch (e) { /* sin fondo personalizado: queda el fondo normal */ }
    };
    if (document.body) montar(); else document.addEventListener('DOMContentLoaded', montar, { once: true });
  }
  if (KERNEL_INCOMPATIBLE) {
    // todo lo demás queda desactivado: no se crea ninguna hoja de estilo, observer, bloqueo ni menú
    console.warn('[tg] kernel incompatible: script=' + TG_KERNEL + ' app=' + KERNEL_DART);
    pantallaKernelIncompatible();
  }
  // ¿el script nuevo encontrado en GitHub necesita otra app? (remotaKernel lo calcula Dart leyendo TG_KERNEL del script descargado)
  function kernelRemotoDistinto(d) {
    return !!d && !!d.hayNueva && (d.remotaKernel === undefined || d.remotaKernel === null || Number(d.remotaKernel) !== TG_KERNEL);
  }
  // PANTALLA DE BLOQUEO (se muestra al cargar la página; ESPACIO la sube y el body entra con zoom;
  // ALT + L la vuelve a bajar para bloquear de nuevo)
  // Se activa/desactiva con el interruptor del panel Personalizar. Se guarda en chrome.storage (geminiBloqueoActivo) y se
  // copia en localStorage para poder leerlo al instante al cargar la página (chrome.storage es asíncrono y habría parpadeo).
  const BLOQUEO_CLAVE_LS = 'tg-bloqueo-activo';
  const BIENVENIDA_CLAVE_LS = 'tg-bienvenida-activa';
  // el interruptor del bloqueo se lee de forma síncrona al cargar: el valor inyectado se copia antes a localStorage
  (function () {
    const vb = PREFS_INICIALES.geminiBienvenidaActiva;
    if (vb === true || vb === false || vb === 'true' || vb === 'false') {
      try { localStorage.setItem(BIENVENIDA_CLAVE_LS, (vb === true || vb === 'true') ? '1' : '0'); } catch (e) { /* sin localStorage */ }
    }
    const v = PREFS_INICIALES.geminiBloqueoActivo;
    if (v === true || v === false || v === 'true' || v === 'false') {
      try { localStorage.setItem(BLOQUEO_CLAVE_LS, (v === true || v === 'true') ? '1' : '0'); } catch (e) { /* sin localStorage */ }
    }
  })();
  aplicarNivelBlur();
  const puenteFlutter = (function () {
    const pendientes = new Map();
    let temporizador = null;
    let intentos = 0;
    const listo = () => !!(window.flutter_inappwebview && typeof window.flutter_inappwebview.callHandler === 'function');
    // ¿estamos (o estaremos) dentro de un WebView de Flutter? (Android WebView lleva "; wv)" en el user agent)
    const esperable = () => listo() || /;\s*wv\)/.test(navigator.userAgent || '');
    function vaciar() {
      temporizador = null;
      if (!pendientes.size) return;
      if (!listo()) {
        if (esperable() && ++intentos <= 60) temporizador = setTimeout(vaciar, 500); // el puente aún no existe: se reintenta
        else pendientes.clear();                                                      // sin Flutter (extensión de Chrome): se descarta
        return;
      }
      intentos = 0;
      const lote = Array.from(pendientes);
      pendientes.clear();
      lote.forEach(function (par) {
        try {
          const r = window.flutter_inappwebview.callHandler('guardarPreferencia', par[0], par[1]);
          if (r && typeof r.catch === 'function') r.catch((e) => console.warn('[tg] guardarPreferencia falló:', par[0], e));
        } catch (e) { console.warn('[tg] guardarPreferencia falló:', par[0], e); }
      });
    }
    function programar(ms) {
      if (temporizador) return;
      temporizador = setTimeout(vaciar, ms);
    }
    window.addEventListener('flutterInAppWebViewPlatformReady', () => { if (pendientes.size) { intentos = 0; if (temporizador) clearTimeout(temporizador); temporizador = null; programar(0); } });
    return {
      enviar(clave, valor) {
        if (!esperable()) return;
        pendientes.set(clave, valor === undefined ? null : valor);
        intentos = 0;
        programar(250);
      }
    };
  })();
  const hayChromeStorage = () => typeof chrome !== 'undefined' && !!chrome.storage && !!chrome.storage.local;
  const errorAlmacen = () => (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.lastError) ? chrome.runtime.lastError : null;
  function prefsGuardar(obj, alTerminar) {
    Object.keys(obj).forEach((k) => puenteFlutter.enviar(k, obj[k]));
    if (hayChromeStorage()) chrome.storage.local.set(obj, alTerminar);
    else if (alTerminar) setTimeout(alTerminar, 0);
  }
  function prefsBorrar(claves) {
    [].concat(claves).forEach((k) => puenteFlutter.enviar(k, null));
    if (hayChromeStorage()) chrome.storage.local.remove(claves);
  }
  // lee las claves pedidas: lo inyectado por Dart manda sobre lo guardado en chrome.storage
  function prefsLeer(claves, alTerminar) {
    const inyectado = {};
    claves.forEach((k) => { if (PREFS_INICIALES[k] !== undefined && PREFS_INICIALES[k] !== null) inyectado[k] = PREFS_INICIALES[k]; });
    if (!hayChromeStorage()) { alTerminar(inyectado); return; }
    chrome.storage.local.get(claves, function (r) {
      if (errorAlmacen()) { console.error('No se pudo cargar la configuración guardada:', errorAlmacen().message); alTerminar(inyectado); return; }
      alTerminar(Object.assign({}, r, inyectado));
    });
  }
  const almacenPrefs = { set: prefsGuardar, remove: prefsBorrar };
  // fondo por defecto del bloqueo: archivo de la extensión, o el que inyecte Dart
  function urlFondoBloqueoDefecto() {
    try { if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) return chrome.runtime.getURL(BLOQUEO_FONDO_ARCHIVO); } catch (e) { /* no es una extensión */ }
    return typeof PREFS_INICIALES.geminiFondoBloqueoDefecto === 'string' ? PREFS_INICIALES.geminiFondoBloqueoDefecto : '';
  }
  function bloqueoActivoGuardado() { try { return localStorage.getItem(BLOQUEO_CLAVE_LS) === '1'; } catch (e) { return false; } }
  function guardarBloqueoActivo(v) {
    try { localStorage.setItem(BLOQUEO_CLAVE_LS, v ? '1' : '0'); } catch (e) { /* sin localStorage */ }
    prefsGuardar({ geminiBloqueoActivo: !!v });
  }
  const MOSTRAR_PANTALLA_BLOQUEO = bloqueoActivoGuardado() && vibesOn; // el cambio se nota la próxima vez que entres a la página
  // interruptor "Mostrar bienvenida" (INDEPENDIENTE del bloqueo): la bienvenida de INICIO sale al entrar a la página aunque el bloqueo esté apagado
  function bienvenidaActivaGuardada() { try { return localStorage.getItem(BIENVENIDA_CLAVE_LS) !== '0'; } catch (e) { return true; } }
  function guardarBienvenidaActiva(v) {
    try { localStorage.setItem(BIENVENIDA_CLAVE_LS, v ? '1' : '0'); } catch (e) { /* sin localStorage */ }
    prefsGuardar({ geminiBienvenidaActiva: !!v });
  }
  // REFRESCO: al refrescar la página NO sale la bienvenida de INICIO; la de ACTUALIZACIÓN sí (si hay un fix nuevo por ver, BIENVENIDA_PENDIENTE no depende de esto).
  // Se detecta con el tipo de navegación ("reload") y con una marca de sessionStorage (esta pestaña / WebView ya había cargado la página en esta sesión).
  // Una pestaña nueva o abrir la app de nuevo (sesión nueva) sigue mostrando la bienvenida de inicio.
  const SESION_LS = 'tg-sesion-iniciada';
  const ES_RECARGA = (function () {
    let r = false;
    try { const n = performance.getEntriesByType('navigation')[0]; if (n && n.type === 'reload') r = true; } catch (e) { /* sin navigation timing */ }
    try { if (sessionStorage.getItem(SESION_LS) === '1') r = true; sessionStorage.setItem(SESION_LS, '1'); } catch (e) { /* sin sessionStorage */ }
    return r;
  })();
  const MOSTRAR_BIENVENIDA = bienvenidaActivaGuardada() && vibesOn && !ES_RECARGA;

  // ============================================================================================
  // FIX VISTO (pantalla de bienvenida tras actualizar)
  // - "fix visto" = el último TG_FIX con el que se abrió Gemini Vibes (el de ANTES de actualizar). Se guarda en localStorage y en
  //   las preferencias (clave geminiFixVisto; content.dart debe tenerla en clavesValidas).
  // - Si es distinto al TG_FIX de este script (o no existe: primera instalación) se muestra la pantalla de bienvenida, al estilo de
  //   la de bloqueo. Al deslizarla hacia arriba (o Espacio) entra Gemini con la misma transición de desbloqueo y ENTONCES se actualiza
  //   la variable. Si la cierras sin deslizar, la bienvenida vuelve a salir la próxima vez.
  // - Si la pantalla de bloqueo está activada, la bienvenida lleva al PIN como siempre (no se salta la seguridad).
  // ============================================================================================
  const FIX_VISTO_LS = 'tg-fix-visto';
  function fixVistoGuardado() {
    try {
      const g = localStorage.getItem(FIX_VISTO_LS);
      if (g !== null && g !== '') return Number(g);
    } catch (e) { /* sin localStorage */ }
    const p = PREFS_INICIALES.geminiFixVisto;
    return (p === undefined || p === null || p === '') ? null : Number(p);
  }
  function guardarFixVisto(k) {
    try { localStorage.setItem(FIX_VISTO_LS, String(k)); } catch (e) { /* sin localStorage */ }
    prefsGuardar({ geminiFixVisto: k });
  }
  // DOS BIENVENIDAS (la misma pantalla, distinto subtítulo y recorrido):
  //  · ACTUALIZACIÓN (BIENVENIDA_PENDIENTE): el fix guardado NO coincide con TG_FIX (o no existe: primera instalación). Sale UNA vez por cada
  //    fix nuevo, OBLIGATORIAMENTE (aunque la pantalla de bienvenida esté desactivada en Personalizar). Subtítulos "¡Su extensión se ha actualizado!"
  //    ↔ "Versión X"; al deslizar: PIN (si la pantalla está activada) → novedades de la actualización → Gemini. Al entrar a Gemini se guarda el fix visto.
  //  · INICIO (sin actualización): solo si el interruptor "Mostrar bienvenida" de Personalizar está activado (independiente del bloqueo). Subtítulos
  //    "¡Más hermoso que nunca!" ↔ "¡Bienvenido de vuelta!"; al deslizar: PIN (solo si el interruptor "Pantalla de bloqueo" está activado) → directo a Gemini, SIN novedades.
  const BIENVENIDA_PENDIENTE = vibesOn && fixVistoGuardado() !== TG_FIX;
  // PRIMERA VEZ (instalación nueva): antes de las novedades salen la guía "Antes de comenzar..." y la pregunta de la pantalla de bloqueo
  const ONBOARDING_LS = 'tg-onboarding-visto';
  function onboardingVisto() {
    try { if (localStorage.getItem(ONBOARDING_LS) === '1') return true; } catch (e) { /* sin localStorage */ }
    const v = PREFS_INICIALES.geminiOnboardingVisto;
    return v === true || v === 'true';
  }
  function guardarOnboardingVisto() {
    try { localStorage.setItem(ONBOARDING_LS, '1'); } catch (e) { /* sin localStorage */ }
    prefsGuardar({ geminiOnboardingVisto: true });
  }
  const PRIMERA_VEZ = BIENVENIDA_PENDIENTE && !onboardingVisto(); // la guía sale UNA vez si nunca se completó (antes exigía también fixVisto === null: en la extensión de Chrome el localStorage de Gemini ya traía un fix visto de versiones anteriores y la guía nunca aparecía)
  const BLOQUEO_OPACIDAD_INICIAL = 0;   // opacidad del body al empezar la transición (termina en 1)
  const BLOQUEO_ESCALA_INICIAL = 1.3;   // escala del body al empezar la transición (termina en 1)
  const BLOQUEO_DURACION_MS = 300;     // duración de la subida de la pantalla y de la entrada del body
  const BLOQUEO_DURACION_BODY_MS = BLOQUEO_DURACION_MS * 2.5; // duración de la animación del body (zoom) al BLOQUEAR
  const BLOQUEO_ENTRADA_MS = 750;      // duración de la transición de ESCALA al desbloquear con fondo de VIDEO (zoom del body + ajuste del fondo de la bienvenida); con fotos sigue BLOQUEO_DURACION_BODY_MS
  const BLOQUEO_ENTRADA_CURVA = 'cubic-bezier(0.3, 0, 0.15, 1)'; // arranque suave y asentamiento largo (antes: una curva que gastaba casi todo el movimiento al principio)
  const BLOQUEO_FONDO_ARCHIVO = "img/8e2b943a517014c877bc7f688c5bdad9.jpg"; // fondo detrás del body (archivo dentro de la extensión)
  // AUDIO DE FONDO DE LA BIENVENIDA: suena en bucle mientras está la pantalla de bienvenida y se apaga (fade) al entrar.
  // Archivo en la RAÍZ de la extensión (junto a manifest.json); debe estar en web_accessible_resources. En la app Flutter se puede
  // inyectar una URL/data URL con geminiAudioBienvenida (window.TG_PREFS_INICIALES).
  const BIENVENIDA_AUDIO_ARCHIVO = "Yume 2kki OST Lotus Waters.mp3";
  const BIENVENIDA_AUDIO_VOLUMEN = 1; // 0 a 1
  const BIENVENIDA_AUDIO_FADE_MS = 3000;
  const BIENVENIDA_SUB_CAMBIO_MS = 4000; // cada cuánto alterna el subtítulo de la bienvenida
  const BIENVENIDA_MARCA_RETRASO_MS = 800; // la animación del logo empieza este tiempo DESPUÉS de que arranca la canción
  const BIENVENIDA_BLUR_MS = Math.round(BIENVENIDA_MARCA_RETRASO_MS * 0.6); // el desenfoque 28→5px dura menos que el retraso: termina ANTES de que empiece el logo

  // ---- PC (extensión de Chrome): CORTINA NEGRA desde el primer instante ----
  // En la app móvil la tapa la pantalla de carga negra de Flutter; en la extensión no había nada y se veían cortes (la página oscura de Gemini,
  // el fondo apareciendo...). La cortina cubre TODA la pantalla desde que arranca el script. Cuando la página termina de cargar se funde a
  // transparente en BIENVENIDA_NEGRO_FUNDIDO_MS; en ese mismo instante empieza a sonar la canción y el logo arranca 1 s después de que empieza el fundido.
  // Solo existe si va a salir la bienvenida y no es la app móvil.
  const BIENVENIDA_NEGRO_FUNDIDO_MS = 1000;
  const NEGRO_BV = (function () {
    if (ES_APP_FLUTTER || !(BIENVENIDA_PENDIENTE || MOSTRAR_BIENVENIDA)) return null;
    const el = document.createElement('div');
    el.id = 'tg-bv-negro';
    el.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#000;pointer-events:none;';
    (document.documentElement || document).appendChild(el);
    let t0 = 0, fundiendo = false;
    const api = {
      inicio() { return t0; }, // instante (performance.now) en que empezó el fundido; 0 si aún no
      alFrente() { try { const r = document.documentElement; if (el.isConnected && r.lastElementChild !== el) r.appendChild(el); } catch (e) { /* nada */ } }, // la pantalla de la bienvenida se añade después: la cortina vuelve a quedar encima
      fundir() {
        if (fundiendo) return;
        fundiendo = true; t0 = performance.now();
        const quitar = () => el.remove();
        if (!el.animate || sinMovimiento()) { quitar(); return; }
        const an = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: BIENVENIDA_NEGRO_FUNDIDO_MS, easing: 'linear', fill: 'forwards' });
        an.onfinish = quitar; an.oncancel = quitar;
      }
    };
    setTimeout(() => api.fundir(), 20000); // seguro: pase lo que pase, la cortina no se queda para siempre
    return api;
  })();
  function urlAudioBienvenida() {
    try { if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) return chrome.runtime.getURL(encodeURI(BIENVENIDA_AUDIO_ARCHIVO)); } catch (e) { /* no es una extensión */ }
    return typeof PREFS_INICIALES.geminiAudioBienvenida === 'string' ? PREFS_INICIALES.geminiAudioBienvenida : '';
  }
  // ============================================================================================
  // MÚSICA DE BIENVENIDA PERSONALIZADA (Personalizar > bienvenida, panel de Actualizaciones)
  // - El archivo se guarda como data URL en geminiAudioBienvenida (+ el nombre en geminiAudioBienvenidaNombre).
  // - App Flutter: Dart lo decodifica y lo reproduce (handler 'audioBienvenida', acción 'recargar' = usar la canción nueva).
  // - Extensión: audioBienvenida() lo lee de chrome.storage. "Quitar" vuelve a la canción original.
  // ============================================================================================
  function recargarAudioFlutter() {
    try {
      const fl = window.flutter_inappwebview;
      if (ES_APP_FLUTTER && fl && fl.callHandler) { const r = fl.callHandler('audioBienvenida', 'recargar'); if (r && r.catch) r.catch(() => { }); }
    } catch (e) { /* sin puente */ }
  }
  function elegirMusicaBienvenida(alTerminar) {
    const inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'audio/*,.mp3,.m4a,.aac,.ogg,.wav,.flac'; inp.setAttribute('data-tg', ''); inp.style.display = 'none';
    document.documentElement.appendChild(inp);
    inp.addEventListener('change', () => {
      const f = inp.files && inp.files[0];
      inp.remove();
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        if (typeof r.result !== 'string') return;
        musicaCache = r.result;
        borrarOriginalMusica();   // canción nueva = original nuevo (se guarda aparte al editarla)
        try { PREFS_INICIALES.geminiAudioBienvenidaNombre = f.name; } catch (e) { /* solo lectura */ }
        prefsGuardar({ geminiAudioBienvenida: r.result, geminiAudioBienvenidaNombre: f.name });
        recargarAudioFlutter();
        if (alTerminar) alTerminar(f.name);
      };
      r.onerror = () => console.error('No se pudo leer la canción:', r.error);
      r.readAsDataURL(f);
    });
    inp.click();
  }
  function quitarMusicaBienvenida() {
    musicaCache = null;
    borrarOriginalMusica();
    try { delete PREFS_INICIALES.geminiAudioBienvenidaNombre; } catch (e) { /* solo lectura */ }
    prefsBorrar(['geminiAudioBienvenida', 'geminiAudioBienvenidaNombre']);
    recargarAudioFlutter();
  }
  let bloqueoFondoPersonalizado = '';   // imagen (data URL) o video (blob URL) del fondo del bloqueo
  let fondoBienvenidaActivo = false; // copia del fondo custom de Gemini (la rellena aplicarFondo; fondoGeminiActual se declara más abajo)
  let bloqueoFondoTipo = 'imagen';      // 'imagen' | 'video' (los videos se guardan en IndexedDB, ver bdGuardar)
  let bloqueoPinHash = PREFS_INICIALES.geminiPinBloqueo || null; // hash SHA-256 del PIN de 4 dígitos (se guarda en chrome.storage; null = aún no hay PIN)
  const BLOQUEO_PIN_LARGO = 4;          // dígitos del PIN

  // ============================================================================================
  // CONSTRUCTORES DE DOM (sin innerHTML)
  // El WebView de Android (Trusted Types) bloquea innerHTML, insertAdjacentHTML y DOMParser, así que todo el HTML propio
  // se arma con createElement / createElementNS / appendChild / createTextNode.
  //   h('div', { class: 'x', id: 'y', hidden: true }, 'texto', otroNodo, [lista de nodos])   -> elemento HTML
  //   hs('svg', { viewBox: '0 0 24 24' }, hs('path', { d: '...' }))                          -> elemento SVG
  // Los atributos con valor null/undefined/false se omiten; true pone el atributo vacío (hidden, disabled...).
  // Los hijos de tipo texto se insertan como nodos de texto (nunca se interpretan como HTML).
  // ============================================================================================
  const NS_SVG = 'http://www.w3.org/2000/svg';
  function poblarEl(e, attrs, hijos) {
    if (attrs) {
      Object.keys(attrs).forEach((k) => {
        const v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        e.setAttribute(k, v === true ? '' : String(v));
      });
    }
    hijos.forEach(function agregar(c) {
      if (c === null || c === undefined || c === false) return;
      if (Array.isArray(c)) { c.forEach(agregar); return; }
      e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
    });
    return e;
  }
  function h(tag, attrs, ...hijos) { return poblarEl(document.createElement(tag), attrs, hijos); }
  function hs(tag, attrs, ...hijos) { return poblarEl(document.createElementNS(NS_SVG, tag), attrs, hijos); }

  // ============================================================================================
  // FONDOS CON VIDEO (Gemini y bloqueo)
  // - Los videos pesan demasiado para chrome.storage (≈10 MB): se guardan como Blob en IndexedDB (claves 'gemini' y 'bloqueo').
  //   En chrome.storage solo queda la marca del tipo (geminiFondoTipo / geminiFondoBloqueoTipo = 'video').
  // - Se muestran con un <video> mudo, en bucle y sin controles (object-fit: cover), no con background-image.
  // - IndexedDB pertenece al sitio (gemini.google.com): si borras "datos del sitio", el video se pierde y vuelve el fondo normal.
  // ============================================================================================
  const BD_NOMBRE = 'tg-fondos-extension';
  const BD_ALMACEN = 'videos';
  const VIDEO_MAX_MB = 500;
  function abrirBD() {
    return new Promise((ok, fallo) => {
      const r = indexedDB.open(BD_NOMBRE, 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(BD_ALMACEN)) r.result.createObjectStore(BD_ALMACEN); };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => fallo(r.error);
    });
  }
  async function bdOperacion(modo, fn) {
    const bd = await abrirBD();
    try {
      return await new Promise((ok, fallo) => {
        const tx = bd.transaction(BD_ALMACEN, modo);
        const req = fn(tx.objectStore(BD_ALMACEN));
        tx.oncomplete = () => ok(req ? req.result : undefined);
        tx.onerror = () => fallo(tx.error);
        tx.onabort = () => fallo(tx.error || new Error('transacción cancelada'));
      });
    } finally { bd.close(); }
  }
  const bdGuardar = (clave, blob) => bdOperacion('readwrite', (a) => a.put(blob, clave));
  const bdLeer = (clave) => bdOperacion('readonly', (a) => a.get(clave));
  const bdBorrar = (clave) => bdOperacion('readwrite', (a) => a.delete(clave));

  const urlsVideo = {}; // clave -> blob URL vigente
  const sellosVideo = {}; // clave -> "tamaño|tipo" del blob de esa url (para reconocer el mismo archivo leído otra vez de IndexedDB)
  // Cada lectura de IndexedDB devuelve un Blob NUEVO; si aplicarPreferencias se ejecuta más de una vez, una url nueva hacía que ponerMedio
  // destruyera y recreara el <video> (reinicio del video + decodificador nuevo + url vieja viva 2 s): tirones y presión de memoria en móvil.
  // Mismo archivo (mismo tamaño y tipo) = se reutiliza la url y el video no se toca. "forzar" = el usuario eligió un archivo nuevo.
  function nuevaUrlVideo(clave, blob, forzar) {
    const sello = blob.size + '|' + (blob.type || '');
    if (!forzar && urlsVideo[clave] && sellosVideo[clave] === sello) return urlsVideo[clave];
    const vieja = urlsVideo[clave];
    const nueva = URL.createObjectURL(blob);
    urlsVideo[clave] = nueva;
    sellosVideo[clave] = sello;
    if (vieja) setTimeout(() => URL.revokeObjectURL(vieja), 2000);
    return nueva;
  }
  function liberarUrlVideo(clave) {
    const vieja = urlsVideo[clave];
    delete urlsVideo[clave]; delete sellosVideo[clave];
    if (vieja) setTimeout(() => URL.revokeObjectURL(vieja), 2000);
  }

  (function () {
    const est = document.createElement('style');
    est.id = 'tg-medio-style';
    est.textContent = `
      video.tg-medio-video {
        position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover;
        pointer-events: none; z-index: -1; background: transparent;
      }
      /* el video del fondo de Gemini va detrás de todo (z -2); el fondo del bloqueo (z -1) queda por encima */
      #tg-fondo-video { position: fixed; inset: 0; z-index: -2; pointer-events: none; background: #000; overflow: hidden; }
      .tg-p-fondo, .tg-p-vista { isolation: isolate; }
    `;
    (document.head || document.documentElement).appendChild(est);
  })();
  // pausa los videos de fondo cuando la pestaña no se ve (ahorra batería/CPU)
  // y mientras la pantalla está bloqueada (solo siguen los videos del propio bloqueo / PIN, que es lo único que se ve)
  // con el PIN abierto, el bloqueo ya está fuera de la pantalla (subió): sus videos se pausan, solo sigue el del propio PIN
  const esVideoDelBloqueo = (v) => !!(v.closest && v.closest(document.getElementById('tg-pin') ? '#tg-pin' : '#tg-bloqueo, #tg-bloqueo-fondo, #tg-pin'));
  function sincronizarVideos() {
    document.querySelectorAll('video.tg-medio-video').forEach((v) => {
      if (document.hidden || (pantallaBloqueada && !esVideoDelBloqueo(v))) v.pause();
      else if (v._tgQuiere) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => { }); }
    });
  }
  document.addEventListener('visibilitychange', sincronizarVideos);
  document.addEventListener('tg-bloqueo-cambio', sincronizarVideos);

  // pone en un contenedor una imagen (background-image) o un video (<video> de relleno); sin url lo deja como estaba por CSS
  function ponerMedio(el, url, tipo) {
    if (!el) return;
    const marca = (tipo === 'video' ? 'video' : 'imagen') + '|' + (url || '');
    if (el._tgMedio === marca) return; // ya está puesto: no se reinicia el video
    el._tgMedio = marca;
    [...el.children].forEach((h) => {
      if (h.tagName === 'VIDEO' && h.classList.contains('tg-medio-video')) { h.pause(); h.removeAttribute('src'); h.load(); h.remove(); }
    });
    if (tipo === 'video' && url) {
      el.style.backgroundImage = 'none';
      const v = document.createElement('video');
      v.className = 'tg-medio-video';
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
      v.disablePictureInPicture = true; v.disableRemotePlayback = true;
      v.setAttribute('aria-hidden', 'true');
      // OPTIMIZACIÓN: un video que no es del bloqueo (el fondo de Gemini) y nace con la pantalla bloqueada (bienvenida) ni siquiera arranca: se queda
      // cargado en su primer fotograma y sincronizarVideos lo reproduce al desbloquear (justo antes de la transición de escala del fondo).
      const quiere = !sinMovimiento(); // con "reducir movimiento" solo se ve el primer fotograma
      const sePausa = document.hidden || (pantallaBloqueada && !(el.closest && el.closest('#tg-bloqueo, #tg-bloqueo-fondo, #tg-pin')));
      v.autoplay = quiere && !sePausa;
      v._tgQuiere = quiere;          // "debería reproducirse" (sincronizarVideos lo pausa/reanuda según foco y bloqueo)
      v.addEventListener('error', () => avisarTg('No se pudo reproducir el video de fondo (formato no compatible o bloqueado por la página).'));
      v.src = url;
      el.insertBefore(v, el.firstChild);
      if (v.autoplay) { const pr = v.play(); if (pr && pr.catch) pr.catch(() => { }); }
      queueMicrotask(sincronizarVideos); // si nace con la pantalla bloqueada (o la pestaña oculta) y no es del bloqueo, queda en pausa
    } else {
      el.style.backgroundImage = url ? 'url("' + url + '")' : '';
    }
  }

  // fondo de la BIENVENIDA = fondo custom de Gemini ({url, tipo}); null si no hay ninguno
  function medioFondoBienvenida() {
    if (bvFondoGemini.url) return bvFondoGemini;
    const pf = PREFS_INICIALES; // antes de que lleguen las preferencias: usa la imagen inyectada para no ver un parpadeo
    if (typeof pf.geminiFondo === 'string' && pf.geminiFondo && pf.geminiFondoTipo !== 'video') return { url: pf.geminiFondo, tipo: 'imagen' };
    return null;
  }
  // fondo del bloqueo (imagen o video propio; si no hay, la imagen por defecto de la extensión)
  function aplicarFondoBloqueo(f) {
    if (!f) return;
    if (!fondoBienvenidaActivo) f.classList.remove('tg-bv-enfocar'); // la clase que dispara el desenfoque la pone enfocarFondoBv() en bloquear
    if (fondoBienvenidaActivo) {
      if (nivelBlur !== 'alta') { // media y baja: SIN animación; el fondo nace directo en su desenfoque final (5px)
        f.style.removeProperty('filter');
        f.style.setProperty('transition', 'none'); // que no se anime ni siquiera por transición
        f.classList.add('tg-bv-enfocar');
        requestAnimationFrame(() => requestAnimationFrame(() => f.style.removeProperty('transition')));
      } else if (!f.classList.contains('tg-bv-enfocar')) f.style.setProperty('filter', 'blur(56px)'); // alta: punto de partida garantizado (el mismo 56px de la animación)
    } else f.style.removeProperty('filter');
    f.classList.toggle('tg-bv-fondo', fondoBienvenidaActivo); // bienvenida: difuminado siempre (ver CSS), sin importar el nivel de blur
    try {
      if (fondoBienvenidaActivo) {
        const mb = medioFondoBienvenida();
        if (mb) { ponerMedio(f, mb.url, mb.tipo); return; }
        // sin fondo custom de Gemini: cae al fondo del bloqueo de siempre (también difuminado)
      }
      if (bloqueoFondoPersonalizado) ponerMedio(f, bloqueoFondoPersonalizado, bloqueoFondoTipo);
      else { const porDefecto = urlFondoBloqueoDefecto(); if (porDefecto) ponerMedio(f, porDefecto, 'imagen'); }
    } catch (e) { /* sin imagen: queda el color liso */ }
  }

  // fondo de Gemini en video: capa fija detrás de todo + el html marcado para que body/contenedores dejen verla
  function gestionarVideoGemini(url, tipo) {
    const raiz = document.documentElement;
    let cont = document.getElementById('tg-fondo-video');
    if (tipo !== 'video' || !url) {
      raiz.classList.remove('tg-fondo-video');
      if (cont) { ponerMedio(cont, '', 'imagen'); cont.remove(); }
      return;
    }
    if (!cont) { cont = document.createElement('div'); cont.id = 'tg-fondo-video'; raiz.appendChild(cont); }
    ponerMedio(cont, url, 'video');
    raiz.classList.add('tg-fondo-video');
  }

  (function pantallaDeBloqueo() {
    if (!MOSTRAR_PANTALLA_BLOQUEO && !BIENVENIDA_PENDIENTE && !MOSTRAR_BIENVENIDA) return;

    const raiz = document.documentElement;
    let bloqueado = false;
    let animBody = null;
    let temporizadorFondo = null;

    const estilo = document.createElement('style');
    estilo.id = 'tg-bloqueo-style';
    estilo.textContent = `
      html.tg-bloqueado { overflow: hidden !important; }
      /* ahorro: con la página oculta tras el bloqueo no se pinta ni se anima nada del body */
      html.tg-bloqueo-pausa body { visibility: hidden !important; }
      html.tg-bloqueo-pausa body *, html.tg-bloqueo-pausa body *::before, html.tg-bloqueo-pausa body *::after { animation-play-state: paused !important; }
      #tg-bloqueo {
        position: fixed; inset: 0; z-index: 2147483647;
        display: flex; flex-direction: column; align-items: center; justify-content: center;
        gap: 10px; text-align: center; color: #fff; overflow: hidden;
       
        font-family: 'Google Sans', 'Segoe UI', system-ui, -apple-system, sans-serif;
        transition: transform ${BLOQUEO_DURACION_MS}ms cubic-bezier(0.7, 0, 0.2, 1);
        user-select: none; cursor: grab; touch-action: none;
      }
      #tg-bloqueo.tg-subiendo { transform: translateY(-100%); }
      #tg-bloqueo.tg-subiendo .tg-b-pista { animation-play-state: paused; }
      #tg-bloqueo.tg-subiendo, #tg-bloqueo.tg-arrastrando { will-change: transform; }
      #tg-bloqueo.tg-arrastrando { transition: none; cursor: grabbing; }
      #tg-bloqueo-fondo {
        position: fixed; inset: 0; z-index: -1; pointer-events: none;
        background-color: #0b0b0f;
        background-size: cover; background-position: center; background-repeat: no-repeat;
      }
      /* BIENVENIDA: fondo custom de Gemini difuminado SIEMPRE; la animación 56→5px SOLO corre en nivel Alta (en Media y Baja queda directo en 5px, sin animar) */
      @keyframes tgBvDesenfoque { from { filter: blur(56px); } to { filter: blur(5px); } }
      #tg-bloqueo-fondo.tg-bv-fondo {
        inset: -60px;
        filter: blur(56px); /* arranca muy difuminado; sin !important para que la animación pueda actuar */
      }
      /* .tg-bv-enfocar (la pone enfocarFondoBv() cuando el fondo ya está cargado y pintado): estado final 5px + animación tgBvDesenfoque 28→5px */
      #tg-bloqueo-fondo.tg-bv-fondo.tg-bv-enfocar { filter: blur(5px); }
      html:not(.tg-blur-baja):not(.tg-blur-media) #tg-bloqueo-fondo.tg-bv-fondo.tg-bv-enfocar {
        animation: tgBvDesenfoque 2.8s cubic-bezier(0.22, 1, 0.36, 1) backwards;
      }
      @media (prefers-reduced-motion: reduce) { #tg-bloqueo-fondo.tg-bv-fondo.tg-bv-enfocar { animation: none !important; } }
      /* panel de NOVEDADES: el mismo fondo, un poco más oscuro (brillo 0.9) */
      #tg-bloqueo-fondo.tg-bv-fondo { transition: filter 600ms linear; }
      #tg-bloqueo-fondo.tg-bv-fondo.tg-nv-atenuado { filter: blur(56px) !important; }
      #tg-bloqueo > * { position: relative; z-index: 1; }
      #tg-bloqueo .tg-b-hora { font-size: clamp(72px, 15vw, 180px); font-weight: 500; line-height: 1; letter-spacing: -0.03em; transform: translateY(-12vh); }
      #tg-bloqueo .tg-b-fecha { font-size: clamp(16px, 2.2vw, 24px); opacity: 0.85; transform: translateY(-12vh); }
      /* BIENVENIDA (tras actualizar): mismo estilo que la hora y la fecha, pero al centro */
      /* BIENVENIDA: marca animada (logo grande e invisible que se encoge al centro; luego se va a la izquierda y entra el nombre por la derecha) */
      #tg-bloqueo .tg-b-bv-marca { display: flex; align-items: center; justify-content: center; }
      #tg-bloqueo .tg-b-bv-logo { flex: none; display: block; width: clamp(64px, 17vw, 96px); height: clamp(64px, 17vw, 96px); opacity: 0; transform: scale(7); will-change: transform, opacity; object-fit: contain; user-select: none; -webkit-user-drag: none; }
      #tg-bloqueo .tg-b-bv-caja { display: flex; overflow: hidden; width: 0; flex: none; }
      #tg-bloqueo .tg-b-bv-nombre { flex: none; white-space: nowrap; font-size: clamp(34px, 9vw, 64px); font-weight: 500; line-height: 1.15; letter-spacing: -0.02em; padding: 0.06em 0.1em 0.1em 0.3em; opacity: 0; text-shadow: 0 2px 14px rgba(0, 0, 0, 0.4); }
      #tg-bloqueo.tg-bv-pre .tg-b-bv-sub, #tg-bloqueo.tg-bv-pre .tg-b-pista { opacity: 0; }
      #tg-bloqueo .tg-b-bv-titulo { font-size: clamp(34px, 9vw, 72px); font-weight: 500; line-height: 1.1; letter-spacing: -0.02em; padding: 0 24px; text-shadow: 0 2px 14px rgba(0, 0, 0, 0.4); }
      #tg-bloqueo .tg-b-bv-sub { font-size: clamp(16px, 2.2vw, 24px); opacity: 0.85; text-shadow: 0 2px 10px rgba(0, 0, 0, 0.4); }
      /* subtítulo que alterna: "¡Su extensión se ha actualizado!" <-> "Versión X" (se apilan y se cruzan suavemente) */
      #tg-bloqueo .tg-b-bv-sub { display: grid; justify-items: center; text-align: center; padding: 0 24px; }
      #tg-bloqueo .tg-b-bv-sub > span { grid-area: 1 / 1; transition: opacity 800ms ease, transform 800ms cubic-bezier(0.22, 1, 0.36, 1), filter 800ms ease; }
      #tg-bloqueo .tg-b-bv-sub > span.tg-off { opacity: 0; transform: translateY(8px); filter: blur(4px); }
      @media (prefers-reduced-motion: reduce) { #tg-bloqueo .tg-b-bv-sub > span { transition: none; } }      #tg-bloqueo .tg-b-pista {
        position: absolute; bottom: 7vh; left: 50%; transform: translateX(-50%);
        display: flex; flex-direction: column; align-items: center; gap: 12px;
        font-size: 15px; opacity: 0.9; animation: tgBloqueoFlota 2.2s ease-in-out infinite;
        width: max-content; max-width: calc(100vw - 16px); white-space: nowrap; /* una sola línea */
      }
      #tg-bloqueo .tg-b-tecla {
        min-width: 220px; padding: 10px 28px; border-radius: 12px;
        border: 1px solid rgba(255, 255, 255, 0.45); border-bottom-width: 4px;
        background: rgba(255, 255, 255, calc(0.12 + var(--tg-sb-extra-nb, 0))); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
        font-size: 14px; letter-spacing: 0.14em; text-transform: uppercase;
      }
      /* BIENVENIDA: NOVEDADES de la actualización (tarjeta blanca dentro de la propia pantalla; sube desde abajo y hay que volver a deslizar) */
      .tg-pg > .tg-b-nv { position: absolute; top: 0; left: 0; right: 0; bottom: calc(7vh + 56px); padding: 16px; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 1; }
      /* TARJETAS (novedades, "Antes de comenzar...", pregunta del bloqueo): rectángulos ALTOS (ancho hasta 440px, alto ~1.6x el ancho, mínimo 600px si cabe;
         si la pantalla es baja ocupan todo el alto disponible). En pantallas grandes se ESCALAN enteras (texto incluido) con zoom: ver ajustarEscalaTarjetas(). */
      .tg-pg .tg-b-nv-tarjeta { --tg-cuadro: min(440px, calc(100vw - 32px)); --tg-alto: min(calc(100vh - 7vh - 56px - 32px), max(calc(var(--tg-cuadro) * 1.6), 600px)); position: relative; pointer-events: auto; flex: none; box-sizing: border-box; width: var(--tg-cuadro); height: var(--tg-alto); zoom: var(--tg-esc, 1); display: flex; flex-direction: column; background: rgba(255, 255, 255, 0.72); -webkit-backdrop-filter: blur(24px) saturate(1.4); backdrop-filter: blur(24px) saturate(1.4); color: #1f1f1f; text-align: left; cursor: grab;
        border-radius: 28px; box-shadow: 0 24px 80px rgba(0, 0, 0, 0.35); overflow: hidden; transform: translateY(120vh); transition: transform 520ms cubic-bezier(0.32, 0.72, 0, 1); will-change: transform; }
      .tg-pg .tg-b-nv.tg-nv-visible .tg-b-nv-tarjeta { transform: translateY(0); }
      .tg-pg .tg-b-nv-cab { flex: none; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 22px 22px 8px; text-align: center; }
      .tg-pg .tg-b-nv-logo { display: block; width: 44px; height: 44px; object-fit: contain; margin-bottom: 4px; }
      .tg-pg .tg-b-nv-titulo { margin: 0; font-size: 22px; font-weight: 500; letter-spacing: -0.01em; line-height: 1.2; }
      .tg-pg .tg-b-nv-version { font-size: 13px; color: #5f6368; }
      .tg-pg .tg-b-nv-lista { flex: 1 1 auto; min-height: 0; overflow-y: auto; touch-action: pan-y; margin: 0; padding: 10px 24px 22px; list-style: none; user-select: text; cursor: auto; }
      .tg-pg .tg-b-nv-lista li { position: relative; padding: 8px 0 8px 18px; font-size: 14.5px; line-height: 1.45; color: #3c4043; overflow-wrap: anywhere; }
      .tg-pg .tg-b-nv-lista li::before { content: ''; position: absolute; left: 0; top: 15px; width: 7px; height: 7px; border-radius: 50%; background: var(--tg-nv-acento, #1a73e8); }
      @media (prefers-reduced-motion: reduce) { .tg-pg .tg-b-nv-tarjeta { transition: none; } }
      /* PANEL DE NOVEDADES: pantalla propia, deslizante, separada de la bienvenida (mismo fondo, sube desde abajo y se desliza hacia arriba para entrar) */
      .tg-pg {
        position: fixed; inset: 0; z-index: 2147483647;
        display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; color: #fff; overflow: hidden;
        font-family: 'Google Sans', 'Segoe UI', system-ui, -apple-system, sans-serif;
        transition: transform 800ms cubic-bezier(0.32, 0.72, 0, 1); /* frenada larga estilo iOS: entra y sale suave */
        user-select: none; cursor: grab; touch-action: none;
      }
      .tg-pg.tg-subiendo { transform: translateY(-100%); }
      .tg-pg.tg-abajo { transform: translateY(100%); }
      .tg-pg.tg-abajo, .tg-pg.tg-subiendo { will-change: transform; }
      .tg-pg.tg-subiendo, .tg-pg.tg-arrastrando { will-change: transform; }
      .tg-pg.tg-arrastrando { transition: none; cursor: grabbing; }
      /* la tarjeta ya no sube sola desde abajo: el que se desliza es el panel completo */
      .tg-pg .tg-b-nv-tarjeta { transform: none; transition: none; }
      .tg-pg .tg-b-pista {
        position: absolute; bottom: 7vh; left: 50%; transform: translateX(-50%);
        display: flex; flex-direction: column; align-items: center; gap: 12px;
        font-size: 15px; opacity: 0.9; animation: tgBloqueoFlota 2.2s ease-in-out infinite;
        width: max-content; max-width: calc(100vw - 16px); white-space: nowrap;
      }
      @media (prefers-reduced-motion: reduce) { .tg-pg .tg-b-pista { animation: none; } }
      /* PANTALLA DE PIN (aparece debajo al deslizar la pantalla de bloqueo hacia arriba) */
      #tg-pin {
        position: fixed; inset: 0; z-index: 2147483646; overflow: hidden; color: #fff;
        display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
        font-family: 'Google Sans', 'Segoe UI', system-ui, -apple-system, sans-serif;
        opacity: 0; transition: opacity 350ms ease; user-select: none;
      }
      #tg-pin.tg-pin-visible { opacity: 1; }
      #tg-pin.tg-pin-sobre { z-index: 2147483647; background: #0b0d12; } /* PIN superpuesto a las tarjetas de la bienvenida (se crea desde la pregunta del bloqueo) */
      #tg-pin .tg-pin-fondo {
        position: absolute; inset: -60px; z-index: 0; pointer-events: none;
        background-color: #ffffff00; background-size: cover; background-position: center; background-repeat: no-repeat;
        filter: blur(28px) brightness(0.5) saturate(1.1);
        transform: translateZ(0); /* capa propia: el blur se calcula una vez y no se repite al tocar las teclas */
      }
      /* PIN dentro de la BIENVENIDA: mismo fondo que ella (Gemini difuminado, sin teñir). Clase propia a propósito: las reglas de nivel Baja apuntan a .tg-pin-fondo */
      #tg-pin .tg-pin-fondo-bv {
        position: absolute; inset: -60px; z-index: 0; pointer-events: none;
        background-color: #ffffff00; background-size: cover; background-position: center; background-repeat: no-repeat;
        filter: blur(28px);
        transform: translateZ(0);
      }
      #tg-pin .tg-pin-contenido {
        position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; gap: 14px;
        padding: 0 20px; transform: scale(0.94); transition: transform 450ms cubic-bezier(0.22, 1, 0.36, 1);
      }
      #tg-pin.tg-pin-visible .tg-pin-contenido { transform: scale(1); }
      #tg-pin { --tg-k: clamp(62px, min(19vw, 10.5vh), 84px); --tg-kgap: clamp(12px, 3.6vw, 20px); }
      #tg-pin .tg-pin-contenido { gap: 8px; }
      #tg-pin .tg-pin-titulo { margin: 0; font-size: clamp(22px, 3.2vw, 28px); font-weight: 500; line-height: 1.2; letter-spacing: -0.01em; }
      #tg-pin .tg-pin-sub { font-size: 15px; opacity: 0.8; }
      /* puntos del PIN: círculos vacíos que se rellenan al teclear */
      #tg-pin .tg-pin-puntos { display: flex; gap: 22px; margin: 18px 0 6px; }
      #tg-pin .tg-pin-punto {
        width: 14px; height: 14px; box-sizing: border-box; border-radius: 50%;
        border: 1.5px solid rgba(255, 255, 255, 0.9); background: transparent;
        transition: background-color 150ms ease, transform 150ms cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      #tg-pin .tg-pin-punto.tg-llena { background: #fff; transform: scale(1.12); }
      #tg-pin .tg-pin-puntos.tg-error { animation: tgPinSacudir 420ms ease; }
      #tg-pin .tg-pin-puntos.tg-error .tg-pin-punto { border-color: #ff6b6b; }
      #tg-pin .tg-pin-puntos.tg-error .tg-pin-punto.tg-llena { background: #ff6b6b; }
      #tg-pin .tg-pin-msg { min-height: 20px; font-size: 14px; color: #ff9b9b; }
      /* teclado numérico: botones redondos de cristal (mismo estilo que los botones de la extensión) */
      #tg-pin .tg-pin-teclado { display: grid; grid-template-columns: repeat(3, var(--tg-k)); gap: var(--tg-kgap); justify-content: center; margin-top: 6px; }
      #tg-pin .tg-pin-tecla {
        width: var(--tg-k); height: var(--tg-k); padding: 0; margin: 0; box-sizing: border-box; border-radius: 50%; cursor: pointer;
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;
        border: 1px solid rgba(255, 255, 255, 0.28); background: rgba(0, 0, 0, calc(0.45 + var(--tg-sb-extra-nb, 0))); color: #fff;
        font-family: inherit; -webkit-tap-highlight-color: transparent; touch-action: manipulation; outline: 0;
        /* SIN backdrop-filter a propósito: el fondo del PIN ya va desenfocado (28px), así que un segundo blur por tecla casi no se nota
           pero obligaba a re-desenfocar 10 capas en cada toque (eso era el lag). Mismo aspecto, toque instantáneo. */
        -webkit-user-select: none; user-select: none; -webkit-touch-callout: none;
        will-change: transform; transition: transform 0.12s ease, background-color 0.1s ease, border-color 0.1s ease;
      }
      @media (hover: hover) { #tg-pin .tg-pin-tecla:hover { transform: scale(1.06); } } /* en el celular el hover se queda pegado: solo con mouse */
      #tg-pin .tg-pin-tecla:active, #tg-pin .tg-pin-tecla.tg-pulsada { transform: scale(0.92); background: rgba(255, 255, 255, 0.28); border-color: rgba(255, 255, 255, 0.6); transition-duration: 0s; }
      #tg-pin .tg-pin-tecla:focus-visible { box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.5); }
      #tg-pin .tg-pin-tecla-num { font-size: calc(var(--tg-k) * 0.44); font-weight: 400; line-height: 1; }
      #tg-pin .tg-pin-tecla-letras { font-size: calc(var(--tg-k) * 0.13); font-weight: 600; letter-spacing: 0.2em; text-indent: 0.2em; line-height: 1; min-height: calc(var(--tg-k) * 0.13); opacity: 0.9; }
      #tg-pin .tg-pin-tecla-cero { grid-column: 2; }
      /* fila de abajo: "¿Olvidaste el PIN?" a la izquierda y Cancelar/Borrar a la derecha */
      #tg-pin .tg-pin-pie { display: flex; justify-content: space-between; align-items: center; width: calc(var(--tg-k) * 3 + var(--tg-kgap) * 2); margin-top: 14px; }
      #tg-pin .tg-pin-accion {
        background: none; border: 0; color: #fff; font: inherit; font-size: 16px; cursor: pointer; padding: 8px 12px; border-radius: 9999px;
        transition: background-color 0.15s ease, transform 0.2s ease; -webkit-tap-highlight-color: transparent; outline: 0;
      }
      @media (hover: hover) { #tg-pin .tg-pin-accion:hover { background: rgba(255, 255, 255, 0.12); } }
      #tg-pin .tg-pin-accion:active { transform: scale(0.95); }
      #tg-pin .tg-pin-accion:focus-visible { box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.5); }
      #tg-pin .tg-pin-olvido { font-size: 14px; opacity: 0.9; }
      #tg-pin .tg-pin-notas { width: calc(var(--tg-k) * 3 + var(--tg-kgap) * 2); max-width: calc(100vw - 40px); margin-top: 14px; display: flex; flex-direction: column; gap: 6px; text-align: center; font-size: 12px; line-height: 1.35; opacity: 0.8; }
      #tg-pin .tg-pin-notas[hidden] { display: none; }
      @keyframes tgPinSacudir { 0%, 100% { transform: translateX(0); } 20% { transform: translateX(-12px); } 40% { transform: translateX(10px); } 60% { transform: translateX(-8px); } 80% { transform: translateX(5px); } }
      @media (prefers-reduced-motion: reduce) { #tg-pin, #tg-pin .tg-pin-contenido, #tg-pin .tg-pin-tecla, #tg-pin .tg-pin-punto { transition: none; } #tg-pin .tg-pin-puntos.tg-error { animation: none; } }
      @keyframes tgBloqueoFlota { 0%, 100% { transform: translate(-50%, 0); } 50% { transform: translate(-50%, -8px); } }
      @media (prefers-reduced-motion: reduce) { #tg-bloqueo .tg-b-pista { animation: none; } }
    `;
    (document.head || raiz).appendChild(estilo);
    const estiloOb = document.createElement('style');
    estiloOb.id = 'tg-onboarding-style';
    estiloOb.textContent = `
      .tg-pg .tg-ob-tarjeta { width: var(--tg-cuadro); }
      /* DEGRADADO INFERIOR: avisa que se puede seguir desplazando. Solo se ve (clase tg-mas) si el contenido de la tarjeta tiene más por mostrar abajo */
      .tg-pg .tg-b-nv-tarjeta::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 84px; pointer-events: none; opacity: 0; transition: opacity 220ms ease;
        background: linear-gradient(to bottom, rgba(255, 255, 255, 0) 0%, rgba(255, 255, 255, 0.88) 78%, rgba(255, 255, 255, 0.96) 100%); z-index: 2; }
      .tg-pg .tg-b-nv-tarjeta.tg-mas::after { opacity: 1; }
      html.tg-blur-media .tg-pg .tg-b-nv-tarjeta::after, html.tg-blur-baja .tg-pg .tg-b-nv-tarjeta::after { background: linear-gradient(to bottom, rgba(255, 255, 255, 0) 0%, #ffffff 80%); }
      /* blur de las tarjetas SOLO en nivel Alta: en Media y Baja quedan blancas, opacas y sin backdrop-filter */
      html.tg-blur-media .tg-pg .tg-b-nv-tarjeta, html.tg-blur-baja .tg-pg .tg-b-nv-tarjeta { background: #ffffff; -webkit-backdrop-filter: none; backdrop-filter: none; }
      .tg-pg .tg-ob-scroll { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; padding: 0 20px 22px; cursor: auto; text-align: left; }
      .tg-pg .tg-ob-sec { padding: 14px 0; border-top: 1px solid rgba(0,0,0,0.08); }
      .tg-pg .tg-ob-sec:first-child { border-top: 0; }
      .tg-pg .tg-ob-h { margin: 0 0 3px; font-size: 15px; font-weight: 600; }
      .tg-pg .tg-ob-p { margin: 0 0 10px; font-size: 12.5px; line-height: 1.35; color: #5f6368; }
      .tg-pg .tg-ob-fondos { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .tg-pg .tg-ob-col { display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 0; font-size: 12.5px; color: #3c4043; }
      .tg-pg .tg-ob-prev { position: relative; width: min(100%, 118px); aspect-ratio: 9 / 18; padding: 0; border: 1px solid rgba(0,0,0,0.15); border-radius: 18px; overflow: hidden; cursor: pointer;
        background: linear-gradient(135deg, #1f2937, #0b1220) center / cover no-repeat; color: #fff; }
      .tg-pg .tg-ob-hora { position: absolute; top: 16%; left: 0; right: 0; text-align: center; font-size: 26px; font-weight: 300; text-shadow: 0 1px 6px rgba(0,0,0,0.5); }
      .tg-pg .tg-ob-mini-u { position: absolute; right: 8px; top: 38%; width: 52%; height: 18px; border-radius: 10px; }
      .tg-pg .tg-ob-mini-i { position: absolute; left: 8px; top: 50%; width: 60%; height: 18px; border-radius: 10px; background: rgba(0,0,0,0.55); }
      .tg-pg .tg-ob-cambiar { position: absolute; bottom: 8px; left: 50%; transform: translateX(-50%); font-size: 11px; padding: 4px 10px; border-radius: 999px; background: rgba(0,0,0,0.55); white-space: nowrap; }
      .tg-pg .tg-ob-reset { font: inherit; font-size: 11.5px; padding: 5px 10px; border-radius: 999px; border: 1px solid rgba(0,0,0,0.18); background: #f1f3f4; color: #1f1f1f; cursor: pointer; }
      .tg-pg .tg-ob-reset[hidden] { display: none; }
      .tg-pg .tg-ob-colores { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 10px; }
      .tg-pg .tg-ob-color { width: 32px; height: 32px; padding: 0; border-radius: 50%; border: 2px solid transparent; cursor: pointer; }
      .tg-pg .tg-ob-color[aria-pressed="true"] { border-color: #1f1f1f; box-shadow: inset 0 0 0 2px #fff; }
      .tg-pg .tg-ob-burb { margin-left: auto; width: fit-content; max-width: 85%; padding: 10px 14px; border-radius: 18px 18px 4px 18px; font-size: 13.5px; }
      .tg-pg .tg-ob-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; }
      .tg-pg .tg-ob-opt { padding: 9px 4px; border-radius: 12px; border: 1px solid rgba(0,0,0,0.18); background: #f1f3f4; color: #1f1f1f; font: inherit; font-size: 13px; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 2px; }
      .tg-pg .tg-ob-opt small { font-size: 10.5px; opacity: 0.7; }
      .tg-pg .tg-ob-opt[aria-pressed="true"] { background: var(--tg-nv-acento, #1a73e8); border-color: transparent; color: #fff; }
      .tg-pg .tg-ob-nota { margin-top: 8px; font-size: 12px; color: #5f6368; }
      .tg-pg .tg-ob-pie { flex: none; padding: 10px 20px 18px; }
      .tg-pg .tg-ob-sig { width: 100%; padding: 12px; border: 0; border-radius: 999px; background: var(--tg-nv-acento, #1a73e8); color: #fff; font: inherit; font-size: 15px; font-weight: 500; cursor: pointer; }
      .tg-pg .tg-ob-grande { width: 100%; padding: 14px; margin-top: 10px; border-radius: 16px; border: 1px solid rgba(0,0,0,0.18); background: #f1f3f4; color: #1f1f1f; font: inherit; font-size: 15px; cursor: pointer; text-align: left; }
      .tg-pg .tg-ob-grande[aria-pressed="true"] { background: var(--tg-nv-acento, #1a73e8); border-color: transparent; color: #fff; }
      .tg-pg .tg-ob-grande small { display: block; margin-top: 2px; font-size: 12px; opacity: 0.8; }
    `;
    (document.head || raiz).appendChild(estiloOb);

    // ---- FONDO DETRÁS DEL BODY + el body (con TODO y su fondo) en sus propiedades iniciales mientras está bloqueado ----
    // - mientras está bloqueado, el body se queda en escala BLOQUEO_ESCALA_INICIAL y opacidad BLOQUEO_OPACIDAD_INICIAL
    // - detrás del body hay otro fondo (#tg-bloqueo-fondo) para que se vea algo mientras el body entra/sale
    // - el fondo del body "sube" al canvas del html y no se escalaba con el body: mientras dura el bloqueo y la
    //   animación se le da un color al html para que el fondo se quede PEGADO al body
    function colorFondoBody() {
      const b = document.body;
      const c = b ? getComputedStyle(b).backgroundColor : '';
      return c && !/rgba\(.*,\s*0\)$/.test(c) && c !== 'transparent' ? c : '#000';
    }
    function crearFondoDetras() {
      let f = document.getElementById('tg-bloqueo-fondo');
      if (f) return f;
      f = document.createElement('div');
      f.id = 'tg-bloqueo-fondo';
      raiz.appendChild(f);
      aplicarFondoBloqueo(f);
      return f;
    }
    function ponerBodyInicial() {
      const b = document.body;
      if (!b) return;
      crearFondoDetras();
      cuerpoEscalado = true;
      raiz.style.setProperty('background-color', colorFondoBody(), 'important');
      b.style.setProperty('min-height', '100vh', 'important');
      b.style.setProperty('transform', 'scale(' + BLOQUEO_ESCALA_INICIAL + ')'); // sin !important: las animaciones no vencen a un !important
      b.style.setProperty('opacity', String(BLOQUEO_OPACIDAD_INICIAL));
    }
    function quitarBodyInicial() {
      const b = document.body;
      raiz.style.removeProperty('background-color');
      if (b) {
        b.style.removeProperty('transform');
        b.style.removeProperty('opacity');
        b.style.removeProperty('min-height');
      }
      const f = document.getElementById('tg-bloqueo-fondo');
      if (f) {
        const an = f.getAnimations ? f.getAnimations() : [];
        if (f._tgTrans && an.length) Promise.all(an.map((x) => x.finished.catch(() => { }))).then(() => f.remove()); // video: que termine su ajuste / desvanecimiento
        else f.remove();
      }
      fondoBienvenidaActivo = false;
      // el body ya está en escala 1: se vuelve a medir TODO al instante (header, burbujas, multimedia, fade...)
      cuerpoEscalado = false;
      try { firmaHeader = null; Tareas.ahora(); ajustarCarruseles(document.body); } catch (e) { /* aún no está todo creado */ }
    }
    // al desbloquear: el fondo de la BIENVENIDA (agrandado 60 px por cada lado para que el desenfoque no deje bordes) se va AJUSTANDO a la pantalla,
    // pierde el desenfoque (hasta 0px) y se desvanece (opacidad), dejando ver debajo el fondo real de Gemini. Si el fondo de Gemini es un video, la
    // transición empieza cuando ese video ya se está reproduciendo (por el mismo segundo que el de la bienvenida: ver alinearVideoFondoGemini).
    // SOLO con fondos de VIDEO: con fotos todo queda como antes (el fondo se quita al terminar el zoom).
    const fondoBienvenidaEsVideo = () => { const f = document.getElementById('tg-bloqueo-fondo'); return !!(f && fondoBienvenidaActivo && f.classList.contains('tg-bv-fondo') && f.querySelector('video.tg-medio-video')); };
    function transicionFondoBienvenida() {
      const f = document.getElementById('tg-bloqueo-fondo');
      if (!f || !fondoBienvenidaEsVideo() || sinMovimiento() || !f.animate) return;
      const empezar = () => {
        if (!f.isConnected) return;
        f._tgTrans = true; // marca: quitarBodyInicial espera a que termine esta transición antes de quitar el fondo
        f.style.setProperty('animation', 'none'); // si la animación 56→5px aún corre, ganaría a todo lo demás
        f.style.setProperty('transition', 'none');
        const filtroAct = getComputedStyle(f).filter;
        const desde = { top: '-60px', right: '-60px', bottom: '-60px', left: '-60px' };
        const hasta = { top: '0px', right: '0px', bottom: '0px', left: '0px' };
        if (nivelBlur !== 'baja') { desde.filter = filtroAct && filtroAct !== 'none' ? filtroAct : 'blur(5px)'; hasta.filter = 'blur(0px)'; } // en nivel Baja no se anima el desenfoque
        f.animate([desde, hasta], { duration: BLOQUEO_ENTRADA_MS, easing: BLOQUEO_ENTRADA_CURVA, fill: 'forwards' }); // ajuste a la pantalla + desenfoque a 0
        f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: BLOQUEO_ENTRADA_MS, easing: 'cubic-bezier(0.4, 0, 0.6, 1)', fill: 'forwards' }); // el desvanecimiento, aparte y simétrico
      };
      const main = videoFondoGemini();
      if (main && (main.paused || main.seeking || main.readyState < 2)) {
        let hecho = false;
        const ir = () => { if (hecho) return; hecho = true; empezar(); };
        main.addEventListener('playing', ir, { once: true });
        main.addEventListener('seeked', ir, { once: true });
        setTimeout(ir, 250); // tope: sin esperar más de un cuarto de segundo
      } else empezar();
    }
    // al desbloquear: mide y coloca todo con el body en escala 1 (sin pintar), ANTES de empezar el zoom, para que los
    // elementos salgan ya bien colocados desde el primer frame de la animación
    function alinearAlInstante() {
      const b = document.body;
      if (!b) return;
      if (animBody) { animBody.cancel(); animBody = null; }
      const tAnt = b.style.getPropertyValue('transform');
      b.style.setProperty('transform', 'none');
      cuerpoEscalado = false;
      try { firmaHeader = null; Tareas.ahora(); ajustarCarruseles(document.body); } catch (e) { /* aún no está todo creado */ }
      cuerpoEscalado = true;
      if (tAnt) b.style.setProperty('transform', tAnt); else b.style.removeProperty('transform');
    }
    function animarBody(desde, hasta, opDesde, opHasta, alTerminar, suave) { // suave = fondo de video: 1 s y curva suave; con fotos queda como antes (0,75 s)
      const b = document.body;
      if (!b) { if (alTerminar) alTerminar(); return; }
      if (animBody) animBody.cancel();
      const anim = b.animate(
        [
          { opacity: opDesde, transform: 'scale(' + desde + ')' },
          { opacity: opHasta, transform: 'scale(' + hasta + ')' }
        ],
        { duration: suave ? BLOQUEO_ENTRADA_MS : BLOQUEO_DURACION_BODY_MS, easing: suave ? BLOQUEO_ENTRADA_CURVA : 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' }
      );
      animBody = anim;
      anim.onfinish = () => {
        if (animBody !== anim) return; // empezó otra animación
        animBody = null;
        anim.cancel();
        if (alTerminar) alTerminar();
      };
    }

    // ---- PANTALLA DE PIN ----
    // Se muestra cuando se desliza hacia arriba (o Espacio). El fondo es el del bloqueo, difuminado.
    // Si todavía no hay PIN guardado, primero se pide crearlo (dos veces). ESC vuelve a la pantalla de bloqueo.
    async function hashPin(pin) {
      try {
        const datos = new TextEncoder().encode('tg-bloqueo:' + pin);
        const h = await crypto.subtle.digest('SHA-256', datos);
        return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
      } catch (e) { return 'plano:' + pin; } // sin crypto.subtle
    }
    function guardarPin(hash) {
      bloqueoPinHash = hash;
      try {
        if (hash === null) prefsBorrar('geminiPinBloqueo');
        else prefsGuardar({ geminiPinBloqueo: hash });
      } catch (e) { /* queda solo en memoria */ }
    }

    const NOTA_PIN_1 = 'Si se te olvida el PIN, tendrás que usar tu contraseña de Google.';
    const NOTA_PIN_2 = '(Gemini Vibes no comparte información personal a terceros, todo se guarda encriptadamente en el dispositivo con fines de validación de autenticación)';
    const PIN_TECLAS = [
      { n: '1', l: '' }, { n: '2', l: 'ABC' }, { n: '3', l: 'DEF' }, { n: '4', l: 'GHI' }, { n: '5', l: 'JKL' },
      { n: '6', l: 'MNO' }, { n: '7', l: 'PQRS' }, { n: '8', l: 'TUV' }, { n: '9', l: 'WXYZ' }, { n: '0', l: '' }
    ];
    function crearPantallaPin(opc) {
      const pin = h('div', { id: 'tg-pin' },
        h('div', { class: 'tg-pin-fondo' }),
        h('div', { class: 'tg-pin-contenido' },
          h('h1', { class: 'tg-pin-titulo' }),
          h('div', { class: 'tg-pin-sub' }),
          h('div', { class: 'tg-pin-puntos', 'aria-hidden': 'true' }, Array.from({ length: BLOQUEO_PIN_LARGO }, () => h('span', { class: 'tg-pin-punto' }))),
          h('div', { class: 'tg-pin-msg', role: 'alert' }),
          h('div', { class: 'tg-pin-teclado' },
            PIN_TECLAS.map((t) => h('button', { type: 'button', class: 'tg-pin-tecla' + (t.n === '0' ? ' tg-pin-tecla-cero' : ''), 'data-d': t.n, 'aria-label': t.n },
              h('span', { class: 'tg-pin-tecla-num' }, t.n),
              h('span', { class: 'tg-pin-tecla-letras' }, t.l)))),
          h('div', { class: 'tg-pin-pie' },
            h('button', { type: 'button', class: 'tg-pin-accion tg-pin-olvido' }, '¿Olvidaste el PIN?'),
            h('button', { type: 'button', class: 'tg-pin-accion tg-pin-borrar' }, 'Cancelar')),
          h('div', { class: 'tg-pin-notas', hidden: true }, h('span', null, NOTA_PIN_1), h('span', null, NOTA_PIN_2))
        )
      );
      // mismo fondo que el bloqueo (queda difuminado por CSS)
      const fondoPin = pin.querySelector('.tg-pin-fondo');
      const mediaBv = fondoBienvenidaActivo ? medioFondoBienvenida() : null;
      if (fondoBienvenidaActivo) { fondoPin.classList.remove('tg-pin-fondo'); fondoPin.classList.add('tg-pin-fondo-bv'); } // igual que el fondo de la bienvenida
      if (mediaBv) {
        ponerMedio(fondoPin, mediaBv.url, mediaBv.tipo); // fondo de Gemini (imagen o video), igual que la bienvenida
      } else if (bloqueoFondoPersonalizado && bloqueoFondoTipo === 'video') {
        ponerMedio(fondoPin, bloqueoFondoPersonalizado, 'video'); // el mismo video, difuminado por el CSS de .tg-pin-fondo
      } else {
        const fondoBloqueo = document.getElementById('tg-bloqueo-fondo');
        const imagen = (fondoBloqueo && fondoBloqueo.style.backgroundImage) ||
          (bloqueoFondoPersonalizado ? 'url("' + bloqueoFondoPersonalizado + '")' : '');
        if (imagen) fondoPin.style.backgroundImage = imagen;
      }
      raiz.appendChild(pin);
      try { sincronizarVideos(); } catch (e) { /* sin videos */ }

      const elSub = pin.querySelector('.tg-pin-sub');
      const elTitulo = pin.querySelector('.tg-pin-titulo');
      const elCajas = pin.querySelector('.tg-pin-puntos');
      const cajas = [...pin.querySelectorAll('.tg-pin-punto')];
      const elMsg = pin.querySelector('.tg-pin-msg');
      const elOlvido = pin.querySelector('.tg-pin-olvido');
      const elBorrar = pin.querySelector('.tg-pin-borrar');
      const elNotas = pin.querySelector('.tg-pin-notas');

      let modo = (bloqueoPinHash && !opc.forzarCrear) ? 'ingresar' : 'crear1'; // forzarCrear: cambiar PIN sin pedir el actual
      let primero = '';
      let digitos = '';
      let ocupado = false;
      let cerrado = false;

      function pintar() {
        if (modo === 'ingresar') { elTitulo.textContent = 'Ingresa tu código PIN'; elSub.textContent = 'Se requiere para desbloquear'; }
        else if (modo === 'crear1') { elTitulo.textContent = 'Crea tu código PIN'; elSub.textContent = 'Elige ' + BLOQUEO_PIN_LARGO + ' dígitos'; }
        else { elTitulo.textContent = 'Confirma tu código PIN'; elSub.textContent = 'Un último paso'; }
        elOlvido.style.visibility = modo === 'ingresar' ? '' : 'hidden';
        elNotas.hidden = modo === 'ingresar'; // los avisos salen mientras se crea el PIN (nuevo o al cambiarlo)
        elBorrar.textContent = digitos.length ? 'Borrar' : 'Cancelar'; // como en el iPhone: Cancelar vuelve, Borrar quita el último dígito
        cajas.forEach((c, i) => {
          c.classList.toggle('tg-llena', i < digitos.length);
        });
      }
      function error(mensaje) {
        ocupado = true;
        elMsg.textContent = mensaje;
        elCajas.classList.remove('tg-error');
        void elCajas.offsetWidth;
        elCajas.classList.add('tg-error');
        setTimeout(() => {
          if (cerrado) return;
          elCajas.classList.remove('tg-error');
          digitos = '';
          ocupado = false;
          pintar();
        }, 460);
      }
      async function evaluar() {
        if (cerrado) return;
        ocupado = true;
        elMsg.textContent = '';
        if (modo === 'ingresar') {
          if ((await hashPin(digitos)) === bloqueoPinHash) { opc.alCorrecto(); return; }
          error('PIN incorrecto. Inténtalo de nuevo.');
        } else if (modo === 'crear1') {
          primero = digitos; digitos = ''; modo = 'crear2'; ocupado = false; pintar();
        } else if (digitos === primero) {
          guardarPin(await hashPin(digitos));
          opc.alCorrecto();
        } else {
          modo = 'crear1'; primero = '';
          error('Los códigos no coinciden. Vuelve a crearlo.');
        }
      }
      function anadirDigito(d) {
        if (ocupado || cerrado || digitos.length >= BLOQUEO_PIN_LARGO) return;
        digitos += d;
        elMsg.textContent = '';
        pintar();
        if (digitos.length === BLOQUEO_PIN_LARGO) { ocupado = true; setTimeout(() => { ocupado = false; evaluar(); }, 160); }
      }
      function borrarDigito() {
        if (ocupado || cerrado) return;
        digitos = digitos.slice(0, -1); elMsg.textContent = ''; pintar();
      }
      function tecla(e) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (ocupado || cerrado) return;
        if (/^[0-9]$/.test(e.key)) {
          anadirDigito(e.key);
          // el botón correspondiente se "pulsa" también al usar el teclado físico
          const b = pin.querySelector('.tg-pin-tecla[data-d="' + e.key + '"]');
          if (b) { b.classList.add('tg-pulsada'); setTimeout(() => b.classList.remove('tg-pulsada'), 110); }
        } else if (e.key === 'Backspace') {
          borrarDigito();
        } else if (e.key === 'Escape') {
          opc.alVolver();
        }
      }
      // Los dígitos entran en el pointerdown (al TOCAR), no en el click (que espera a soltar el dedo). El click queda solo como respaldo
      // (lector de pantalla / teclado sin eventos de puntero) y se ignora si ya lo atendió el pointerdown de ese mismo toque.
      const accionarBorrar = () => {
        if (ocupado || cerrado) return;
        if (digitos.length) borrarDigito(); else opc.alVolver();
      };
      function alTocar(b, accion) {
        let ultimoToque = -1e9;
        b.addEventListener('pointerdown', (e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          ultimoToque = performance.now();
          if (b.classList.contains('tg-pin-tecla')) { b.classList.add('tg-pulsada'); setTimeout(() => b.classList.remove('tg-pulsada'), 110); }
          accion();
        });
        b.addEventListener('click', (e) => {
          if (e.detail !== 0 && performance.now() - ultimoToque < 800) return; // ya lo hizo el pointerdown
          accion();
        });
      }
      pin.querySelectorAll('.tg-pin-tecla').forEach((b) => alTocar(b, () => anadirDigito(b.getAttribute('data-d'))));
      alTocar(elBorrar, accionarBorrar);
      elOlvido.addEventListener('click', () => {
        if (ocupado || cerrado) return;
        if (window.confirm('¿Restablecer el PIN? Se desbloqueará la pantalla y deberás crear uno nuevo la próxima vez que la bloquees.')) {
          guardarPin(null);
          opc.alCorrecto();
        }
      });
      window.addEventListener('keydown', tecla, true);
      pintar();
      requestAnimationFrame(() => requestAnimationFrame(() => pin.classList.add('tg-pin-visible')));

      return {
        cerrar(conAnimacion) {
          if (cerrado) return;
          cerrado = true;
          window.removeEventListener('keydown', tecla, true);
          pin.classList.remove('tg-pin-visible');
          setTimeout(() => { pin.remove(); try { sincronizarVideos(); } catch (e) { /* sin videos */ } }, conAnimacion ? 400 : 0); // al quitarse el PIN, los videos del bloqueo se reanudan
        }
      };
    }

    // ---- audio de la bienvenida ----
    // Los navegadores bloquean el audio sin gesto previo: se intenta sonar al instante y, si lo rechazan, empieza con el primer toque/clic/tecla.
    // En la app Flutter el audio lo reproduce Dart (handler 'audioBienvenida'): evita el CSP de la página y no hay mp3 que cargar como URL.
    function audioBienvenidaFlutter(alEmpezar) {
      let activo = true, intentos = 0;
      const llamar = (accion) => {
        try {
          const fl = window.flutter_inappwebview;
          if (!fl || !fl.callHandler) return false;
          const r = fl.callHandler('audioBienvenida', accion);
          if (r && r.catch) r.catch(() => { });
          return true;
        } catch (e) { return false; }
      };
      // el puente puede tardar en estar listo; el handler responde cuando la canción YA está sonando (Dart espera a que la app termine de cargar)
      const arrancar = () => {
        if (!activo) return;
        const fl = window.flutter_inappwebview;
        if (fl && fl.callHandler) {
          try { Promise.resolve(fl.callHandler('audioBienvenida', 'play')).then(alEmpezar, alEmpezar); } catch (e) { alEmpezar(); }
          return;
        }
        if (++intentos < 50) setTimeout(arrancar, 200); else alEmpezar();
      };
      const alVisibilidad = () => { if (activo) llamar(document.hidden ? 'pause' : 'resume'); };
      document.addEventListener('visibilitychange', alVisibilidad);
      arrancar();
      return { detener() { if (!activo) return; activo = false; document.removeEventListener('visibilitychange', alVisibilidad); llamar('stop'); } };
    }
    function audioBienvenida(alEmpezar) {
      if (ES_APP_FLUTTER) return audioBienvenidaFlutter(alEmpezar);
      // EXTENSIÓN: primero se lee si hay una canción personalizada (chrome.storage); si no, la de la carpeta de la extensión
      let interno = null, parado = false;
      prefsLeer(['geminiAudioBienvenida'], (r) => {
        if (parado) return;
        const c = (typeof r.geminiAudioBienvenida === 'string' && r.geminiAudioBienvenida) ? r.geminiAudioBienvenida : '';
        interno = audioBienvenidaExtension(c || urlAudioBienvenida(), alEmpezar);
      });
      return { detener() { parado = true; if (interno) interno.detener(); } };
    }
    function audioBienvenidaExtension(url, alEmpezar) {
      // EXTENSIÓN DE CHROME (PC): dos motores, el segundo es respaldo del primero.
      //  1) <audio> normal con la URL de la extensión (chrome.runtime.getURL).
      //  2) Web Audio API (fetch + decodeAudioData): no pasa por la regla media-src de la página, así que sirve si Gemini bloquea el <audio>.
      // Chrome bloquea el sonido hasta que el usuario toca la página: se intenta al instante y, si lo rechaza, arranca con el primer gesto.
      let avisado = false;
      const empezar = () => { if (avisado) return; avisado = true; setTimeout(alEmpezar, 0); }; // siempre asíncrono: la pantalla aún se está armando
      let activo = true;
      if (!url) { console.warn('[tg] bienvenida: no hay URL de audio (¿falta el mp3 en la raíz de la extensión?)'); empezar(); return { detener() { } }; }
      // "chrome-extension://invalid/" = la extensión se recargó/actualizó y este script quedó huérfano en la pestaña: hay que refrescar la página (F5)
      if (/^chrome-extension:\/\/invalid\//.test(url)) { console.warn('[tg] bienvenida: la extensión se recargó; refresca la pestaña de Gemini (F5) para que vuelva a sonar.'); empezar(); return { detener() { } }; }

      let motor = 'html';            // 'html' | 'webaudio'
      let sonando = false;
      const a = new Audio();
      a.loop = true; a.preload = 'auto'; a.volume = BIENVENIDA_AUDIO_VOLUMEN;
      let ctx = null, ganancia = null, fuente = null, bufer = null, cargandoBufer = false, fallosCarga = 0;

      const GESTOS = ['pointerdown', 'mousedown', 'pointerup', 'click', 'touchstart', 'touchend', 'keydown'];
      const quitarGestos = () => GESTOS.forEach((ev) => window.removeEventListener(ev, intentar, true));

      function alSonar() { sonando = true; quitarGestos(); empezar(); }

      function arrancarWebAudio() {
        if (!activo) return;
        try {
          if (!ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) { console.warn('[tg] bienvenida: sin Web Audio'); return; }
            ctx = new AC();
            ganancia = ctx.createGain();
            ganancia.gain.value = BIENVENIDA_AUDIO_VOLUMEN;
            ganancia.connect(ctx.destination);
          }
          const reproducir = () => {
            if (!activo || !bufer || fuente) return;
            fuente = ctx.createBufferSource();
            fuente.buffer = bufer; fuente.loop = true;
            fuente.connect(ganancia);
            fuente.start(0);
            alSonar();
          };
          const listo = () => {
            if (!activo) return;
            if (ctx.state === 'suspended') { // sin gesto aún: queda esperando uno (intentar() lo reintenta)
              const pr = ctx.resume();
              if (pr && pr.then) pr.then(() => { if (ctx.state === 'running') reproducir(); }, () => { });
              return;
            }
            reproducir();
          };
          if (bufer) { listo(); return; }
          if (cargandoBufer) return;
          cargandoBufer = true;
          fetch(url).then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
            .then((ab) => new Promise((ok, fallo) => ctx.decodeAudioData(ab, ok, fallo)))
            .then((b) => { bufer = b; cargandoBufer = false; listo(); })
            .catch((e) => {
              cargandoBufer = false;
              if (++fallosCarga >= 2) { quitarGestos(); console.warn('[tg] bienvenida: no se pudo cargar el audio; se deja de intentar:', e); } // sin esto reintentaba en cada clic
              else console.warn('[tg] bienvenida: no se pudo cargar el audio con Web Audio:', e);
            });
        } catch (e) { console.warn('[tg] bienvenida: error en Web Audio:', e); }
      }

      function cambiarAWebAudio() {
        if (motor === 'webaudio') return;
        motor = 'webaudio';
        try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) { /* nada */ }
        arrancarWebAudio();
      }

      function intentar() {
        if (!activo || document.hidden || sonando) return;
        if (motor === 'webaudio') { arrancarWebAudio(); return; }
        try {
          if (!a.src) a.src = url;
          const pr = a.play();
          if (pr && pr.then) {
            pr.then(alSonar, (err) => {
              // NotAllowedError = solo falta un gesto del usuario; cualquier otro error = la página bloquea/no puede leer el archivo
              if (!err || err.name !== 'NotAllowedError') { console.warn('[tg] bienvenida: <audio> falló, se usa Web Audio:', err); cambiarAWebAudio(); }
            });
          } else alSonar();
        } catch (e) { cambiarAWebAudio(); }
      }
      a.addEventListener('error', () => { if (activo && !sonando) { console.warn('[tg] bienvenida: el <audio> no pudo cargar (CSP o archivo faltante), se usa Web Audio'); cambiarAWebAudio(); } });

      const alVisibilidad = () => {
        if (!activo) return;
        if (document.hidden) { if (motor === 'html') a.pause(); else if (ctx && ctx.state === 'running') ctx.suspend().catch(() => { }); }
        else if (motor === 'html') { if (a.paused) { sonando = false; intentar(); } }
        else if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => { });
      };
      GESTOS.forEach((ev) => window.addEventListener(ev, intentar, true)); // se registra antes que alTeclear, así la tecla Espacio también cuenta
      document.addEventListener('visibilitychange', alVisibilidad);
      intentar();
      setTimeout(empezar, 1200); // si el navegador espera un gesto para dar audio, la animación no se queda esperando
      return {
        detener() {
          if (!activo) return;
          activo = false;
          quitarGestos();
          document.removeEventListener('visibilitychange', alVisibilidad);
          const paso = 50;
          if (motor === 'webaudio' && ctx) {
            const c = ctx, g = ganancia, f = fuente;
            if (!g || !f) { try { c.close(); } catch (e) { /* nada */ } return; }
            g.gain.cancelScheduledValues(c.currentTime);
            g.gain.setValueAtTime(g.gain.value, c.currentTime);
            g.gain.linearRampToValueAtTime(0, c.currentTime + BIENVENIDA_AUDIO_FADE_MS / 1000);
            setTimeout(() => { try { f.stop(); } catch (e) { /* ya parado */ } try { c.close(); } catch (e) { /* nada */ } }, BIENVENIDA_AUDIO_FADE_MS + 100);
            return;
          }
          const bajada = a.volume / Math.max(1, BIENVENIDA_AUDIO_FADE_MS / paso);
          const id = setInterval(() => {
            a.volume = Math.max(0, a.volume - bajada);
            if (a.volume <= 0.001) { clearInterval(id); a.pause(); a.removeAttribute('src'); try { a.load(); } catch (e) { /* nada */ } }
          }, paso);
        }
      };
    }

    // La música NO empieza hasta que la página termina de cargar por completo (evento load). Como la animación del logo arranca cuando
    // suena la canción, la bienvenida también espera ese momento. Si se desliza antes de que cargue, simplemente no llega a sonar.
    function audioBienvenidaAlCargar(alEmpezar) {
      let interno = null, parado = false;
      const arrancar = () => { if (!parado && !interno) { if (NEGRO_BV) NEGRO_BV.fundir(); interno = audioBienvenida(alEmpezar); } }; // fundido de la cortina y canción, en el mismo instante
      if (document.readyState === 'complete') arrancar();
      else window.addEventListener('load', arrancar, { once: true });
      return { detener() { parado = true; window.removeEventListener('load', arrancar); if (NEGRO_BV) NEGRO_BV.fundir(); if (interno) interno.detener(); } };
    }

    // logo de la bienvenida: SIEMPRE Gemini.png (la estrella dibujada solo sale si el archivo no llegó)
    function crearLogoBienvenida() {
      const url = urlLogoGemini();
      if (url) return h('img', { class: 'tg-b-bv-logo', src: url, alt: '', draggable: 'false' });
      console.warn('[tg] no llegó Gemini.png a la bienvenida: se dibuja la estrella de respaldo');
      return hs('svg', { class: 'tg-b-bv-logo', viewBox: '0 0 24 24', 'aria-hidden': 'true' },
        hs('defs', null,
          hs('linearGradient', { id: 'tg-bv-grad', x1: '0', y1: '1', x2: '1', y2: '0' },
            hs('stop', { offset: '0%', 'stop-color': '#4285f4' }),
            hs('stop', { offset: '50%', 'stop-color': '#9b72cb' }),
            hs('stop', { offset: '100%', 'stop-color': '#d96570' }))),
        hs('path', { fill: 'url(#tg-bv-grad)', d: 'M12 1.5c.6 5.6 4.9 9.9 10.5 10.5-5.6.6-9.9 4.9-10.5 10.5C11.4 17 7.1 12.7 1.5 12 7.1 11.4 11.4 7.1 12 1.5z' }));
    }

    // ---- bloquear ----
    const RETORNO_LOGIN = (() => { try { const v = localStorage.getItem('tg-login-retorno') === '1'; localStorage.removeItem('tg-login-retorno'); return v; } catch (e) { return false; } })();
    let fpsCalentamiento = null; // FPS medidos con Gemini completo corriendo (calentamiento de la primera vez); mandan sobre los de la animación de la bienvenida
    function pausarCuerpo(v) { raiz.classList.toggle('tg-bloqueo-pausa', !!v); }
    function bloquear(animado, bienvenida) { // bienvenida: false (reloj) | 'actualizacion' | 'inicio'
      if (bloqueado) return;
      const esActualizacion = bienvenida === 'actualizacion'; // solo esta lleva novedades y guarda el fix visto
      bloqueado = true;
      fondoBienvenidaActivo = !!bienvenida; // la bienvenida usa el fondo de Gemini difuminado
      aplicarFondoBloqueo(document.getElementById('tg-bloqueo-fondo'));
      // Desenfoque del fondo de la bienvenida (28→5px): se dispara EXACTAMENTE cuando la canción empieza a sonar (callback de audioBienvenida)
      function enfocarFondoBv(intento) {
        if (!bienvenida || enfocarFondoBv.hecho) return;
        const f = document.getElementById('tg-bloqueo-fondo');
        if (!f) { if ((intento || 0) < 40) setTimeout(() => enfocarFondoBv((intento || 0) + 1), 50); return; }
        enfocarFondoBv.hecho = true;
        f.style.removeProperty('filter');          // quita el 28px inicial puesto en línea; la animación parte de él
        f.classList.add('tg-bv-enfocar');          // → en Alta: animation tgBvDesenfoque (56→5px); en Media/Baja ya estaba en 5px
      }
      const audio = bienvenida ? audioBienvenidaAlCargar((ok) => {
        // app móvil: Dart devuelve false si el teléfono no cumple (página 100 % + música cargada + >= 20 FPS): sin cinemática ni música
        if (RETORNO_LOGIN && bienvenida === 'actualizacion') { saltarALogin(); return; } // vuelve de iniciar sesión: sin cinemática, directo a la tarjeta (la música sigue)
        if (ok === false && ES_APP_FLUTTER) { mostrarPin(); return; } // mostrarPin respeta PIN / novedades / entrada directa
        enfocarFondoBv();
        // PC: el logo empieza 1 s después de que EMPIEZA el fundido de la cortina (y de la canción); si la canción tardó en sonar, sin espera extra
        const espera = NEGRO_BV ? Math.max(0, BIENVENIDA_NEGRO_FUNDIDO_MS - (performance.now() - NEGRO_BV.inicio())) : BIENVENIDA_MARCA_RETRASO_MS;
        setTimeout(iniciarMarca, espera);
      }) : null; // música de fondo solo en la bienvenida
      fijarPantallaBloqueada(true); // desde ya, nada más de la extensión trabaja
      let desbloqueado = false;
      let marcaIniciada = false;
      const pantalla = h('div', { id: 'tg-bloqueo' },
       bienvenida
          ? [h('div', { class: 'tg-b-bv-marca' },
            crearLogoBienvenida(),
            h('div', { class: 'tg-b-bv-caja' },
              h('span', { class: 'tg-b-bv-nombre', 'aria-label': 'Gemini Vibes' },
                // cada letra va en su propio span para animarla por separado (nacen invisibles; las anima iniciarMarca)
                Array.from('Gemini Vibes').map((c) => h('span', { class: 'tg-b-bv-letra', 'aria-hidden': 'true', style: 'display:inline-block;opacity:0;will-change:transform,opacity;' }, c === ' ' ? ' ' : c))))),
          h('div', { class: 'tg-b-bv-sub' },
            h('span', { class: 'tg-b-bv-sub-a' }, (esActualizacion && PRIMERA_VEZ) ? '¡Hola!' : esActualizacion ? '¡Su extensión se ha actualizado!' : '¿Como estás hoy?'),
            h('span', { class: 'tg-b-bv-sub-b tg-off' }, (esActualizacion && PRIMERA_VEZ) ? '¡Gemini de toda la vida ha recibido un glow up!' : esActualizacion ? 'Versión ' + TG_VERSION : '¡Que bueno es volver a verte!'))]
          : [h('div', { class: 'tg-b-hora' }), h('div', { class: 'tg-b-fecha' })],
        h('div', { class: 'tg-b-pista' },
          bienvenida
            ? h('span', null, 'Desliza hacia arriba para continuar')
            : [h('span', null, 'Presiona'),
            h('span', { class: 'tg-b-tecla' }, 'Espacio'),
            h('span', null, 'para continuar')])
      );
      if (bienvenida) pantalla.classList.add('tg-bv-pre'); // subtítulo y pista ocultos hasta que les toque en la secuencia
      if (animado) pantalla.classList.add('tg-subiendo'); // empieza arriba y baja
      raiz.appendChild(pantalla);
      raiz.classList.add('tg-bloqueado');
      if (NEGRO_BV) NEGRO_BV.alFrente();

      const elHora = pantalla.querySelector('.tg-b-hora');
      const elFecha = pantalla.querySelector('.tg-b-fecha');
      function actualizarReloj() {
        if (!elHora || !elFecha) return; // en la bienvenida no hay reloj
        const ahora = new Date();
        elHora.textContent = ahora.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
        const fecha = ahora.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
        elFecha.textContent = fecha.charAt(0).toUpperCase() + fecha.slice(1);
      }
      actualizarReloj();
      let relojId = null; // el reloj solo muestra HH:MM: despierta una vez por minuto, no cada segundo
      const programarReloj = () => { relojId = setTimeout(() => { actualizarReloj(); programarReloj(); }, 60000 - (Date.now() % 60000) + 50); };
      if (!bienvenida) programarReloj();

      // mientras está bloqueado, la página de atrás no recibe clics ni teclas
      const ponerInert = (v) => { if (document.body) document.body.inert = v; };
      ponerInert(true);
      if (!document.body) {
        document.addEventListener('DOMContentLoaded', () => { if (!desbloqueado) { ponerInert(true); ponerBodyInicial(); } }, { once: true });
      }
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();

      if (animado) {
        // la pantalla baja y el body se aleja hasta sus propiedades iniciales (escala 1.3, opacidad 0) y se queda así
        if (animBody) { animBody.cancel(); animBody = null; }
        ponerBodyInicial();
        void pantalla.offsetHeight;
        pantalla.classList.remove('tg-subiendo');
        const b = document.body;
        if (b) {
          const anim = b.animate(
            [
              { opacity: 1, transform: 'scale(1)' },
              { opacity: BLOQUEO_OPACIDAD_INICIAL, transform: 'scale(' + BLOQUEO_ESCALA_INICIAL + ')' }
            ],
            { duration: BLOQUEO_DURACION_BODY_MS, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
          );
          animBody = anim;
          anim.onfinish = () => { if (animBody === anim) { animBody = null; anim.cancel(); } if (!desbloqueado) pausarCuerpo(true); }; // se queda con el estilo inicial
        } else pausarCuerpo(true);
      } else {
        ponerBodyInicial(); // al cargar: el body ya está en sus propiedades iniciales
        pausarCuerpo(true);
      }

      // ---- SECUENCIA DE LA BIENVENIDA (estilo iOS: todo con curvas de frenada larga) ----
      // 1) el logo nace enorme y casi invisible en el centro y se encoge hasta su tamaño mientras aparece
      // 2) con el logo ya quieto, el nombre se abre desde la derecha y el grupo (siempre centrado) empuja el logo hacia la izquierda
      // 3) entran la versión y la pista de deslizar
      // Arranca cuando la canción empieza a sonar (Dart espera a que termine de cargar la app).
      // FPS de la animación de la bienvenida (la usa la guía "Antes de comenzar..." para recomendar el nivel de blur)
      const fpsM = { n: 0, t0: 0, fin: 0, activo: false, oculto: false };
      function medirFpsBienvenida() {
        if (fpsM.activo) return;
        fpsM.activo = true; fpsM.t0 = fpsM.fin = performance.now();
        const paso = (t) => {
          if (document.hidden) fpsM.oculto = true;
          fpsM.n++; fpsM.fin = t;
          if (!desbloqueado && t - fpsM.t0 < 3500) requestAnimationFrame(paso); else fpsM.activo = false;
        };
        requestAnimationFrame(paso);
      }
      function fpsActual() {
        if (fpsCalentamiento !== null) return fpsCalentamiento;
        const dt = fpsM.fin - fpsM.t0;
        if (fpsM.oculto || dt < 700 || fpsM.n < 10) return null;
        return (fpsM.n - 1) / (dt / 1000);
      }
      function iniciarMarca() {
        if (marcaIniciada || desbloqueado || !bienvenida) return;
        marcaIniciada = true;
        medirFpsBienvenida();
        const logo = pantalla.querySelector('.tg-b-bv-logo'), caja = pantalla.querySelector('.tg-b-bv-caja'), nombre = pantalla.querySelector('.tg-b-bv-nombre');
        const sub = pantalla.querySelector('.tg-b-bv-sub'), pista = pantalla.querySelector('.tg-b-pista');
        if (!logo || !caja || !nombre) return;
        // el subtítulo alterna entre las dos frases cada BIENVENIDA_SUB_CAMBIO_MS (actualización: "¡Su extensión se ha actualizado!" ↔ "Versión X"; inicio: "¡Más hermoso que nunca!" ↔ "¡Bienvenido de vuelta!")
        const subA = pantalla.querySelector('.tg-b-bv-sub-a'), subB = pantalla.querySelector('.tg-b-bv-sub-b');
        function alternarSub() {
          if (desbloqueado || !pantalla.isConnected || !subA || !subB) return;
          subA.classList.toggle('tg-off');
          subB.classList.toggle('tg-off');
          setTimeout(alternarSub, BIENVENIDA_SUB_CAMBIO_MS);
        }
        if (sinMovimiento() || !logo.animate) { // sin animaciones: todo directo en su estado final
          logo.style.opacity = '1'; logo.style.transform = 'none'; caja.style.width = 'auto'; nombre.style.opacity = '1';
          nombre.querySelectorAll('.tg-b-bv-letra').forEach((l) => { l.style.opacity = '1'; });
          if (sub) sub.style.opacity = '0.85';
          if (pista) pista.style.opacity = '0.9';
          setTimeout(alternarSub, BIENVENIDA_SUB_CAMBIO_MS);
          return;
        }
        const SUAVE = 'cubic-bezier(0.22, 1, 0.36, 1)';   // frenada larga
        const HOJA = 'cubic-bezier(0.32, 0.72, 0, 1)';    // la curva de las hojas y pantallas de iOS

        // Animación de escala con rebote estilo iOS (simulando un spring overshoot)
        // En nivel de blur Baja/Media la animación no lleva filter(blur) (solo escala)
        const bvSinBlur = nivelBlur !== 'alta';
        logo.animate([
          bvSinBlur ? { transform: 'scale(10)' } : { transform: 'scale(10)', filter: 'blur(10px)', }, // Nace enorme (y borroso solo en Alta)
          bvSinBlur ? { transform: 'scale(1)' } : { transform: 'scale(1)', filter: 'none' }     // Se acomoda al tamaño final
        ], {
          duration: 1200,
          easing: 'cubic-bezier(0.175, 0.885, 0.32, 1)', // Curva elástica típica de iOS
          fill: 'both'
        });

        logo.animate([
          { opacity: 0 },
          { opacity: 1 }
        ], {
          duration: 700,
          delay: 0,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          fill: 'both'
        });
        setTimeout(() => {
          if (desbloqueado || !pantalla.isConnected) return;
          const ancho = caja.scrollWidth; // ancho natural del nombre (el grupo se mantiene centrado mientras crece)
          const aCaja = caja.animate([{ width: '0px' }, { width: ancho + 'px' }], { duration: 1200, easing: HOJA, fill: 'both' });
          aCaja.onfinish = () => { caja.style.width = 'auto'; aCaja.cancel(); };
          // LETRA POR LETRA: cada letra de "Gemini Vibes" sube desde abajo con rebote suave, una tras otra
          caja.style.overflow = 'visible'; // el recorte de la caja cortaría las letras mientras suben / rebotan (las letras ya nacen invisibles)
          nombre.style.opacity = '1';      // el contenedor se muestra; cada letra controla su propia opacidad
          const LETRA_ESCALONADO_MS = 75;  // retraso entre una letra y la siguiente
          const LETRA_DURACION_MS = 950;   // duración de cada letra
          nombre.querySelectorAll('.tg-b-bv-letra').forEach((letra, i) => {
            const bl = nivelBlur === 'alta'; // el blur de las letras solo existe en calidad Alta
            letra.animate([
              Object.assign({ opacity: 0, transform: 'translateY(0.9em)', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }, bl ? { filter: 'blur(10px)' } : {}),
              Object.assign({ opacity: 1, transform: 'translateY(-0.14em)', offset: 0.55, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' }, bl ? { filter: 'blur(0px)' } : {}), // se pasa un poco
              Object.assign({ opacity: 1, transform: 'translateY(0.04em)', offset: 0.8, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' }, bl ? { filter: 'blur(0px)' } : {}),   // rebota hacia abajo
              Object.assign({ opacity: 1, transform: 'translateY(0)' }, bl ? { filter: 'blur(0px)' } : {})                                                                  // se asienta
            ], { duration: LETRA_DURACION_MS, delay: 80 + i * LETRA_ESCALONADO_MS, fill: 'both' });
          });
          // SUBIDA SUAVE (sin rebote): logo + título (.tg-b-bv-marca) y subtítulo suben juntos un poco, con ease in-out.
          // Usa la propiedad "translate" (independiente de "transform"), así no pisa las animaciones de escala del logo ni la del subtítulo.
          const marcaEl = pantalla.querySelector('.tg-b-bv-marca');
          const subida = Math.max(28, Math.min(Math.round(window.innerHeight * 0.07), 64)); // px que sube el grupo (ajusta el 0.07 si lo quieres más o menos arriba)
          const reboteSubida = [{ translate: '0 0' }, { translate: '0 ' + (-subida) + 'px' }];
          const opcionesSubida = { duration: 1400, delay: 1200, easing: 'ease-in-out', fill: 'both' }; // delay 1200 = el mismo del fade del subtítulo: sube justo cuando aparece (antes se queda abajo)
          if (marcaEl && marcaEl.animate) marcaEl.animate(reboteSubida, opcionesSubida);
          if (sub && sub.animate) sub.animate(reboteSubida, opcionesSubida);
          if (sub) sub.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 0.85, transform: 'translateY(0)' }], { duration: 800, delay: 1200, easing: SUAVE, fill: 'both' });
          if (pista) pista.animate([{ opacity: 0 }, { opacity: 0.9 }], { duration: 800, delay: 2500, easing: 'ease-out', fill: 'both' });
          setTimeout(alternarSub, 1700 + BIENVENIDA_SUB_CAMBIO_MS); // 5 s después de que el subtítulo terminó de aparecer
        }, 1000);
      }

      function saltarALogin() {
        if (!paginas.length) { mostrarPin(); return; }
        pinYaPasado = true;
        irA(0);
      }
      // 1) deslizar hacia arriba (o Espacio): la pantalla de bloqueo sube y debajo aparece la de PIN
      let enPin = false;
      let pinUI = null;
      // ============================================================================================
      // PÁGINAS DESPUÉS DE LA BIENVENIDA (subir = siguiente, bajar = volver; Espacio = siguiente)
      //   PRIMERA VEZ:  bienvenida → [PIN si aplica] → "Antes de comenzar..." → pantalla de bloqueo (pregunta) → novedades → Gemini
      //   ACTUALIZACIÓN: bienvenida → [PIN si aplica] → novedades → Gemini
      // Las páginas se crean al visitarlas y se conservan, así al volver no se pierde lo que elegiste.
      // ============================================================================================
      const itemsNotas = () => String(TG_NOTAS_VERSION || '').split(/\r?\n/).map((l) => l.replace(/^\s*[•\-*]\s*/, '').trim()).filter(Boolean);
      const paginas = [];   // fábricas: cada una devuelve el elemento de la página
      const els = [];       // páginas ya creadas
      let idx = -1;         // -1 = bienvenida; 0.. = página actual
      let navegando = false;
      let loginOk = false;  // hay sesión de Google activa (lo actualiza la página de login)
      const loginBloquea = () => idx >= 0 && !!els[idx] && els[idx]._tgLogin === true && !loginOk;
      let pinYaPasado = false;
      let arrastrePg = null;
      const hint = () => h('div', { class: 'tg-b-pista' }, h('span', null, 'Desliza hacia arriba para continuar'));
      function acentoActual() { try { return burbujaCSS(burbuja, false); } catch (e) { return '#1a73e8'; } }
      function cabecera(titulo, sub) {
        const urlLogo = urlLogoGemini();
        return h('div', { class: 'tg-b-nv-cab' },
          urlLogo ? h('img', { class: 'tg-b-nv-logo', src: urlLogo, alt: '', draggable: 'false' }) : null,
          h('h2', { class: 'tg-b-nv-titulo' }, titulo),
          sub ? h('div', { class: 'tg-b-nv-version' }, sub) : null);
      }
      // ESCALA DE LAS TARJETAS: base 440px. En pantallas grandes (PC) todo el cuadro crece con zoom (--tg-esc), hasta 1.75x, sin pasarse del alto/ancho disponible.
      // En pantallas chicas (móvil) --tg-esc no existe (=1) y el tamaño lo decide solo el CSS (--tg-cuadro), como antes.
      const TARJETA_BASE_PX = 440, TARJETA_ALTO_RATIO = 1.6, TARJETA_ALTO_MIN_PX = 600, TARJETA_ESCALA_MAX = 1.75, TARJETA_PROPORCION_VMIN = 0.58;
      function ajustarEscalaTarjetas() {
        try {
          const w = window.innerWidth, hh = window.innerHeight;
          const altoBase = Math.max(TARJETA_BASE_PX * TARJETA_ALTO_RATIO, TARJETA_ALTO_MIN_PX);          // alto de la tarjeta sin escalar
          const libreAlto = hh * 0.93 - 88;                                                                // alto máximo que cabe (igual que el CSS)
          const escMaxima = Math.min((w - 32) / TARJETA_BASE_PX, libreAlto / altoBase, TARJETA_ESCALA_MAX);
          const escDeseada = Math.max(1, Math.min(w, hh) * TARJETA_PROPORCION_VMIN / TARJETA_BASE_PX);
          const esc = Math.min(escDeseada, escMaxima);
          if (esc > 1.001) { raiz.style.setProperty('--tg-esc', esc.toFixed(3)); raiz.style.setProperty('--tg-cuadro', TARJETA_BASE_PX + 'px'); raiz.style.setProperty('--tg-alto', altoBase + 'px'); }
          else { raiz.style.removeProperty('--tg-esc'); raiz.style.removeProperty('--tg-cuadro'); raiz.style.removeProperty('--tg-alto'); }
        } catch (e) { /* sin ventana */ }
      }
      window.addEventListener('resize', ajustarEscalaTarjetas);
      // degradado inferior: se enciende (clase tg-mas) mientras la zona con scroll de la tarjeta tenga más contenido abajo
      function vigilarScrollTarjeta(tarjeta) {
        const zona = tarjeta.querySelector('.tg-ob-scroll, .tg-b-nv-lista');
        if (!zona) return;
        const medir = () => tarjeta.classList.toggle('tg-mas', zona.scrollHeight - zona.scrollTop - zona.clientHeight > 6);
        zona.addEventListener('scroll', medir, { passive: true });
        window.addEventListener('resize', medir);
        if (window.ResizeObserver) { try { const ro = new ResizeObserver(medir); ro.observe(zona);[...zona.children].forEach((c) => ro.observe(c)); } catch (e) { /* sin ResizeObserver */ } }
        setTimeout(medir, 0); setTimeout(medir, 600); setTimeout(medir, 1500); // por si las imágenes terminan de cargar después
      }
      function paginaBase(tarjeta) {
        ajustarEscalaTarjetas();
        setTimeout(() => vigilarScrollTarjeta(tarjeta), 0);
        const caja = h('div', { class: 'tg-b-nv tg-nv-visible' }, tarjeta);
        caja.style.setProperty('--tg-nv-acento', acentoActual());
        return h('div', { class: 'tg-pg' }, caja, hint());
      }
      function irA(nuevo) {
        if (desbloqueado || navegando || nuevo === idx || nuevo < -1 || nuevo >= paginas.length || loginBloquea()) return;
        const avanzar = nuevo > idx;
        const actual = idx < 0 ? pantalla : els[idx];
        let destino = nuevo < 0 ? pantalla : els[nuevo];
        if (!destino) { // primera visita: nace debajo de la pantalla y sube
          destino = paginas[nuevo]();
          destino.classList.add('tg-abajo');
          raiz.appendChild(destino);
          els[nuevo] = destino;
          activarArrastrePagina(destino);
          void destino.offsetHeight;
        }
        navegando = true; setTimeout(() => { navegando = false; }, 450);
        // sale la actual
        actual.style.pointerEvents = 'none';
        actual.classList.remove('tg-arrastrando');
        actual.style.removeProperty('transform');
        if (actual === pantalla) pantalla.style.transition = 'transform 800ms cubic-bezier(0.32, 0.72, 0, 1)';
        actual.classList.add(avanzar ? 'tg-subiendo' : 'tg-abajo');
        // entra la destino
        destino.style.removeProperty('pointer-events');
        requestAnimationFrame(() => { destino.classList.remove('tg-abajo'); destino.classList.remove('tg-subiendo'); });
        idx = nuevo;
        const f = document.getElementById('tg-bloqueo-fondo');
        if (f) f.classList.toggle('tg-nv-atenuado', idx >= 0);
        window.addEventListener('keydown', alTeclear, true);
      }
      function siguientePagina() {
        if (desbloqueado || loginBloquea()) return;
        if (idx + 1 >= paginas.length) { desbloquear(); return; }
        irA(idx + 1);
      }
      function paginaAnterior() { if (idx >= 0) irA(idx - 1); }
      // mismo gesto que la bienvenida: deslizar hacia arriba (o flick) = siguiente; hacia abajo = volver
      function activarArrastrePagina(el) {
        el.addEventListener('pointerdown', (e) => {
          if (!e.isPrimary || e.button !== 0 || desbloqueado || navegando) return;
          if (el._tgLogin && !loginOk) return; // login obligatorio: la tarjeta no se arrastra
          const t = e.target;
          if (t && t.closest) {
            if (t.closest('button, input, label, a')) return; // los controles se tocan, no arrastran
            const ls = t.closest('.tg-b-nv-lista, .tg-ob-scroll');
            if (ls && ls.scrollHeight > ls.clientHeight + 1) return; // zonas con scroll propio
          }
          arrastrePg = { pointerId: e.pointerId, inicioY: e.clientY, distancia: 0, t: performance.now(), y: e.clientY, vel: 0 };
          el.classList.add('tg-arrastrando');
          el.setPointerCapture(e.pointerId);
        });
        el.addEventListener('pointermove', (e) => {
          if (!arrastrePg || e.pointerId !== arrastrePg.pointerId) return;
          arrastrePg.distancia = arrastrePg.inicioY - e.clientY; // + = arriba (siguiente), − = abajo (volver)
          const ahora = performance.now(), dt = ahora - arrastrePg.t;
          if (dt > 0) { arrastrePg.vel = (arrastrePg.y - e.clientY) / dt; arrastrePg.t = ahora; arrastrePg.y = e.clientY; }
          el.style.transform = 'translateY(' + (-arrastrePg.distancia) + 'px)';
        });
        const terminar = (e, permitir) => {
          if (!arrastrePg || e.pointerId !== arrastrePg.pointerId) return;
          if (permitir) arrastrePg.distancia = arrastrePg.inicioY - e.clientY;
          const distancia = arrastrePg.distancia, vel = arrastrePg.vel;
          arrastrePg = null;
          if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
          el.classList.remove('tg-arrastrando');
          el.style.removeProperty('transform');
          if (!permitir) return;
          if (distancia >= BLOQUEO_UMBRAL_PX() || (vel > BLOQUEO_FLICK_PX_MS && distancia > 30)) siguientePagina();
          else if (-distancia >= BLOQUEO_UMBRAL_PX() || (vel < -BLOQUEO_FLICK_PX_MS && -distancia > 30)) paginaAnterior();
        };
        el.addEventListener('pointerup', (e) => terminar(e, true));
        el.addEventListener('pointercancel', (e) => terminar(e, false));
      }

      // ---- PÁGINA: NOVEDADES ----
      function crearPaginaNovedades() {
        const lista = h('ul', { class: 'tg-b-nv-lista' }, itemsNotas().map((t) => h('li', null, t)));
        return paginaBase(h('div', { class: 'tg-b-nv-tarjeta' }, cabecera('Novedades de la actualización', 'Versión ' + TG_VERSION), lista));
      }

      // ---- PÁGINA FINAL: "Todo listo." (título letra por letra como el logo de inicio, subtítulo con fade) ----
      function crearPaginaFinal() {
        const estiloTxt = 'color:#fff;text-shadow:0 2px 10px rgba(0,0,0,0.4);';
        const letras = Array.from('Todo listo.').map((c) => h('span', { 'aria-hidden': 'true', style: 'display:inline-block;opacity:0;will-change:transform,opacity;' }, c === ' ' ? '\u00a0' : c));
        const titulo = h('div', { 'aria-label': 'Todo listo.', style: estiloTxt + 'font-size:clamp(34px,9vw,64px);font-weight:500;line-height:1.15;letter-spacing:-0.02em;white-space:nowrap;' }, letras);
        const sub = h('div', { style: estiloTxt + 'font-size:clamp(16px,2.2vw,24px);opacity:0;padding:0 24px;margin-top:12px;' }, '¡Es hora de sumergirte en tu propia estética!');
        const pagina = h('div', { class: 'tg-pg' },
          h('div', { style: 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;' }, titulo, sub), hint());
        const bl = nivelBlur === 'alta';
        setTimeout(() => { // espera a que la página termine de subir
          if (!pagina.isConnected) return;
          letras.forEach((letra, i) => {
            if (!letra.animate) { letra.style.opacity = '1'; return; }
            letra.animate([
              Object.assign({ opacity: 0, transform: 'translateY(0.9em)', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }, bl ? { filter: 'blur(10px)' } : {}),
              Object.assign({ opacity: 1, transform: 'translateY(-0.14em)', offset: 0.55, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' }, bl ? { filter: 'blur(0px)' } : {}),
              Object.assign({ opacity: 1, transform: 'translateY(0.04em)', offset: 0.8, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' }, bl ? { filter: 'blur(0px)' } : {}),
              Object.assign({ opacity: 1, transform: 'translateY(0)' }, bl ? { filter: 'blur(0px)' } : {})
            ], { duration: 950, delay: i * 75, fill: 'both' });
          });
          if (sub.animate) sub.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 0.85, transform: 'translateY(0)' }], { duration: 800, delay: 11 * 75 + 500, easing: 'ease-out', fill: 'both' });
          else sub.style.opacity = '0.85';
        }, 500);
        return pagina;
      }

      // ---- PÁGINA: "Antes de comenzar..." (fondos, burbuja, rendimiento) ----
      const OB_COLORES = [
        { n: 'Azul', h: 221, s: 100 }, { n: 'Violeta', h: 265, s: 85 }, { n: 'Rosa', h: 330, s: 85 }, { n: 'Rojo', h: 3, s: 85 },
        { n: 'Naranja', h: 24, s: 95 }, { n: 'Ámbar', h: 44, s: 95 }, { n: 'Verde', h: 145, s: 65 }, { n: 'Turquesa', h: 174, s: 80 },
        { n: 'Cian', h: 195, s: 90 }, { n: 'Gris', h: 215, s: 0 }
      ];
      // nivel de blur recomendado: RAM del teléfono (navigator.deviceMemory) y FPS medidos en la animación de la bienvenida; manda el más bajo
      function recomendarBlur() {
        const ram = Number(navigator.deviceMemory) || 4, nuc = navigator.hardwareConcurrency || 4, fps = fpsActual();
        let r = ram <= 2 ? 0 : (ram <= 4 && !(nuc >= 8)) ? 1 : 2;
        if (fps !== null) r = Math.min(r, fps < 30 ? 0 : fps < 48 ? 1 : 2);
        return { nivel: ['baja', 'media', 'alta'][r], fps: fps, ram: ram };
      }
      function elegirArchivoFondo(destino) {
        const inp = document.createElement('input');
        inp.type = 'file'; inp.accept = 'image/*,video/*,.gif'; inp.setAttribute('data-tg', ''); inp.style.display = 'none';
        raiz.appendChild(inp); // fuera del body: el body está inert mientras dura la bienvenida
        inp.addEventListener('change', () => {
          const f = inp.files && inp.files[0];
          inp.remove();
          if (!f) return;
          try {
            const dt = new DataTransfer(); dt.items.add(f);
            const objetivo = destino === 'gemini' ? fileInput : bloqueoFileInput; // reutiliza los mismos manejadores del panel Personalizar
            objetivo.files = dt.files;
            objetivo.dispatchEvent(new Event('change'));
          } catch (e) { console.warn('[tg] no se pudo aplicar el fondo elegido:', e); }
        });
        inp.click();
      }
      function crearPaginaOnboarding() {
        const prevG = h('button', { class: 'tg-ob-prev', type: 'button', 'aria-label': 'Cambiar el fondo de la pantalla de Gemini' },
          h('span', { class: 'tg-ob-mini-u' }), h('span', { class: 'tg-ob-mini-i' }), h('span', { class: 'tg-ob-cambiar' }, 'Cambiar'));
        const prevB = h('button', { class: 'tg-ob-prev', type: 'button', 'aria-label': 'Cambiar el fondo de la pantalla de bloqueo' },
          h('span', { class: 'tg-ob-hora' }, '9:41'), h('span', { class: 'tg-ob-cambiar' }, 'Cambiar'));
        const resetG = h('button', { class: 'tg-ob-reset', type: 'button', hidden: true }, 'Fondo por defecto');
        const resetB = h('button', { class: 'tg-ob-reset', type: 'button', hidden: true }, 'Fondo por defecto');
        const miniU = prevG.querySelector('.tg-ob-mini-u');
        const pintarFondosOb = () => {
          if (!prevG.isConnected) return;
          // Gemini: lo que hay puesto de verdad (si el usuario no cambió nada, es el fondo por defecto ADAPTATIVO: horizontal/vertical según la pantalla)
          if (!fondoGeminiActual && hayFondoDefecto()) aplicarFondoPorDefecto(false); // por si aún no había entrado
          if (fondoGeminiActual) ponerMedio(prevG, fondoGeminiActual, fondoGeminiTipo);
          else ponerMedio(prevG, urlFondoDefecto(true) || urlFondoDefecto(false), 'imagen');
          ponerMedio(prevB, bloqueoFondoPersonalizado || urlFondoBloqueoDefecto(), bloqueoFondoPersonalizado ? bloqueoFondoTipo : 'imagen');
          resetG.hidden = fondoPorDefecto || !hayFondoDefecto(); // solo se ofrece si el fondo actual es uno propio
          resetB.hidden = !bloqueoFondoPersonalizado;
        };
        resetG.addEventListener('click', () => { restablecerFondoGemini(); pintarFondosOb(); });
        resetB.addEventListener('click', () => {
          bloqueoFondoPersonalizado = ''; bloqueoFondoTipo = 'imagen';
          aplicarFondoBloqueo(document.getElementById('tg-bloqueo-fondo'));
          bdBorrar('bloqueo').catch(() => { }); liberarUrlVideo('bloqueo');
          const alm = almacenLocal();
          if (alm) alm.remove(['geminiFondoBloqueo', 'geminiFondoBloqueoTipo']);
          pintarFondosOb();
        });
        prevG.addEventListener('click', () => elegirArchivoFondo('gemini'));
        prevB.addEventListener('click', () => elegirArchivoFondo('bloqueo'));
        document.addEventListener('tg-fondos-cambiados', pintarFondosOb);

        // burbuja
        const vista = h('div', { class: 'tg-ob-burb' }, 'Así se verán tus mensajes');
        const botonesColor = OB_COLORES.map((c) => {
          const b = h('button', { class: 'tg-ob-color', type: 'button', 'aria-label': c.n, 'aria-pressed': 'false' });
          b.style.background = 'hsl(' + c.h + ', ' + c.s + '%, 50%)';
          b.addEventListener('click', () => { burbuja.h = c.h; burbuja.s = c.s; burbuja.tono = 50; aplicarBurbuja(true); pintarBurbujaOb(); });
          b._c = c; return b;
        });
        function pintarBurbujaOb() {
          vista.style.background = burbujaCSS(burbuja, true);
          vista.style.color = burbujaTexto(burbuja);
          if (miniU) miniU.style.background = burbujaCSS(burbuja, true);
          botonesColor.forEach((b) => b.setAttribute('aria-pressed', (burbujaPers && b._c.h === burbuja.h && b._c.s === burbuja.s) || (!burbujaPers && b._c.h === BURBUJA_BASE.h) ? 'true' : 'false'));
          const ac = acentoActual(); document.querySelectorAll('.tg-pg .tg-b-nv').forEach((c) => c.style.setProperty('--tg-nv-acento', ac)); // TODAS las tarjetas ya creadas (también las que no son esta)
        }

        // rendimiento (blur)
        const rec = recomendarBlur();
        const NOMBRES = { baja: ['Bajo', 'Sin blur'], media: ['Medio', 'Blur ligero'], alta: ['Alto', 'Blur completo'] };
        const botonesNivel = ['baja', 'media', 'alta'].map((n) => {
          const b = h('button', { class: 'tg-ob-opt', type: 'button', 'aria-pressed': 'false' }, NOMBRES[n][0], h('small', null, NOMBRES[n][1] + (n === rec.nivel ? ' · auto' : '')));
          b.addEventListener('click', () => { cambiarNivelBlur(n); pintarNivel(); });
          b._n = n; return b;
        });
        const pintarNivel = () => botonesNivel.forEach((b) => b.setAttribute('aria-pressed', b._n === nivelBlur ? 'true' : 'false'));
        if (!nivelBlurExplicito) cambiarNivelBlur(rec.nivel); // primera vez: se ajusta solo según el teléfono
        const nota = 'Recomendado para tu teléfono: ' + NOMBRES[rec.nivel][0] + ' · ' + (rec.fps !== null ? Math.round(rec.fps) + ' FPS en la animación' : 'FPS sin medir') + ' · ' + (navigator.deviceMemory ? '~' + navigator.deviceMemory + ' GB de RAM' : 'RAM desconocida');

        const scroll = h('div', { class: 'tg-ob-scroll' },
          h('div', { class: 'tg-ob-sec' },
            h('h3', { class: 'tg-ob-h' }, 'Fondo de pantalla'),
            h('p', { class: 'tg-ob-p' }, 'Toca una vista previa para elegir una imagen, GIF o video.'),
            h('div', { class: 'tg-ob-fondos' },
              h('div', { class: 'tg-ob-col' }, prevG, h('span', null, 'Pantalla de Gemini'), resetG),
              h('div', { class: 'tg-ob-col' }, prevB, h('span', null, 'Pantalla de bloqueo'), resetB))),
          h('div', { class: 'tg-ob-sec' },
            h('h3', { class: 'tg-ob-h' }, 'Color de tu burbuja'),
            h('p', { class: 'tg-ob-p' }, 'Así se verán tus mensajes en el chat.'),
            h('div', { class: 'tg-ob-colores' }, botonesColor), vista),
          h('div', { class: 'tg-ob-sec' },
            h('h3', { class: 'tg-ob-h' }, 'Rendimiento (blur)'),
            h('p', { class: 'tg-ob-p' }, 'Si tu teléfono va justo, un nivel más bajo se siente más fluido.'),
            h('div', { class: 'tg-ob-seg' }, botonesNivel),
            h('div', { class: 'tg-ob-nota' }, nota)));
        const pagina = paginaBase(h('div', { class: 'tg-b-nv-tarjeta tg-ob-tarjeta' },
          cabecera('Antes de comenzar...', 'Personaliza tu experiencia para tener una buena primera impresión.'),
          scroll));
        // al estar ya dentro del DOM de la página, se pinta todo
        Promise.resolve().then(() => { pintarFondosOb(); pintarBurbujaOb(); pintarNivel(); });
        setTimeout(pintarFondosOb, 700); // por si el fondo por defecto termina de cargar un instante después
        return pagina;
      }

      // ---- PÁGINA: ¿pantalla de bloqueo? ----
      function crearPaginaBloqueoPregunta() {
        const si = h('button', { class: 'tg-ob-grande', type: 'button', 'aria-pressed': 'false' }, 'Sí, activarla', h('small', null, 'Pide un PIN de 4 dígitos al abrir Gemini.'));
        const no = h('button', { class: 'tg-ob-grande', type: 'button', 'aria-pressed': 'false' }, 'Ahora no', h('small', null, 'Entras directo, sin PIN.'));
        const pintar = () => { const a = bloqueoActivoGuardado(); si.setAttribute('aria-pressed', a ? 'true' : 'false'); no.setAttribute('aria-pressed', a ? 'false' : 'true'); };
        // "Sí": si todavía no hay PIN, se superpone la pantalla de PIN para crearlo ahora (dos veces). Si lo cancelas, vuelve a "Ahora no".
        let pinCrear = null;
        const cerrarPinCrear = () => { if (pinCrear) { pinCrear.cerrar(true); pinCrear = null; } window.addEventListener('keydown', alTeclear, true); };
        si.addEventListener('click', () => {
          if (pinCrear) return;
          if (bloqueoPinHash) { guardarBloqueoActivo(true); pintar(); return; } // ya hay un PIN creado: solo se activa
          window.removeEventListener('keydown', alTeclear, true); // mientras se crea el PIN, Espacio/Esc no mueven las páginas
          pinCrear = crearPantallaPin({
            alCorrecto: () => { cerrarPinCrear(); guardarBloqueoActivo(true); pintar(); pintarPin(); },
            alVolver: () => { cerrarPinCrear(); guardarBloqueoActivo(false); pintar(); }
          });
          const el = document.getElementById('tg-pin'); if (el) el.classList.add('tg-pin-sobre'); // por encima de las tarjetas
        });
        no.addEventListener('click', () => { guardarBloqueoActivo(false); pintar(); });
        // CAMBIAR PIN: solo aparece cuando ya hay un PIN creado; repite el procedimiento de crearlo (2 veces) SIN pedir el actual.
        // Si lo cancelas, el PIN anterior se conserva (solo se guarda al confirmar los dos códigos).
        const cambiar = h('button', { class: 'tg-ob-grande', type: 'button', hidden: true }, 'Cambiar PIN', h('small', null, 'Crea un código nuevo.'));
        const notaPin1 = h('div', { class: 'tg-ob-nota' }, NOTA_PIN_1);
        const notaPin2 = h('div', { class: 'tg-ob-nota' }, NOTA_PIN_2);
        const pintarPin = () => { const hay = !!bloqueoPinHash; cambiar.hidden = !hay; };
        cambiar.addEventListener('click', () => {
          if (pinCrear) return;
          window.removeEventListener('keydown', alTeclear, true);
          pinCrear = crearPantallaPin({
            forzarCrear: true,
            alCorrecto: () => { cerrarPinCrear(); pintarPin(); },
            alVolver: () => { cerrarPinCrear(); pintarPin(); } // cancelar: se queda el PIN anterior y el estado del bloqueo no cambia
          });
          const el = document.getElementById('tg-pin'); if (el) el.classList.add('tg-pin-sobre');
        });
        pintar(); pintarPin();
        return paginaBase(h('div', { class: 'tg-b-nv-tarjeta tg-ob-tarjeta' },
          cabecera('¿Quieres pantalla de bloqueo?', 'Protege tu chat con un PIN de 4 dígitos. Si eliges «Sí», lo creas ahora. Puedes cambiarlo cuando quieras en Personalizar.'),
          h('div', { class: 'tg-ob-scroll' }, si, cambiar, no, notaPin1, notaPin2)));
      }

      // ---- PÁGINA: INICIO DE SESIÓN OBLIGATORIO (Google) ----
      // Va justo después de deslizar la bienvenida y antes de "Antes de comenzar...". No se puede saltar: irA/siguientePagina/arrastre/teclado
      // quedan bloqueados mientras NO haya una sesión de Google ACTIVA en el DOM (se vuelve a comprobar en vivo; el flag de localStorage solo evita repetirla).
      const LOGIN_LS = 'tg-login-ok';
      const RETORNO_LS = 'tg-login-retorno'; // se pone al ir a Google; al volver, la bienvenida se salta y se muestra la tarjeta de la cuenta
      const loginGuardado = () => { try { return localStorage.getItem(LOGIN_LS) === '1'; } catch (e) { return false; } };
      function leerSesionGoogle() {
        try {
          const a = document.querySelector('a[href*="accounts.google.com/SignOutOptions"], a[aria-label^="Cuenta de Google"], a[aria-label^="Google Account"]');
          if (!a) return null;
          const lbl = (a.getAttribute('aria-label') || '').replace(/\s+/g, ' ');
          const m = lbl.match(/:\s*(.*?)\s*\(([^)]+@[^)]+)\)/);
          const img = a.querySelector('.gb_me img, img');
          return { nombre: (m && m[1]) || (lbl.split(':')[1] || '').trim() || 'amigo', foto: img && img.src && !/al-icon\.png/.test(img.src) ? img.src : '' };
        } catch (e) { return null; }
      }
      function crearPaginaLogin() {
        const url = (u) => 'https://accounts.google.com/' + u + 'continue=' + encodeURIComponent(location.href);
        const estilo = h('style', null,
          '.tg-lg-centrado{justify-content:center!important}.tg-lg-centrado .tg-ob-scroll{flex:none!important;overflow:visible!important}.tg-lg{width:100%;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;padding:4px 2px}' +
          '.tg-lg-av{width:clamp(72px,22vw,104px);aspect-ratio:1;border-radius:50%;object-fit:cover;display:flex;align-items:center;justify-content:center;background:var(--tg-nv-acento,#1a73e8);color:#fff;font-size:40px;font-weight:600}' +
          '.tg-lg h3{margin:0;font-size:clamp(18px,5vw,22px)}.tg-lg p{margin:0;font-size:14px;opacity:.8}' +
          '.tg-lg input{width:100%;box-sizing:border-box;padding:12px 14px;border-radius:14px;border:1px solid rgba(0,0,0,.25);font:inherit;font-size:15px;background:#fff;color:#1f1f1f}' +
          '.tg-lg .tg-ob-grande{text-align:center}@keyframes tgLgFade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}.tg-lg>*{animation:tgLgFade .7s ease both}');
        const vista = h('div', { class: 'tg-lg' }, h('p', null, 'Comprobando sesión…'));
        const pagina = paginaBase(h('div', { class: 'tg-b-nv-tarjeta tg-ob-tarjeta' },
          cabecera('Inicia sesión', 'Deberás ingresar manualmente tu correo y tu contraseña debido a las políticas de seguridad de Google.'), h('div', { class: 'tg-ob-scroll', style: 'display:flex;flex-direction:column;justify-content:center' }, estilo, vista)));
        pagina._tgLogin = true;
        const pista = pagina.querySelector('.tg-b-pista'); if (pista) pista.style.display = 'none';

        const tarjeta = pagina.querySelector('.tg-b-nv-tarjeta');
        tarjeta.classList.add('tg-lg-centrado'); // también centrada mientras se comprueba la sesión
        const pintarSesion = (s) => {
          vista.textContent = ''; tarjeta.classList.remove('tg-lg-centrado');
          const av = s.foto ? h('img', { class: 'tg-lg-av', src: s.foto, alt: '', draggable: 'false', referrerpolicy: 'no-referrer' }) : h('div', { class: 'tg-lg-av' }, (s.nombre[0] || '?').toUpperCase());
          vista.append(av, h('h3', null, '¡En hora buena ' + s.nombre + '!'), h('p', null, 'Gracias por instalar la extensión, ¡te lo agradezco de verdad!'));
          if (pista) pista.style.display = '';
        };
        const pintarSinSesion = () => {
          vista.textContent = ''; tarjeta.classList.add('tg-lg-centrado'); // sin sesión: encabezado + botón centrados juntos
          const b = h('button', { class: 'tg-ob-grande', type: 'button' }, 'Iniciar sesión');
          b.addEventListener('click', () => {
            try { localStorage.setItem(RETORNO_LS, '1'); } catch (e) { }
            try { if (window.flutter_inappwebview) window.flutter_inappwebview.callHandler('audioBienvenida', 'mantener'); } catch (e) { } // la música no se pausa al salir de la página
            location.href = 'https://accounts.google.com/ServiceLogin?continue=' + encodeURIComponent(location.href); // página oficial de Google, directo
          });
          vista.append(b);
        };
        let estado = '', t0 = Date.now();
        const avisarListo = () => { try { if (RETORNO_LOGIN && window.flutter_inappwebview) window.flutter_inappwebview.callHandler('tgLoginListo'); } catch (e) { } }; // Dart quita la pantalla de carga
        const ok = (s) => { estado = 'ok'; loginOk = true; try { localStorage.setItem(LOGIN_LS, '1'); } catch (e) { } pintarSesion(s); setTimeout(avisarListo, 150); };
        const ciclo = setInterval(() => {
          if (!pagina.isConnected && Date.now() - t0 > 3000) { clearInterval(ciclo); return; }
          const s = leerSesionGoogle();
          if (s) {
            if (estado !== 'ok') ok(s);
          } else if (estado !== 'no' && Date.now() - t0 > 2500) { // el encabezado de Google tarda en pintarse: se espera antes de dar por "sin sesión"
            estado = 'no'; loginOk = false; try { localStorage.removeItem(LOGIN_LS); } catch (e) { } pintarSinSesion(); avisarListo();
          }
        }, 500);
        return pagina;
      }

      if (PRIMERA_VEZ) { paginas.push(crearPaginaOnboarding, crearPaginaBloqueoPregunta); }
      if (esActualizacion && itemsNotas().length) paginas.push(crearPaginaNovedades);
      if (esActualizacion) paginas.push(crearPaginaFinal); // última pantalla: "Todo listo."
      if (esActualizacion && (PRIMERA_VEZ || !loginGuardado())) paginas.unshift(crearPaginaLogin); // la 1.ª tras la bienvenida

      // BIENVENIDA + PIN correcto: se cierra el PIN y sube la primera página (todavía falta deslizar para entrar)
      function pinCorrectoBienvenida() {
        if (!enPin || desbloqueado) return;
        enPin = false;
        if (pinUI) { pinUI.cerrar(true); pinUI = null; }
        window.addEventListener('keydown', alTeclear, true);
        pinYaPasado = true;
        siguientePagina();
      }
      function mostrarPin() {
        if (enPin || desbloqueado) return;
        if (idx >= 0) { siguientePagina(); return; } // ya en las páginas (Espacio): siguiente
        if (bienvenida === 'inicio' && !MOSTRAR_PANTALLA_BLOQUEO) { desbloquear(); return; } // bienvenida de inicio sin bloqueo activado: sin PIN, entra a Gemini
        // bienvenida SIN pantalla de bloqueo activada: sin PIN, directo a las novedades
        if (esActualizacion && (!MOSTRAR_PANTALLA_BLOQUEO || pinYaPasado)) { siguientePagina(); return; } // (si ya pasó el PIN y volvió a la bienvenida, no se pide otra vez)
        enPin = true;
        pantalla.classList.remove('tg-arrastrando');
        pantalla.style.removeProperty('transform');
        pantalla.style.pointerEvents = 'none';
        pantalla.classList.add('tg-subiendo');
        window.removeEventListener('keydown', alTeclear, true);
        pinUI = crearPantallaPin({ alCorrecto: esActualizacion ? pinCorrectoBienvenida : desbloquear, alVolver: volverABloqueo });
      }
      // ESC en la pantalla de PIN: la pantalla de bloqueo vuelve a bajar
      function volverABloqueo() {
        if (!enPin || desbloqueado) return;
        enPin = false;
        if (pinUI) { pinUI.cerrar(true); pinUI = null; }
        pantalla.classList.remove('tg-subiendo');
        pantalla.style.removeProperty('pointer-events');
        window.addEventListener('keydown', alTeclear, true);
      }
      // 2) PIN correcto: el body entra desde sus propiedades iniciales hasta lo normal
      function desbloquear() {
        if (desbloqueado) return;
        desbloqueado = true;
        alinearVideoFondoGemini(); // el video de fondo de Gemini sigue por donde va el de la bienvenida (no se reinicia)
        if (audio) audio.detener();
        if (PRIMERA_VEZ) guardarOnboardingVisto();
        if (esActualizacion) guardarFixVisto(TG_FIX); // ya la viste: se actualiza el fix visto (la bienvenida no vuelve a salir)
        pausarCuerpo(false);           // el body vuelve a pintarse para la animación de entrada
        fijarPantallaBloqueada(false);  // y todo lo demás se reanuda
        pantalla.classList.remove('tg-arrastrando');
        pantalla.style.removeProperty('transform');
        window.removeEventListener('keydown', alTeclear, true);
        window.removeEventListener('keyup', bloquearTecla, true);
        window.removeEventListener('keypress', bloquearTecla, true);
        clearTimeout(relojId);
        ponerInert(false);
        if (pinUI) { pinUI.cerrar(true); pinUI = null; }
        alinearAlInstante();
        const conVideo = fondoBienvenidaEsVideo(); // el fondo de la bienvenida es un video: transición suave de 1 s; con fotos, como antes
        animarBody(BLOQUEO_ESCALA_INICIAL, 1, BLOQUEO_OPACIDAD_INICIAL, 1, quitarBodyInicial, conVideo);
        if (conVideo) transicionFondoBienvenida(); // el fondo de la bienvenida se ajusta a la pantalla, pierde el desenfoque y se desvanece
        // (el estilo inicial sigue puesto hasta que termina la animación; la animación lo tapa sin saltos)
        pantalla.classList.add('tg-subiendo');
        els.forEach((nv, i) => {
          if (!nv) return;
          nv.classList.remove('tg-arrastrando');
          nv.style.removeProperty('transform');
          nv.classList.remove('tg-abajo');
          nv.classList.add('tg-subiendo');
          setTimeout(() => nv.remove(), 900);
        });
        setTimeout(() => {
          pantalla.remove();
          raiz.classList.remove('tg-bloqueado');
          bloqueado = false;
        }, Math.max(BLOQUEO_DURACION_MS, 400) + 80);
      }

      // DESLIZAR HACIA ARRIBA: basta con subir ~18 % de la pantalla (entre 70 y 150 px), o dar un "flick" rápido
      const BLOQUEO_FLICK_PX_MS = 0.45;
      const BLOQUEO_UMBRAL_PX = () => Math.max(70, Math.min(window.innerHeight * 0.18, 150));
      let arrastre = null;
      pantalla.addEventListener('pointerdown', (e) => {
        if (!e.isPrimary || e.button !== 0 || desbloqueado || enPin) return;
        const ls = e.target && e.target.closest ? e.target.closest('.tg-b-nv-lista') : null;
        if (ls && ls.scrollHeight > ls.clientHeight + 1) return; // la lista de novedades se desplaza sola (scroll), no arrastra la pantalla
        arrastre = { pointerId: e.pointerId, inicioY: e.clientY, distancia: 0, t: performance.now(), y: e.clientY, vel: 0 };
        pantalla.classList.add('tg-arrastrando');
        pantalla.setPointerCapture(e.pointerId);
      });
      pantalla.addEventListener('pointermove', (e) => {
        if (!arrastre || e.pointerId !== arrastre.pointerId) return;
        arrastre.distancia = Math.max(0, arrastre.inicioY - e.clientY);
        const ahora = performance.now(), dt = ahora - arrastre.t;
        if (dt > 0) { arrastre.vel = (arrastre.y - e.clientY) / dt; arrastre.t = ahora; arrastre.y = e.clientY; } // px/ms hacia arriba
        pantalla.style.transform = 'translateY(-' + arrastre.distancia + 'px)';
      });
      function terminarArrastre(e, permitirDesbloqueo) {
        if (!arrastre || e.pointerId !== arrastre.pointerId) return;
        if (permitirDesbloqueo) arrastre.distancia = Math.max(0, arrastre.inicioY - e.clientY);
        const distancia = arrastre.distancia;
        const arrastre_vel = arrastre.vel;
        arrastre = null;
        if (pantalla.hasPointerCapture(e.pointerId)) pantalla.releasePointerCapture(e.pointerId);
        pantalla.classList.remove('tg-arrastrando');
        pantalla.style.removeProperty('transform');
        const vel = arrastre_vel;
        if (permitirDesbloqueo && (distancia >= BLOQUEO_UMBRAL_PX() || (vel > BLOQUEO_FLICK_PX_MS && distancia > 30))) mostrarPin();
      }
      pantalla.addEventListener('pointerup', (e) => terminarArrastre(e, true));
      pantalla.addEventListener('pointercancel', (e) => terminarArrastre(e, false));

      const enFormLogin = (e) => { try { const o = (e.composedPath && e.composedPath()[0]) || e.target; return !!(o && o.closest && o.closest('.tg-lg-form')); } catch (x) { return false; } }; // permite escribir el correo
      function bloquearTecla(e) { if (enFormLogin(e)) return; e.preventDefault(); e.stopImmediatePropagation(); }
      function alTeclear(e) {
        if (enFormLogin(e)) return;
        // solo ESPACIO desbloquea; el resto de teclas no llega a la página
        if (e.code === 'Space' || e.key === ' ') {
          if (!e.repeat) mostrarPin();
        }
        e.preventDefault();
        e.stopImmediatePropagation();
      }
      window.addEventListener('keydown', alTeclear, true);
      window.addEventListener('keyup', bloquearTecla, true);
      window.addEventListener('keypress', bloquearTecla, true);
    }

    // ALT + L: vuelve a bloquear la pantalla (solo si no está ya bloqueada)
    window.addEventListener('keydown', (e) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && (e.code === 'KeyL' || (e.key || '').toLowerCase() === 'l')) {
        if (bloqueado || !vibesOn || !MOSTRAR_PANTALLA_BLOQUEO) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        bloquear(true);
      }
    }, true);

    // BLOQUEAR AL PERDER EL FOCO
    // Se vuelve a poner la pantalla de bloqueo (sin animación, nadie la ve) cuando:
    //  - cambias de pestaña o minimizas (la página pasa a estar oculta), o
    //  - la ventana pierde el foco (Alt+Tab, clic en otra ventana o en la barra de direcciones).
    // Excepciones: el foco pasa a un iframe de la propia página, o hubo un clic/toque en la página justo antes (selector de archivos
    // del sistema: "Subir archivos", "Cambiar fondo"...). BLOQUEO_FOCO_GRACIA_MS = 0 desactiva esa excepción.
    const BLOQUEO_FOCO_GRACIA_MS = 800;
    let ultimaInteraccion = -1e9;
    ['pointerdown', 'mousedown', 'touchstart'].forEach((ev) =>
      window.addEventListener(ev, () => { ultimaInteraccion = performance.now(); }, { capture: true, passive: true }));
    function bloquearPorFoco() {
      if (bloqueado || !vibesOn || !MOSTRAR_PANTALLA_BLOQUEO) return; // sin bloqueo activado (solo bienvenida) no se vuelve a bloquear
      bloquear(false);
    }
    window.addEventListener('blur', (e) => {
      if (e.target !== window) return;
      if (BLOQUEO_FOCO_GRACIA_MS > 0 && performance.now() - ultimaInteraccion < BLOQUEO_FOCO_GRACIA_MS) return;
      setTimeout(() => { if (!document.hasFocus()) bloquearPorFoco(); }, 0); // si el foco fue a un iframe, el documento sigue con foco
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden) bloquearPorFoco(); });

    // al cargar la página por primera vez: bienvenida de ACTUALIZACIÓN si el kernel cambió; si no, bienvenida de INICIO si "Mostrar bienvenida" está activo;
    // si no, la pantalla del reloj (solo llegamos aquí con el bloqueo activado)
    const iniciarBienvenida = () => bloquear(false, BIENVENIDA_PENDIENTE ? 'actualizacion' : (MOSTRAR_BIENVENIDA ? 'inicio' : false));
    // CALENTAMIENTO (solo app móvil, primera vez): detrás de la pantalla de carga negra corre la página de Gemini COMPLETA (calidad alta, sin bienvenida)
    // durante CALENTAMIENTO_MS y se miden los FPS reales; después se monta solo la bienvenida. Así la recomendación de calidad no sale inflada por una página vacía.
    const CALENTAMIENTO_MS = 6000, CALENTAMIENTO_DESCARTE_MS = 1500; // el arranque (primeros 1.5 s) no cuenta
    if (PRIMERA_VEZ && ES_APP_FLUTTER && !RETORNO_LOGIN && window.flutter_inappwebview && window.flutter_inappwebview.callHandler) {
      try { window.flutter_inappwebview.callHandler('audioBienvenida', 'calentando'); } catch (e) { }
      let n = 0, t0 = 0, tFin = 0, oculto = false;
      const inicio = performance.now();
      const paso = (t) => {
        if (document.hidden) oculto = true;
        if (t - inicio >= CALENTAMIENTO_DESCARTE_MS) { if (!t0) t0 = t; else n++; tFin = t; }
        if (t - inicio < CALENTAMIENTO_MS) { requestAnimationFrame(paso); return; }
        const dt = tFin - t0;
        if (!oculto && dt > 1000 && n > 10) fpsCalentamiento = n / (dt / 1000);
        iniciarBienvenida();
      };
      requestAnimationFrame(paso);
    } else iniciarBienvenida();
  })();

  // Input tipo file oculto (lo abre el ítem "Cambiar fondo" del menú de ajustes)
  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*,video/*,.gif';
  fileInput.setAttribute('data-tg', ''); // input de la extensión: los borradores NUNCA lo usan
  fileInput.style.display = 'none';
  document.body.appendChild(fileInput);

  const bloqueoFileInput = document.createElement('input');
  bloqueoFileInput.type = 'file';
  bloqueoFileInput.accept = 'image/*,video/*,.gif';
  bloqueoFileInput.setAttribute('data-tg', '');
  bloqueoFileInput.style.display = 'none';
  document.body.appendChild(bloqueoFileInput);
  // CARGA DIFERIDA (solo app móvil y solo si sale la bienvenida): al abrir solo se dibuja la bienvenida. Las hojas de estilo del resto
  // se aplican cuando empiezas a deslizar (una por fotograma, para no trabar el gesto) y, como tope, al desbloquear.
  // En PC (extensión de Chrome) o sin bienvenida corre todo al instante, igual que antes.
  const colaDiferida = [];
  let colaPlanificada = false;
  function vaciarColaDiferida(toda) {
    colaPlanificada = false;
    while (colaDiferida.length) {
      const fn = colaDiferida.shift();
      try { fn(); } catch (e) { console.warn('[tg] carga diferida:', e); }
      if (!toda) { if (colaDiferida.length) { colaPlanificada = true; requestAnimationFrame(() => vaciarColaDiferida(false)); } return; }
    }
  }
  function despuesDeBienvenida(fn) {
    if (!(ES_APP_FLUTTER && pantallaBloqueada && (BIENVENIDA_PENDIENTE || MOSTRAR_BIENVENIDA))) { fn(); return; }
    colaDiferida.push(fn);
  }
  despuesDeBienvenida(function () {
    const est = document.createElement('style');
    est.id = 'tg-burbuja-style';
    est.textContent = `
      html.tg-burbuja-pers .user-query-bubble-with-background {
        background-color: var(--tg-burbuja-bg) !important;
        color: var(--tg-burbuja-texto) !important;
      }
      html.tg-burbuja-pers .user-query-bubble-with-background *:not(img):not(svg):not(path) {
        color: var(--tg-burbuja-texto) !important;
      }
    `;
    document.head.appendChild(est);
  });

  // Cargar preferencias guardadas / inyectadas
  prefsLeer(['geminiFondo', 'geminiFondoBloqueo', 'geminiTema', 'geminiPinBloqueo', 'geminiBurbuja', 'geminiBloqueoActivo', 'geminiBienvenidaActiva', 'geminiFondoTipo', 'geminiFondoBloqueoTipo', 'geminiBlurNivel', 'geminiPerfil', 'geminiSinBlur', 'geminiSinFade', 'geminiLenis', 'geminiVibesActivo'], function (r) { aplicarPreferencias(r); asegurarFondoPorDefecto(r); });

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    fileInput.value = '';
    if (!file) return;
    if (esVideoArchivo(file)) { cambiarFondoVideo(file, 'gemini'); return; }

    const reader = new FileReader();
    reader.onload = function (evt) {
      const base64Data = evt.target.result;
      if (typeof base64Data !== 'string') {
        console.error('No se pudo leer la imagen de fondo seleccionada.');
        return;
      }
      aplicarFondo(base64Data, 'imagen');
      bdBorrar('gemini').catch(() => { }); // si antes había un video, se libera
      liberarUrlVideo('gemini');

      const alm = almacenLocal();
      if (alm) {
        alm.set({ geminiFondo: base64Data, geminiFondoTipo: 'imagen' }, function () {
          if (errorAlmacen()) {
            console.error('No se pudo guardar la imagen de fondo:', errorAlmacen().message);
          }
        });
      }
    };
    reader.onerror = () => console.error('Error al leer la imagen de fondo seleccionada:', reader.error);
    optimizarYLeer(file, reader);
  });

  bloqueoFileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    bloqueoFileInput.value = '';
    if (!file) return;
    if (esVideoArchivo(file)) { cambiarFondoVideo(file, 'bloqueo'); return; }

    const reader = new FileReader();
    reader.onload = function () {
      if (typeof reader.result !== 'string') {
        console.error('No se pudo leer la imagen del fondo de bloqueo seleccionada.');
        return;
      }
      bloqueoFondoPersonalizado = reader.result;
      bloqueoFondoTipo = 'imagen';
      avisarCambioFondos();
      aplicarFondoBloqueo(document.getElementById('tg-bloqueo-fondo'));
      bdBorrar('bloqueo').catch(() => { });
      liberarUrlVideo('bloqueo');
      const alm = almacenLocal();
      if (alm) {
        alm.set({ geminiFondoBloqueo: bloqueoFondoPersonalizado, geminiFondoBloqueoTipo: 'imagen' }, function () {
          if (errorAlmacen()) {
            console.error('No se pudo guardar la imagen del fondo de bloqueo:', errorAlmacen().message);
          }
        });
      }
    };
    reader.onerror = () => console.error('Error al leer la imagen del fondo de bloqueo:', reader.error);
    optimizarYLeer(file, reader);
  });
  const ID_ITEM_FONDO_BLOQUEO = 'tg-item-cambiar-fondo-bloqueo';
  const ETIQUETA_FONDO_BLOQUEO = 'Cambiar fondo del bloqueo';       // 1 = sin oscurecer; menor = más oscuro (mejora la lectura del texto)
  despuesDeBienvenida(function () {
    const est = document.createElement('style');
    est.id = 'tg-fondo-cero-style';
    est.textContent = `
      
      /* El fondo se difumina con una capa ::before DETRÁS del contenido en vez de poner el backdrop-filter en <chat-window>:
         un elemento con backdrop-filter hace que los blur de sus hijos no vean la imagen de fondo, y así la caja de escribir
         no se difuminaba en esta pantalla. isolation mantiene la capa (z-index -1) justo encima del fondo y debajo del contenido. */
      html.tg-cero chat-window { isolation: isolate !important; }
      html.tg-cero chat-window::before {
        content: '' !important; position: absolute !important; inset: 0 !important; z-index: -1 !important; pointer-events: none !important;
        -webkit-backdrop-filter: blur(${CERO_BLUR_PX}px) brightness(${CERO_BRILLO}) !important;
        backdrop-filter: blur(${CERO_BLUR_PX}px) brightness(${CERO_BRILLO}) !important;
      }
      html.tg-cero [data-tg-cero-limpio] {
        background: transparent !important;
        background-color: transparent !important;
        background-image: none !important;
        box-shadow: none !important;
      }
      @media (prefers-reduced-motion: reduce) { chat-window { transition: none !important; } }
    `;
    (document.head || document.documentElement).appendChild(est);
  });
