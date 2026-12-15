// Parte de Gemini Vibes — módulo agrupado por funcionalidad a partir del content.js original.
// El guard `if (location.hostname !== 'gemini.google.com') return;` del original se omite aquí
// (no es válido `return` a nivel top de script); el manifest.json ya restringe la inyección a
// https://gemini.google.com/* con "matches", así que el efecto es idéntico.
// Todos los módulos de esta extensión se ejecutan en el MISMO mundo aislado y en el orden exacto
// del manifest, así que las `const`/`let`/`function` de nivel superior de un módulo anterior son
// visibles aquí, y las de este módulo lo serán para los que carguen después.

// ============================================================================================
// MENÚ LATERAL, MENÚS FLOTANTES Y TARJETAS — accesos del menú, tarjetas de documentos/borradores
// ============================================================================================

// NOTAS DE VERSIÓN: cada línea empieza con "•" (bullet) y un espacio; no uses comillas invertidas ni el signo de dólar seguido de llave, lo iras implementando cada vez que actualizes el codigo.
  // Menú lateral abierto -> html.tg-menu-lateral (oculta los controles flotantes; ver CSS abajo)
  (function tgMenuLateral() {
    try {
      const st = document.createElement('style');
      st.textContent =
        'html.tg-menu-lateral .tg-rp, html.tg-menu-lateral .drive-viewer-zoom-controls-v3, html.tg-menu-lateral #tg-cubo .tgc-cab, html.tg-menu-lateral #tg-cubo .tgc-nav, html.tg-menu-lateral #tg-cubo .tgc-mus .tgm-ctl{opacity:0 !important;visibility:hidden !important;pointer-events:none !important;transition:opacity .2s ease,visibility 0s linear .2s !important;}';
      (document.head || document.documentElement).appendChild(st);
      const raiz = document.documentElement;
      let pend = false;
      const calcular = () => {
        pend = false;
        const sombra = document.querySelector('.mat-drawer-backdrop.mat-drawer-shown');
        const abierto = !document.getElementById('tg-cubo') && (!!sombra || (raiz.classList.contains('tg-movil') && !!document.querySelector('mat-sidenav.mat-drawer-opened, .mat-drawer.mat-sidenav.mat-drawer-opened')));
        if (abierto !== raiz.classList.contains('tg-menu-lateral')) raiz.classList.toggle('tg-menu-lateral', abierto);
      };
      const pedir = () => { if (!pend) { pend = true; requestAnimationFrame(calcular); } };
      new MutationObserver(pedir).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });
      pedir();
    } catch (e) {}
  })();
  const ICONO_PERSONALIZAR = 'tune';

  const ESTILO_PERSONALIZAR = document.createElement('style');
  ESTILO_PERSONALIZAR.id = 'tg-personalizar-style';
  ESTILO_PERSONALIZAR.textContent = `
    /* ===== MENÚ DE AJUSTES: mismo estilo que el menú lateral de conversaciones (translúcido + blur fuerte) ===== */
    .desktop-settings-menu {
      --m-hover: rgba(255, 255, 255, 0.1);
      --m-texto: var(--tg-texto, #ffffff);
      color: var(--m-texto) !important;
    }
    html[data-tema="claro"] .desktop-settings-menu {
      --m-hover: rgba(0, 0, 0, 0.07);
      --m-texto: var(--tg-texto, #1f1f1f);
    }
    /* la MISMA receta del menú lateral de escritorio (bard-sidenav): fondo --tg-sidebar-bg + blur(20px).
       Una sola capa lleva el blur; las demás quedan transparentes (un blur dentro de otro no ve la imagen de fondo). */
    [data-tg-menu-capa="blur"],
    .desktop-settings-menu:not([data-tg-menu-capa]) {
      background: var(--tg-sidebar-efectivo, var(--tg-sidebar-bg, rgba(0, 0, 0, 0.45))) !important;
      background-color: var(--tg-sidebar-efectivo, var(--tg-sidebar-bg, rgba(0, 0, 0, 0.45))) !important;
      background-image: none !important;
      -webkit-backdrop-filter: blur(var(--tg-bf14, 14px)) !important;
      backdrop-filter: blur(var(--tg-bf14, 14px)) !important;
      border: 0 !important;
      border-radius: 18px !important;
      box-shadow: none !important;
      overflow: hidden !important;
    }
    /* menú "+" (mat-card) y <gem-menu>: sin animación propia de CSS (la copia de los mat-menu la pone el script) */
    mat-card[data-tg-menu-capa="blur"], gem-menu[data-tg-menu-capa="blur"] {
      animation: none !important;
      --tg-hover: rgba(255, 255, 255, 0.1);
    }
    html[data-tema="claro"] mat-card[data-tg-menu-capa="blur"], html[data-tema="claro"] gem-menu[data-tg-menu-capa="blur"] {
      --tg-hover: rgba(0, 0, 0, 0.07);
    }
    /* botones del menú "+" SIN fondo propio: solo se resaltan al pasar el cursor */
    mat-card[data-tg-menu-capa="blur"] {
      --mdc-list-list-item-container-color: transparent;
      --mat-list-list-item-container-color: transparent;
      --mdc-list-list-item-hover-container-color: transparent;
    }
    mat-card[data-tg-menu-capa="blur"] :is(uploader, toolbox-drawer, toolbox-drawer-item, .simplified-file-uploader, .content-only-container, .menu-list-container) {
      background: transparent !important;
      box-shadow: none !important;
    }
    mat-card[data-tg-menu-capa="blur"] :is(.mat-mdc-list-item, .mdc-list-item, button[mat-list-item], .toolbox-drawer-item-list-button, .lm-menu-item-theme) {
      background: transparent !important;
      background-color: transparent !important;
      box-shadow: none !important;
      border-radius: 12px !important;
      transition: background-color 0.15s ease !important;
    }
    mat-card[data-tg-menu-capa="blur"] :is(.mat-mdc-list-item, .mdc-list-item, button[mat-list-item], .toolbox-drawer-item-list-button, .lm-menu-item-theme):hover:not([disabled]) {
      background: var(--tg-hover) !important;
      background-color: var(--tg-hover) !important;
    }
    gem-menu[data-tg-menu-capa="blur"] { padding: 6px 0 !important; }
    [data-tg-menu-capa="limpia"] {
      background: transparent !important;
      background-color: transparent !important;
      background-image: none !important;
      -webkit-backdrop-filter: none !important;
      backdrop-filter: none !important;
      box-shadow: none !important;
      border: 0 !important;
    }
    .desktop-settings-menu > *,
    .desktop-settings-menu .mat-mdc-menu-content {
      background: transparent !important;
      box-shadow: none !important;
      border-radius: 0 !important;
    }
    .desktop-settings-menu .mat-mdc-menu-item {
      border-radius: 12px !important;
      color: var(--m-texto) !important;
      background: transparent !important;
      transition: background-color 0.15s ease !important;
    }
    .desktop-settings-menu .mat-mdc-menu-item:hover,
    .desktop-settings-menu .mat-mdc-menu-item:focus-visible {
      background: var(--m-hover) !important;
    }
    .desktop-settings-menu .mat-mdc-menu-item .mat-mdc-menu-item-text,
    .desktop-settings-menu .mat-mdc-menu-item mat-icon,
    .desktop-settings-menu .mat-mdc-menu-item gem-icon {
      color: var(--m-texto) !important;
    }
    /* ítems propios con ícono SVG (el tamaño lo da la misma clase que usan los demás íconos del menú) */
    .desktop-settings-menu .tg-menu-ico { display: inline-flex !important; align-items: center; justify-content: center; font-size: 0 !important; }
    .desktop-settings-menu .tg-menu-ico::before, .desktop-settings-menu .tg-menu-ico::after { content: none !important; }
    .desktop-settings-menu .tg-menu-ico svg {
      width: 100%; height: 100%; min-width: 20px; min-height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round;
    }

    /* ===== PANEL PERSONALIZAR: mismo lenguaje visual que la página (cristal + blur, esquinas redondas, píldoras) ===== */
    #tg-personalizar-backdrop {
      --p-panel: var(--tg-sidebar-efectivo, var(--tg-sidebar-bg, rgba(0, 0, 0, 0.45)));
      --p-ia: var(--tg-resp-bg, rgba(0, 0, 0, 0.8));
      --p-card: var(--tg-input-bg, rgba(0, 0, 0, 0.75));
      --p-texto: var(--tg-texto, #ffffff);
      --p-suave: var(--tg-texto-suave, rgba(255, 255, 255, 0.7));
      --p-borde: rgba(255, 255, 255, 0.14);
      --p-hover: rgba(255, 255, 255, 0.1);
      --p-sombra: rgba(0, 0, 0, 0.45);
      position: fixed; inset: 0; z-index: 2147483646;
      display: flex; align-items: center; justify-content: center;
      background: rgba(0, 0, 0, calc(0.35 + var(--tg-sb-extra-nb, 0)));
      backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
      font-family: 'Google Sans', 'Segoe UI', system-ui, -apple-system, sans-serif;
      opacity: 0; pointer-events: none; transition: opacity 180ms ease;
    }
    html[data-tema="claro"] #tg-personalizar-backdrop {
      --p-panel: var(--tg-sidebar-efectivo, var(--tg-sidebar-bg, rgba(255, 255, 255, 0.6)));
      --p-ia: var(--tg-resp-bg, rgba(255, 255, 255, 0.78));
      --p-card: var(--tg-input-bg, rgba(255, 255, 255, 0.65));
      --p-texto: var(--tg-texto, #1f1f1f);
      --p-suave: var(--tg-texto-suave, rgba(31, 31, 31, 0.6));
      --p-borde: rgba(0, 0, 0, 0.12);
      --p-hover: rgba(0, 0, 0, 0.07);
      --p-sombra: rgba(0, 0, 0, 0.2);
      background: rgba(255, 255, 255, 0.25);
    }
    #tg-personalizar-backdrop.tg-visible { opacity: 1; pointer-events: auto; }
    #tg-personalizar-backdrop *, #tg-personalizar-backdrop *::before, #tg-personalizar-backdrop *::after { box-sizing: border-box; }
    #tg-personalizar-panel {
      width: min(860px, calc(100vw - 40px));
      max-height: min(88vh, 820px);
      overflow-y: auto; overflow-x: hidden;
      background: var(--p-panel);
      border: 0;
      border-radius: 28px;
      box-shadow: 0 24px 80px var(--p-sombra);
      backdrop-filter: blur(var(--tg-bf14, 14px)); -webkit-backdrop-filter: blur(var(--tg-bf14, 14px));
      color: var(--p-texto);
      padding: 24px 28px 26px;
      transform: translateY(14px) scale(0.98);
      transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
      scrollbar-width: thin; scrollbar-color: var(--p-borde) transparent;
    }
    #tg-personalizar-backdrop.tg-visible #tg-personalizar-panel { transform: translateY(0) scale(1); }
    #tg-personalizar-panel :where(h2, h3, p, span, label, button, div) { color: inherit; text-shadow: none; }

    .tg-p-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 6px; }
    .tg-p-header { margin: 0; font-size: clamp(22px, 2.4vw, 28px); font-weight: 600; letter-spacing: -0.01em; }
    .tg-p-cerrar {
      width: 44px; height: 44px; flex: none; padding: 0; border: 0; border-radius: 50%;
      display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
      background: var(--p-card); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
      color: var(--p-texto); transition: transform 0.2s ease;
    }
    @media (hover: hover) { .tg-p-cerrar:hover { transform: scale(1.08); } }
    .tg-p-cerrar svg, .tg-p-ico { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

    .tg-p-seccion { margin-top: 22px; }
    .tg-p-titulo { margin: 0 0 4px; font-size: 18px; font-weight: 600; }
    .tg-p-sub { margin: 0 0 14px; font-size: 14px; color: var(--p-suave) !important; }

    .tg-p-grid { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: 16px; align-items: stretch; }
    .tg-p-controles { display: flex; flex-direction: column; gap: 10px; }
    .tg-p-fila {
      background: var(--p-card); border: 1px solid var(--p-borde); border-radius: 18px; padding: 14px 16px;
      backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
    }
    .tg-p-fila-cab { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; font-size: 15px; font-weight: 500; }
    .tg-p-valor { font-size: 13px; font-weight: 400; color: var(--p-suave) !important; font-variant-numeric: tabular-nums; }

    .tg-p-colores { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }
    .tg-p-color {
      width: 32px; height: 32px; padding: 0; border-radius: 50%; cursor: pointer; flex: none;
      border: 2px solid transparent; outline: 0; transition: transform 0.15s ease, box-shadow 0.15s ease;
      box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.25);
    }
    @media (hover: hover) { .tg-p-color:hover { transform: scale(1.12); } }
    .tg-p-color.tg-sel { box-shadow: 0 0 0 2px var(--p-panel), 0 0 0 4px var(--p-texto); }
    .tg-p-color-libre {
      position: relative; overflow: hidden;
      background: conic-gradient(#ff3b30, #ffcc00, #34c759, #00c7be, #0a84ff, #bf5af2, #ff3b30);
    }
    .tg-p-color-libre input { position: absolute; inset: -8px; width: 48px; height: 48px; opacity: 0; cursor: pointer; border: 0; padding: 0; }

    .tg-p-rango {
      -webkit-appearance: none; appearance: none; display: block; width: 100%; height: 12px; margin: 6px 0;
      border-radius: 99px; outline: 0; cursor: pointer; border: 1px solid var(--p-borde);
      background: var(--ramp, #888);
    }
    .tg-p-rango::-webkit-slider-thumb {
      -webkit-appearance: none; appearance: none; width: 24px; height: 24px; border-radius: 50%;
      background: #fff; border: 4px solid var(--tg-pers-solido, #0059ff); box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
    }
    .tg-p-rango::-moz-range-thumb {
      width: 16px; height: 16px; border-radius: 50%; background: #fff;
      border: 4px solid var(--tg-pers-solido, #0059ff); box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
    }
    .tg-p-rango:focus-visible { box-shadow: 0 0 0 3px var(--p-hover); }
    .tg-p-rango:disabled { opacity: 0.45; cursor: not-allowed; }
    .tg-p-rampa-eti { display: flex; justify-content: space-between; margin-top: 6px; }
    .tg-p-rampa-eti button {
      background: transparent; border: 0; padding: 2px 6px; border-radius: 99px; cursor: pointer;
      font: inherit; font-size: 12px; color: var(--p-suave) !important; transition: background 0.15s ease;
    }
    .tg-p-rampa-eti button:hover, .tg-p-rampa-eti button.tg-sel { background: var(--p-hover); color: var(--p-texto) !important; }

    .tg-p-vista {
      position: relative; min-height: 190px; border-radius: 22px; overflow: hidden; border: 1px solid var(--p-borde);
      background-size: cover; background-position: center; background-color: #101827;
      display: flex; flex-direction: column; justify-content: center; gap: 12px; padding: 18px 16px;
    }
    .tg-p-vista-eti {
      position: absolute; top: 10px; left: 12px; font-size: 12px; padding: 3px 10px; border-radius: 99px;
      background: rgba(0, 0, 0, calc(0.45 + var(--tg-sb-extra-nb, 0))); color: #fff !important; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
    }
    .tg-p-msg-usuario, .tg-p-msg-ia { max-width: 86%; font-size: 14px; line-height: 1.35; padding: 10px 14px; }
    .tg-p-msg-usuario {
      align-self: flex-end; border-radius: 18px 18px 4px 18px;
      background: var(--tg-pers-bg, rgba(0, 89, 255, 0.7)); color: var(--tg-pers-texto, #fff) !important;
      backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
      transition: background-color 0.15s ease;
    }
    .tg-p-msg-usuario * { color: inherit !important; }
    .tg-p-msg-ia {
      align-self: flex-start; border-radius: 18px 18px 18px 4px;
      background: var(--p-ia); color: var(--p-texto) !important; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
    }

    .tg-p-acciones { display: flex; justify-content: flex-end; margin-top: 12px; }
    .tg-p-btn {
      display: inline-flex; align-items: center; gap: 8px; height: 38px; padding: 0 16px; border-radius: 9999px; cursor: pointer;
      border: 1px solid var(--p-borde); background: var(--p-card); color: var(--p-texto) !important; font: inherit; font-size: 14px;
      backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); transition: transform 0.2s ease, background 0.15s ease;
    }
    @media (hover: hover) { .tg-p-btn:hover { transform: scale(1.04); background: var(--p-hover); } }
    .tg-p-btn[hidden] { display: none; }

    .tg-p-fondos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
    .tg-p-fondo-col { display: flex; flex-direction: column; align-items: center; gap: 10px; min-width: 0; }
    .tg-p-fondo {
      position: relative; display: block; width: 100%; aspect-ratio: 16 / 10; padding: 0; overflow: hidden; cursor: pointer;
      border-radius: 20px; border: 1px solid var(--p-borde); outline: 0;
      background-color: #101827; background-image: linear-gradient(135deg, #1f2937, #0b1220);
      background-size: cover; background-position: center; text-align: left;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
    }
    .tg-p-fondo:hover, .tg-p-fondo:focus-visible { transform: translateY(-2px); box-shadow: 0 10px 30px var(--p-sombra); }
    .tg-p-fondo:focus-visible { box-shadow: 0 0 0 3px var(--p-texto); }
    .tg-p-cambiar {
      position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 8px;
      background: rgba(0, 0, 0, calc(0.45 + var(--tg-sb-extra-nb, 0))); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px);
      color: #fff !important; font-size: 15px; font-weight: 500; opacity: 0; transition: opacity 0.2s ease;
    }
    .tg-p-fondo:hover .tg-p-cambiar, .tg-p-fondo:focus-visible .tg-p-cambiar { opacity: 1; }
    .tg-p-cambiar * { color: #fff !important; }
    .tg-p-fondo-nombre { font-size: 16px; font-weight: 500; }
    /* interruptor de la pantalla de bloqueo (mismo estilo que los switch de Gemini) */
    .tg-p-toggle, .tg-p-toggle-espacio { width: 100%; height: 56px; }
    .tg-p-toggle-espacio { visibility: hidden; }
    .tg-p-toggle {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 0 12px 0 16px;
      background: var(--p-card); border: 1px solid var(--p-borde); border-radius: 18px;
      backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
    }
    .tg-p-toggle-txt { display: flex; flex-direction: column; min-width: 0; text-align: left; }
    .tg-p-toggle-tit { font-size: 15px; font-weight: 500; line-height: 1.25; }
    .tg-p-toggle-sub { font-size: 12px; color: var(--p-suave) !important; line-height: 1.25; }
    .tg-p-switch {
      --sw-on: #a8c7fa; --sw-on-manija: #062e6f; --sw-on-check: #d3e3fd;
      position: relative; flex: none; width: 52px; height: 32px; padding: 0; border: 0; border-radius: 16px;
      background: transparent; cursor: pointer; outline: 0;
    }
    html[data-tema="claro"] .tg-p-switch { --sw-on: #0b57d0; --sw-on-manija: #ffffff; --sw-on-check: #0b57d0; }
    .tg-p-sw-track {
      position: absolute; inset: 0; border-radius: 16px; border: 2px solid var(--p-suave); background: transparent;
      transition: background-color 0.2s ease, border-color 0.2s ease;
    }
    .tg-p-sw-handle {
      position: absolute; top: 50%; left: 8px; width: 16px; height: 16px; border-radius: 50%;
      transform: translateY(-50%); background: var(--p-suave);
      display: flex; align-items: center; justify-content: center;
      transition: left 0.22s cubic-bezier(0.3, 0.8, 0.3, 1), width 0.2s ease, height 0.2s ease, background-color 0.2s ease;
    }
    .tg-p-sw-handle svg { width: 16px; height: 16px; fill: var(--sw-on-check); opacity: 0; transition: opacity 0.15s ease; }
    .tg-p-switch[aria-checked="true"] .tg-p-sw-track { background: var(--sw-on); border-color: var(--sw-on); }
    .tg-p-switch[aria-checked="true"] .tg-p-sw-handle { left: 24px; width: 24px; height: 24px; background: var(--sw-on-manija); }
    .tg-p-switch[aria-checked="true"] .tg-p-sw-handle svg { opacity: 1; }
    @media (hover: hover) { .tg-p-switch:hover .tg-p-sw-handle { filter: brightness(1.12); } }
    .tg-p-switch:focus-visible .tg-p-sw-track { box-shadow: 0 0 0 3px var(--p-hover); }
    /* mini pantalla de Gemini */
    .tg-m-lateral {
      position: absolute; top: 0; bottom: 0; left: 0; width: 20%; background: rgba(0, 0, 0, calc(0.3 + var(--tg-sb-extra-nb, 0)));
      backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); padding: 10px 8px; display: flex; flex-direction: column; gap: 6px;
    }
    .tg-m-lateral i { display: block; height: 7px; border-radius: 99px; background: rgba(255, 255, 255, 0.35); }
    .tg-m-lateral i:first-child { width: 60%; background: rgba(255, 255, 255, 0.6); }
    .tg-m-chat { position: absolute; top: 0; bottom: 0; left: 20%; right: 0; padding: 12px; display: flex; flex-direction: column; gap: 7px; justify-content: flex-end; }
    .tg-m-usuario { align-self: flex-end; width: 42%; height: 18px; border-radius: 10px 10px 3px 10px; background: var(--tg-pers-bg, rgba(0, 89, 255, 0.7)); transition: background-color 0.15s ease; }
    .tg-m-ia { align-self: flex-start; width: 66%; height: 34px; border-radius: 10px 10px 10px 3px; background: rgba(0, 0, 0, 0.72); }
    .tg-m-input { height: 20px; border-radius: 99px; background: rgba(0, 0, 0, calc(0.55 + var(--tg-sb-extra, 0))); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); margin-top: 3px; }
    /* mini pantalla de bloqueo */
    .tg-m-bloqueo { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; color: #fff !important; text-shadow: 0 2px 8px rgba(0, 0, 0, 0.45); }
    .tg-m-bloqueo * { color: #fff !important; }
    .tg-m-hora { font-size: clamp(28px, 5vw, 46px); font-weight: 500; line-height: 1; letter-spacing: -0.03em; transform: translateY(-6px); }
    .tg-m-fecha { font-size: 12px; opacity: 0.9; margin-top: 4px; transform: translateY(-6px); text-transform: capitalize; }
    .tg-m-tecla {
      position: absolute; bottom: 10px; left: 50%; transform: translateX(-50%); padding: 3px 14px; font-size: 9px; letter-spacing: 0.14em; text-transform: uppercase;
      border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.45); border-bottom-width: 3px; background: rgba(255, 255, 255, 0.12); text-shadow: none;
    }

    @media (max-width: 680px) {
      #tg-personalizar-panel { width: calc(100vw - 20px); padding: 18px 16px 20px; border-radius: 24px; }
      .tg-p-grid, .tg-p-fondos { grid-template-columns: 1fr; }
      .tg-p-toggle-espacio { display: none; }
    }
    @media (prefers-reduced-motion: reduce) {
      #tg-personalizar-backdrop, #tg-personalizar-panel, .tg-p-fondo, .tg-p-cambiar, .tg-p-sw-track, .tg-p-sw-handle { transition: none !important; }
    }
  `;
  document.head.appendChild(ESTILO_PERSONALIZAR);
  (function () {
    // la parte de los menús flotantes va en su propia hoja para poder apagarla; el panel Personalizar queda siempre disponible
    const t = ESTILO_PERSONALIZAR.textContent;
    const i = t.indexOf('/* ===== PANEL PERSONALIZAR');
    if (i > 0) {
      const m = document.createElement('style');
      m.id = 'tg-menus-style';
      m.textContent = t.slice(0, i);
      ESTILO_PERSONALIZAR.textContent = t.slice(i);
      document.head.appendChild(m);
    }
    // base: siempre activo (incluso con Vibes apagado)
    const b = document.createElement('style');
    b.id = 'tg-vibes-base-style';
    b.textContent = `
      html.tg-vibes-off #tg-fondo-video, html.tg-vibes-off #tg-fade-chat { display: none !important; }
      .desktop-settings-menu .tg-menu-ico { display: inline-flex !important; align-items: center; justify-content: center; font-size: 0 !important; }
      .desktop-settings-menu .tg-menu-ico::before, .desktop-settings-menu .tg-menu-ico::after { content: none !important; }
      .desktop-settings-menu .tg-menu-ico svg { width: 100%; height: 100%; min-width: 20px; min-height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
      #tg-personalizar-panel.tg-vibes-apagado .tg-p-seccion:not(.tg-p-seccion-vibes) { opacity: 0.5; }
      /* ÁREA SEGURA (barra de estado de Android) EN LA BARRA LATERAL: siempre activo, con o sin Gemini Vibes.
         --tg-safe-top lo calcula el JS (env(safe-area-inset-top) o el valor de tgSetSafeArea) */
      .sidenav-with-history-container.mobile { padding-top: var(--tg-safe-top, 0px) !important; box-sizing: border-box !important; }
      /* TECLADO EN LA APP MÓVIL: el WebView no cambia de tamaño; Flutter manda la altura (window.tgSetTeclado) y se sube la caja
         de escribir con "translate" (no pisa ningún transform de Gemini). Con Vibes encendido o apagado. */
      /* sin transición CSS: el JS anima --tg-teclado fotograma a fotograma (así el fade de abajo sigue a la caja sin desfase) */
      html[data-tg-teclado] input-container { translate: 0 calc(-1 * var(--tg-teclado, 0px)) !important; will-change: translate; }
      html[data-tg-teclado] infinite-scroller { padding-bottom: calc(120px + var(--tg-teclado, 0px)) !important; }
    `;
    document.head.appendChild(b);
  })();

  function cerrarMenuAjustes() {
    const fondo = document.querySelector('.cdk-overlay-backdrop');
    if (fondo) { fondo.click(); return; }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true }));
  }

  // MENÚS FLOTANTES: ajustes, opciones de conversación, "+" de adjuntos, submenú de Tema y <gem-menu>.
  // Todos llevan el mismo vidrio que el menú lateral (una sola capa con blur de fondo).
  // Animación: los mat-menu (ajustes, conversación, Tema) ya traen la nativa de Gemini: aparecen con un zoom corto
  // (0.8 -> 1, 120 ms) y se van con un fundido (100 ms). El menú "+" y <gem-menu> NO la traen: se les copia la misma.
  const SEL_MENUS = '.mat-mdc-menu-panel, mat-card.lm-menu-theme, gem-menu';
  const menusPropios = new Set();                      // menús que animamos nosotros (los que no son mat-menu)
  let ultimoClic = { el: null, x: 0, y: 0, t: 0 };
  window.addEventListener('resize', () => {
    clearTimeout(notiRz);
    notiRz = setTimeout(() => { if (!notiItems.length) return; notiItems.forEach((it) => { it.h = notiAlto(it, it.abierta); }); notiOrdenar(); }, 150);
  });

  function origenDelMenu() {
    const expandidos = [...document.querySelectorAll('[aria-expanded="true"][aria-haspopup]')]
      .filter((e) => e.tagName !== 'GEM-MENU' && e.getBoundingClientRect().width > 0);
    let el = expandidos.length ? expandidos[expandidos.length - 1] : null;
    if (!el && ultimoClic.el && ultimoClic.el.isConnected && Date.now() - ultimoClic.t < 1500) el = ultimoClic.el;
    if (el) { const r = el.getBoundingClientRect(); if (r.width || r.height) return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
    if (Date.now() - ultimoClic.t < 1500) return { x: ultimoClic.x, y: ultimoClic.y };
    return null;
  }
  // esquina del menú más cercana al botón que lo abrió (como hace Angular Material con transform-origin)
  function esquinaDelMenu(el) {
    const r = (el.closest('.cdk-overlay-pane') || el).getBoundingClientRect();
    const o = origenDelMenu();
    if (!o || (!r.width && !r.height)) return 'left top';
    return (o.x < r.left + r.width / 2 ? 'left' : 'right') + ' ' + (o.y > r.top + r.height / 2 ? 'bottom' : 'top');
  }
  function aparecerMenuPropio(el) {
    menusPropios.add(el);
    if (!el.animate || sinMovimiento()) return;
    el.style.transformOrigin = esquinaDelMenu(el);
    el.animate(
      [{ opacity: 0, transform: 'scale(0.8)' }, { opacity: 1, transform: 'none' }],
      { duration: 120, easing: 'cubic-bezier(0, 0, 0.2, 1)' }
    );
  }
  // al cerrar, Gemini quita estos menús al instante: se deja una copia que se desvanece como en los mat-menu
  function desvanecerMenusPropios() {
    [...menusPropios].forEach((el) => {
      menusPropios.delete(el);
      if (!el.isConnected || !el.animate || sinMovimiento()) return;
      try {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const cs = getComputedStyle(el);
        const copia = el.cloneNode(true);
        copia.removeAttribute('id');
        copia.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
        copia.setAttribute('aria-hidden', 'true');
        Object.assign(copia.style, {
          inset: 'auto', position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px',
          margin: '0', padding: cs.padding, maxWidth: 'none', maxHeight: 'none', zIndex: '2147483000', pointerEvents: 'none',
          animation: 'none', transition: 'none', transform: 'none', opacity: '1', visibility: 'visible',
          display: cs.display === 'inline' || cs.display === 'contents' ? 'block' : cs.display,
          color: cs.color, fontFamily: cs.fontFamily, fontSize: cs.fontSize
        });
        copia.setAttribute('popover', 'manual'); // los menús viven en la capa superior del navegador: la copia también
        document.body.appendChild(copia);
        try { if (copia.showPopover) copia.showPopover(); } catch (e) { /* sin popover: queda como elemento fijo */ }
        const fin = () => copia.remove();
        const a = copia.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 100, delay: 25, easing: 'linear', fill: 'both' });
        a.onfinish = fin; a.oncancel = fin;
      } catch (e) { /* nunca debe romper la página */ }
    });
  }
  // cualquier forma de cerrarlos: Esc, clic fuera, o clic en una opción que no abre un submenú
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') desvanecerMenusPropios(); }, true);
  document.addEventListener('pointerdown', (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    ultimoClic = { el: t.closest('button, [role="button"], [role^="menuitem"], [aria-haspopup]') || t, x: e.clientX, y: e.clientY, t: Date.now() };
    if (menusPropios.size && !t.closest(SEL_MENUS)) desvanecerMenusPropios();
  }, true);
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!menusPropios.size || !t || !t.closest || !t.closest(SEL_MENUS)) return;
    const it = t.closest('.mat-mdc-menu-item, .mat-mdc-list-item, gem-menu-item');
    const hp = it && it.getAttribute('aria-haspopup');
    if (!it || hp === 'menu' || hp === 'true' || it.getAttribute('aria-disabled') === 'true' || it.disabled) return;
    desvanecerMenusPropios();
  }, true);

  // <gem-menu> (selector de modelo, nivel de pensamiento, opciones de conversación): se crea con data-visible="false"
  // y pasa a "true" un instante después, así que la animación debe empezar en ese momento (y cada vez que se reutilice)
  function vigilarGemMenu(gm) {
    if (gm._tgVigilado) return;
    gm._tgVigilado = true;
    gm._tgVisible = false;
    const revisar = () => {
      const v = gm.getAttribute('data-visible') === 'true';
      if (v && !gm._tgVisible) aparecerMenuPropio(gm);
      if (!v) menusPropios.delete(gm);
      gm._tgVisible = v;
    };
    new MutationObserver(revisar).observe(gm, { attributes: true, attributeFilter: ['data-visible'] });
    revisar();
  }

  // vidrio: una sola capa con blur (el propio menú); los contenedores que lo envuelven quedan transparentes
  function marcarMenuFlotante(el) {
    if (!el || el._tgRegistrado || !vibesOn) return;
    if (el.tagName !== 'GEM-MENU' && !el.closest('.cdk-overlay-pane')) return;
    el._tgRegistrado = true;
    actualizarFondoMenuLateral();
    const pane = el.closest('.cdk-overlay-pane');
    if (pane) {
      let p = el.parentElement;
      while (p) {
        p.setAttribute('data-tg-menu-capa', 'limpia');
        if (p === pane) break;
        p = p.parentElement;
      }
    }
    el.setAttribute('data-tg-menu-capa', 'blur');
    el.querySelectorAll('.mat-mdc-menu-content, mat-action-list').forEach((c) => c.setAttribute('data-tg-menu-capa', 'limpia'));
    if (el.tagName === 'GEM-MENU') vigilarGemMenu(el); else if (el.matches('mat-card')) aparecerMenuPropio(el);
  }

  // ===== MENÚ DE AJUSTES MÓVIL (hoja inferior / bottom sheet) =====
  // En vista angosta Gemini no abre el menú de escritorio (.desktop-settings-menu) sino una hoja inferior con
  // <mat-action-list class="mobile-settings-and-help-menu">. Aquí se agrega un botón "Personalizar" justo debajo de "Tema"
  // que abre el mismo panel de personalización (abrirPanelPersonalizar) y cierra la hoja.
  const ID_ITEM_PERSONALIZAR_MOVIL = 'tg-item-personalizar-movil';
  const ID_ITEM_ACTUALIZAR_MOVIL = 'tg-item-actualizar-movil'; // solo en la app móvil (ver esAppMovil)
  const ETIQUETA_ACTUALIZAR = 'Actualizaciones Gemini Vibes';
  despuesDeBienvenida(function () {
    const est = document.createElement('style');
    est.id = 'tg-personalizar-movil-style';
    est.textContent = ['#' + ID_ITEM_PERSONALIZAR_MOVIL, '#' + ID_ITEM_ACTUALIZAR_MOVIL].map((s) => `
      ${s} .tg-menu-ico-m { display: inline-flex; align-items: center; justify-content: center; width: 24px; height: 24px; color: inherit; }
      ${s} .tg-menu-ico-m svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
      ${s} mat-icon { display: none !important; }
    `).join('');
    (document.head || document.documentElement).appendChild(est);
  });

  // ¿estamos dentro de la app móvil (WebView de Flutter)? Dart pone window.TG_ES_MOVIL = true y registra el handler 'tgActualizaciones'.
  // En la extensión de Chrome (escritorio) esto es false y el menú de actualizaciones NO existe.
  function esAppMovil() {
    return window.TG_ES_MOVIL === true && !!(window.flutter_inappwebview && typeof window.flutter_inappwebview.callHandler === 'function');
  }

  function agregarItemMovil() {
    document.querySelectorAll('.mobile-settings-and-help-menu').forEach((lista) => {
      // "Actualizaciones Gemini Vibes": SOLO en la app móvil, justo debajo de "Personalizar" (también si Personalizar ya estaba puesto)
      const colocarActualizaciones = () => {
        if (!esAppMovil() || lista.querySelector('#' + ID_ITEM_ACTUALIZAR_MOVIL)) return;
        const base = lista.querySelector('#' + ID_ITEM_PERSONALIZAR_MOVIL);
        if (!base) return;
        const it = crearItemPersonalizarMovil(lista, { id: ID_ITEM_ACTUALIZAR_MOVIL, etiqueta: ETIQUETA_ACTUALIZAR, icono: SVG_MENU.actualizar, accion: abrirPanelActualizaciones });
        if (it) lista.insertBefore(it, base.nextSibling);
      };
      if (lista.querySelector('#' + ID_ITEM_PERSONALIZAR_MOVIL)) { colocarActualizaciones(); return; }
      const items = [...lista.children].filter((i) => i.matches && i.matches('.mat-mdc-list-item, [mat-list-item]'));
      if (!items.length) return; // aún no se dibujan las opciones: se reintenta
      // ancla: el ítem "Tema" (por su título o por su icono "routine"); si no se encuentra, antes del primer separador
      const textoItem = (i) => ((i.querySelector('[matlistitemtitle], .mat-mdc-list-item-title') || i).textContent || '').trim();
      let ancla = items.find((i) => /^(tema|theme)$/i.test(textoItem(i))) ||
        items.find((i) => i.querySelector('[fonticonname="routine"], [data-mat-icon-name="routine"]'));
      let antesDe = ancla ? ancla.nextSibling : null;
      if (!ancla) {
        if (items.length < 5) return; // la lista aún se está dibujando
        const sep = lista.querySelector(':scope > mat-divider');
        if (!sep) return;
        antesDe = sep;
      }
      const nuevo = crearItemPersonalizarMovil(lista);
      if (!nuevo) { console.warn('[tg] no se encontró plantilla para el botón Personalizar móvil'); return; }
      lista.insertBefore(nuevo, antesDe);
      colocarActualizaciones();
      console.log('[tg] botón Personalizar agregado al menú móvil');
    });
  }

  const SEL_RAPIDO = '.mobile-settings-and-help-menu, .desktop-settings-menu, .mat-mdc-menu-panel, mat-card.lm-menu-theme, gem-menu, mat-bottom-sheet-container, gem-bottom-sheet';
  function buscarMenuAjustes(nodo) {
    if (!nodo || nodo.nodeType !== 1) return;
    // salida barata: casi todos los nodos nuevos no tienen nada que ver con menús (una sola consulta en vez de ~6)
    if (!nodo.closest('.cdk-overlay-container, ' + SEL_RAPIDO) && !nodo.querySelector(SEL_RAPIDO)) return;
    if ((nodo.matches && nodo.matches('mat-bottom-sheet-container, gem-bottom-sheet, .mobile-settings-and-help-menu')) ||
      (nodo.querySelector && nodo.querySelector('.mobile-settings-and-help-menu')) ||
      (nodo.closest && nodo.closest('.mobile-settings-and-help-menu'))) {
      try { agregarItemMovil(); } catch (e) { console.warn('[tg] error en agregarItemMovil:', e); }
    }
    const menus = new Set();
    if (nodo.matches && nodo.matches('.desktop-settings-menu')) menus.add(nodo);
    if (nodo.querySelectorAll) nodo.querySelectorAll('.desktop-settings-menu').forEach((m) => menus.add(m));
    const padre = nodo.closest && nodo.closest('.desktop-settings-menu');
    if (padre) menus.add(padre);
    menus.forEach((m) => { marcarCapasMenu(m); agregarItemFondo(m); });
    const flotantes = new Set();
    if (nodo.matches && nodo.matches(SEL_MENUS)) flotantes.add(nodo);
    if (nodo.querySelectorAll) nodo.querySelectorAll(SEL_MENUS).forEach((m) => flotantes.add(m));
    const padreMenu = nodo.closest && nodo.closest(SEL_MENUS);
    if (padreMenu) flotantes.add(padreMenu);
    flotantes.forEach(marcarMenuFlotante);
  }
  buscarMenuAjustes(document.body);

  // Burbujas ya existentes
  registrarBurbujas(document.body);

  // ============================================================================================
  // PLANIFICADOR + UN SOLO MutationObserver (optimización)
  // - Tareas: cada tarea de layout solo corre si fue marcada, UNA vez por frame, y nunca con la pestaña oculta.
  //   Reemplaza a los setInterval que medían el DOM cada 300/700/2000 ms.
  // - Un único MutationObserver agrupa los nodos nuevos por frame e IGNORA el texto que llega en streaming
  //   (.markdown / code-block): ahí no hay burbujas, menús ni carruseles que buscar.
  // ============================================================================================
  const Tareas = (function () {
    const reg = new Map(), sucias = new Set();
    let programado = false, espera = null, forzar = false;
    function correr() {
      programado = false;
      if (document.hidden || pantallaBloqueada || cuerpoEscalado) return; // se retoma en visibilitychange / al desbloquear / al terminar el zoom
      if (!forzar) { // carga de conversación (todas las plataformas) / vuelo del mensaje y tecleo (móvil): el layout espera y corre una sola vez
        const t = performance.now();
        if (cargandoConv || (ES_APP_FLUTTER && (t < vueloHasta || t < escribiendoHasta))) {
          if (!espera) espera = setTimeout(() => { espera = null; if (sucias.size) pedir(); }, 120);
          return;
        }
      }
      const lista = Array.from(sucias); sucias.clear();
      lista.forEach((n) => { try { const fn = reg.get(n); if (typeof fn === 'function') fn(); } catch (e) { console.warn('[tg] error en tarea ' + n + ':', e); } });
    }
    function pedir() { if (!programado && !pantallaBloqueada && !cuerpoEscalado) { programado = true; requestAnimationFrame(correr); } }
    document.addEventListener('visibilitychange', () => { if (!document.hidden && sucias.size) pedir(); });
    // al desbloquear se ponen al día TODAS las tareas (durante el bloqueo no corrió ninguna)
    function reanudar() { reg.forEach((f, n) => sucias.add(n)); if (!document.hidden) pedir(); }
    document.addEventListener('tg-bloqueo-cambio', () => { if (!pantallaBloqueada) reanudar(); });
    // ahora(): corre TODAS las tareas de inmediato y de forma síncrona (sin esperar al siguiente frame)
    function ahora() { reg.forEach((f, n) => sucias.add(n)); programado = false; forzar = true; try { correr(); } finally { forzar = false; } }
    return {
      registrar(n, f) { reg.set(n, f); },
      marcar(n) { sucias.add(n); if (!document.hidden && !pantallaBloqueada && !cuerpoEscalado) pedir(); },
      ahora
    };
  })();
  Tareas.registrar('layout', () => { if (tecladoAplicado > 0 || tecladoKbEf > 0) { try { aplicarTeclado(); } catch (e) { /* aún no definido */ } } actualizarVarSafeTop(); limpiarCapasEtiqueta(); alinearHeaderAngosto(); alinearMultimedia(); asegurarFadeChat(); });
  Tareas.registrar('menuLateral', () => { try { renombrarGeminiLateral(); } catch (e) { /* nada */ } marcarCapasMenuLateral(); actualizarFondoMenuLateral(); });
  Tareas.registrar('cero', () => actualizarFondoCero());
  Tareas.registrar('tema', () => revisarTemaBody());
  Tareas.registrar('colapso', () => gestionarColapsoRespuestas());

  // el layout se recalcula SOLO cuando cambian de tamaño las piezas que importan
  const roLayout = new ResizeObserver(() => Tareas.marcar('layout'));
  function observarLayout() {
    ['#chat-history', 'top-bar-actions', 'input-container', 'input-area-v2 .text-input-field', 'infinite-scroller', 'bard-mode-switcher']
      .forEach((sel) => { const e = document.querySelector(sel); if (e && !e._tgRO) { e._tgRO = true; roLayout.observe(e); } });
  }
  // FADE DEL CHAT SEGUIDO CUADRO A CUADRO: al abrir/cerrar el panel de documento la ventana del chat cambia de tamaño con animación;
  // mientras se mueve se recalcula el layout (y con él el fade) en cada frame; se detiene solo cuando todo queda quieto
  const seguidorChat = (function () {
    let corriendo = false, quieto = 0, tope = 0, ult = '';
    function paso() {
      if (!corriendo) return;
      const h = document.querySelector('#chat-history'), p = document.querySelector('immersive-panel');
      const a = h ? h.getBoundingClientRect() : null, b = p ? p.getBoundingClientRect() : null;
      const clave = [a && a.left, a && a.right, b && b.left, b && b.right].map((v) => Math.round((v || 0) * 10) / 10).join('|');
      if (clave !== ult) { ult = clave; quieto = 0; Tareas.marcar('layout'); } else quieto++;
      if (quieto > 12 || performance.now() > tope) { corriendo = false; Tareas.marcar('layout'); return; }
      requestAnimationFrame(paso);
    }
    return { iniciar(ms) { tope = performance.now() + (ms || 1200); quieto = 0; if (!corriendo) { corriendo = true; requestAnimationFrame(paso); } } };
  })();
  window.addEventListener('resize', () => { Tareas.marcar('layout'); Tareas.marcar('menuLateral'); });

  // marca (desde JS, no con :has() en CSS) los contenedores de respuesta que todavía no tienen texto
  function marcarCargandoRespuesta() {
    const todos = document.querySelectorAll('.response-container');
    for (let i = Math.max(0, todos.length - 2); i < todos.length; i++) {
      const r = todos[i];
      const cargando = !r.querySelector('.response-footer.complete') &&
        !r.querySelector('.markdown p, .markdown li, .markdown h1, .markdown h2, .markdown h3, .markdown h4, .markdown h5, .markdown h6, .markdown pre, .markdown table, .markdown ul, .markdown ol, .markdown blockquote');
      if (cargando !== r.hasAttribute('data-tg-cargando')) r.toggleAttribute('data-tg-cargando', cargando);
    }
  }

  // ============================================================================================
  // RESPUESTAS LARGAS DE GEMINI: SE CONTRAEN Y SE PUEDEN EXPANDIR (igual que las burbujas del usuario)
  // - solo se evalúa una respuesta YA COMPLETA (.response-footer.complete): mientras se escribe NO se contrae
  // - si la respuesta se vio escribiéndose en esta sesión, al terminar se queda EXTENDIDA (con botón para contraerla)
  // - las respuestas que ya estaban terminadas (historial, chat recargado) y miden más de COLAPSO_UMBRAL_PX arrancan contraídas
  // - contraída: altura COLAPSO_ALTO_PX con desvanecido abajo + botón redondo "expandir"
  // ============================================================================================
  const COLAPSO_ALTO_PX = 100;     // alto de la respuesta contraída
  // COLAPSO_FADE_PX ya declarado en 04-lock-screen-welcome.js
  const COLAPSO_UMBRAL_PX = 100;   // desde este alto (contenido completo) se considera "larguísima"
  const COLAPSO_MS = 700;
  // RE-CONTRAER AL SALIR DE PANTALLA: una respuesta que quedó EXPANDIDA y sale por completo de la pantalla vuelve a contraerse, para que al
  // regresar aparezca contraída. Se hace en silencio, con el scroll quieto y compensando el cambio de alto para que nada se mueva.
  const colapsoPend = new Set();
  let colapsoIO = null, colapsoTimerFuera = 0, colapsoUltScroll = 0;
  document.addEventListener('scroll', () => { colapsoUltScroll = performance.now(); }, { capture: true, passive: true });
  const colapsoFuera = (r) => { const b = r.getBoundingClientRect(); return b.bottom < -120 || b.top > window.innerHeight + 120; };
  function programarRecontraer(ms) { clearTimeout(colapsoTimerFuera); colapsoTimerFuera = setTimeout(recontraerPendientes, ms || 350); }
  function vigilarExpandida(r) {
    if (!window.IntersectionObserver) return;
    if (!colapsoIO) {
      colapsoIO = new IntersectionObserver((es) => {
        for (const e of es) {
          if (e.isIntersecting) colapsoPend.delete(e.target);
          else if (e.target.getAttribute('data-tg-colapso') === 'expandida') colapsoPend.add(e.target);
        }
        if (colapsoPend.size) programarRecontraer();
      }, { rootMargin: '120px 0px 120px 0px' }); // fuera de pantalla = a más de 120 px de verse
    }
    colapsoIO.observe(r);
  }
  function soltarVigilada(r) { colapsoPend.delete(r); if (colapsoIO) colapsoIO.unobserve(r); }
  function recontraerPendientes() {
    if (!colapsoPend.size) return;
    if (document.hidden || pantallaBloqueada) { programarRecontraer(1500); return; }
    if (performance.now() - colapsoUltScroll < 300 || enPausaColapso()) { programarRecontraer(); return; } // se espera a que el scroll pare
    Array.from(colapsoPend).forEach((r) => {
      colapsoPend.delete(r);
      if (!r.isConnected || r.getAttribute('data-tg-colapso') !== 'expandida' || !colapsoFuera(r)) return;
      try { recontraerSinAnimar(r); } catch (e) { console.warn('[tg] recontraer:', e); }
    });
  }
  function recontraerSinAnimar(r) {
    const scroller = contenedorScroll(r);
    // referencia dentro del scroll para compensar cualquier desplazamiento: el primer mensaje visible
    let ref = null;
    for (const m of scroller.querySelectorAll('user-query, model-response')) {
      if (m.contains(r) || r.contains(m)) continue;
      const b = m.getBoundingClientRect();
      if (b.bottom > 0 && b.top < window.innerHeight && b.height > 0) { ref = m; break; }
    }
    const ref0 = ref ? ref.getBoundingClientRect().top : 0;
    const caja = r.querySelector(':scope > .tg-colapso-toggle');
    const ancla = scroller.style.overflowAnchor;
    scroller.style.overflowAnchor = 'none'; // el desplazamiento lo compensamos nosotros (sin doble corrección)
    // Gemini pone content-visibility:auto en cada turno: fuera de pantalla no se maqueta; se fuerza visible un instante para que el alto cambie ya
    const forzados = [];
    for (let p = r.parentElement; p && p !== document.body; p = p.parentElement) {
      if (getComputedStyle(p).contentVisibility === 'auto') { forzados.push([p, p.style.contentVisibility]); p.style.contentVisibility = 'visible'; }
    }
    if (caja) caja.style.transition = 'none'; // el margen del botón no se anima
    r.setAttribute('data-tg-colapso', 'contraida');
    const btn = caja && caja.querySelector('.tg-colapso-btn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    forzados.forEach(([p, v]) => { p.style.contentVisibility = v; });
    if (ref && ref.isConnected) {
      const d = ref.getBoundingClientRect().top - ref0;
      if (Math.abs(d) > 0.5) scroller.scrollTop += d;
    }
    scroller.style.overflowAnchor = ancla;
    if (caja) requestAnimationFrame(() => requestAnimationFrame(() => { caja.style.transition = ''; }));
    soltarVigilada(r);
  }
  despuesDeBienvenida(function () {
    const est = document.createElement('style');
    est.id = 'tg-colapso-style';
    est.textContent = `
      /* alto del desvanecido: registrado como <length> para poder animarlo (el desvanecido aparece/desaparece suave) */
      @property --tg-fade { syntax: '<length>'; inherits: false; initial-value: ${COLAPSO_FADE_PX}px; }
      .response-container[data-tg-colapso="contraida"] > .presented-response-container {
        max-height: ${COLAPSO_ALTO_PX}px !important;
        overflow: hidden !important;
      }
      .response-container[data-tg-colapso="contraida"] > .presented-response-container,
      .response-container > .presented-response-container[data-tg-fade-anim] {
        -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - var(--tg-fade)), transparent 100%) !important;
        mask-image: linear-gradient(to bottom, #000 calc(100% - var(--tg-fade)), transparent 100%) !important;
      }
      .tg-colapso-toggle { display: flex; justify-content: flex-end; margin: 6px 0 0; position: relative; z-index: 1; transition: margin-top ${COLAPSO_MS}ms cubic-bezier(0.22, 1, 0.36, 1); }
      .response-container[data-tg-colapso="contraida"] > .tg-colapso-toggle { margin-top: -34px; }
      /* mismo estilo que el botón de las burbujas del usuario: sin fondo, sin texto, solo la flechita */
      .tg-colapso-btn {
        width: 40px; height: 40px; padding: 0; border: 0; border-radius: 9999px; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center;
        background: transparent; color: var(--tg-texto, #fff); box-shadow: none;
        -webkit-tap-highlight-color: transparent;
      }
      .tg-colapso-btn:active { background: rgba(255, 255, 255, 0.12); }
      @media (hover: hover) { .tg-colapso-btn:hover { background: rgba(255, 255, 255, 0.1); } }
      .tg-colapso-txt { display: none; }
      .tg-colapso-btn svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; transition: transform 0.3s ease; }
      .response-container[data-tg-colapso="expandida"] .tg-colapso-btn svg { transform: rotate(180deg); }
      @media (prefers-reduced-motion: reduce) { .tg-colapso-btn, .tg-colapso-btn svg, .tg-colapso-toggle { transition: none; } }
    `;
    (document.head || document.documentElement).appendChild(est);
  });

  function quitarColapso(r, cont) {
    if (r.hasAttribute('data-tg-colapso')) r.removeAttribute('data-tg-colapso');
    soltarVigilada(r);
    const t = r.querySelector(':scope > .tg-colapso-toggle');
    if (t) t.remove();
    r._tgColapsoEval = false;
    r._tgColapsoIntentos = 0;
  }

  // al contraer una respuesta larga el scroll sube SUAVEMENTE (junto con la animación de la burbuja) hasta dejar su inicio a la vista
  let colapsoScrollId = 0;
  function scrollSuaveHaciaRespuesta(r) {
    const scroller = contenedorScroll(r);
    const margen = 84 + (typeof alturaAreaSuperior === 'function' ? alturaAreaSuperior() : 0); // aire bajo el header
    const id = ++colapsoScrollId;
    const t0 = performance.now();
    let parado = false;
    const parar = () => { parado = true; };
    window.addEventListener('wheel', parar, { once: true, passive: true });
    window.addEventListener('touchmove', parar, { once: true, passive: true });
    function cuadro() {
      if (parado || id !== colapsoScrollId || !r.isConnected) return;
      const t = performance.now() - t0;
      const falta = r.getBoundingClientRect().top - margen; // negativo = el inicio quedó arriba de lo visible
      if (falta < -1) {
        let paso = falta * 0.16; // avance proporcional (ease-out)
        if (paso > -1) paso = -1;
        scroller.scrollTop += paso;
      } else if (t > COLAPSO_MS + 250) return; // alineado y la animación ya terminó
      if (t < 3000) requestAnimationFrame(cuadro);
    }
    requestAnimationFrame(cuadro);
  }

  function cambiarColapso(r, cont, expandir) {
    const completo = cont.scrollHeight;
    // las burbujas no se esconden/reaparecen mientras todo se acomoda (se recargaban las animaciones)
    colapsoPausaHasta = performance.now() + COLAPSO_MS + 1800;
    const anima = !!cont.animate && !sinMovimiento();
    const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
    if (expandir) {
      r.setAttribute('data-tg-colapso', 'expandida');
      vigilarExpandida(r); // si sale de la pantalla, vuelve a contraerse
      if (anima && completo > COLAPSO_ALTO_PX) {
        cont.style.setProperty('overflow', 'hidden');
        cont.setAttribute('data-tg-fade-anim', ''); // el desvanecido se mantiene mientras crece y se va apagando
        const fin = () => { cont.style.removeProperty('overflow'); cont.removeAttribute('data-tg-fade-anim'); };
        const a = cont.animate(
          [{ maxHeight: COLAPSO_ALTO_PX + 'px', '--tg-fade': COLAPSO_FADE_PX + 'px' }, { maxHeight: completo + 'px', '--tg-fade': '0px' }],
          { duration: COLAPSO_MS, easing });
        a.onfinish = fin; a.oncancel = fin;
      }
    } else {
      r.setAttribute('data-tg-colapso', 'contraida');
      soltarVigilada(r);
      if (anima) {
        cont.animate(
          [{ maxHeight: completo + 'px', '--tg-fade': '0px' }, { maxHeight: COLAPSO_ALTO_PX + 'px', '--tg-fade': COLAPSO_FADE_PX + 'px' }],
          { duration: COLAPSO_MS, easing });
        scrollSuaveHaciaRespuesta(r);
      } else if (r.getBoundingClientRect().top < 0) {
        r.scrollIntoView({ block: 'start' });
      }
    }
  }

  function crearToggleColapso(r, cont) {
    const btn = h('button', { class: 'tg-colapso-btn', type: 'button', 'aria-label': 'Expandir o contraer respuesta', 'aria-expanded': 'false' },
      h('span', { class: 'tg-colapso-txt' }),
      hs('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, hs('path', { d: 'M6 9l6 6 6-6' })));
    btn.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      try { pararSeguimiento(); } catch (err) { /* aún no definido */ }
      const expandir = r.getAttribute('data-tg-colapso') !== 'expandida';
      cambiarColapso(r, cont, expandir);
      btn.setAttribute('aria-expanded', expandir ? 'true' : 'false');
    });
    const caja = h('div', { class: 'tg-colapso-toggle' }, btn);
    cont.insertAdjacentElement('afterend', caja);
    return btn;
  }

  function gestionarColapsoRespuestas() {
    document.querySelectorAll('.response-container').forEach((r) => {
      const cont = r.querySelector(':scope > .presented-response-container');
      if (!cont) return;
      if (!vibesOn) { if (r.hasAttribute('data-tg-colapso') || r._tgColapsoEval) quitarColapso(r, cont); return; }
      if (r._tgColapsoEval) return; // ya decidido: no se vuelve a medir
      const completa = !!r.querySelector('.response-footer.complete');
      if (!completa) { r._tgStreaming = true; return; } // se está escribiendo: nunca se contrae
      const alto = cont.scrollHeight;
      if (alto > COLAPSO_UMBRAL_PX) {
        r._tgColapsoEval = true;
        const btn = crearToggleColapso(r, cont);
        const contraer = !r._tgStreaming; // si se vio escribir en vivo, se queda extendida
        r.setAttribute('data-tg-colapso', contraer ? 'contraida' : 'expandida');
        btn.setAttribute('aria-expanded', contraer ? 'false' : 'true');
        if (!contraer) vigilarExpandida(r); // quedó extendida (se vio escribir): si sale de la pantalla, vuelve a contraerse
      } else if ((r._tgColapsoIntentos = (r._tgColapsoIntentos || 0) + 1) >= 4) {
        r._tgColapsoEval = true; // corta y no se contrae (imágenes que cargan tarde pueden cambiar el alto: se reintenta unas veces)
      }
    });
  }

  const loteNodos = [];
  let loteQuitaron = false, lotePendiente = false;
  const enMarkdown = (n) => !!(n && n.closest && n.closest('.markdown, code-block'));
  const RE_CREANDO_RAPIDO = /^\s*(Creando|Generando)\b/i;
  new MutationObserver((mutaciones) => {
    if (pantallaBloqueada) {
      // bloqueado: no se procesa nada; solo se anotan los nodos nuevos (barato) y se procesan al desbloquear
      for (const m of mutaciones) {
        for (const n of m.addedNodes) if (n.nodeType === 1 && loteNodos.length < 1500) loteNodos.push(n);
        if (m.removedNodes.length) loteQuitaron = true;
      }
      return;
    }
    for (const m of mutaciones) {
      for (const n of m.addedNodes) {
        if (n.nodeType === 1) {
          loteNodos.push(n);
          // menús (ajustes, "+", Tema...): se procesan AL INSTANTE, igual que antes, para que el botón "Personalizar"
          // y el vidrio estén puestos antes del primer pintado. Los nodos del streaming se ignoran.
          if (!enMarkdown(n)) { try { buscarMenuAjustes(n); } catch (e) { console.warn('[tg] error en menú:', e); } }
        } else if (n.nodeType === 3 && n.parentElement && RE_CREANDO_RAPIDO.test(n.data)) loteNodos.push(n.parentElement);
      }
      if (m.removedNodes.length && !enMarkdown(m.target)) loteQuitaron = true; // se quitó una foto / un mensaje
    }
    if (!lotePendiente) { lotePendiente = true; requestAnimationFrame(procesarLote); }
  }).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('tg-bloqueo-cambio', () => {
    if (pantallaBloqueada || lotePendiente || (!loteNodos.length && !loteQuitaron)) return;
    lotePendiente = true; requestAnimationFrame(procesarLote); // lo acumulado durante el bloqueo
  });

  function procesarLote() {
    lotePendiente = false;
    if (cargandoConv) return; // conversación cargando: los nodos se quedan en cola y se procesan al quitarse la barrita
    const nodos = loteNodos.splice(0);
    const quito = loteQuitaron; loteQuitaron = false;
    let hizoAlgo = quito;
    const buscandoCreando = envioParaScroll && performance.now() - envioParaScroll < 10 * 60 * 1000;
    let tocoEstructura = quito;
    const t0Lote = performance.now();
    for (let k = 0; k < nodos.length; k++) {
      const n = nodos[k];
      if (ES_APP_FLUTTER && k > 0 && performance.now() - t0Lote > 8) { // se acabó el presupuesto del fotograma: el resto va en el siguiente
        loteNodos.unshift(...nodos.slice(k));
        if (!lotePendiente) { lotePendiente = true; requestAnimationFrame(procesarLote); }
        break;
      }
      if (!n.isConnected || enMarkdown(n)) continue; // texto que llega en streaming: nada que hacer
      hizoAlgo = true;
      // cada paso aislado: si uno falla no se pierden los demás ni el resto del lote
      try { registrarBurbujas(n); } catch (e) { console.warn('[tg] registrarBurbujas:', e); }
      try { ajustarCarruseles(n); } catch (e) { console.warn('[tg] ajustarCarruseles:', e); }
      try { detectarMensajeNuevo(n); } catch (e) { console.warn('[tg] detectarMensajeNuevo:', e); }
      try { if (buscandoCreando || n.tagName === 'THINKING-DOTS-ANIMATION') marcarCreando(n); } catch (e) { console.warn('[tg] marcarCreando:', e); }
      if (n.matches && (n.matches('user-query, .query-file-carousel, .user-query-bubble-with-background') || n.querySelector('.user-query-bubble-with-background, .query-file-carousel'))) Tareas.marcar('layout');
      if (!tocoEstructura && (/^(ZERO|MODULAR|USER-QUERY|MODEL-RESPONSE|CHAT-WINDOW|INFINITE)/.test(n.tagName) ||
        (n.classList && n.classList.contains('zero-state-container')))) tocoEstructura = true;
    }
    if (hizoAlgo) { programarMarcado(); Tareas.marcar('colapso'); }
    if (hizoAlgo || document.querySelector('.response-container[data-tg-cargando]')) marcarCargandoRespuesta();
    if (tocoEstructura) Tareas.marcar('cero');
    if (quito) Tareas.marcar('layout');
  }

  // AUTO-SCROLL SUAVE: CALCULA HASTA DÓNDE LLEGA CADA MENSAJE Y DEJA SU FINAL JUSTO ENCIMA DE LA CAJA DE ESCRIBIR
  // - al enviar tu prompt: el final de tu burbuja queda justo encima de la caja de escribir
  // - al responder la IA: mide la respuesta, la sigue mientras crece y su final queda justo encima de la caja
  // - el movimiento es un desplazamiento suave por fotograma (sube o baja según haga falta)
  // - si mueves el scroll tú mismo (rueda/táctil/teclado) deja de seguir hasta el siguiente mensaje
  // AUTO_SCROLL ya declarado en 04-lock-screen-welcome.js
  // MARGEN_SCROLL ya declarado en 04-lock-screen-welcome.js
  // SUAVIDAD_SCROLL ya declarado en 04-lock-screen-welcome.js
  // ESTABLE_MS ya declarado en 04-lock-screen-welcome.js
  // siguiendoMensaje ya declarado en 04-lock-screen-welcome.js
  // mensajeSeguido ya declarado en 04-lock-screen-welcome.js
  // observadorTamano ya declarado en 04-lock-screen-welcome.js
  // cuadroScroll ya declarado en 04-lock-screen-welcome.js
  // desdeEstable ya declarado en 04-lock-screen-welcome.js

  function contenedorScroll(desde) {
    let el = desde && desde.parentElement;
    while (el && el !== document.body && el !== document.documentElement) {
      const o = getComputedStyle(el).overflowY;
      if ((o === 'auto' || o === 'scroll') && el.scrollHeight > el.clientHeight + 1) return el;
      el = el.parentElement;
    }
    return document.querySelector('#chat-history') || document.scrollingElement || document.documentElement;
  }

  function limiteInferiorVisible() {
    const caja = document.querySelector('input-area-v2 .text-input-field') || document.querySelector('input-area-v2');
    const arriba = caja ? caja.getBoundingClientRect().top : window.innerHeight;
    return arriba - MARGEN_SCROLL;
  }

  // distancia (px) entre el final del mensaje y donde debe quedar: positivo = hay que bajar, negativo = subir
  function faltaParaAlinear(el) {
    return el.getBoundingClientRect().bottom - limiteInferiorVisible();
  }

  function cuadroAjuste() {
    cuadroScroll = null;
    if (pantallaBloqueada) return; // se retoma al desbloquear (ver más abajo)
    if (!siguiendoMensaje || !mensajeSeguido || !mensajeSeguido.isConnected) return;
    const cont = contenedorScroll(mensajeSeguido);
    const falta = faltaParaAlinear(mensajeSeguido);
    if (Math.abs(falta) >= 1) {
      desdeEstable = 0;
      // avance proporcional (ease-out): rápido si falta mucho, muy suave al llegar; mínimo 1 px para no atascarse
      let paso = falta * SUAVIDAD_SCROLL;
      if (Math.abs(paso) < 1) paso = Math.sign(falta);
      const antes = cont.scrollTop;
      cont.scrollTop = antes + paso;
      if (cont.scrollTop === antes) desdeEstable = desdeEstable || performance.now(); // no puede moverse más (tope)
    } else if (!desdeEstable) {
      desdeEstable = performance.now();
    }
    if (desdeEstable && performance.now() - desdeEstable > ESTABLE_MS) return; // alineado y quieto: descansa
    cuadroScroll = requestAnimationFrame(cuadroAjuste);
  }

  // ¿hay un envío reciente cuya respuesta todavía se debe seguir? (se cancela si la persona mueve el scroll)
  let usuarioMovioScroll = false;
  let envioParaScroll = 0;
  function respuestaPendiente() {
    return AUTO_SCROLL && vibesOn && !usuarioMovioScroll && envioParaScroll && performance.now() - envioParaScroll < 10 * 60 * 1000;
  }
  function seguirSinReactivar(el) {
    if (usuarioMovioScroll) return;
    seguirMensaje(el);
  }

  function activarAjuste() {
    if (!AUTO_SCROLL || !vibesOn || pantallaBloqueada) return;
    desdeEstable = 0;
    if (!cuadroScroll) cuadroScroll = requestAnimationFrame(cuadroAjuste);
  }

  function seguirMensaje(el) {
    if (!AUTO_SCROLL || !vibesOn) return;
    if (!el || el === mensajeSeguido) return;
    mensajeSeguido = el;
    siguiendoMensaje = true;
    if (observadorTamano) observadorTamano.disconnect();
    // cada vez que el mensaje cambia de tamaño (la IA escribiendo, imágenes, etc.) se vuelve a calcular
    observadorTamano = new ResizeObserver(() => { if (siguiendoMensaje) activarAjuste(); });
    observadorTamano.observe(el);
    activarAjuste();
  }

  // PUNTITOS DE CARGA
  // - marca con data-tg-puntos a los contenedores de <thinking-dots-animation> para pegarlos a la izquierda
  // - mientras la IA carga, el scroll baja hasta esa burbuja y la deja justo encima de la caja de escribir;
  //   cuando llega la respuesta, el seguimiento pasa a la respuesta
  // APARICIÓN RETRASADA DE LA BURBUJA "THINKING": tarda PUNTOS_RETRASO_MS en aparecer y entra con un fundido + zoom suave (no de golpe).
  // Se oculta con opacidad (sigue ocupando su lugar, así el scroll y el layout no cambian) y se muestra con una transición.
  const PUNTOS_RETRASO_MS = 1700;
  const puntosRetrasados = new Set();
  despuesDeBienvenida(function () {
    const est = document.createElement('style');
    est.id = 'tg-puntos-retraso-style';
    est.textContent = `
      html body [data-tg-puntos-retraso] {
        transition: opacity 0.6s ease, scale 0.6s cubic-bezier(0.22, 1, 0.36, 1) !important;
        transform-origin: bottom left !important;
      }
      html body [data-tg-puntos-retraso="oculto"] {
        visibility: hidden !important;
        opacity: 0 !important;
        scale: 0.85 !important;
        pointer-events: none !important;
      }
      @media (prefers-reduced-motion: reduce) {
        html body [data-tg-puntos-retraso] { transition: none !important; }
        html body [data-tg-puntos-retraso="oculto"] { scale: 1 !important; }
      }
    `;
    (document.head || document.documentElement).appendChild(est);
  });
  // La espera es UNA sola por cada "thinking" (desde que aparece hasta que llega la respuesta), no una por elemento:
  // si mientras piensa Gemini cambia el mensaje ("Pensando…" -> "Creando tu imagen…") y crea otro elemento, ese NO vuelve a esperar:
  // si todavía falta tiempo se oculta hasta la MISMA hora que el primero, y si ya pasó aparece de inmediato.
  let puntosInicio = 0;        // momento en que empezó la espera de este thinking (0 = ninguna en curso)
  let ultimaAlineacion = 0;    // la alineación a la izquierda (medir + corregir) no se repite en cada pasada
  let puntosSinVerDesde = 0;   // desde cuándo no hay ninguna burbuja de carga en pantalla
  function retrasarPuntos(el) {
    if (!el || el._tgRetraso) return;
    const ahora = performance.now();
    if (!puntosInicio) puntosInicio = ahora;
    const resta = PUNTOS_RETRASO_MS - (ahora - puntosInicio);
    el._tgRetraso = true;
    ultimaAlineacion = 0; // burbuja nueva: se alinea enseguida
    puntosRetrasados.add(el);
    if (resta <= 0) { el.setAttribute('data-tg-puntos-retraso', 'visible'); return; } // ya pasó la espera: aparece directo
    el.setAttribute('data-tg-puntos-retraso', 'oculto');
    void el.offsetWidth; // se pinta oculta antes de la cuenta regresiva (así la transición sí se ve)
    setTimeout(() => {
      if (el.isConnected && el.hasAttribute('data-tg-puntos-retraso')) el.setAttribute('data-tg-puntos-retraso', 'visible');
    }, resta);
  }

  function marcarPuntosCarga() {
    if (!vibesOn) return;
    // casi siempre no hay nada cargando: salida barata (antes recorría el DOM 3 veces por segundo)
    if (!puntosRetrasados.size &&
      !document.querySelector('thinking-dots-animation, [data-tg-puntos], [data-tg-burbuja], [data-tg-creando-caja]')) {
      if (!puntosSinVerDesde) puntosSinVerDesde = performance.now();
      else if (performance.now() - puntosSinVerDesde > 3000) puntosInicio = 0;
      return;
    }
    document.querySelectorAll('[data-tg-puntos]').forEach((el) => {
      if (!el.querySelector('thinking-dots-animation')) el.removeAttribute('data-tg-puntos');
    });
    // terminó de cargar: se limpia para que el siguiente mensaje vuelva a esperar sus 2 segundos
    puntosRetrasados.forEach((el) => {
      if (!el.isConnected || (el.tagName !== 'THINKING-DOTS-ANIMATION' && !el.querySelector('thinking-dots-animation') && !el.hasAttribute('data-tg-creando-caja'))) {
        el.removeAttribute('data-tg-puntos-retraso');
        delete el._tgRetraso;
        puntosRetrasados.delete(el);
      }
    });
    const visibles = [];
    const envolturas = new Set();
    document.querySelectorAll('thinking-dots-animation').forEach((d) => {
      if (!d.getClientRects().length) return; // los ocultos por Gemini se ignoran
      visibles.push(d);
      // contenedor más chico que trae los puntitos Y el texto de estado ("Organizing...", "Pensando..."): será la burbuja
      for (let w = d.parentElement, n = 0; w && n < 5 && w !== document.body; w = w.parentElement, n++) {
        if (w.querySelector('user-query') || w.matches('infinite-scroller, #chat-history, main, chat-window, model-response')) break;
        const t = (w.textContent || '').trim();
        if (t.length > 160) break;
        if (t.length) { envolturas.add(w); break; }
      }
      let el = d.parentElement;
      let tope = d; // el contenedor más externo que envuelve SOLO a la burbuja: es el que se oculta y se muestra
      while (el && el !== document.body && el !== document.documentElement) {
        // se detiene al llegar al contenedor de toda la conversación (el que ya trae tu mensaje dentro)
        if (el.querySelector('user-query') || el.matches('infinite-scroller, #chat-history, main, chat-window')) break;
        if (!el.hasAttribute('data-tg-puntos')) el.setAttribute('data-tg-puntos', '');
        tope = el;
        el = el.parentElement;
      }
      retrasarPuntos(tope);
    });
    // ¿sigue habiendo algo cargando? si pasa un rato sin nada, el próximo thinking vuelve a tener su espera
    if (visibles.length || document.querySelector('[data-tg-creando-caja]')) puntosSinVerDesde = 0;
    else if (!puntosSinVerDesde) puntosSinVerDesde = performance.now();
    else if (performance.now() - puntosSinVerDesde > 3000) puntosInicio = 0;
    const histo = document.querySelector('#chat-history');
    if (histo && performance.now() - ultimaAlineacion > 500) {
      ultimaAlineacion = performance.now();
      const objetivo = histo.getBoundingClientRect().left + (window.matchMedia('(max-width: 959.98px)').matches ? 12 : 14);
      envolturas.forEach((el) => {
        el.style.removeProperty('translate');
        const dx = el.getBoundingClientRect().left - objetivo;
        if (Math.abs(dx) > 1) el.style.setProperty('translate', (-dx) + 'px 0', 'important');
      });
    }
    if (!respuestaPendiente()) return;
    if (visibles.length) {
      const d = visibles[visibles.length - 1];
      if (!d._tgBajo) { // una sola vez por burbuja: el historial baja hasta el final
        d._tgBajo = true;
        try { const cont = contenedorScroll(d); cont.scrollTo({ top: cont.scrollHeight, behavior: 'smooth' }); } catch (e) { /* sin scroll */ }
      }
    }
    // el scroll NO persigue la burbuja de los puntitos (eso hacía que la página subiera sola): sigue tu mensaje y luego la respuesta
    if (!visibles.length && mensajeSeguido && mensajeSeguido.tagName === 'THINKING-DOTS-ANIMATION') {
      // terminó de cargar: se sigue la respuesta
      const respuestas = document.querySelectorAll('model-response');
      if (respuestas.length) seguirSinReactivar(respuestas[respuestas.length - 1]);
    }
  }
  let marcadoPendiente = false;
  let ultimoMarcado = 0;
  function programarMarcado() {
    if (marcadoPendiente || pantallaBloqueada) return;
    marcadoPendiente = true;
    const espera = Math.max(0, 200 - (performance.now() - ultimoMarcado)); // como mucho 5 veces por segundo
    setTimeout(() => requestAnimationFrame(() => { marcadoPendiente = false; ultimoMarcado = performance.now(); marcarPuntosCarga(); }), espera);
  }
  cada(marcarPuntosCarga, 1000); // el observer ya lo dispara al instante cuando aparece algo
  marcarPuntosCarga();

  // "CREANDO TU IMAGEN…": busca ese texto en lo que Gemini va añadiendo y marca el texto y su contenedor
  const RE_CREANDO = /^\s*(Creando|Generando)\b[^\n]{0,40}$/i;
  function marcarCreando(nodo) {
    if (!vibesOn || !nodo || nodo.nodeType !== 1 || nodo.hasAttribute('data-tg-creando-texto')) return;
    const largo = (nodo.textContent || '').length;
    if (largo > 400) { // un nodo grande: se mira dentro de él sin recorrer todo el chat
      if (nodo.querySelectorAll) nodo.querySelectorAll('div, span, p').forEach((h) => {
        if (h.children.length === 0 && RE_CREANDO.test(h.textContent || '')) marcarCreando(h);
      });
      return;
    }
    // hoja de texto: el nodo o el primer descendiente sin hijos cuyo texto empiece por "Creando…"
    let hoja = null;
    if (nodo.children.length === 0 && RE_CREANDO.test(nodo.textContent || '')) hoja = nodo;
    else if (nodo.querySelectorAll) hoja = [...nodo.querySelectorAll('*')].find((h) => h.children.length === 0 && RE_CREANDO.test(h.textContent || '')) || null;
    if (!hoja || hoja.closest('user-query, .user-query-bubble-with-background, input-area-v2, bard-sidenav, mat-dialog-container')) return;
    // el bloque de texto = hoja + padres que no contienen nada más que ese texto
    let texto = hoja;
    while (texto.parentElement && texto.parentElement.textContent.trim() === hoja.textContent.trim() && texto.parentElement.children.length === 1) {
      texto = texto.parentElement;
    }
    // la burbuja = el primer ancestro que contiene también el indicador de carga (otro elemento junto al texto)
    let caja = texto.parentElement;
    let subidas = 0;
    while (caja && caja.children.length < 2 && subidas++ < 3) caja = caja.parentElement;
    if (!caja || caja === document.body || caja.matches('infinite-scroller, #chat-history, main, chat-window')) return;
    texto.setAttribute('data-tg-creando-texto', '');
    caja.setAttribute('data-tg-creando-caja', '');
    // la burbuja y su texto aparecen JUNTOS (el texto vive fuera del contenedor de los puntitos: sin esto se veía el texto sin burbuja)
    retrasarPuntos(caja);
    // el texto pasa DENTRO de la burbuja de los tres puntitos (la que ya existe), sin crear otra
    const burbuja = [...caja.children].find((c) => c !== texto && !c.contains(texto));
    if (burbuja) {
      burbuja.setAttribute('data-tg-creando-burbuja', '');
      burbuja.appendChild(texto);
      caja.setAttribute('data-tg-creando-unica', '');
    }
  }

  function detectarMensajeNuevo(nodo) {
    if (!nodo || nodo.nodeType !== 1) return;
    // solo reacciona a TU mensaje recién enviado (no al cargar conversaciones viejas ni a las respuestas de la IA)
    // la respuesta de la IA también se sigue mientras carga y crece (hasta que la persona mueva el scroll)
    if (respuestaPendiente()) {
      let resp = [];
      if (nodo.matches && nodo.matches('model-response')) resp = [nodo];
      else if (nodo.querySelectorAll) resp = [...nodo.querySelectorAll('model-response')];
      if (resp.length) { seguirSinReactivar(resp[resp.length - 1]); return; }
    }
    if (!ultimoEnvio || ultimoEnvio.scrolleado || performance.now() - ultimoEnvio.t > 6000) return;
    let lista = [];
    if (nodo.matches && nodo.matches('user-query')) lista = [nodo];
    else if (nodo.querySelectorAll) lista = [...nodo.querySelectorAll('user-query')];
    if (lista.length) {
      ultimoEnvio.scrolleado = true;
      mensajeSeguido = null; // fuerza un seguimiento nuevo aunque sea el mismo elemento
      seguirMensaje(lista[lista.length - 1]);
    }
  }

  // (los nodos nuevos los procesa el observer único de arriba: procesarLote)

  // si la persona sube con el scroll, se deja de seguir el mensaje
  // pararSeguimiento ya declarado en 04-lock-screen-welcome.js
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
  function limpiarCapasEtiqueta() {
    document.querySelectorAll('bard-mode-switcher').forEach((sw) => {
      if (sw.closest('input-area-v2')) return;
      const boton = sw.querySelector('button');
      if (!boton) return;
      if (sw._tgBoton === boton && sw._tgAncho === window.innerWidth) return; // ya procesado
      sw._tgBoton = boton; sw._tgAncho = window.innerWidth;
      // hacia fuera (contenedores) hasta el cuerpo de la app
      let el = sw;
      while (el && el !== document.body && !el.matches('chat-app, main, chat-app-orchestrator, html')) {
        if (!el.hasAttribute('data-tg-sin-fondo') && el !== boton && tieneFondo(el)) el.setAttribute('data-tg-sin-fondo', '');
        el = el.parentElement;
      }
      // hacia dentro (la píldora la dibuja SOLO el botón)
      boton.querySelectorAll('*').forEach((h) => {
        if (h.matches('.mat-mdc-button-persistent-ripple, .mat-focus-indicator, .mat-mdc-button-touch-target, .mdc-button__ripple, mat-icon, gem-icon')) return;
        if (!h.hasAttribute('data-tg-sin-fondo') && tieneFondo(h)) h.setAttribute('data-tg-sin-fondo', '');
      });
    });
  }
  function marcarCapasMenuLateral() {
    if (!vibesOn) return; // con Vibes apagado las hojas propias están desactivadas
    if (window.matchMedia && window.matchMedia('(max-width: 959.98px)').matches) {
      // vista angosta: el menú lateral no se modifica (se limpian marcas de cuando la ventana era ancha)
      document.querySelectorAll('[data-tg-capa]').forEach((e) => e.removeAttribute('data-tg-capa'));
      return;
    }
    const contenido = document.querySelector('side-navigation-content');
    if (!contenido) return;
    const opacas = [];
    let el = contenido;
    while (el && el !== document.body && !el.matches('chat-app, main, chat-app-orchestrator, html')) {
      if (el.hasAttribute('data-tg-capa')) { opacas.push(el); el = el.parentElement; continue; }
      const c = parsearColor(getComputedStyle(el).backgroundColor);
      if (c && c.a > 0.45) opacas.push(el);
      el = el.parentElement;
    }
    // la más externa lleva el blur; las demás quedan limpias
    opacas.forEach((o, i) => o.setAttribute('data-tg-capa', i === opacas.length - 1 ? 'blur' : 'limpia'));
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
  // FADE_CHAT ya declarado en 04-lock-screen-welcome.js
  // FADE_CAPAS ya declarado en 04-lock-screen-welcome.js
  // FADE_LITE_ALTO_EXTRA_ABAJO ya declarado en 04-lock-screen-welcome.js
  // fade lite de Media y Baja: cuánto del fondo se ve en el borde de la pantalla (1 = el mensaje desaparece del todo)
  // FADE_LITE_ALFA ya declarado en 04-lock-screen-welcome.js
  // FADE_LITE_ALFA_ABAJO ya declarado en 04-lock-screen-welcome.js
  // curva del degradado (de adentro hacia el borde): números más altos = el fondo aparece antes / más fuerte
  // FADE_LITE_CURVA ya declarado en 04-lock-screen-welcome.js
  // FADE_LITE_CURVA_ABAJO ya declarado en 04-lock-screen-welcome.js
  // FADE_BLURS ya declarado en 04-lock-screen-welcome.js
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
  // fadeModo ya declarado en 04-lock-screen-welcome.js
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
  // safeTopManual ya declarado en 04-lock-screen-welcome.js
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
  // tecladoDart ya declarado en 04-lock-screen-welcome.js
  // alturaBase ya declarado en 04-lock-screen-welcome.js
  // anchoBase ya declarado en 04-lock-screen-welcome.js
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
  // headerSubirPx ya declarado en 04-lock-screen-welcome.js
  try { const g = localStorage.getItem('tg-header-subir'); if (g !== null && g !== '') headerSubirPx = Number(g) || 0; } catch (e) { /* sin localStorage */ }
  window.tgSetHeaderOffset = (px) => {
    headerSubirPx = Number(px) || 0;
    try { localStorage.setItem('tg-header-subir', String(headerSubirPx)); } catch (e) { /* sin localStorage */ }
    try { Tareas.marcar('layout'); } catch (e) { /* aún no está todo creado */ }
  };
  // ultimoSafeVar ya declarado en 04-lock-screen-welcome.js
  function actualizarVarSafeTop() {
    const v = Math.round(alturaAreaSuperior());
    if (v === ultimoSafeVar) return;
    ultimoSafeVar = v;
    document.documentElement.style.setProperty('--tg-safe-top', v + 'px');
  }
  // sondaSafeTop ya declarado en 04-lock-screen-welcome.js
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

  // ALINEAR EL HEADER EN VISTA ANGOSTA (medido, porque la posición de las piezas la decide Gemini):
  // todo el header en la misma línea (centro a 12px + mitad del botón del borde de arriba), 12px de margen a ambos lados
  // y mínimo 12px de aire entre el botón de menú y la píldora "Gemini Automático".
  // headerTocado ya declarado en 04-lock-screen-welcome.js
  // firmaHeader ya declarado en 04-lock-screen-welcome.js
  // multimediaTocada ya declarado en 04-lock-screen-welcome.js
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
  // MARGEN_DERECHO_MOVIL ya declarado en 04-lock-screen-welcome.js
  function bordeDerechoBurbujas() { const h = document.querySelector('#chat-history'); const cw = document.documentElement.clientWidth; return Math.min(cw, h ? h.getBoundingClientRect().right : cw) - MARGEN_DERECHO_MOVIL; }
  // mueve UNA burbuja de usuario para que su borde derecho quede exactamente a MARGEN_DERECHO_MOVIL del borde de la pantalla
  function alinearBurbujaUsuario(b) {
    if (b.style.translate) b.style.removeProperty('translate');
    const r = b.getBoundingClientRect();
    if (r.width < 1) return;
    const dx = bordeDerechoBurbujas() - r.right;
    if (Math.abs(dx) > 0.5) b.style.setProperty('translate', dx + 'px 0', 'important');
  }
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
  cada(alinearMultimedia, 500);
  // FONDO DIFUMINADO EN LA PANTALLA DE INICIO ("¿Por dónde empezamos?", chat nuevo sin mensajes)
  // SIN crear ninguna capa ni fondo nuevo: se usa tu mismo fondo del body.
  // - se detecta el estado cero: existe .zero-state-container y todavía no hay ningún user-query / model-response
  // - las capas opacas de Gemini que tapan el fondo en esa pantalla quedan transparentes (data-tg-cero-limpio)
  // - el <chat-window> (la zona de la derecha del menú lateral) recibe un backdrop-filter: difumina lo que tiene DETRÁS (tu fondo)
  // Al enviar el primer mensaje el desenfoque se desvanece y Gemini vuelve a su estilo normal.
  // OJO: el backdrop-filter solo se pone en estado cero (no de forma permanente), porque un elemento con backdrop-filter hace que
  // los blur de sus hijos (burbujas, caja de escribir) ya no vean la imagen de fondo.
  // CERO_BLUR_PX ya declarado en 04-lock-screen-welcome.js
  // CERO_BRILLO ya declarado en 04-lock-screen-welcome.js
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

  // SCROLL SUAVE (LENIS)
  // - Lenis se empaqueta DENTRO de la extensión (lenis.min.js, listado en el manifest ANTES de content.js): una extensión no puede
  //   cargar <script src="https://unpkg.com/..."> desde la página (CSP de Gemini + mundo aislado del content script).
  // - Gemini NO hace scroll en la ventana: el único scroller real es <infinite-scroller> (el resto está en overflow: hidden, ver el
  //   bloque del fade). Por eso Lenis se crea con wrapper = ese elemento y no sobre window.
  // - Gemini puede recrear ese elemento al cambiar de chat: cada 700 ms (mantenerCapas) se comprueba y se vuelve a crear si hace falta.
  // - El auto-scroll del envío escribe scrollTop directamente: Lenis lo sincroniza solo (onNativeScroll) cuando no está animando.
  const LENIS_ACTIVO = true;
  const LENIS_OPCIONES = {
    duration: 1.2,           // duración de la inercia (más alto = más lento/suave)
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: 'vertical', // (en Lenis 1.0.x se llama "orientation"; "direction" era de versiones viejas)
    gestureOrientation: 'vertical',
    smoothWheel: true,       // suaviza la rueda del ratón ("smooth" ya no existe en 1.0.x)
    wheelMultiplier: 1,      // sensibilidad de la rueda (antes "mouseMultiplier")
    smoothTouch: false,      // en táctil se deja el scroll nativo (más fiel al dedo)
    touchMultiplier: 1
  };
  let lenis = null;
  let lenisScroller = null;
  let lenisRaf = null;
  let lenisAlto = 0;
  let lenisAvisado = false;
  despuesDeBienvenida(function () {
    const est = document.createElement('style');
    est.id = 'tg-lenis-style';
    est.textContent = `
      html.lenis, html.lenis body { height: auto; }
      infinite-scroller, .lenis.lenis-smooth { scroll-behavior: auto !important; }
      .lenis.lenis-smooth [data-lenis-prevent] { overscroll-behavior: contain; }
      .lenis.lenis-stopped { overflow: hidden; }
      .lenis.lenis-scrolling iframe { pointer-events: none; }
    `;
    (document.head || document.documentElement).appendChild(est);
  });
  // el bucle rAF de Lenis solo corre mientras hay actividad (rueda/touch/scroll/teclado) y 1.5 s después; en reposo duerme
  let lenisUltimaAct = 0;
  function bucleLenis(tiempo) {
    if (!lenis || document.hidden || pantallaBloqueada) { lenisRaf = null; return; }
    lenis.raf(tiempo);
    lenisRaf = (performance.now() - lenisUltimaAct < 1500) ? requestAnimationFrame(bucleLenis) : null;
  }
  function despertarLenis() {
    if (pantallaBloqueada) return;
    lenisUltimaAct = performance.now();
    if (lenis && lenisScroller && lenisScroller.scrollHeight !== lenisAlto) { // el contenido creció: se recalcula el límite (solo al interactuar)
      lenisAlto = lenisScroller.scrollHeight;
      try { lenis.resize(); } catch (e) { /* sin resize */ }
    }
    if (!lenisRaf && lenis) lenisRaf = requestAnimationFrame(bucleLenis);
  }
  function destruirLenis() {
    if (lenisRaf) { cancelAnimationFrame(lenisRaf); lenisRaf = null; }
    if (lenis) { try { lenis.destroy(); } catch (e) { /* ya estaba destruido */ } }
    lenis = null; lenisScroller = null; lenisAlto = 0;
  }
  function mantenerLenis() {
    if (!LENIS_ACTIVO || !lenisUsuario) { if (lenis) destruirLenis(); return; }
    if (typeof Lenis === 'undefined') { // falta lenis.min.js en el manifest: no se rompe nada, solo no hay scroll suave
      if (!lenisAvisado) { lenisAvisado = true; console.warn('[tg] Lenis no está cargado: agrega lenis.min.js al manifest, ANTES de content.js.'); }
      return;
    }
    if (sinMovimiento() || esTactil()) { destruirLenis(); return; } // respeta "reducir movimiento"; en táctil el scroll nativo ya es fluido
    let scroller = document.querySelector('infinite-scroller.chat-history') || document.querySelector('infinite-scroller');
    if (!vibesOn) {
      // sin Vibes el CSS propio (que deja a <infinite-scroller> como único scroller) está apagado: se busca el contenedor que realmente hace scroll
      const cand = [document.querySelector('infinite-scroller.chat-history'), document.querySelector('infinite-scroller'),
      document.querySelector('.chat-history-scroll-container'), document.querySelector('#chat-history')];
      const real = cand.find((e) => e && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1) ||
        cand.find((e) => e && /auto|scroll/.test(getComputedStyle(e).overflowY));
      if (real) scroller = real;
    }
    if (!scroller || !scroller.isConnected) { destruirLenis(); return; }
   
    if (lenis && lenisScroller === scroller) return;
    destruirLenis();
    try {
      lenis = new Lenis(Object.assign({ wrapper: scroller, content: scroller }, LENIS_OPCIONES));
      lenisScroller = scroller;
      lenisAlto = scroller.scrollHeight;
      if (!scroller._tgLenisEv) {
        scroller._tgLenisEv = true;
        // capture: se ejecuta ANTES que el manejador de Lenis, así el límite ya está actualizado en el primer gesto
        ['wheel', 'touchstart', 'touchmove', 'scroll', 'keydown'].forEach((ev) => scroller.addEventListener(ev, despertarLenis, { passive: true, capture: true }));
      }
      despertarLenis();
      console.log('[tg] Lenis activo sobre', scroller.tagName.toLowerCase());
    } catch (e) {
      lenis = null; lenisScroller = null;
      console.warn('[tg] No se pudo iniciar Lenis:', e);
    }
  }
  
  // ============================================================================================
  // EFECTO REBOTE ELÁSTICO (RUBBER-BANDING) INDEPENDIENTE DE LENIS
  // - Apartado de Lenis: funciona en PC (rueda/trackpad) y en móvil (táctil) con su propia física.
  // - En móvil anula el overscroll-behavior nativo para no chocar con el rebote de Android.
  // - En PC suaviza los saltos de la rueda mediante interpolación (lerp) en requestAnimationFrame.
  // ============================================================================================
  (function () {
    const MAX_ESTIRAR = 120; // px máximos que puede estirarse
    let scrollerActual = null;

    function engancharRubberBand(scroller) {
      if (!scroller || scroller._tgRubberOk) return;
      scroller._tgRubberOk = true;

      // Evita que Android WebView choque con el gesto nativo de overscroll/pull-to-refresh
      scroller.style.setProperty('overscroll-behavior-y', 'none', 'important');

      let actualY = 0;      // posición visual actual (px)
      let objetivoY = 0;    // posición objetivo (px)
      let tocando = false;  // true mientras el dedo está en pantalla
      let toqueY = null;
      let timerRueda = null;
      let raf = null;

      const pintar = (px) => {
        const val = Math.abs(px) < 0.05 ? '' : `translate3d(0, ${px.toFixed(2)}px, 0)`;
        const hijos = scroller.children;
        for (let i = 0; i < hijos.length; i++) {
          hijos[i].style.transform = val;
        }
      };

      const despertar = () => {
        if (!raf) raf = requestAnimationFrame(bucle);
      };

      function bucle() {
        raf = null;
        if (!scroller.isConnected || !vibesOn || pantallaBloqueada || cuerpoEscalado || sinMovimiento()) {
          actualY = 0;
          objetivoY = 0;
          pintar(0);
          return;
        }

        // Si el dedo sigue tocando, sigue casi directo; si es rueda o está regresando, interpola suavemente
        const suavizado = tocando ? 0.45 : 0.16;
        actualY += (objetivoY - actualY) * suavizado;

        if (!tocando && Math.abs(objetivoY) < 0.1 && Math.abs(actualY) < 0.1) {
          actualY = 0;
          objetivoY = 0;
          pintar(0);
          return; // En reposo: detiene el bucle para no gastar CPU/batería
        }

        pintar(actualY);
        raf = requestAnimationFrame(bucle);
      }

      const sumarImpulso = (deltaY, sensibilidad) => {
        if (!vibesOn || pantallaBloqueada || cuerpoEscalado || sinMovimiento()) return;

        const arriba = scroller.scrollTop <= 1 && deltaY < 0;
        const abajo = (scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 2) && deltaY > 0;

        if (arriba || abajo || Math.abs(objetivoY) > 0.1) {
          // Curva de resistencia elástica (más dura conforme se acerca al límite)
          const factor = 1 - Math.min(0.88, Math.abs(objetivoY) / (MAX_ESTIRAR * 1.15));
          objetivoY -= deltaY * sensibilidad * factor;
          objetivoY = Math.max(-MAX_ESTIRAR, Math.min(MAX_ESTIRAR, objetivoY));

          // Si el usuario invierte la dirección y cruza el origen, lo frena en 0
          if ((arriba && objetivoY < 0) || (abajo && objetivoY > 0)) {
            objetivoY = 0;
          }
          despertar();
        }
      };

      // 1. PC: Rueda del ratón y trackpad (suavizado por el bucle rAF)
      scroller.addEventListener('wheel', (e) => {
        sumarImpulso(e.deltaY, 0.28);
        clearTimeout(timerRueda);
        timerRueda = setTimeout(() => {
          objetivoY = 0;
          despertar();
        }, 120);
      }, { passive: true });

      // 2. MÓVIL: Touch sin choque nativo
      scroller.addEventListener('touchstart', (e) => {
        if (e.touches.length === 1) {
          tocando = true;
          toqueY = e.touches[0].clientY;
          clearTimeout(timerRueda);
        }
      }, { passive: true });

      scroller.addEventListener('touchmove', (e) => {
        if (!tocando || toqueY === null || e.touches.length !== 1) return;
        const y = e.touches[0].clientY;
        const deltaY = toqueY - y;
        toqueY = y;
        sumarImpulso(deltaY, 0.55);
      }, { passive: true });

      const soltarDedo = () => {
        if (!tocando) return;
        tocando = false;
        toqueY = null;
        objetivoY = 0;
        despertar();
      };
      scroller.addEventListener('touchend', soltarDedo, { passive: true });
      scroller.addEventListener('touchcancel', soltarDedo, { passive: true });
    }

    // Vigila el scroller activo de forma independiente a Lenis
    function mantenerRubberBand() {
      if (!vibesOn || pantallaBloqueada) return;
      const scroller = document.querySelector('infinite-scroller.chat-history') || document.querySelector('infinite-scroller');
      if (scroller && scroller !== scrollerActual) {
        scrollerActual = scroller;
        engancharRubberBand(scroller);
      }
    }

    cada(mantenerRubberBand, 1000);
    document.addEventListener('tg-bloqueo-cambio', () => { if (!pantallaBloqueada) mantenerRubberBand(); });
    mantenerRubberBand();
  })();

  // pasada completa (al cargar). Después el trabajo lo hace Tareas, solo cuando algo cambia
  function mantenerCapas() {
    [mantenerLenis, agregarItemMovil, marcarCapasMenuLateral, actualizarFondoMenuLateral, observarLayout, marcarCargandoRespuesta].forEach((tarea) => {
      try { tarea(); } catch (e) { console.warn('[tg] error en ' + tarea.name + ':', e); }
    });
    Tareas.marcar('layout'); Tareas.marcar('cero');
  }
  console.log('[tg] fade v35 cargado (sin aparecer/desaparecer solo durante el envío)');
  mantenerCapas();
  // latido barato: Gemini recrea elementos al cambiar de chat, así que se re-enganchan observers y Lenis;
  // el layout/menú/tema se recalculan solo de vez en cuando (el resto lo disparan observers y eventos)
  let latido = 0;
  cada(function latidoTg() {
    latido++;
    observarLayout(); mantenerLenis(); agregarItemMovil();
    if (!(window.matchMedia && window.matchMedia('(max-width: 959.98px)').matches)) document.querySelectorAll('.desktop-settings-menu').forEach((m) => { try { if (!m.querySelector('#' + ID_ITEM_PERSONALIZAR)) { marcarCapasMenu(m); agregarItemFondo(m); } } catch (e) { /* menú aún sin dibujar */ } });
    Tareas.marcar('cero'); Tareas.marcar('colapso');
    if (latido % 3 === 0) { Tareas.marcar('layout'); Tareas.marcar('menuLateral'); }
    if (latido % 4 === 0) Tareas.marcar('tema');
  }, 2000);

  // al desbloquear: se re-enganchan observers/Lenis, se reajustan carruseles y se retoman auto-scroll y puntos de carga
  document.addEventListener('tg-bloqueo-cambio', () => {
    if (pantallaBloqueada) return;
    try { observarLayout(); mantenerLenis(); agregarItemMovil(); } catch (e) { console.warn('[tg] al desbloquear:', e); }
    requestAnimationFrame(() => {
      try { if (!cuerpoEscalado) ajustarCarruseles(document.body); } catch (e) { /* sin carruseles */ }
      try { marcarPuntosCarga(); } catch (e) { /* sin puntos */ }
      try { if (siguiendoMensaje) activarAjuste(); } catch (e) { /* sin seguimiento */ }
    });
  });

  // TEMA AUTOMÁTICO SEGÚN EL COLOR DEL BODY
  // Fondo del body claro -> modo claro. Fondo oscuro -> modo oscuro.
  function parsearColor(texto) {
    const m = texto && texto.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat);
    if (p.length < 3 || p.slice(0, 3).some(isNaN)) return null;
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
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

  // ultimoTemaBody ya declarado en 04-lock-screen-welcome.js
  function revisarTemaBody() {
    const tema = detectarTemaDelBody();
    if (!tema || tema === ultimoTemaBody) return;
    ultimoTemaBody = tema;
    if (tema === temaActual) return;
    aplicarTema(tema);
    prefsGuardar({ geminiTema: tema });
  }

  let revisionTimer = null;
  function programarRevision() {
    if (pantallaBloqueada) return; // bloqueado: no se revisa el tema (al desbloquear Tareas lo revisa)
    // Lenis y la propia extensión cambian clases/estilos de <html> muy seguido: se agrupa y se revisa como mucho ~3 veces por segundo
    if (revisionTimer) return;
    revisionTimer = setTimeout(() => {
      revisionTimer = null;
      if (!pantallaBloqueada) requestAnimationFrame(revisarTemaBody);
    }, 300);
  }

  // Cambios de clase/estilo en body y html (así Gemini cambia su tema)
  const opcionesAtributos = { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'theme'] };
  new MutationObserver(programarRevision).observe(document.body, opcionesAtributos);
  new MutationObserver(programarRevision).observe(document.documentElement, opcionesAtributos);

  document.addEventListener('visibilitychange', () => { if (!document.hidden) Tareas.marcar('tema'); });
  // Cambio de tema del sistema y revisión de respaldo
  if (window.matchMedia) {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', programarRevision);
  }

  // ============================================================================================
  // INDICADOR DE CARGA (Material 3 Expressive): una figura que rota y se transforma en el CENTRO de la pantalla
  // Aparece cuando Gemini está "cargando": barrita de progreso de arriba (mat-progress-bar / role=progressbar), puntitos de
  // "pensando" o respuesta que aún no tiene texto. Se va solo (con un fade) cuando termina. Funciona con Vibes encendido o apagado.
  // Formas, en orden (como el de Material): estallido suave > galleta de 9 > pentágono > píldora > sol > trébol de 4 > óvalo
  // ============================================================================================
  (function () {
    const TAM_PX = 64;            // tamaño del indicador
    const PASO_MS = 450;          // cuánto dura cada figura (pausa + transformación)
    const PAUSA = 0.35;           // parte del paso que se queda quieta antes de transformarse (0-1)
    const GIRO_GRADOS_S = 150;     // giro continuo (grados por segundo)
    const COLOR_CLARO = '#6750A4', COLOR_OSCURO = '#D0BCFF';
    const SELECTORES = [
      'mat-progress-bar', '[role="progressbar"]',
      '.response-container[data-tg-cargando]'
    ].join(',');
    const N = 96, TAU = Math.PI * 2;
    const norm = (f) => { const a = []; let m = 0; for (let i = 0; i < N; i++) { const r = f(i / N * TAU); a.push(r); if (r > m) m = r; } return a.map((r) => r / m); };
    const lobulos = (n, base, amp, filo) => (th) => base + amp * Math.pow((1 + Math.cos(n * th)) / 2, filo);
    const poligono = (n, red) => (th) => { const seg = TAU / n; const d = ((th % seg) + seg) % seg - seg / 2; const rp = Math.cos(Math.PI / n) / Math.cos(d); const med = (1 + Math.cos(Math.PI / n)) / 2; return rp + (med - rp) * red; };
    const elipse = (a, b, p, rot) => (th) => { const ph = th - rot; return Math.pow(Math.pow(Math.abs(Math.cos(ph) / a), p) + Math.pow(Math.abs(Math.sin(ph) / b), p), -1 / p); };
    const FORMAS = [
      lobulos(10, 0.76, 0.24, 1.8),                       // estallido suave
      (th) => 0.88 + 0.12 * Math.cos(9 * th),             // galleta de 9 lados
      poligono(5, 0.6),                                   // pentágono redondeado
      elipse(1, 0.62, 2.8, -Math.PI / 4),                 // píldora
      lobulos(8, 0.84, 0.16, 0.8),                        // sol
      (th) => 0.82 - 0.18 * Math.cos(4 * th),             // trébol de 4
      elipse(1, 0.7, 2, -0.6)                             // óvalo
    ].map(norm);
    const R = 44; // radio máximo dentro del viewBox de 100 (el resto lo suaviza el borde redondeado)
    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

    const st = document.createElement('style');
    st.id = 'tg-cargando-style';
    st.textContent = `
      #tg-cargando { position: fixed; left: 50%; top: 50%; width: ${TAM_PX}px; height: ${TAM_PX}px; margin: -${TAM_PX / 2}px 0 0 -${TAM_PX / 2}px;
        z-index: 2147481000; pointer-events: none; color: ${COLOR_OSCURO}; opacity: 0; visibility: hidden; transform: scale(0.6);
        transition: opacity 0.2s ease, transform 0.25s cubic-bezier(0.2, 0, 0, 1), visibility 0s linear 0.25s; }
      html[data-tema="claro"] #tg-cargando { color: ${COLOR_CLARO}; }
      #tg-cargando.tg-on { opacity: 1; visibility: visible; transform: scale(1); transition-delay: 0s; }
      html.tg-cargando-conv .conversation-container, html.tg-cargando-conv user-query, html.tg-cargando-conv model-response { visibility: hidden !important; }
      @keyframes tgCargaGiro { to { transform: rotate(360deg); } }
      .tg-giro { animation: tgCargaGiro ${(360 / GIRO_GRADOS_S).toFixed(2)}s linear infinite; }
      @media (prefers-reduced-motion: reduce) { .tg-giro { animation: none; } }
      #tg-cargando svg { display: block; width: 100%; height: 100%; overflow: visible; will-change: transform; }
      #tg-cargando svg { filter: drop-shadow(0 4px 18px rgba(0, 0, 0, 0.55)) drop-shadow(0 0 8px rgba(0, 0, 0, 0.35)); } /* sombra en todos los niveles de blur */
    `;
    (document.head || document.documentElement).appendChild(st);

    const NS_SVG = 'http://www.w3.org/2000/svg';
    function nuevoSvg() { // sin innerHTML: Gemini usa Trusted Types y en el WebView de la app lo bloquearía
      const sv = document.createElementNS(NS_SVG, 'svg');
      sv.setAttribute('class', 'tg-giro'); sv.setAttribute('viewBox', '-50 -50 100 100'); sv.setAttribute('aria-hidden', 'true');
      const tr = document.createElementNS(NS_SVG, 'path');
      tr.setAttribute('fill', 'currentColor'); tr.setAttribute('stroke', 'currentColor'); tr.setAttribute('stroke-width', '5'); tr.setAttribute('stroke-linejoin', 'round');
      sv.appendChild(tr);
      return { sv, tr };
    }
    let raiz = null, svg = null, trazo = null;
    let visible = false, desde = 0, sinCargaDesde = 0, raf = 0, ultimoD = '', ocultoEn = 0;
    function crear() {
      raiz = document.createElement('div');
      raiz.id = 'tg-cargando';
      raiz.setAttribute('role', 'status');
      raiz.setAttribute('aria-label', 'Cargando');
      const o = nuevoSvg(); svg = o.sv; trazo = o.tr; raiz.appendChild(svg);
      document.documentElement.appendChild(raiz);
    }
    const PASOS = 12, cache = {};
    function camino(i, k) { // trazo entre la forma i y la siguiente en el paso k: se calcula UNA vez y luego sale de la caché
      const key = i * (PASOS + 1) + k;
      let d = cache[key];
      if (d) return d;
      const a = FORMAS[i], b = FORMAS[(i + 1) % FORMAS.length], e = ease(k / PASOS);
      d = '';
      for (let j = 0; j < N; j++) { const rr = (a[j] + (b[j] - a[j]) * e) * R, th = j / N * TAU; d += (j ? 'L' : 'M') + (rr * Math.cos(th)).toFixed(1) + ' ' + (rr * Math.sin(th)).toFixed(1); }
      return (cache[key] = d + 'Z');
    }
    function poner(d) { if (d !== ultimoD) { ultimoD = d; trazo.setAttribute('d', d); } }
    function cuadro(ahora) {
      raf = 0;
      if (!visible && ahora - ocultoEn > 320) return; // ya terminó el fade de salida
      const paso = (ahora - desde) / PASO_MS, idx = Math.floor(paso);
      const m = Math.min(1, Math.max(0, (paso - idx - PAUSA) / (1 - PAUSA)));
      poner(camino(((idx % FORMAS.length) + FORMAS.length) % FORMAS.length, Math.round(m * PASOS))); // solo toca el DOM cuando la forma cambió de verdad
      raf = requestAnimationFrame(cuadro);
    }
    function mostrar() {
      if (!raiz) crear();
      try { raiz.style.setProperty('color', burbujaCSS(burbuja, false), 'important'); } catch (e) { /* sin burbuja: queda el violeta por defecto */ }
      visible = true; desde = performance.now(); sinCargaDesde = 0;
      if (sinMovimiento()) { poner(camino(2, 0)); } else if (!raf) raf = requestAnimationFrame(cuadro);
      raiz.classList.add('tg-on');
    }
    function ocultar() {
      visible = false; ocultoEn = performance.now();
      if (raiz) raiz.classList.remove('tg-on'); // la animación sigue durante el fade de salida y luego se detiene sola
    }
    function hayBurbujaPensando() { // la burbuja de los puntitos va sola: el indicador del centro no sale a la vez
      const ds = document.querySelectorAll('thinking-dots-animation:not(.response-container-header *)');
      for (let i = 0; i < ds.length; i++) if (ds[i].getClientRects().length) return true;
      return false;
    }
    function hayCarga() {
      if (document.getElementById('tg-doc-velo') || hayBurbujaPensando()) return false; // con el velo de abrir documento, el cargador va dentro del velo
      const lista = document.querySelectorAll(SELECTORES);
      for (let i = 0; i < lista.length; i++) {
        const el = lista[i];
        if (el.closest('#tg-bloqueo, #tg-pin, #tg-personalizar-panel, #tg-cargando')) continue;
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) return true;
      }
      return false;
    }
    const SEL_BARRA_CONV = 'mat-progress-bar[aria-label*="onversaci"], mat-progress-bar[aria-label*="onversation"]';
    let cargaConvDesde = 0;
    function terminarConv() {
      cargandoConv = false;
      document.documentElement.classList.remove('tg-cargando-conv');
      try { Tareas.marcar('layout'); } catch (e) { /* aún no está listo */ }
      if (loteNodos.length && !lotePendiente) { lotePendiente = true; requestAnimationFrame(procesarLote); } // ahora sí: las burbujas que llegaron mientras cargaba
    }
    function revisarConv() {
      const barra = !pantallaBloqueada && document.querySelector(SEL_BARRA_CONV);
      const hay = !!barra && barra.getBoundingClientRect().height > 0;
      const t = performance.now();
      if (hay) {
        if (!cargaConvDesde) cargaConvDesde = t;
        const vencido = t - cargaConvDesde >= 8000; // seguro: si la barra se queda pegada, a los 8 s se muestra todo igual
        if (!vencido && !cargandoConv) { cargandoConv = true; document.documentElement.classList.add('tg-cargando-conv'); }
        else if (vencido && cargandoConv) terminarConv();
      } else if (cargaConvDesde) { cargaConvDesde = 0; if (cargandoConv) terminarConv(); }
    }
    function revisar() {
      // no depende del lote de mutaciones (en el móvil llega tarde): se marca aquí mismo la respuesta que aún no tiene texto
      try { if (!cargandoConv) marcarCargandoRespuesta(); } catch (e) { /* sin respuestas todavía */ }
      const hay = !pantallaBloqueada && hayCarga();
      const t = performance.now();
      if (hay) { sinCargaDesde = 0; if (!visible) mostrar(); }
      else if (visible) {
        if (!sinCargaDesde) sinCargaDesde = t;
        if (pantallaBloqueada || (t - sinCargaDesde >= 300 && t - desde >= 700)) ocultar(); // nunca parpadea: mínimo 0,7 s visible
      }
    }
    // misma figura animada pero dentro de cualquier contenedor (botón de actualizaciones): usa el color del texto (currentColor)
    function montar(cont) {
      if (cont._tgSpin) return;
      const o = nuevoSvg(); o.sv.style.cssText = 'width:100%;height:100%;display:block;overflow:visible'; cont.appendChild(o.sv);
      const sv = o.sv, tr = o.tr, t0 = performance.now(), quieto = sinMovimiento();
      const pintar = (ahora) => {
        const paso = (ahora - t0) / PASO_MS, idx = Math.floor(paso);
        const m = Math.min(1, Math.max(0, (paso - idx - PAUSA) / (1 - PAUSA)));
        const d = camino(((idx % FORMAS.length) + FORMAS.length) % FORMAS.length, Math.round(m * PASOS));
        if (tr._d !== d) { tr._d = d; tr.setAttribute('d', d); }
      };
      const bucle = (ahora) => { if (!cont._tgSpin) return; pintar(ahora); cont._tgSpin = requestAnimationFrame(bucle); };
      if (quieto) { pintar(t0 + PASO_MS * 2.2); cont._tgSpin = -1; } else cont._tgSpin = requestAnimationFrame(bucle);
    }
    function parar(cont) { if (!cont._tgSpin) return; if (cont._tgSpin > 0) cancelAnimationFrame(cont._tgSpin); cont._tgSpin = 0; cont.textContent = ''; }
    tgForma = { montar, parar };
    cada(revisar, 200);
    cada(revisarConv, 100);
  })();

  // ============================================================================================

  if (ES_APP_FLUTTER) document.addEventListener('input', () => { escribiendoHasta = performance.now() + 250; }, { capture: true, passive: true });

  // ---- NOMBRE "Gemini Vibes" en la barra lateral ----
  // El texto "Gemini" de .gemini-sidenav-text existe en las dos vistas: la móvil (9:16, dentro del mat-sidenav) y la de escritorio (16:9).
  // Solo se cambia el nodo de TEXTO (el <span> tiene un comentario de Angular dentro que no se debe tocar) y solo si dice exactamente "Gemini";
  // con Vibes apagado vuelve a "Gemini". Corre en la tarea 'menuLateral' (se marca al abrir el menú, al cambiar de tamaño y con el latido).
  function renombrarGeminiLateral() {
    const quiero = vibesOn ? 'Gemini Vibes' : 'Gemini';
    document.querySelectorAll('.gemini-sidenav-text').forEach((sp) => {
      for (let n = sp.firstChild; n; n = n.nextSibling) {
        if (n.nodeType !== 3 || !n.nodeValue.trim()) continue;
        const actual = n.nodeValue.trim();
        if (actual !== quiero && (actual === 'Gemini' || actual === 'Gemini Vibes')) n.nodeValue = ' ' + quiero + ' ';
        break;
      }
    });
  }

  // ============================================================================================
  // BORRADORES: tarjeta de acceso directo a los últimos 3 chats con texto sin enviar (pantalla "¿Por dónde empezamos?")
  // - Guarda lo escrito en la caja + la URL del chat SOLO cuando la caja pierde el foco (o la página se oculta). Máximo 20 guardados, se ven 3 y se desliza. Vacío o enviado => se borra. Sin borradores => no hay tarjeta.
  // - También anima el título letra por letra (una sola línea) con sombra, como "Gemini Vibes".
  // ============================================================================================
  (function () {
    const DEPURAR_SUBIDA = false; // true = notificaciones de diagnóstico del selector de archivos del menú móvil (ponlo en false cuando ya funcione)
    const CLAVE = 'tgBorradores', MAX = 20, VISIBLES = 3; // MAX = cuántos se guardan; VISIBLES = cuántos se ven a la vez (el resto con scroll)
    const ALTO_ITEM = 56, GAP_ITEM = 6; // alto fijo de cada botón y separación: de ahí sale el alto de la lista (3 elementos)
    const leer = () => { try { const a = JSON.parse(localStorage.getItem(CLAVE) || '[]'); return Array.isArray(a) ? a.filter((x) => x && x.url && (x.texto || (x.archivos && x.archivos.length))) : []; } catch (e) { return []; } };
    const guardar = (a) => { try { localStorage.setItem(CLAVE, JSON.stringify(a)); } catch (e) { /* sin storage */ } };
    const urlActual = () => location.href.split('#')[0];
    const editorDe = (el) => (el && el.closest) ? el.closest('input-area-v2 .ql-editor, rich-textarea .ql-editor') : null;

    let pendiente = null; // { ed, url }: caja donde se escribió (o se cambió un adjunto) desde el último guardado; la URL se anota entonces, por si cambia antes del blur

    // ============ ARCHIVOS ADJUNTOS DEL BORRADOR ============
    // 1) CAPTURA global (en fase de captura y SIN preventDefault, para no estorbar a Gemini): soltar, pegar, <input type=file> (también los ocultos).
    //    Se copian los File al instante: una FileList se vacía en cuanto la página limpia el input.
    // 2) Los bytes se guardan en IndexedDB solo al guardar el borrador; en localStorage solo queda la ficha (nombre, tipo, tamaño).
    // 3) Al abrir el borrador se reconstruye el File idéntico y se le entrega a Gemini (input -> pegar -> soltar, el primero que funcione).
    const activos = []; // { clave, file }: archivos capturados que quizá sigan adjuntos (se cruzan con los chips visibles al guardar)
    const claveDe = (f) => f.name + '|' + f.size + '|' + f.lastModified;
    const baseNombre = (n) => String(n || '').replace(/\.[^.]*$/, '').trim().toLowerCase();
    // chips de adjuntos en la caja de escribir (archivos Y miniaturas de imágenes). Si no hay <uploader-file-preview>, se cuentan los hijos del contenedor.
    function chipsActuales() {
      const set = new Set(document.querySelectorAll('input-container uploader-file-preview, uploader-file-preview-container uploader-file-preview'));
      if (!set.size) document.querySelectorAll('uploader-file-preview-container').forEach((c) => Array.from(c.children).forEach((h) => { if (h.nodeType === 1) set.add(h); }));
      return Array.from(set);
    }
    const contarChips = () => chipsActuales().length;
    let tGuardaArch = 0;
    function programarGuardadoArchivos() { // cambió lo adjuntado: si la caja no tiene el foco (si lo tiene, se guarda al perderlo) se guarda en un momento
      const ed = document.querySelector('input-area-v2 .ql-editor, rich-textarea .ql-editor');
      if (ed) pendiente = { ed: ed, url: urlActual() };
      clearTimeout(tGuardaArch);
      tGuardaArch = setTimeout(() => { if (!editorDe(document.activeElement)) guardarPendiente(); }, 1500);
    }
    function anotarArchivos(lista, via) {
      let hay = false;
      try {
        Array.from(lista || []).forEach((f) => { // Array.from copia ya: no se depende de la FileList
          if (!f || typeof f.name !== 'string' || typeof f.size !== 'number') return;
          const c = claveDe(f);
          if (activos.some((a) => a.clave === c)) return;
          activos.push({ clave: c, file: f }); hay = true;
          depurarSubida('Archivo detectado (' + via + '): ' + f.name + ' · ' + Math.max(1, Math.round(f.size / 1024)) + ' KB');
        });
        while (activos.length > 40) activos.shift();
      } catch (e) { /* sin captura */ }
      if (hay) programarGuardadoArchivos();
    }
    window.addEventListener('drop', (e) => anotarArchivos(e.dataTransfer && e.dataTransfer.files, 'soltar'), true);
    window.addEventListener('paste', (e) => anotarArchivos(e.clipboardData && e.clipboardData.files, 'pegar'), true);
    document.addEventListener('change', (e) => { const t = e.target; if (t && t.tagName === 'INPUT' && t.type === 'file' && !t.hasAttribute('data-tg')) anotarArchivos(t.files, 'input'); }, true);
    // red de seguridad para inputs que no están en el DOM (los crea y los borra la página): se anota cada vez que la página lee .files
    try {
      const d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'files');
      if (d && d.get && d.configurable) {
        Object.defineProperty(HTMLInputElement.prototype, 'files', {
          configurable: true, enumerable: d.enumerable, set: d.set, get: function () {
            const fl = d.get.call(this);
            try { if (fl && fl.length && this.type === 'file' && !this.hasAttribute('data-tg')) anotarArchivos(fl, 'input'); } catch (e) { /* nada */ }
            return fl;
          }
        });
      }
    } catch (e) { /* sin red de seguridad */ }
    // más puntos donde la página toca el File original (solo File reales, nunca Blob): la miniatura de una imagen (createObjectURL) y el FormData de la subida
    try {
      const cou = URL.createObjectURL;
      URL.createObjectURL = function (o) { try { if (typeof File !== 'undefined' && o instanceof File) anotarArchivos([o], 'miniatura'); } catch (e) { /* nada */ } return cou.apply(this, arguments); };
    } catch (e) { /* sin este punto */ }
    try {
      const fda = FormData.prototype.append;
      FormData.prototype.append = function (n, v) { try { if (typeof File !== 'undefined' && v instanceof File) anotarArchivos([v], 'formulario'); } catch (e) { /* nada */ } return fda.apply(this, arguments); };
    } catch (e) { /* sin este punto */ }
    document.addEventListener('click', (e) => { // quitar un adjunto con su X: se actualiza el borrador
      const b = e.target && e.target.closest && e.target.closest('uploader-file-preview button, .gem-attachment-close-button');
      if (b) setTimeout(programarGuardadoArchivos, 300);
    }, true);

    // ---- PUENTE DEL MENÚ MÓVIL DE SUBIDA (hoja inferior 9:16) ----
    // Gemini tiene DOS menús de subida: el de escritorio (16:9, tarjeta flotante) y el móvil (9:16, hoja inferior: Cámara / Fotos / Archivos).
    // En el móvil el selector de archivos no siempre se abría. Aquí se vigila: tras tocar uno de esos 3 botones, si Gemini NO llamó a
    // input.click() por su cuenta, se abre el input correspondiente (aún dentro de la activación del usuario). Si Gemini sí lo llamó, no se toca nada.
    // Los botones se reconocen por el id de su jslog (no cambia con el idioma): 194112 cámara, 194114 galería (Fotos), 255324 Archivos.
    const depurarSubida = (t, x) => { if (DEPURAR_SUBIDA) { console.log('[TG] subida:', t, x || ''); notificar({ titulo: 'Subida de archivos', texto: t, duracion: 5000 }); } };
    let ultimoClickInputArchivo = 0;
    try {
      const clickOrig = HTMLInputElement.prototype.click;
      HTMLInputElement.prototype.click = function () {
        try { if (this.type === 'file' && !this.hasAttribute('data-tg')) ultimoClickInputArchivo = performance.now(); } catch (e) { /* nada */ }
        return clickOrig.apply(this, arguments);
      };
    } catch (e) { /* sin vigilancia */ }
    const BOTONES_SUBIDA = {
      '194112': { nombre: 'Cámara', buscar: (up) => up.querySelector('input[type="file"][capture]') },
      '194114': { nombre: 'Fotos', buscar: (up) => Array.from(up.querySelectorAll('input[type="file"]')).find((i) => i.accept === 'image/*,video/*' && !i.hasAttribute('capture')) },
      '255324': { nombre: 'Archivos', buscar: (up) => up.querySelector('images-files-uploader input[type="file"]') }
    };
    document.addEventListener('click', (e) => {
      const b = e.target && e.target.closest && e.target.closest('button[jslog^="194112"], button[jslog^="194114"], button[jslog^="255324"]');
      if (!b || !b.closest('gem-bottom-sheet, mat-bottom-sheet-container')) return; // solo el menú móvil; el de escritorio funciona solo
      const def = BOTONES_SUBIDA[(b.getAttribute('jslog') || '').slice(0, 6)];
      const up = b.closest('uploader');
      if (!def || !up) return;
      const t0 = performance.now();
      setTimeout(() => {
        if (ultimoClickInputArchivo >= t0 - 5) { depurarSubida('Menú móvil · ' + def.nombre + ': Gemini abrió el selector por su cuenta.'); return; }
        const inp = def.buscar(up);
        if (!inp) { depurarSubida('Menú móvil · ' + def.nombre + ': Gemini no abrió el selector y no encontré su input.'); return; }
        if (!inp.isConnected) { depurarSubida('Menú móvil · ' + def.nombre + ': el menú se cerró antes de abrir el selector.'); return; }
        depurarSubida('Menú móvil · ' + def.nombre + ': Gemini no abrió el selector; lo abrí yo.');
        try { inp.click(); } catch (err) { console.warn('[TG] subida: falló input.click()', err); }
      }, 600);
    }, true);

    // qué archivos siguen realmente adjuntos: se cruzan los chips que se ven en la caja con lo capturado
    function adjuntosVigentes() {
      const chips = chipsActuales();
      if (!chips.length) return [];
      const nombres = chips.map((c) => { const t = c.querySelector('.gem-attachment-text'); return t ? (t.textContent || '').trim().toLowerCase() : ''; });
      const usados = new Set(), res = [];
      const recientes = activos.slice().reverse();
      const coincide = (a, nm) => {
        const base = baseNombre(a.file.name), n = nm.replace(/(…|\.\.\.)$/, '');
        return base === nm || a.file.name.toLowerCase() === nm || (n !== nm && base.startsWith(n));
      };
      const sobran = [];
      nombres.forEach((nm, i) => {
        const f = nm ? recientes.find((a) => !usados.has(a.clave) && coincide(a, nm)) : null;
        if (f) { usados.add(f.clave); res.push(f); } else sobran.push(i);
      });
      sobran.forEach(() => { // chip sin nombre legible (p. ej. una imagen) o con otro nombre: se le asigna lo último capturado que quede libre
        const f = recientes.find((a) => !usados.has(a.clave));
        if (f) { usados.add(f.clave); res.push(f); }
      });
      return res;
    }

    // IndexedDB: { blob, name, type, lastModified } por clave
    let dbP = null;
    const abrirDb = () => dbP || (dbP = new Promise((ok) => {
      try {
        const r = indexedDB.open('tgBorradoresArchivos', 1);
        r.onupgradeneeded = () => { r.result.createObjectStore('f'); };
        r.onsuccess = () => ok(r.result);
        r.onerror = () => ok(null);
      } catch (e) { ok(null); }
    }));
    const idb = (modo, fn) => abrirDb().then((db) => !db ? null : new Promise((ok) => {
      try {
        const tx = db.transaction('f', modo), st = tx.objectStore('f'), rq = fn(st);
        tx.oncomplete = () => ok(rq && 'result' in rq ? rq.result : true);
        tx.onerror = tx.onabort = () => ok(null);
      } catch (e) { ok(null); }
    }));
    const yaEnDb = new Set();
    function guardarBlob(a) {
      if (yaEnDb.has(a.clave)) return;
      idb('readwrite', (st) => st.put({ blob: a.file, name: a.file.name, type: a.file.type, lastModified: a.file.lastModified }, a.clave)).then((r) => {
        if (r) { yaEnDb.add(a.clave); return; }
        // no se pudo guardar (p. ej. el almacenamiento del navegador está lleno): se quita del borrador
        const lista = leer().map((x) => Object.assign({}, x, { archivos: (x.archivos || []).filter((f) => f.id !== a.clave) })).filter((x) => x.texto || x.archivos.length);
        guardar(lista);
        notificar({ titulo: 'Archivo sin guardar', texto: a.file.name + ' no cupo en el almacenamiento y no se guardó en el borrador.', duracion: 6000 });
      });
    }
    function limpiarHuerfanos(lista) { // borra de IndexedDB lo que ningún borrador usa
      const ids = new Set(); lista.forEach((x) => (x.archivos || []).forEach((f) => ids.add(f.id)));
      idb('readonly', (st) => st.getAllKeys()).then((keys) => {
        (Array.isArray(keys) ? keys : []).forEach((k) => { if (!ids.has(k)) { yaEnDb.delete(k); idb('readwrite', (st) => st.delete(k)); } });
      });
    }
    function aplicarTope() { // limpieza: se descartan borradores vacíos y se borran de IndexedDB los archivos que ningún borrador usa (no hay tope de peso)
      const a = leer();
      guardar(a);
      limpiarHuerfanos(a);
    }

    // restaurar: se reconstruye cada File idéntico (mismos bytes, nombre, tipo y fecha) y se prueba cada vía hasta que aparezcan los chips
    const esperarChips = (min, ms) => new Promise((ok) => {
      const t0 = performance.now();
      (function r() { if (contarChips() >= min) return ok(true); if (performance.now() - t0 > ms) return ok(false); setTimeout(r, 150); })();
    });
    const nuevoDt = (files) => { const dt = new DataTransfer(); files.forEach((f) => dt.items.add(f)); return dt; };
    const viaInput = (files) => {
      // OJO: el primer <input type=file> de la página es el del fondo de la extensión (poner el archivo ahí cambiaba el fondo de Gemini).
      // Solo se usa un input de la propia caja de escribir de Gemini y nunca uno de la extensión (data-tg); si no hay, se pasa a la siguiente vía.
      const inp = Array.from(document.querySelectorAll('input-container input[type="file"], input-area-v2 input[type="file"], uploader-file-preview-container input[type="file"]'))
        .find((i) => !i.disabled && !i.hasAttribute('data-tg'));
      if (!inp) return false;
      inp.files = nuevoDt(files).files;
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    };
    const viaPegar = (files) => {
      const ed = document.querySelector('input-area-v2 .ql-editor, rich-textarea .ql-editor');
      if (!ed) return false;
      ed.focus();
      ed.dispatchEvent(new ClipboardEvent('paste', { clipboardData: nuevoDt(files), bubbles: true, cancelable: true }));
      return true;
    };
    const viaSoltar = (files) => {
      const dest = document.querySelector('input-container') || document.querySelector('chat-window') || document.body;
      const dt = nuevoDt(files);
      ['dragenter', 'dragover', 'drop'].forEach((t) => dest.dispatchEvent(new DragEvent(t, { dataTransfer: dt, bubbles: true, cancelable: true })));
      return true;
    };
    async function restaurarArchivos(x) {
      const files = [];
      for (const m of (x.archivos || [])) {
        const r = await idb('readonly', (st) => st.get(m.id));
        if (r && r.blob) files.push(new File([r.blob], r.name || m.name, { type: r.type || m.type || '', lastModified: r.lastModified || m.lastModified || Date.now() }));
      }
      if (!files.length) { notificar({ titulo: 'Adjuntos no restaurados', texto: 'No se encontraron los archivos guardados de este borrador.', duracion: 5000 }); return false; }
      const antes = contarChips();
      const vias = [['input', viaInput], ['pegar', viaPegar], ['soltar', viaSoltar]];
      for (let i = 0; i < vias.length; i++) {
        let lanzado = false;
        try { lanzado = vias[i][1](files); } catch (e) { console.warn('[TG] adjuntos: falló la vía', vias[i][0], e); }
        if (!lanzado) continue;
        if (await esperarChips(antes + files.length, 3000)) {
          console.log('[TG] adjuntos restaurados por la vía:', vias[i][0]);
          notificar({ titulo: 'Adjuntos restaurados', texto: 'Adjuntos restaurados por la vía: ' + vias[i][0], duracion: 5000 });
          return true;
        }
        if (contarChips() > antes) {
          console.log('[TG] adjuntos restaurados (parcial) por la vía:', vias[i][0]);
          notificar({ titulo: 'Adjuntos restaurados (parcial)', texto: 'Adjuntos restaurados por la vía: ' + vias[i][0] + ' (llegaron ' + (contarChips() - antes) + ' de ' + files.length + ')', duracion: 5000 });
          return true;
        }
      }
      console.warn('[TG] adjuntos: ninguna vía funcionó');
      notificar({ titulo: 'Adjuntos no restaurados', texto: 'Ninguna vía funcionó (input, pegar y soltar).', duracion: 6000 });
      return false;
    }

    const est = document.createElement('style');
    est.textContent =
      // móvil / común
      '.zero-state-container h1[data-test-id="message"]{white-space:nowrap !important;font-size:min(34px,7.4vw) !important;text-align:center;max-width:100vw;}' +
      '#tg-saludo{display:inline-block;white-space:nowrap;text-shadow:0 2px 12px rgba(0,0,0,0.55),0 0 2px rgba(0,0,0,0.35);}' +
      '#tg-saludo span{display:inline-block;will-change:transform,opacity;}' +
      // ESCRITORIO (16:9): pantalla de inicio propia. Lo de Gemini en la pantalla de inicio se oculta y solo se dibuja lo necesario:
      // logo + título (nuestros), un hueco donde se coloca la caja REAL de escribir, y la tarjeta
      'html.tg-cero-desk .zero-state-container{visibility:hidden !important;}' +
      'html.tg-cero-desk input-container .input-area-container{position:fixed !important;left:var(--tg-in-x,0px) !important;top:var(--tg-in-y,0px) !important;right:auto !important;bottom:auto !important;width:var(--tg-in-w,820px) !important;margin:0 !important;transform:none !important;}' +
      '#tg-cero{position:fixed;z-index:3;display:flex;flex-direction:column;align-items:center;box-sizing:border-box;pointer-events:none;}' +
      '#tg-cero .tg-c-cab{display:flex;align-items:center;justify-content:center;gap:16px;height:64px;margin-bottom:24px;flex:none;color:#fff;font-family:"Google Sans",system-ui,sans-serif;font-size:40px;font-weight:400;line-height:1.2;white-space:nowrap;}' +
      '#tg-cero .tg-c-estrella{display:block;width:38px;height:38px;flex:none;object-fit:contain;filter:drop-shadow(0 2px 10px rgba(0,0,0,0.45));}' +
      '#tg-cero .tg-c-titulo{display:inline-block;white-space:nowrap;text-shadow:0 2px 12px rgba(0,0,0,0.55),0 0 2px rgba(0,0,0,0.35);}' +
      '#tg-cero .tg-c-titulo span{display:inline-block;will-change:transform,opacity;}' +
      '#tg-cero .tg-c-hueco{flex:none;pointer-events:none;}' +
      '#tg-cero #tg-borradores{pointer-events:auto;margin:16px 0 0;width:min(520px,92%);}' +
      // tarjeta
      '#tg-borradores{position:relative;isolation:isolate;align-self:center;flex:none;width:min(420px,calc(100vw - 40px));margin:14px auto 0;padding:10px;border-radius:22px;box-sizing:border-box;display:flex;flex-direction:column;gap:6px;' +
      'box-shadow:0 8px 30px rgba(0,0,0,0.45);color:#fff;font-family:"Google Sans",system-ui,sans-serif;}' +
      // el fondo vive en un ::before para que la tarjeta no sea "raíz de backdrop" y los botones puedan desenfocar de verdad lo de atrás
      '#tg-borradores::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;background:rgba(0,0,0,0.82);-webkit-backdrop-filter:blur(var(--tg-bf14,14px));backdrop-filter:blur(var(--tg-bf14,14px));}' +
      'html.tg-blur-baja #tg-borradores::before{background:#000;-webkit-backdrop-filter:none;backdrop-filter:none;}' +
      '#tg-borradores .tg-bor-cab{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:0 6px 2px;}' +
      '#tg-borradores .tg-bor-tit{font-size:12px;font-weight:600;opacity:0.8;white-space:nowrap;}' +
      '#tg-borradores .tg-bor-peso{font-size:12px;font-weight:500;opacity:0.55;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      // capa que bloquea la caja de escribir mientras carga el chat de un borrador
      '#tg-bor-espera{position:fixed;z-index:50;display:flex;align-items:center;justify-content:center;box-sizing:border-box;padding:0 16px;background:rgba(38,40,43,0.55);-webkit-backdrop-filter:blur(var(--tg-bf14,14px));backdrop-filter:blur(var(--tg-bf14,14px));color:#b4b8be;font:500 14px \"Google Sans\",system-ui,sans-serif;text-align:center;pointer-events:auto;cursor:not-allowed;touch-action:none;user-select:none;-webkit-user-select:none;transition:opacity 0.2s;}' +
      'html.tg-blur-baja #tg-bor-espera{background:#26282b;-webkit-backdrop-filter:none;backdrop-filter:none;}' +
      // lista con scroll: se ven VISIBLES elementos y el resto se desliza (data-lenis-prevent evita que Lenis robe el gesto)
      '#tg-borradores .tg-bor-lista{display:flex;flex-direction:column;gap:' + GAP_ITEM + 'px;max-height:' + (VISIBLES * ALTO_ITEM + (VISIBLES - 1) * GAP_ITEM) + 'px;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,0.3) transparent;}' +
      '#tg-borradores .tg-bor-lista::-webkit-scrollbar{width:4px;}' +
      '#tg-borradores .tg-bor-lista::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.3);border-radius:2px;}' +
      '#tg-borradores .tg-bor-fila{flex:none;display:flex;align-items:stretch;height:' + ALTO_ITEM + 'px;border-radius:14px;background:rgba(255,255,255,0.08);overflow:hidden;}' +
      '#tg-borradores button{all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent;}' +
      '#tg-borradores .tg-bor-main{flex:1;min-width:0;display:block;padding:10px 6px 10px 14px;font-size:14px;line-height:1.3;}' +
      '#tg-borradores .tg-bor-mas{flex:none;width:44px;display:flex;align-items:center;justify-content:center;opacity:0.75;}' +
      '#tg-borradores .tg-bor-chat{display:block;font-size:12px;font-weight:600;opacity:0.7;margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '#tg-borradores .tg-bor-txt{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '#tg-borradores .tg-bor-main:active,#tg-borradores .tg-bor-mas:active{background:rgba(255,255,255,0.12);}' +
      // menú contextual "..." de cada borrador (Abrir / Eliminar)
      '#tg-bor-menu{position:fixed;z-index:2147482000;min-width:170px;padding:6px;border-radius:16px;box-sizing:border-box;display:flex;flex-direction:column;gap:2px;background:rgba(0,0,0,0.8);-webkit-backdrop-filter:blur(var(--tg-bf14,14px)) saturate(1.4);backdrop-filter:blur(var(--tg-bf14,14px)) saturate(1.4);box-shadow:0 8px 30px rgba(0,0,0,0.5),inset 0 0 0 0.5px rgba(255,255,255,0.12);color:#fff;font-family:inherit;transform-origin:top right;}' +
      'html.tg-blur-baja #tg-bor-menu{background:#000;-webkit-backdrop-filter:none;backdrop-filter:none;}' +
      '#tg-bor-menu button{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;height:42px;padding:0 14px;border-radius:11px;font-size:14px;-webkit-tap-highlight-color:transparent;}' +
      '#tg-bor-menu button:active{background:rgba(255,255,255,0.14);}' +
      '#tg-bor-menu .tg-bor-del{color:#ff6b6b;}' +
      '#tg-bor-menu .tg-bor-del.tg-conf{background:#d93025;color:#fff;font-weight:600;}';
    (document.head || document.documentElement).appendChild(est);

    // ---- captura: SOLO cuando la caja pierde el foco (focusout) o la página se oculta; mientras escribes no se guarda nada ----
    let ultimoTexto = null;
    // ---- REGISTRO DE NOMBRES DE CHATS (id -> título) ----
    // Los nombres salen de la lista de chats de la barra lateral: en escritorio (16:9) es la lista fija; en el móvil (9:16) vive dentro del
    // <mat-sidenav> (el menú que se abre con ☰) y no siempre está dibujada. Por eso se leen los dos sitios (cualquier gem-nav-list-item de
    // conversación) y se RECUERDAN: cada vez que la lista está en pantalla se anota el nombre de cada chat; después el borrador lo encuentra
    // aunque el menú esté cerrado. El nombre sale del aria-label del enlace (es exactamente el título).
    const CLAVE_TIT = 'tgTitulosChats', MAX_TIT = 300;
    let titulos = {};
    try { titulos = JSON.parse(localStorage.getItem(CLAVE_TIT) || '{}') || {}; } catch (e) { titulos = {}; }
    const idDeUrl = (u) => { const m = String(u || '').match(/\/app\/([^/?#]+)/); return m ? m[1] : ''; };
    function escanearTitulos() {
      const enlaces = document.querySelectorAll('mat-sidenav gem-nav-list-item[data-test-id="conversation"] a[href*="/app/"], side-navigation-content gem-nav-list-item[data-test-id="conversation"] a[href*="/app/"], gem-nav-list-item[data-test-id="conversation"] a[href*="/app/"]');
      if (!enlaces.length) return;
      let cambio = false;
      enlaces.forEach((a) => {
        const id = idDeUrl(a.getAttribute('href'));
        if (!id) return;
        const t = (a.getAttribute('aria-label') || (a.querySelector('.title-text') || a).textContent || '').replace(/\s+/g, ' ').trim();
        if (!t || titulos[id] === t) return;
        delete titulos[id]; titulos[id] = t; cambio = true; // se re-añade al final: los más recientes quedan al final
      });
      if (!cambio) return;
      const claves = Object.keys(titulos);
      if (claves.length > MAX_TIT) claves.slice(0, claves.length - MAX_TIT).forEach((k) => { delete titulos[k]; });
      try { localStorage.setItem(CLAVE_TIT, JSON.stringify(titulos)); } catch (e) { /* sin guardar */ }
    }
    const tituloMostrado = (x) => titulos[idDeUrl(x.url)] || x.titulo || '';
    setInterval(() => { if (!document.hidden && !pantallaBloqueada) escanearTitulos(); }, 2000);
    function tituloChat() { // nombre del chat: el registrado (lista lateral de escritorio o mat-sidenav móvil); si no hay, el inicio de la primera pregunta
      const id = idDeUrl(location.pathname);
      if (!id) return '';
      escanearTitulos();
      let t = titulos[id] || '';
      if (!t) { const q = document.querySelector('#chat-history user-query'); if (q) t = (q.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 40); }
      return t;
    }
    function volcar(ed, urlDe) {
      const texto = (ed.innerText || '').replace(/\u200b/g, '').trim();
      const url = urlDe || urlActual();
      const vig = adjuntosVigentes();
      const aptos = vig; // sin límite de peso
      const sig = texto + '|' + url + '|' + aptos.map((a) => a.clave).join(',');
      if (sig === ultimoTexto) return;
      ultimoTexto = sig;
      const nChips = contarChips();
      if (nChips || activos.length) depurarSubida('Borrador guardado · adjuntos en pantalla: ' + nChips + ' · capturados: ' + activos.length + ' · guardados: ' + aptos.length + (nChips && !activos.length ? ' (no se capturó ninguno)' : ''));
      const previo = leer().find((x) => x.url === url);
      const a = leer().filter((x) => x.url !== url);
      if (texto || aptos.length) {
        a.unshift({
          url: url, texto: texto, titulo: tituloChat() || (previo && previo.titulo) || '', t: Date.now(),
          archivos: aptos.map((f) => ({ id: f.clave, name: f.file.name, type: f.file.type, size: f.file.size, lastModified: f.file.lastModified }))
        });
        aptos.forEach(guardarBlob);
      }
      guardar(a.slice(0, MAX));
      aplicarTope();
    }
    function guardarPendiente() {
      if (espera) return; // mientras se abre un borrador (caja bloqueada) no se guarda nada: aún se están poniendo el texto y los archivos
      const p = pendiente; pendiente = null;
      if (p && p.ed && p.ed.isConnected) volcar(p.ed, p.url);
    }
    function descartar() { // prompt enviado: ese borrador ya no existe
      pendiente = null; ultimoTexto = null;
      const url = urlActual();
      guardar(leer().filter((x) => x.url !== url));
      activos.length = 0; aplicarTope(); // enviado: los archivos de ese borrador ya no se necesitan
    }
    document.addEventListener('input', (e) => { const ed = editorDe(e.target); if (ed) pendiente = { ed: ed, url: urlActual() }; }, true); // solo anota; no guarda
    document.addEventListener('focusout', (e) => { if (editorDe(e.target)) guardarPendiente(); }, true);
    document.addEventListener('visibilitychange', () => { if (document.hidden) guardarPendiente(); }); // app a segundo plano con la caja aún enfocada
    window.addEventListener('pagehide', guardarPendiente);
    document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && editorDe(e.target)) descartar(); }, true);
    document.addEventListener('click', (e) => {
      const b = e.target && e.target.closest && e.target.closest('button.send-button, button[aria-label*="Enviar"], button[aria-label*="Send"]');
      if (b && b.closest('input-area-v2')) descartar();
    }, true);

    // ---- letras animadas: una sola línea, letra por letra, como el título de "Gemini Vibes" ----
    function animarLetras(cont, txt) {
      cont.textContent = ''; cont.setAttribute('aria-label', txt);
      const bl = nivelBlur === 'alta';
      Array.from(txt).forEach((c, i) => {
        const l = document.createElement('span'); l.setAttribute('aria-hidden', 'true'); l.style.opacity = '0';
        l.textContent = c === ' ' ? '\u00a0' : c; cont.appendChild(l);
        l.animate([
          Object.assign({ opacity: 0, transform: 'translateY(0.9em)', easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }, bl ? { filter: 'blur(10px)' } : {}),
          Object.assign({ opacity: 1, transform: 'translateY(-0.14em)', offset: 0.55, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' }, bl ? { filter: 'blur(0px)' } : {}),
          Object.assign({ opacity: 1, transform: 'translateY(0.04em)', offset: 0.8, easing: 'cubic-bezier(0.45, 0, 0.55, 1)' }, bl ? { filter: 'blur(0px)' } : {}),
          Object.assign({ opacity: 1, transform: 'translateY(0)' }, bl ? { filter: 'blur(0px)' } : {})
        ], { duration: 950, delay: 60 + i * 45, fill: 'both' });
      });
    }
    // móvil: el título de Gemini se oculta y se pone el animado en su lugar (el nodo de Angular queda intacto)
    function animarTitulo(h1) {
      const orig = h1.querySelector('.message-text');
      if (!orig) return;
      const txt = (orig.textContent || '').trim();
      if (!txt || h1._tgTxt === txt) return;
      h1._tgTxt = txt;
      const viejo = h1.querySelector('#tg-saludo'); if (viejo) viejo.remove();
      orig.style.display = 'none';
      const cont = document.createElement('span'); cont.id = 'tg-saludo';
      animarLetras(cont, txt);
      h1.appendChild(cont);
    }

    // ---- ESCRITORIO: pantalla de inicio propia (logo + título + hueco para la caja real + tarjeta) ----
    const esEscritorio = () => window.matchMedia('(min-width: 960px)').matches;
    const urlLogoPagina = () => { const pg = document.querySelector('img.sparkle-image'); return (pg && pg.src) || 'https://www.gstatic.com/lamda/images/gemini_sparkle_aurora_33f86dc0c0257da337c63.svg'; }; // el logo que usa la página
    const SALIDA_MS = 800, SALIDA_CAJA_RETRASO = 300, SALIDA_TARJETA_RETRASO = SALIDA_CAJA_RETRASO + SALIDA_MS; // la tarjeta entra cuando termina la caja
    let cero = null;
    function montarCero() {
      const w = document.createElement('div'); w.id = 'tg-cero';
      const cab = document.createElement('div'); cab.className = 'tg-c-cab';
      const logo = document.createElement('img'); logo.className = 'tg-c-estrella'; logo.alt = ''; logo.draggable = false; logo.src = urlLogoPagina();
      const tit = document.createElement('div'); tit.className = 'tg-c-titulo';
      cab.appendChild(logo); cab.appendChild(tit);
      const hueco = document.createElement('div'); hueco.className = 'tg-c-hueco';
      w.appendChild(cab); w.appendChild(hueco);
      document.body.appendChild(w);
      logo.animate([{ opacity: 0, transform: 'scale(0.3) rotate(-90deg)' }, { opacity: 1, transform: 'scale(1) rotate(0)' }], { duration: 700, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' });
      cero = { w: w, tit: tit, hueco: hueco, txt: '', sx: null, sy: null, t0: performance.now(), inAnim: false };
    }
    function desmontarCero() {
      if (!cero) return;
      cero.w.remove(); cero = null;
      const r = document.documentElement.style; r.removeProperty('--tg-in-x'); r.removeProperty('--tg-in-y'); r.removeProperty('--tg-in-w');
    }
    // coloca el marco sobre el área del chat y la caja REAL de escribir encima del hueco (se corrige solo si algún ancestro la desplaza)
    // escribe un estilo en línea solo si cambió (leer el estilo en línea no fuerza layout; escribirlo sin cambio sí invalida estilos)
    const fijarEstilo = (el, k, v) => { if (el.style[k] !== v) el.style[k] = v; };
    const fijarVar = (st, k, v) => { if (st.getPropertyValue(k) !== v) st.setProperty(k, v); };
    function sincronizarCero() {
      if (!cero || document.hidden) return;
      const area = document.querySelector('chat-window');
      const ar = area && area.getBoundingClientRect();
      if (!ar || ar.width < 50 || ar.height < 50) return;
      const w = cero.w;
      fijarEstilo(w, 'left', Math.round(ar.left) + 'px'); fijarEstilo(w, 'top', Math.round(ar.top) + 'px');
      fijarEstilo(w, 'width', Math.round(ar.width) + 'px'); fijarEstilo(w, 'height', Math.round(ar.height) + 'px');
      fijarEstilo(w, 'paddingTop', Math.max(24, Math.round(ar.height / 2 - 120)) + 'px'); // la caja queda centrada en vertical
      const ancho = Math.min(820, Math.round(ar.width * 0.9));
      fijarEstilo(cero.hueco, 'width', ancho + 'px');
      const ic = document.querySelector('input-container .input-area-container');
      if (!ic) return;
      if (!cero.inAnim && ic.animate) { // 1.º: la caja de escribir sube desde abajo (0,5 s, con fundido)
        cero.inAnim = true;
        if (!sinMovimiento()) ic.animate([{ opacity: 0, translate: '0 30px' }, { opacity: 1, translate: '0 0' }], { duration: SALIDA_MS, delay: SALIDA_CAJA_RETRASO, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'backwards' });
      }
      fijarEstilo(cero.hueco, 'height', Math.max(64, ic.offsetHeight) + 'px'); // si la caja crece al escribir, la tarjeta baja con ella
      const hr = cero.hueco.getBoundingClientRect(), r = ic.getBoundingClientRect();
      const offX = cero.sx === null ? 0 : r.left - cero.sx, offY = cero.sy === null ? 0 : r.top - cero.sy;
      cero.sx = Math.round(hr.left + (r.width > 40 ? (hr.width - r.width) / 2 : 0) - offX); cero.sy = Math.round(hr.top - offY); // centrada aunque la página limite su ancho
      const st = document.documentElement.style;
      fijarVar(st, '--tg-in-x', cero.sx + 'px'); fijarVar(st, '--tg-in-y', cero.sy + 'px'); fijarVar(st, '--tg-in-w', ancho + 'px');
    }
    window.addEventListener('resize', sincronizarCero);
    setInterval(sincronizarCero, 120);

    // ---- pesos: MB y GB ----
    const sumaArchivos = (ar) => (ar || []).reduce((p, f) => p + (f.size || 0), 0);
    function pesoTexto(bytes) {
      if (!bytes) return '0 MB';
      const mb = bytes / 1048576;
      if (mb >= 1024) { const g = mb / 1024; return String(g >= 10 ? Math.round(g) : Math.round(g * 10) / 10).replace('.', ',') + ' GB'; }
      return String(mb >= 10 ? Math.round(mb) : Math.max(0.1, Math.round(mb * 10) / 10)).replace('.', ',') + ' MB';
    }
    function puntosSvg() { // los tres puntos "..." del botón de cada borrador
      const ns = 'http://www.w3.org/2000/svg', sv = document.createElementNS(ns, 'svg');
      sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('width', '20'); sv.setAttribute('height', '20'); sv.setAttribute('aria-hidden', 'true');
      [5, 12, 19].forEach((cx) => { const c = document.createElementNS(ns, 'circle'); c.setAttribute('cx', String(cx)); c.setAttribute('cy', '12'); c.setAttribute('r', '1.9'); c.setAttribute('fill', 'currentColor'); sv.appendChild(c); });
      return sv;
    }

    // ---- menú contextual de un borrador: Abrir / Eliminar (Eliminar pide pulsar otra vez para confirmar) ----
    let menuBor = null;
    function cerrarMenuBor() {
      if (!menuBor) return;
      const m = menuBor; menuBor = null;
      clearTimeout(m.t); m.el.remove();
      document.removeEventListener('pointerdown', m.fuera, true);
      document.removeEventListener('keydown', m.tecla, true);
      if (m.lista) m.lista.removeEventListener('scroll', m.cierra);
    }
    function eliminarBorrador(x) {
      guardar(leer().filter((d) => d.url !== x.url));
      aplicarTope(); // borra de IndexedDB los archivos que ya nadie usa
    }
    function abrirMenuBor(x, boton, lista) {
      cerrarMenuBor();
      const el = document.createElement('div'); el.id = 'tg-bor-menu'; el.setAttribute('role', 'menu');
      const bAbrir = document.createElement('button'); bAbrir.type = 'button'; bAbrir.setAttribute('role', 'menuitem'); bAbrir.textContent = 'Abrir';
      const bDel = document.createElement('button'); bDel.type = 'button'; bDel.setAttribute('role', 'menuitem'); bDel.className = 'tg-bor-del'; bDel.textContent = 'Eliminar';
      const m = { el: el, x: x, lista: lista, t: 0 };
      m.fuera = (e) => { if (!el.contains(e.target) && !boton.contains(e.target)) cerrarMenuBor(); };
      m.tecla = (e) => { if (e.key === 'Escape') cerrarMenuBor(); };
      m.cierra = () => cerrarMenuBor();
      menuBor = m;
      let confirmando = false;
      bAbrir.addEventListener('click', () => { cerrarMenuBor(); abrirBorrador(x); });
      bDel.addEventListener('click', () => {
        if (!confirmando) { // primera pulsación: pide confirmación (se cancela sola a los 4 s)
          confirmando = true; bDel.textContent = '¿Eliminar borrador?'; bDel.classList.add('tg-conf');
          m.t = setTimeout(() => { confirmando = false; bDel.textContent = 'Eliminar'; bDel.classList.remove('tg-conf'); }, 4000);
          return;
        }
        cerrarMenuBor(); eliminarBorrador(x); // segunda pulsación: se elimina
      });
      el.appendChild(bAbrir); el.appendChild(bDel); document.body.appendChild(el);
      const r = boton.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
      const left = Math.min(Math.max(8, r.right - w), Math.max(8, window.innerWidth - w - 8));
      let top = r.bottom + 6; if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6);
      el.style.left = left + 'px'; el.style.top = top + 'px';
      if (!sinMovimiento() && el.animate) el.animate([{ opacity: 0, transform: 'scale(0.92)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 140, easing: 'ease-out' });
      document.addEventListener('pointerdown', m.fuera, true);
      document.addEventListener('keydown', m.tecla, true);
      if (lista) lista.addEventListener('scroll', m.cierra, { passive: true });
    }

    // ---- caja bloqueada mientras carga el chat del borrador: capa gris oscuro encima de la caja real (no se puede tocar ni escribir) ----
    let espera = null;
    function ponerEspera() {
      quitarEspera(true);
      const ed0 = document.querySelector('input-area-v2 .ql-editor, rich-textarea .ql-editor');
      if (ed0) ed0.blur();
      const o = document.createElement('div'); o.id = 'tg-bor-espera'; o.setAttribute('role', 'status');
      o.textContent = 'Esperando a que la página responda…';
      document.body.appendChild(o);
      const fijar = (k, v) => { if (o.style[k] !== v) o.style[k] = v; }; // solo escribe si cambió (evita invalidar estilos cada 100 ms)
      const ajustar = () => { // sigue a la caja real (sube con el teclado, cambia de tamaño, etc.)
        if (document.hidden) return;
        const ic = document.querySelector('input-container .input-area-container');
        const r = ic && ic.getBoundingClientRect();
        if (!r || r.width < 40) { fijar('display', 'none'); return; }
        fijar('display', 'flex');
        fijar('left', r.left + 'px'); fijar('top', r.top + 'px'); fijar('width', r.width + 'px'); fijar('height', r.height + 'px');
        fijar('borderRadius', Math.min(r.height / 2, 28) + 'px'); // bien redondeada (píldora en una línea, 28 px si la caja es alta)
      };
      ajustar();
      espera = { o: o, t: setInterval(ajustar, 100) };
    }
    function quitarEspera(ya) {
      if (!espera) return;
      clearInterval(espera.t);
      const o = espera.o; espera = null;
      if (ya || sinMovimiento()) { o.remove(); return; }
      o.style.opacity = '0'; setTimeout(() => o.remove(), 220);
    }

    // ---- abrir un borrador sin recargar: navegación SPA (pushState + popstate) y se rellena la caja ----
    function abrirBorrador(x) {
      let u; try { u = new URL(x.url); } catch (e) { return; }
      if (u.origin !== location.origin) { location.assign(x.url); return; }
      ponerEspera(); // la caja queda bloqueada hasta que el chat cargue y el texto esté puesto
      const destino = u.pathname + u.search;
      if (destino !== location.pathname + location.search) {
        history.pushState(history.state, '', destino);
        window.dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
        setTimeout(() => { if (location.pathname + location.search === destino && enEstadoCero() && /\/app\/[^/]+/.test(destino)) location.assign(x.url); }, 3500); // respaldo si la SPA no navegó
      }
      const t0 = performance.now();
      const conId = /\/app\/[^/]+/.test(destino);
      let archivos = (x.archivos && x.archivos.length) ? 'pendiente' : 'ok'; // adjuntos: pendiente -> curso -> ok
      let cuenta = -1, desde = performance.now(), intentos = 0;
      (function esperar() {
        const ed = document.querySelector('input-area-v2 .ql-editor, rich-textarea .ql-editor');
        const n = document.querySelectorAll('#chat-history user-query, #chat-history model-response').length;
        if (n !== cuenta) { cuenta = n; desde = performance.now(); } // el chat sigue cargando mensajes mientras n cambia
        const enDestino = location.pathname + location.search === destino;
        const listo = ed && enDestino && (!conId || (n > 0 && performance.now() - desde > 900));
        if (listo) {
          if ((ed.innerText || '').trim() !== x.texto.trim()) {
            ed.focus();
            document.execCommand('selectAll', false, null);
            document.execCommand('insertText', false, x.texto);
          }
          if (archivos === 'pendiente') { archivos = 'curso'; restaurarArchivos(x).catch(() => false).then(() => { archivos = 'ok'; }); }
          if (archivos === 'curso') { // la caja sigue bloqueada mientras se vuelven a adjuntar los archivos
            if (performance.now() - t0 < 40000) setTimeout(esperar, 200); else quitarEspera();
            return;
          }
          if (++intentos < 3) setTimeout(esperar, 700); // Gemini a veces vacía la caja al terminar de cargar: se comprueba y se reintenta
          else quitarEspera(); // texto puesto y comprobado: la caja vuelve a la normalidad
          return;
        }
        if (performance.now() - t0 < 15000) setTimeout(esperar, 150);
        else quitarEspera(); // tope de seguridad: si no cargó en 15 s, no se deja la caja bloqueada
      })();
    }

    // ---- tarjeta + pantalla de inicio ----
    function pintar() {
      if (pantallaBloqueada || document.hidden) return; // durante la bienvenida / pantalla de bloqueo / pestaña oculta no se monta ni se anima nada
      let c = document.getElementById('tg-borradores');
      const h1 = document.querySelector('.zero-state-container h1[data-test-id="message"]');
      const cero0 = !!h1 && enEstadoCero();
      const desk = cero0 && esEscritorio();
      document.documentElement.classList.toggle('tg-cero-desk', desk);
      if (desk) {
        if (!cero || !cero.w.isConnected) montarCero();
        const o = h1.querySelector('.message-text'), txt = o ? (o.textContent || '').trim() : '';
        if (txt && cero.txt !== txt) { cero.txt = txt; animarLetras(cero.tit, txt); }
        sincronizarCero();
      } else {
        desmontarCero();
        if (h1) animarTitulo(h1);
      }
      const a = leer();
      if (!a.length || !cero0) { if (c) c.remove(); return; }
      const padre = desk ? cero.w : (h1.closest('.top-section-container') || h1.closest('.zero-state-container'));
      if (!padre) return;
      if (!c) { c = document.createElement('div'); c.id = 'tg-borradores'; }
      const firma = JSON.stringify(a.map((x) => x.url + tituloMostrado(x) + x.texto + (x.archivos || []).map((f) => f.id).join(',')));
      if (c._f !== firma) {
        c._f = firma; c.textContent = '';
        cerrarMenuBor();
        const cab = document.createElement('div'); cab.className = 'tg-bor-cab';
        const t = document.createElement('div'); t.className = 'tg-bor-tit'; t.textContent = 'Continúa donde lo dejaste';
        const unicos = {}; a.forEach((x) => (x.archivos || []).forEach((f) => { unicos[f.id] = f.size || 0; })); // un mismo archivo en varios borradores se cuenta una vez
        const pesoTotal = Object.keys(unicos).reduce((p, k) => p + unicos[k], 0);
        const pt = document.createElement('div'); pt.className = 'tg-bor-peso'; pt.textContent = pesoTexto(pesoTotal) + ' de Borradores';
        cab.appendChild(t); cab.appendChild(pt); c.appendChild(cab);
        const lista = document.createElement('div'); lista.className = 'tg-bor-lista'; lista.setAttribute('data-lenis-prevent', '');
        c.appendChild(lista);
        a.forEach((x) => {
          const fila = document.createElement('div'); fila.className = 'tg-bor-fila';
          const b = document.createElement('button'); b.type = 'button'; b.className = 'tg-bor-main';
          const n1 = document.createElement('span'); n1.className = 'tg-bor-chat'; n1.textContent = tituloMostrado(x) || 'Chat nuevo';
          const n2 = document.createElement('span'); n2.className = 'tg-bor-txt'; const ar = x.archivos || [];
          n2.textContent = (ar.length ? pesoTexto(sumaArchivos(ar)) + (x.texto ? ' · ' : '') : '') + (x.texto || '').replace(/\s+/g, ' ');
          b.appendChild(n1); b.appendChild(n2);
          b.addEventListener('click', () => abrirBorrador(x));
          const mas = document.createElement('button'); mas.type = 'button'; mas.className = 'tg-bor-mas';
          mas.setAttribute('aria-label', 'Más opciones'); mas.setAttribute('aria-haspopup', 'menu'); mas.appendChild(puntosSvg());
          mas.addEventListener('click', (e) => { e.stopPropagation(); if (menuBor && menuBor.x === x) { cerrarMenuBor(); return; } abrirMenuBor(x, mas, lista); });
          fila.appendChild(b); fila.appendChild(mas); lista.appendChild(fila);
        });
      }
      if (c.parentElement !== padre || (!desk && padre.lastElementChild !== c)) {
        padre.appendChild(c);
        if (!sinMovimiento()) {
          const recien = desk && cero && performance.now() - cero.t0 < 2000; // al montar la pantalla espera su turno (después de la caja)
          c.animate([{ opacity: 0, translate: '0 30px' }, { opacity: 1, translate: '0 0' }], { duration: SALIDA_MS, delay: recien ? Math.max(0, SALIDA_TARJETA_RETRASO - (performance.now() - cero.t0)) : 0, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'backwards' });
        }
      }
    }
    setInterval(pintar, 200);
    document.addEventListener('tg-bloqueo-cambio', () => { if (!pantallaBloqueada) pintar(); });
  })();


  // ============================================================================================
  // TUS DOCUMENTOS: tarjeta de accesos directos a los documentos de la biblioteca de Gemini (pantalla "¿Por dónde empezamos?")
  // PEGAR justo antes de  revisarTemaBody();  (después del bloque de BORRADORES; queda encima de "Continúa donde lo dejaste").
  // - Los datos salen de https://gemini.google.com/library/documents: al abrir esa página se leen los enlaces y se guardan en localStorage (máx. 30).
  // - Ligero: un solo temporizador de 500 ms que no hace nada si la pestaña está oculta, hay un chat abierto o la pantalla está bloqueada;
  //   en la biblioteca solo vuelve a leer cuando cambia la lista; en el inicio solo reconstruye la tarjeta cuando cambian los datos.
  // ============================================================================================
  (function () {
    const CLAVE = 'tgDocumentos', MAX = 30, MAX_VER = 15, VISIBLES = 3, ALTO = 56, GAP = 6;
    const ICONOS = {
      article: 'M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z',
      code: 'M9.4 16.6L4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0l4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z',
      slides: 'M10 8v8l5-4-5-4zm9-5H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14z'
    };
    const txt = (el) => ((el && el.textContent) || '').replace(/\s+/g, ' ').trim();
    let datos = [], version = 1, sigRapida = '';
    try { const a = JSON.parse(localStorage.getItem(CLAVE) || '[]'); if (Array.isArray(a)) datos = a.filter((x) => x && x.t && x.u); } catch (e) { datos = []; }

    // ---- lectura de la biblioteca (solo en /library/documents) ----
    function escanear() {
      const as = document.querySelectorAll('ul > li > a[href*="/app/"][aria-label]:not(gem-nav-list-item *)');
      const n = as.length;
      if (!n) return;
      const sr = n + '|' + as[0].getAttribute('href') + '|' + as[n - 1].getAttribute('href');
      if (sr === sigRapida) return; // misma lista que la última vez: no se vuelve a leer
      sigRapida = sr;
      const vistos = new Set(), res = [];
      for (let k = 0; k < n && res.length < MAX; k++) {
        const a = as[k], u = a.getAttribute('href');
        if (!u || vistos.has(u)) continue;
        const col = a.querySelector('div > div');
        if (!col || col.children.length < 2) continue; // los enlaces de la barra lateral no traen fecha: se ignoran
        const t = txt(col.children[0]) || (a.getAttribute('aria-label') || '').replace(/^\S+\s+/, '').trim();
        if (!t) continue;
        vistos.add(u);
        res.push({ t: t, u: u, i: txt(a.querySelector('[aria-hidden="true"]')), f: txt(col.children[1]) });
      }
      if (!res.length) return;
      const j = JSON.stringify(res);
      if (j === JSON.stringify(datos)) return;
      datos = res; version++;
      try { localStorage.setItem(CLAVE, j); } catch (e) { /* sin storage */ }
    }

    // ---- estilos (mismo aspecto que la tarjeta de Borradores) ----
    const est = document.createElement('style'); est.id = 'tg-documentos-style';
    est.textContent =
      '#tg-documentos{pointer-events:auto;position:relative;isolation:isolate;align-self:center;flex:none;width:min(420px,calc(100vw - 40px));margin:14px auto 0;padding:10px;border-radius:22px;box-sizing:border-box;display:flex;flex-direction:column;gap:6px;box-shadow:0 8px 30px rgba(0,0,0,0.45);color:#fff;font-family:"Google Sans",system-ui,sans-serif;}' +
      '#tg-documentos::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;pointer-events:none;background:rgba(0,0,0,0.82);-webkit-backdrop-filter:blur(var(--tg-bf14,14px));backdrop-filter:blur(var(--tg-bf14,14px));}' +
      'html.tg-blur-baja #tg-documentos::before{background:#000;-webkit-backdrop-filter:none;backdrop-filter:none;}' +
      '#tg-cero #tg-documentos{margin:16px 0 0;width:min(520px,92%);}' + // escritorio: #tg-cero no recibe toques, la tarjeta sí
      '#tg-documentos .tg-doc-cab{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:0 6px 2px;}' +
      '#tg-documentos .tg-doc-tit{font-size:12px;font-weight:600;opacity:0.8;white-space:nowrap;}' +
      '#tg-documentos .tg-doc-ver{font-size:12px;font-weight:500;opacity:0.55;white-space:nowrap;color:inherit;text-decoration:none;}' +
      '#tg-documentos .tg-doc-lista{display:flex;flex-direction:column;gap:' + GAP + 'px;max-height:' + (VISIBLES * ALTO + (VISIBLES - 1) * GAP) + 'px;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,0.3) transparent;}' +
      '#tg-documentos .tg-doc-lista::-webkit-scrollbar{width:4px;}' +
      '#tg-documentos .tg-doc-lista::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.3);border-radius:2px;}' +
      '#tg-documentos .tg-doc-fila{flex:none;display:flex;align-items:center;gap:12px;height:' + ALTO + 'px;padding:0 14px;box-sizing:border-box;border-radius:14px;background:rgba(255,255,255,0.08);color:inherit;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent;}' +
      '#tg-documentos .tg-doc-fila:active{background:rgba(255,255,255,0.12);}' +
      '#tg-documentos .tg-doc-ic{flex:none;display:flex;opacity:0.85;}' +
      '#tg-documentos .tg-doc-tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;font-size:14px;line-height:1.3;}' +
      '#tg-documentos .tg-doc-t,#tg-documentos .tg-doc-f{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '#tg-documentos .tg-doc-f{font-size:12px;opacity:0.55;}' +
      // velo al abrir un documento: blur de 20px en nivel MEDIA y ALTA; en BAJA sin blur (más oscuro)
      '#tg-doc-velo{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147481500;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.55);-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);opacity:0;transition:opacity 0.2s;pointer-events:auto;}' +
      'html.tg-blur-baja #tg-doc-velo{background:rgba(0,0,0,0.75);-webkit-backdrop-filter:none;backdrop-filter:none;}' +
      '#tg-doc-velo .tg-doc-cargador{width:64px;height:64px;}';
    (document.head || document.documentElement).appendChild(est);

    // ---- navegación dentro de la SPA (igual que los borradores), con respaldo si no navegó ----
    function ir(href) {
      let u; try { u = new URL(href, location.origin); } catch (e) { return; }
      if (u.origin !== location.origin) { location.assign(u.href); return; }
      history.pushState(history.state, '', u.pathname + u.search + u.hash);
      window.dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
      setTimeout(() => { if (enEstadoCero()) location.assign(u.href); }, 3500);
    }

    // ---- abrir el DOCUMENTO (no el chat), sin pasar por la biblioteca ----
    // 1) se navega al chat del documento dentro de la SPA; 2) cuando el chat ya cargó se pone el #id del documento (así Gemini abre su panel);
    // 3) si no se abrió, se pulsa el chip del documento dentro de esa respuesta; 4) a los 10 s, respaldo: recarga con el enlace completo (una sola vez).
    // Un velo oscuro tapa todo el proceso.
    let abriendo = null;
    function velo(on) {
      if (!document.body) return;
      let v = document.getElementById('tg-doc-velo');
      if (!on) {
        if (!v) return;
        v.style.opacity = '0';
        setTimeout(() => { try { if (tgForma) tgForma.parar(v.firstChild); } catch (e) { /* nada */ } v.remove(); }, 300);
        return;
      }
      if (v) return;
      v = document.createElement('div'); v.id = 'tg-doc-velo';
      const c = document.createElement('div'); c.className = 'tg-doc-cargador';
      try { c.style.color = burbujaCSS(burbuja, false); } catch (e) { c.style.color = '#D0BCFF'; } // el color de tu burbuja, como el cargador del centro
      v.appendChild(c); document.body.appendChild(v);
      try { if (tgForma) tgForma.montar(c); } catch (e) { /* sin cargador */ } // la figura animada de Material 3 Expressive
      void v.offsetWidth; v.style.opacity = '1';
    }
    function finApertura() { abriendo = null; try { sessionStorage.removeItem('tgAbrirDoc'); } catch (e) { /* nada */ } velo(false); }
    function pasoApertura() {
      const ab = abriendo; if (!ab) return;
      const ahora = performance.now(), u = ab.u;
      if (document.querySelector('immersive-panel')) { // el panel del documento ya está abierto
        if (!ab.panel) ab.panel = ahora; else if (ahora - ab.panel > 500) { finApertura(); return; }
      } else if (ahora - ab.t0 > 10000) { // respaldo: ni el #id ni el chip lo abrieron
        const h = u.href, r = ab.r; finApertura();
        if (!r) { try { sessionStorage.setItem('tgAbrirDoc', JSON.stringify({ href: h, t: Date.now() })); } catch (e) { /* nada */ } location.assign(h); }
        return;
      }
      if (location.pathname === u.pathname) {
        const n = document.querySelectorAll('#chat-history model-response').length;
        if (n !== ab.n) { ab.n = n; ab.desde = ahora; }
        if (n && !ab.hash && ahora - ab.desde > 700) { ab.hash = ahora; if (u.hash) location.hash = u.hash; }
        if (ab.hash && !ab.chip && !ab.panel && ahora - ab.hash > 1800) {
          ab.chip = ahora;
          const id = u.hash.slice(1);
          const el = /^[\w-]+$/.test(id) ? document.querySelector('[id*="' + id + '"]') : null;
          const resp = el && (el.closest('model-response') || el);
          const chip = resp && resp.querySelector('immersive-entry-chip button, immersive-entry-chip, [class*="entry-chip"] button, [class*="entry-chip"]');
          if (chip) { try { chip.scrollIntoView({ block: 'center' }); chip.click(); } catch (e) { /* nada */ } }
        }
      }
      setTimeout(pasoApertura, 150);
    }
    function abrirDoc(href) {
      let u; try { u = new URL(href, location.origin); } catch (e) { return; }
      abriendo = { u: u, t0: performance.now(), n: -1, desde: 0, hash: 0, chip: 0, panel: 0, r: false };
      velo(true);
      if (location.pathname !== u.pathname) {
        history.pushState(history.state, '', u.pathname + u.search); // sin #id: el #id se pone cuando el chat ya cargó
        window.dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
      }
      setTimeout(pasoApertura, 300);
    }

    // ---- tarjeta ----
    function icono(nombre) {
      const ns = 'http://www.w3.org/2000/svg', sv = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
      sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('width', '22'); sv.setAttribute('height', '22'); sv.setAttribute('aria-hidden', 'true');
      p.setAttribute('d', ICONOS[nombre] || ICONOS.article); p.setAttribute('fill', 'currentColor'); sv.appendChild(p);
      return sv;
    }
    function fila(href, titulo, sub, ic, doc) {
      const a = document.createElement('a'); a.className = 'tg-doc-fila'; a.setAttribute('href', href);
      if (doc) a.setAttribute('data-doc', '');
      const i = document.createElement('span'); i.className = 'tg-doc-ic'; i.appendChild(icono(ic));
      const tx = document.createElement('span'); tx.className = 'tg-doc-tx';
      const t = document.createElement('span'); t.className = 'tg-doc-t'; t.textContent = titulo; tx.appendChild(t);
      if (sub) { const f = document.createElement('span'); f.className = 'tg-doc-f'; f.textContent = sub; tx.appendChild(f); }
      a.appendChild(i); a.appendChild(tx);
      return a;
    }
    let card = null, padreVisto = null, t0 = 0;
    const quitar = () => { if (card) { card.remove(); card = null; } };
    function construir() {
      card._v = version; card.textContent = '';
      const cab = document.createElement('div'); cab.className = 'tg-doc-cab';
      const t = document.createElement('div'); t.className = 'tg-doc-tit'; t.textContent = 'Tus documentos';
      const ver = document.createElement('a'); ver.className = 'tg-doc-ver'; ver.setAttribute('href', '/library/documents'); ver.textContent = 'Ver todos';
      cab.appendChild(t); cab.appendChild(ver); card.appendChild(cab);
      const lista = document.createElement('div'); lista.className = 'tg-doc-lista'; lista.setAttribute('data-lenis-prevent', '');
      if (!datos.length) lista.appendChild(fila('/library/documents', 'Abrir tus documentos', 'Ábrelos una vez para cargarlos aquí', 'article'));
      else datos.slice(0, MAX_VER).forEach((x) => lista.appendChild(fila(x.u, x.t, x.f, x.i, true)));
      card.appendChild(lista);
    }
    function pintar(padre, desk) {
      if (!card) {
        card = document.createElement('div'); card.id = 'tg-documentos'; card._v = 0; card._anim = false;
        card.addEventListener('click', (e) => { // un solo listener para toda la tarjeta
          const a = e.target.closest && e.target.closest('a[href]');
          if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          if (a.hasAttribute('data-doc')) abrirDoc(a.getAttribute('href')); else ir(a.getAttribute('href'));
        });
      }
      if (card._v !== version) construir();
      if (padre !== padreVisto) { padreVisto = padre; t0 = performance.now(); card._anim = false; }
      const borr = document.getElementById('tg-borradores');
      const conBorr = !!borr && borr.parentElement === padre;
      const bien = card.parentElement === padre && (conBorr ? card.nextElementSibling === borr : padre.lastElementChild === card);
      if (bien) return;
      if (conBorr) padre.insertBefore(card, borr); else padre.appendChild(card); // siempre antes de Borradores: así esa tarjeta no se pelea por ser la última
      if (!card._anim && !sinMovimiento() && card.animate) {
        card._anim = true;
        card.animate([{ opacity: 0, translate: '0 30px' }, { opacity: 1, translate: '0 0' }], { duration: 800, delay: desk ? Math.max(0, 1100 - (performance.now() - t0)) : 0, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'backwards' });
      }
    }
    function tick() {
      if (pantallaBloqueada || document.hidden) return;
      const p = location.pathname;
      if (p.indexOf('/library/documents') >= 0) { escanear(); return; }
      if (/\/app\/[^/]+/.test(p)) { quitar(); return; } // chat abierto: nada que hacer
      const h1 = document.querySelector('.zero-state-container h1[data-test-id="message"]');
      if (!h1 || !enEstadoCero()) { quitar(); return; }
      const desk = window.matchMedia('(min-width: 960px)').matches;
      const padre = desk ? document.getElementById('tg-cero') : (h1.closest('.top-section-container') || h1.closest('.zero-state-container'));
      if (padre) pintar(padre, desk);
    }
    try { // si la página se recargó por el respaldo, se retoma (una sola vez)
      const g = JSON.parse(sessionStorage.getItem('tgAbrirDoc') || 'null');
      if (g && g.href && Date.now() - g.t < 15000) { abriendo = { u: new URL(g.href, location.origin), t0: performance.now(), n: -1, desde: 0, hash: 0, chip: 0, panel: 0, r: true }; velo(true); setTimeout(pasoApertura, 300); }
    } catch (e) { /* nada */ }
    setInterval(tick, 500);
    document.addEventListener('tg-bloqueo-cambio', () => { if (!pantallaBloqueada) tick(); });
  })();


// ============================================================================================
// OCULTAR TARJETAS PROPIAS DE LA EXTENSIÓN (#tg-documentos / #tg-borradores) Y ESTILO DEL BOTÓN «Compartir»
// ============================================================================================

// ============================================================================================
(function tgOcultarTarjetasPropias() {
  if (window.__tgOcultarTarjetasPropias) return; window.__tgOcultarTarjetasPropias = true;
  const css = document.createElement('style'); css.id = 'tg-ocultar-tarjetas-propias';
  css.textContent = '#tg-documentos,#tg-borradores,chat-app-banners,get-app-banner,.app-upsell-banner,button[aria-label="Probar app"],button:has(mat-icon[fonticon="install_mobile"]){display:none !important;}';
  (document.head || document.documentElement).appendChild(css);
})();

// ============================================================================================
(function tgEstilarBotonCompartir() {
  if (window.__tgEstilarCompartir) return; window.__tgEstilarCompartir = true;
  const css = document.createElement('style'); css.id = 'tg-compartir-css';
  css.textContent = [
    'top-bar-actions gem-button.persistent-share-button button.mat-tonal-button {',
    '  background: var(--tg-input-bg, rgba(0,0,0,0.55)) !important;',
    '  background-color: var(--tg-input-bg, rgba(0,0,0,0.55)) !important;',
    '  color: var(--tg-texto, #fff) !important;',
    '  border: 0 !important;',
    '  box-shadow: none !important;',
    '  -webkit-backdrop-filter: blur(10px) !important;',
    '  backdrop-filter: blur(10px) !important;',
    '}',
    'top-bar-actions gem-button.persistent-share-button button.mat-tonal-button * {',
    '  color: inherit !important;',
    '}',
    'top-bar-actions gem-button.persistent-share-button button.mat-tonal-button .mat-icon {',
    '  color: inherit !important;',
    '}',
    '@media (max-width: 959.98px) {',
    '  user-query-file-carousel .scrollable-area, .query-file-carousel .scrollable-area {',
    '    display: flex !important;',
    '    flex-direction: row !important;',
    '    flex-wrap: nowrap !important;',
    '    justify-content: flex-end !important;',
    '    align-items: flex-end !important;',
    '    gap: 8px !important;',
    '    overflow-x: auto !important;',
    '  }',
    '}'
  ].join('\n');
  (document.head || document.documentElement).appendChild(css);
})();
