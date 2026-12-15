// Parte de Gemini Vibes — módulo agrupado por funcionalidad a partir del content.js original.
// El guard `if (location.hostname !== 'gemini.google.com') return;` del original se omite aquí
// (no es válido `return` a nivel top de script); el manifest.json ya restringe la inyección a
// https://gemini.google.com/* con "matches", así que el efecto es idéntico.
// Todos los módulos de esta extensión se ejecutan en el MISMO mundo aislado y en el orden exacto
// del manifest, así que las `const`/`let`/`function` de nivel superior de un módulo anterior son
// visibles aquí, y las de este módulo lo serán para los que carguen después.

// ============================================================================================
// CUBO DE ACCESOS DIRECTOS — el cubo 3D (Alt+Q)
// ============================================================================================

// ============================================================================================
  // CUBO (Alt + Q o mantener pulsado el botón del menú principal)
  // - Pulsa Alt + Q, o mantén pulsado 200 ms el botón del menú principal (también en móvil): aparece un cubo 3D en medio de la pantalla con tu fondo de pantalla detrás (difuminado en Medio y Alta, nítido en Baja; si es un video, continúa por donde iba y el de la página se pausa mientras el cubo está abierto).
  // - Cubo sin estrellas: el número de cada cara se ve siempre derecho (gira de 90 en 90 grados si la cara queda volteada).
  // - Barra de abajo (A, B, 1, 2, 3, 4): al tocar uno, el cubo gira hasta esa cara. Baja al abrir la tarjeta de «Editar».
  // - Se gira con el ratón o el dedo y siempre se acomoda de frente en una cara. También con las flechas del teclado.
  // - Botón redondo de regresar arriba a la izquierda (o Escape, o Alt + Q otra vez).
  // - Un clic limpio sobre el cubo quita el cubo y usa la cara que te tocó. La cara se comprueba AL INSTANTE: si el cubo aún está girando
  //   (entrada) o acomodándose, se toma la cara hacia la que va, sin esperar a que termine.
  //   · Cara SIN acceso directo: guarda el enlace del chat actual en esa cara y avisa con una notificación
  //     («Se ha guardado {chat} en la cara {X} del cubo»). Si no hay un chat abierto, avisa de que abras uno.
  //   · Cara CON acceso directo: te lleva a ese chat sin recargar la página (navegación SPA, igual que los borradores).
  //   · Arriba, fijo: «Accesos Directos». Justo ENCIMA del cubo, el título de la cara enfocada: el nombre del chat guardado, o «Toca para guardar el acceso directo» con «(nombre del chat actual)» debajo, pequeño.
  //   · Si la cara enfocada tiene chat, aparece el botón «Editar» justo DEBAJO del cubo: abre una tarjetita abajo con «Sobrescribir con "{chat actual}"» y «Eliminar acceso directo».
  //   · La interfaz es fija: el título y «Editar» no se mueven con el cubo. «Sobrescribir» y «Eliminar» no cierran el cubo: la interfaz se actualiza en el momento.
  //   · Debajo de la letra de cada cara se ve el nombre de su chat o «(Vacío)».
  //   · «Cara enfocada»: solo cuando el cubo está (casi) de frente a una cara. En posiciones intermedias (como la diagonal del inicio, o mientras lo arrastras entre caras)
  //     no hay cara enfocada: no se ve el título de arriba ni «Editar», y tocar el cubo no guarda ni hace nada (tampoco corta su giro de entrada).
  //   · Arriba a la derecha, un botón de tres puntos abre un menú: «Menú principal» (https://gemini.google.com/app?hl=es_419, sin recargar) y «Personalizar» (abre el panel).
  //   · Las caras se guardan en localStorage (lectura al instante) y en las preferencias (geminiCuboCaras).
  //     window.tgCuboBorrarCara('A') libera una cara (sin argumento, todas).
  // - Sin innerHTML (Trusted Types): todo se construye con createElement / createElementNS.
  // - window.tgAbrirCubo() lo abre desde código (por ejemplo desde Dart).
  // ============================================================================================
  (function () {
    const ETIQUETAS = ['A', '2', 'B', '4', '3', '1'];
    // normal de cada cara (coincide con su transform: la 4 es la de arriba y la 5 la de abajo) y hacia dónde apunta su eje X local
    const NORMALES = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, -1, 0], [0, 1, 0]];
    const EJE_X = [[1, 0, 0], [0, 0, -1], [-1, 0, 0], [0, 0, 1], [1, 0, 0], [1, 0, 0]];
    const NS = 'http://www.w3.org/2000/svg';
    const H = Math.PI / 2;

    // ---------- estilos (una sola vez) ----------
    function estilos() {
      if (document.getElementById('tg-cubo-estilos')) return;
      const e = document.createElement('style'); e.id = 'tg-cubo-estilos';
      e.textContent =
        '#tg-cubo,#tg-cubo *{box-sizing:border-box;}' +
        '#tg-cubo{position:fixed;inset:0;z-index:2147482999;overflow:hidden;--tgc-st:max(env(safe-area-inset-top,0px),var(--tg-safe-top,0px));--tgc-h:100vh;--tgc-res:calc(300px + var(--tgc-st) + env(safe-area-inset-bottom,0px));--tgc-cap:max(110px,calc((var(--tgc-h) - var(--tgc-res)) / 1.3));--size:min(clamp(220px,42vmin,380px),var(--tgc-cap));--edge:#8fb4ff;background:rgba(0,0,0,0);' +
        'transition:background .28s ease,backdrop-filter .28s ease,-webkit-backdrop-filter .28s ease;touch-action:none;user-select:none;-webkit-user-select:none;' +
        '-webkit-tap-highlight-color:transparent;font-family:"Trebuchet MS","Segoe UI",system-ui,sans-serif;}' +
        '@media (min-width:900px){#tg-cubo{--size:min(clamp(240px,30vw,350px),var(--tgc-cap));}}' +
        '#tg-cubo .tgc-velo{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .28s ease;}' +
        '#tg-cubo.tgc-on .tgc-velo{opacity:1;}' +
        '#tg-cubo:not(.tgc-baja) .tgc-velo{backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);}' + // mismo desenfoque que el fondo de bienvenida
        '#tg-cubo .tgc-fondo{position:absolute;inset:0;isolation:isolate;overflow:hidden;background-color:#0b0b0f;background-size:cover;background-position:center;background-repeat:no-repeat;opacity:0;transition:opacity .28s ease;}' +
        '#tg-cubo.tgc-on .tgc-fondo{opacity:1;}' +
        '#tg-cubo .tgc-stage{position:absolute;inset:0;display:grid;place-items:center;perspective:1500px;cursor:grab;outline:none;transition:opacity .22s ease;}' +
        '#tg-cubo .tgc-stage.tgc-drag{cursor:grabbing;}' +
        // PEGATINAS (imágenes/GIF sobre una cara): solo se tocan con el editor abierto (tgc-ed-on); el botón invisible se aparta para que no las tape
        '#tg-cubo .tgc-sonda{position:absolute;width:2px;height:2px;margin:-1px 0 0 -1px;visibility:hidden;pointer-events:none;}' +
        '#tg-cubo .tgc-peg{position:absolute;transform:translate(-50%,-50%) rotate(var(--r,0deg));pointer-events:none;touch-action:none;-webkit-user-select:none;user-select:none;transition:transform .16s ease;}' +
        '#tg-cubo .tgc-pegcapa{position:absolute;inset:0;pointer-events:none;transform-origin:50% 50%;transition:transform .3s ease;}' + // capa de pegatinas: gira igual que la letra para quedar siempre derecha

        '#tg-cubo .tgc-peg img{display:block;width:100%;height:auto;pointer-events:none;-webkit-user-drag:none;opacity:0;}' +
        '#tg-cubo .tgc-peg.tgc-peg-vis img{opacity:1;}' + // sin rebote ni animación: aparecen directamente
        '#tg-cubo.tgc-ed-on .tgc-face{overflow:visible;}' + // con el editor abierto las herramientas pueden asomar un poco por el borde de la cara
        '#tg-cubo.tgc-ed-on .tgc-peg{pointer-events:auto;cursor:grab;}' +
        '#tg-cubo.tgc-ed-on .tgc-hit{pointer-events:none;}' +
        '#tg-cubo .tgc-peg.tgc-peg-pres{transform:translate(-50%,-50%) rotate(var(--r,0deg)) scale(1.1);cursor:grabbing;transition:transform .12s ease;}' + // al mantenerla pulsada se agranda un poco
        '#tg-cubo .tgc-peg.tgc-peg-sel::after{content:"";position:absolute;inset:-2px;border:2px dashed rgba(255,255,255,.9);border-radius:6px;box-shadow:0 0 0 1px rgba(0,0,0,.25);pointer-events:none;}' +
        '#tg-cubo .tgc-peg-herr{position:absolute;width:30px;height:30px;padding:0;border-radius:50%;border:1px solid rgba(255,255,255,.3);background:rgba(20,20,24,.85);color:#fff;display:grid;place-items:center;cursor:pointer;touch-action:none;animation:tgc-herr .45s var(--tgc-rebote) both;}' +
        '#tg-cubo .tgc-peg-herr svg{width:16px;height:16px;transform:rotate(calc(var(--r,0deg) * -1));}' + // los iconos se quedan derechos aunque la pegatina esté rotada

        '#tg-cubo .tgc-peg-del{left:-15px;top:-15px;}' + // eliminar: esquina superior izquierda
        '#tg-cubo .tgc-peg-esc{right:-15px;bottom:-15px;cursor:nwse-resize;}#tg-cubo .tgc-peg-esc svg{transform:rotate(calc(90deg - var(--r,0deg)));}' +
        '#tg-cubo .tgc-peg-rot{right:-15px;top:-15px;cursor:grab;}' + // rotar: esquina superior derecha
        // reescalar: esquina inferior derecha
        '@keyframes tgc-herr{from{opacity:0;transform:scale(.6);}to{opacity:1;transform:scale(1);}}' +
        // con la hoja de «mover» abierta, el cubo vuelve a recibir toques (para girarlo y confirmar) y las pegatinas no
        '#tg-cubo.tgc-mover .tgc-hit{pointer-events:auto;}#tg-cubo.tgc-mover .tgc-peg{pointer-events:none;}' +
        '#tg-cubo.tgc-mover{--tgc-res:calc(450px + var(--tgc-st) + env(safe-area-inset-bottom,0px));}' + // deja sitio al título de 3 líneas y a la hoja de abajo
        // MOVER O INTERCAMBIAR: la tarjeta baja y se oscurece, y encima sale una hoja estilo iOS (3 caras a la vista, el resto con scroll, y «Cancelar» aparte)
        '#tg-cubo .tgc-tarjeta.tgc-sub{transform:translate(-50%,26px) scale(.95);filter:brightness(.4);pointer-events:none;}#tg-cubo .tgc-tarjeta.tgc-abierta.tgc-sub{transition:opacity .2s ease,transform .28s ease,filter .25s ease;}' +
        '#tg-cubo .tgc-hoja{position:absolute;z-index:6;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));width:min(420px,calc(100% - 28px));transform:translate(-50%,56px) scale(.94);opacity:0;pointer-events:none;display:flex;flex-direction:column;gap:8px;color:#fff;font-family:system-ui,-apple-system,\"Segoe UI\",sans-serif;transition:opacity .22s ease,transform .25s ease;}' +
        '#tg-cubo .tgc-hoja.tgc-hoja-on{opacity:1;transform:translate(-50%,0) scale(1);pointer-events:auto;transition:opacity .22s ease,transform .6s var(--tgc-rebote);}' +
        '#tg-cubo .tgc-hoja-caja{padding:8px;border-radius:20px;background:rgba(0,0,0,.5);backdrop-filter:blur(20px) saturate(2);-webkit-backdrop-filter:blur(20px) saturate(2);border:1px solid rgba(255,255,255,.18);box-shadow:0 14px 36px rgba(0,0,0,.45);}' + // mismo estilo que la tarjeta del editor, con un poco más de saturación para que resalte
        '#tg-cubo.tgc-baja .tgc-hoja-caja{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(0,0,0,.8);}' +
        '#tg-cubo .tgc-hoja-lista{display:flex;flex-direction:column;gap:6px;max-height:calc(var(--tgc-fila,44px) * 3.4 + 12px);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scroll-behavior:smooth;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.35) transparent;}' + // 3 filas a la vista (+ un asomo de la siguiente para que se note el scroll)
        '#tg-cubo .tgc-hoja-op{flex:none;display:flex;align-items:center;gap:12px;width:100%;height:var(--tgc-fila,44px);padding:0 16px;appearance:none;-webkit-appearance:none;border:0;border-radius:14px;background:rgba(255,255,255,.1);color:#fff;font:600 15px system-ui,-apple-system,\"Segoe UI\",sans-serif;text-align:left;cursor:pointer;}' +
        '#tg-cubo .tgc-hoja-op:hover{background:rgba(255,255,255,.18);}#tg-cubo .tgc-hoja-op.tgc-hoja-act{background:rgba(255,255,255,.26);}' +
        '#tg-cubo .tgc-hoja-l{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.18);font-weight:700;font-size:14px;}' +
        '#tg-cubo .tgc-hoja-n{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.95;}' +
        '#tg-cubo .tgc-hoja-cancel{display:block;width:100%;height:var(--tgc-fila,44px);padding:0;appearance:none;-webkit-appearance:none;border:0;border-radius:14px;background:rgba(255,255,255,.1);color:#fff;font:700 15px system-ui,-apple-system,\"Segoe UI\",sans-serif;cursor:pointer;}#tg-cubo .tgc-hoja-cancel:hover{background:rgba(255,255,255,.18);}' +
        // título del modo mover: subtítulo largo (hasta 3 líneas) y una pista más abajo, justo antes del cubo
        '#tg-cubo .tgc-titulo-s.tgc-largo{white-space:normal;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;text-align:center;font-size:13px;opacity:.92;}' +
        '#tg-cubo .tgc-titulo-u{margin-top:8px;padding:5px 14px;border-radius:14px;background:rgba(0,0,0,.5);border:1px solid rgba(255,255,255,.22);font-size:13px;font-weight:600;max-width:100%;text-align:center;overflow-wrap:anywhere;}' +
        // REBOTE: todo lo que aparece usa la misma curva con la que el cubo vuelve a su tamaño después de tocarlo (.tgc-vuelve)
        '#tg-cubo{--tgc-rebote:cubic-bezier(.45,0,.25,2);}' +
        '@keyframes tgc-pop{from{transform:scale(.5);opacity:0;}to{transform:scale(1);opacity:1;}}' +
        '@keyframes tgc-pop-editar{from{transform:translateX(-50%) scale(.6);opacity:0;}to{transform:translateX(-50%) scale(1);opacity:1;}}' +
        '@keyframes tgc-cab-in{from{transform:translateY(50%);opacity:0;}to{transform:translateY(0);opacity:1;}}' + '#tg-cubo .tgc-cab {animation:tgc-cab-in .6s ease .1s backwards;}' +
        '#tg-cubo .tgc-back,#tg-cubo .tgc-mas,#tg-cubo .tgc-globo,#tg-cubo .tgc-titulo-u{animation:tgc-pop .6s var(--tgc-rebote) .1s backwards;}#tg-cubo .tgc-globo{transform-origin:100% 50%;}' +
        '@media (prefers-reduced-motion:reduce){#tg-cubo .tgc-back,#tg-cubo .tgc-mas,#tg-cubo .tgc-cab,#tg-cubo .tgc-globo,#tg-cubo .tgc-titulo-u,#tg-cubo .tgc-editar,#tg-cubo .tgc-peg-herr{animation:none;}#tg-cubo .tgc-peg img{animation:none;}}' +
        '#tg-cubo .tgc-enter{pointer-events:none;}' + // el cubo no recibe toques: el pulso y el mantener pulsado los recibe el botón invisible de abajo
        '#tg-cubo .tgc-hit{position:absolute;z-index:1;left:50%;top:50%;width:calc(var(--size) * .9);height:calc(var(--size) * .9);transform:translate(-50%,-50%);appearance:none;-webkit-appearance:none;border:0;padding:0;margin:0;background:transparent;outline:none;cursor:inherit;-webkit-tap-highlight-color:transparent;touch-action:none;}' + // botón INVISIBLE grande en medio del cubo
        '#tg-cubo .tgc-enter{transform-style:preserve-3d;animation:tgc-rise 1.8s;}' +
        '@keyframes tgc-rise{0%{transform:translateY(50vh) scale(0);}40%{transform:translateY(-2vh) scale(.97);}100%{transform:translateY(0) scale(1);}}' +
        '@media (prefers-reduced-motion:reduce){#tg-cubo .tgc-enter{animation:none;}}' +
        '#tg-cubo .tgc-press{transform-style:preserve-3d;transition:transform .14s ease-out;}' +
        '#tg-cubo .tgc-stage.tgc-pressed .tgc-press{transform:scale(.95);}' + // mantenido: se achica
        '#tg-cubo .tgc-press.tgc-pulso,#tg-cubo .tgc-stage.tgc-pressed .tgc-press.tgc-pulso{transform:scale(1.12);transition:transform .32s;}' + // al soltar el clic: se agranda suave…
        '#tg-cubo .tgc-press.tgc-peg-grande{transform:scale(1.08);transition:transform .25s ease-out;}' + // con una pegatina seleccionada el cubo se agranda un poco
        '#tg-cubo .tgc-press.tgc-vuelve{transition:transform .5s cubic-bezier(.45,0,.25,2);}' + // …y vuelve a su tamaño
        '#tg-cubo.tgc-ed-on .tgc-editar{opacity:0;transform:translateX(-50%) scale(.6);pointer-events:none;}' + // con la tarjeta de edición abierta, «Editar» se esconde
        '#tg-cubo .tgc-cube{position:relative;width:var(--size);height:var(--size);transform-style:preserve-3d;will-change:transform;}' +
        '#tg-cubo .tgc-face{position:absolute;inset:0;background:linear-gradient(145deg,var(--tgc-c1,#12297d),var(--tgc-c2,#0b1d62) 100%);border:0;border-radius:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden;}' +
        '#tg-cubo .tgc-sombra{position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;}' +
        '#tg-cubo .tgc-label{position:absolute;inset:0;display:grid;place-items:center;color:var(--tgc-txt,#fff);font-weight:800;font-size:calc(var(--size) * .46);line-height:1;pointer-events:none;' +
        'text-shadow:var(--tgc-sh,0 3px 14px rgba(0,0,0,.4));transition:transform .3s ease;transform-origin:50% 50%;}' +
        '#tg-cubo .tgc-nombre{position:absolute;left:10%;right:10%;top:calc(50% + var(--size) * .25);text-align:center;font-weight:600;font-size:clamp(13px,calc(var(--size) * .075),22px);line-height:1.2;letter-spacing:0;opacity:.9;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;}' +
        '@media (prefers-reduced-motion:reduce){#tg-cubo .tgc-label{transition:none;}}' +
        '#tg-cubo .tgc-f0{transform:rotateY(0deg) translateZ(calc(var(--size) / 2));}' +
        '#tg-cubo .tgc-f1{transform:rotateY(90deg) translateZ(calc(var(--size) / 2));}' +
        '#tg-cubo .tgc-f2{transform:rotateY(180deg) translateZ(calc(var(--size) / 2));}' +
        '#tg-cubo .tgc-f3{transform:rotateY(-90deg) translateZ(calc(var(--size) / 2));}' +
        '#tg-cubo .tgc-f4{transform:rotateX(90deg) translateZ(calc(var(--size) / 2));}' +
        '#tg-cubo .tgc-f5{transform:rotateX(-90deg) translateZ(calc(var(--size) / 2));}' +
        '#tg-cubo .tgc-nav{ box-shadow: 0px 5px 30px 12px  rgba(0, 0, 0, 0.5) !important; position:absolute;z-index:2;left:50%;bottom:calc(20px + env(safe-area-inset-bottom,0px));width:min(420px,calc(100% - 28px));transform:translateX(-50%);display:flex;gap:4px;padding:7px;border-radius:30px;overflow:hidden;' +
        'background:rgba(0,0,0,.55);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);animation:tgc-nav-in .7s var(--tgc-rebote) .15s backwards;transition:transform .6s var(--tgc-rebote),opacity .22s ease,visibility 0s;}' +
        '#tg-cubo.tgc-baja .tgc-nav{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(0,0,0,.75);}' +
        '#tg-cubo .tgc-nav.tgc-bajada{transform:translate(-50%,calc(100% + 40px + env(safe-area-inset-bottom,0px)));opacity:0;visibility:hidden;pointer-events:none;transition:transform .3s ease,opacity .22s ease,visibility 0s .3s;}' +
        '#tg-cubo .tgc-sel{position:absolute;left:7px;top:7px;width:calc((100% - 34px) / 6);height:44px;border-radius:22px;background:rgba(255,255,255,.24);opacity:0;pointer-events:none;transition:transform .45s cubic-bezier(.3,.8,.25,1),opacity .2s ease;}' +
        '#tg-cubo .tgc-nb{position:relative;appearance:none;-webkit-appearance:none;flex:1;min-width:0;height:44px;padding:0;border:0;border-radius:22px;background:transparent;color:#fff;font:800 18px "Trebuchet MS","Segoe UI",system-ui,sans-serif;cursor:pointer;' +
        'animation:tgc-nb-in .6s var(--tgc-rebote) backwards;transition:background .2s ease;}' +
        '#tg-cubo .tgc-nb:hover{background:rgba(255,255,255,.12);}' +
        '@keyframes tgc-nav-in{from{transform:translate(-50%,calc(100% + 40px));}}' +
        '@keyframes tgc-nb-in{from{transform:translateY(60px);opacity:0;}}' +
        '@media (prefers-reduced-motion:reduce){#tg-cubo .tgc-nav,#tg-cubo .tgc-nb,#tg-cubo .tgc-sel{animation:none;transition:none;}}' +
        '#tg-cubo .tgc-back{position:absolute;top:calc(max(env(safe-area-inset-top,0px),var(--tg-safe-top,0px)) + 12px);left:14px;z-index:2;width:44px;height:44px;padding:0;border-radius:50%;' +
        'border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.55);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#fff;display:grid;place-items:center;cursor:pointer;}' +
        '#tg-cubo.tgc-baja .tgc-back{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(0,0,0,.5);}' +
        '#tg-cubo .tgc-back:hover{background:rgba(0, 0, 0, 0.5);}' +
        '#tg-cubo .tgc-back svg{width:22px;height:22px;display:block;}' +
        '#tg-cubo .tgc-cab{position:absolute;z-index:1;left:84px;right:84px;top:calc(max(env(safe-area-inset-top,0px),var(--tg-safe-top,0px)) + 12px);height:44px;display:flex;align-items:center;justify-content:center;text-align:center;color:#fff;font-weight:700;font-size:17px;letter-spacing:.01em;pointer-events:none;text-shadow:0 2px 12px rgba(0,0,0,.6);}' +
        '#tg-cubo .tgc-titulo{position:absolute;z-index:1;left:64px;right:64px;bottom:calc(50% + var(--size) / 2 * 1.3 + 16px);display:flex;flex-direction:column;align-items:center;text-align:center;color:#fff;pointer-events:none;transition:opacity .22s ease;}' +
        // etiqueta del nombre: Alta y Media = resplandor con blur; Baja = sin filtros (más ligero), con fondo translúcido y opacidad
        '#tg-cubo:not(.tgc-baja) .tgc-titulo{filter:drop-shadow(0 2px 5px rgba(0,0,0,.9)) drop-shadow(0 0 28px rgba(0,0,0,.85)) drop-shadow(0 0 44px rgba(0,0,0,.6));}' +
        '#tg-cubo:not(.tgc-baja) .tgc-titulo.tgc-brillo{animation:tgc-brillo .9s ease-out;}' +
        '@keyframes tgc-brillo{0%{filter:drop-shadow(0 0 0 rgba(255,255,255,0));}30%{filter:drop-shadow(0 0 10px rgba(255,255,255,.95)) drop-shadow(0 0 30px rgba(255,255,255,.65)) drop-shadow(0 0 46px rgba(255,255,255,.4));}100%{filter:drop-shadow(0 2px 5px rgba(0,0,0,.9)) drop-shadow(0 0 28px rgba(0,0,0,.85)) drop-shadow(0 0 44px rgba(0,0,0,.6));}}' +
        '#tg-cubo.tgc-baja .tgc-titulo-c{background:rgba(0,0,0,.55);border-radius:14px;padding:6px 16px;}' +
        '#tg-cubo.tgc-baja .tgc-titulo.tgc-brillo{animation:tgc-brillo-b .9s ease-out;}' +
        '@keyframes tgc-brillo-b{0%{opacity:.3;}35%{opacity:1;}100%{opacity:1;}}' +
        '@media (prefers-reduced-motion:reduce){#tg-cubo .tgc-titulo.tgc-brillo{animation:none;}}' +
        '#tg-cubo .tgc-titulo-c{display:flex;flex-direction:column;align-items:center;max-width:100%;}' +
        '#tg-cubo .tgc-titulo-c.tgc-nuevo{animation:tgc-tit-in .5s var(--tgc-rebote);}' +
        '#tg-cubo .tgc-titulo.tgc-oculto{opacity:0;}' + // sin cara enfocada (cubo en diagonal): no hay título
        '@keyframes tgc-tit-in{from{opacity:0;transform:translateY(12px) scale(.92);}to{opacity:1;transform:none;}}' +
        '#tg-cubo .tgc-titulo-t{font-weight:700;font-size:20px;line-height:1.25;max-width:100%;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;}' +
        '#tg-cubo .tgc-titulo-s{margin-top:2px;font-size:12px;opacity:.85;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
        '#tg-cubo .tgc-editar{position:absolute;z-index:2;left:50%;top:calc(50% + var(--size) / 2 * 1.3 + 16px);transform:translateX(-50%);height:44px;padding:0 22px;border-radius:22px;transition:opacity .22s ease,transform .5s var(--tgc-rebote);animation:tgc-pop-editar .55s var(--tgc-rebote) backwards;' +
        'border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.55);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#fff;font:600 15px system-ui,-apple-system,"Segoe UI",sans-serif;cursor:pointer;}' +
        '#tg-cubo.tgc-baja .tgc-editar{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(0,0,0,.5);}' +
        '#tg-cubo .tgc-editar:hover{background:rgba(0, 0, 0, 0.5);}' +
        '#tg-cubo .tgc-tarjeta{position:absolute;z-index:3;left:50%;bottom:calc(20px + env(safe-area-inset-bottom,0px));width:min(420px,calc(100% - 28px));transform:translate(-50%,56px) scale(.92);opacity:0;pointer-events:none;padding:8px;border-radius:20px;display:flex;flex-direction:column;gap:6px;' +
        'background:rgba(0,0,0,.55);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,.14);box-shadow:0 14px 36px rgba(0,0,0,.45);transition:opacity .2s ease,transform .25s ease,filter .25s ease;}' +
        '#tg-cubo .tgc-tarjeta.tgc-abierta{opacity:1;transform:translate(-50%,0) scale(1);pointer-events:auto;transition:opacity .2s ease,transform .6s var(--tgc-rebote),filter .25s ease;}' +
        '#tg-cubo.tgc-baja .tgc-tarjeta{background:rgba(0,0,0,.5);backdrop-filter:none;-webkit-backdrop-filter:none;}' +
        '#tg-cubo .tgc-op{appearance:none;-webkit-appearance:none;border:0;background:rgba(255,255,255,.08);color:#fff;font:600 15px system-ui,-apple-system,"Segoe UI",sans-serif;padding:14px 16px;border-radius:14px;cursor:pointer;text-align:center;white-space:normal;overflow-wrap:anywhere;}' +
        '#tg-cubo .tgc-op:hover{background:rgba(255,255,255,.16);}' +
        '#tg-cubo .tgc-op.tgc-peligro{color:#ff6b6b;}' +
        // DIÁLOGO de confirmación estilo iOS: tarjeta negra translúcida con blur (como el resto de la interfaz, no con el color del cubo) centrada; fondo difuminado y oscurecido
        '#tg-cubo .tgc-dlg-fondo{position:absolute;inset:0;z-index:9;display:grid;place-items:center;padding:20px;background:rgba(0,0,0,.42);backdrop-filter:blur(10px) saturate(1.2);-webkit-backdrop-filter:blur(10px) saturate(1.2);opacity:0;transition:opacity .2s ease;}' +
        '#tg-cubo.tgc-baja .tgc-dlg-fondo{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(0,0,0,.7);}' +
        '#tg-cubo .tgc-dlg-fondo.tgc-dlg-on{opacity:1;}' +
        '#tg-cubo .tgc-dlg{width:min(300px,100%);max-height:100%;overflow:auto;border-radius:16px;text-align:center;color:#fff;background:rgba(0,0,0,.55);' +
        'backdrop-filter:blur(28px) saturate(1.4);-webkit-backdrop-filter:blur(28px) saturate(1.4);border:1px solid rgba(255,255,255,.14);box-shadow:0 18px 48px rgba(0,0,0,.5);transform:scale(.8);transition:transform .2s ease;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;}' +
        '#tg-cubo.tgc-baja .tgc-dlg{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(0,0,0,.82);}' +
        '#tg-cubo .tgc-dlg-fondo.tgc-dlg-on .tgc-dlg{transform:scale(1);transition:transform .55s var(--tgc-rebote);}' +
        '#tg-cubo .tgc-dlg-cuerpo{padding:20px 18px 16px;}' +
        '#tg-cubo .tgc-dlg-t{font-weight:700;font-size:17px;line-height:1.25;}' +
        '#tg-cubo .tgc-dlg-m{margin-top:6px;font-size:13px;line-height:1.35;opacity:.85;}' +
        '#tg-cubo .tgc-dlg-b{display:block;width:100%;appearance:none;-webkit-appearance:none;border:0;border-top:1px solid rgba(255,255,255,.16);background:transparent;color:inherit;font:400 17px system-ui,-apple-system,"Segoe UI",sans-serif;padding:13px 12px;cursor:pointer;}' +
        '#tg-cubo .tgc-dlg-b:hover,#tg-cubo .tgc-dlg-b:focus-visible{background:rgba(255,255,255,.1);outline:0;}' +
        '#tg-cubo .tgc-dlg-b.tgc-dlg-peligro{color:#ff6b6b;}#tg-cubo .tgc-dlg-b.tgc-dlg-cancel{font-weight:600;}#tg-cubo .tgc-dlg-b:disabled{opacity:.45;cursor:default;}' +
        // vista previa 3D del cubo que se va a importar (gira sola; se puede arrastrar para girarla)
        '#tg-cubo .tgc-prev{position:relative;height:176px;margin:6px 0 2px;perspective:620px;touch-action:none;cursor:grab;display:grid;place-items:center;}' +
        '#tg-cubo .tgc-prev:active{cursor:grabbing;}' +
        '#tg-cubo .tgc-prev-cubo{--ps:112px;position:relative;width:var(--ps);height:var(--ps);transform-style:preserve-3d;}' +
        '#tg-cubo .tgc-prev-f{position:absolute;inset:0;overflow:hidden;box-sizing:border-box;backface-visibility:hidden;-webkit-backface-visibility:hidden;border:1px solid var(--edge,#8fb4ff);background:linear-gradient(135deg,var(--tgc-c1,#12297d),var(--tgc-c2,#0b1d62));display:grid;place-content:center;justify-items:center;text-align:center;color:var(--tgc-txt,#fff);}' +
        '#tg-cubo .tgc-pf0{transform:rotateY(0deg) translateZ(calc(var(--ps) / 2));}#tg-cubo .tgc-pf1{transform:rotateY(90deg) translateZ(calc(var(--ps) / 2));}#tg-cubo .tgc-pf2{transform:rotateY(180deg) translateZ(calc(var(--ps) / 2));}' +
        '#tg-cubo .tgc-pf3{transform:rotateY(-90deg) translateZ(calc(var(--ps) / 2));}#tg-cubo .tgc-pf4{transform:rotateX(90deg) translateZ(calc(var(--ps) / 2));}#tg-cubo .tgc-pf5{transform:rotateX(-90deg) translateZ(calc(var(--ps) / 2));}' +
        '#tg-cubo .tgc-prev-l{font-weight:800;font-size:calc(var(--ps) * .42);line-height:1;}' +
        '#tg-cubo .tgc-prev-n{margin-top:4px;padding:0 6px;max-width:100%;font-size:calc(var(--ps) * .1);font-weight:600;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;}' +
        '#tg-cubo .tgc-prev-p{position:absolute;transform:translate(-50%,-50%) rotate(var(--r,0deg));}#tg-cubo .tgc-prev-p img{display:block;width:100%;height:auto;pointer-events:none;}' +
        '#tg-cubo .tgc-mas{position:absolute;top:calc(max(env(safe-area-inset-top,0px),var(--tg-safe-top,0px)) + 12px);right:14px;z-index:2;width:44px;height:44px;padding:0;border-radius:50%;' +
        'border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.55);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#fff;display:grid;place-items:center;cursor:pointer;}' +
        '#tg-cubo.tgc-baja .tgc-mas{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(0,0,0,.5);}' +
        '#tg-cubo .tgc-mas:hover{background:rgba(0, 0, 0, 0.5);}' +
        '#tg-cubo .tgc-mas svg{width:22px;height:22px;display:block;}' +
        '#tg-cubo .tgc-menu{position:absolute;z-index:4;right:14px;top:calc(max(env(safe-area-inset-top,0px),var(--tg-safe-top,0px)) + 64px);min-width:210px;padding:6px;border-radius:16px;display:flex;flex-direction:column;gap:2px;transform-origin:100% 0;transform:scale(.7);opacity:0;pointer-events:none;' +
        'background:rgba(0,0,0,.55);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,.14);box-shadow:0 14px 36px rgba(0,0,0,.45);transition:opacity .16s ease,transform .16s ease;}' +
        '#tg-cubo .tgc-menu.tgc-abierto{opacity:1;transform:none;pointer-events:auto;transition:opacity .16s ease,transform .5s var(--tgc-rebote);}' +
        '#tg-cubo.tgc-baja .tgc-menu{background:rgba(0,0,0,.5);backdrop-filter:none;-webkit-backdrop-filter:none;}' +
        '#tg-cubo .tgc-mi{appearance:none;-webkit-appearance:none;border:0;background:transparent;color:#fff;font:600 15px system-ui,-apple-system,"Segoe UI",sans-serif;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:12px;cursor:pointer;text-align:left;}' +
        '#tg-cubo .tgc-mi:hover{background:rgba(255,255,255,.12);}' +
        '#tg-cubo .tgc-mi svg{width:22px;height:22px;flex:none;display:block;}' +
        '#tg-cubo.tgc-off .tgc-cab,#tg-cubo.tgc-off .tgc-titulo,#tg-cubo.tgc-off .tgc-editar,#tg-cubo.tgc-off .tgc-tarjeta,#tg-cubo.tgc-off .tgc-nav,#tg-cubo.tgc-off .tgc-menu{opacity:0;}' +
        // conversaciones guardadas: botón con cubo isométrico (debajo de los tres puntos), su globo de diálogo y su menú
        '#tg-cubo .tgc-mas.tgc-guard{top:calc(max(env(safe-area-inset-top,0px),var(--tg-safe-top,0px)) + 66px);transition:opacity .3s ease;}' +
        '#tg-cubo .tgc-globo{position:absolute;z-index:2;right:68px;top:calc(max(env(safe-area-inset-top,0px),var(--tg-safe-top,0px)) + 66px);width:max-content;max-width:min(240px,calc(100% - 82px));min-height:44px;padding:6px 14px;border:0;border-radius:18px;line-height:1.3;text-align:center;background:#fff;color:#111;font:600 13px system-ui,-apple-system,"Segoe UI",sans-serif;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.35);transition:opacity .2s ease;}' +
        '#tg-cubo .tgc-globo::after{content:"";position:absolute;right:-6px;top:calc(50% - 6px);border-left:7px solid #fff;border-top:6px solid transparent;border-bottom:6px solid transparent;}' +
        '#tg-cubo .tgc-globo.tgc-oculto,#tg-cubo.tgc-off .tgc-globo{opacity:0;pointer-events:none;}' +
        '#tg-cubo .tgc-menu.tgc-lista{top:calc(max(env(safe-area-inset-top,0px),var(--tg-safe-top,0px)) + 118px);width:min(280px,calc(100% - 28px));max-height:calc(100% - 220px);overflow-y:auto;touch-action:pan-y;}' +
        '#tg-cubo .tgc-lista .tgc-mi{flex:none;}' +
        '#tg-cubo .tgc-letra{flex:none;width:26px;height:26px;border-radius:8px;display:grid;place-items:center;background:rgba(255,255,255,.18);font-weight:800;}' +
        '#tg-cubo .tgc-lista .tgc-txt{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
        '#tg-cubo .tgc-vacio{padding:12px 14px;color:#fff;font:500 14px system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center;}' +
        // salida: el cubo baja girando como engranaje hacia la izquierda; los botones de arriba y el resto se desvanecen
        '#tg-cubo .tgc-back,#tg-cubo .tgc-mas,#tg-cubo .tgc-cab{transition:opacity .3s ease;}' +
        '#tg-cubo.tgc-off .tgc-back,#tg-cubo.tgc-off .tgc-mas{opacity:0;pointer-events:none;}' +
        '#tg-cubo.tgc-off .tgc-enter{animation:tgc-sale .6s cubic-bezier(.5,0,.75,.4) forwards;}' +
        // ---- PANTALLA DE MÚSICA ----
        '#tg-cubo.tgc-mus-ini .tgc-stage,#tg-cubo.tgc-mus-ini .tgc-nav{display:none;}' +
        '#tg-cubo.tgc-mus .tgc-stage{transform:translateY(34vh) scale(.3);opacity:0;visibility:hidden;pointer-events:none;transition:transform .55s cubic-bezier(.5,0,.75,.4),opacity .4s ease .1s,visibility 0s linear .55s;}' +
        '#tg-cubo.tgc-mus .tgc-nav{transform:translate(-50%,calc(100% + 40px + env(safe-area-inset-bottom,0px))) scale(.5);opacity:0;visibility:hidden;pointer-events:none;transition:transform .5s cubic-bezier(.5,0,.75,.4),opacity .3s ease,visibility 0s linear .5s;}' +
        '#tg-cubo.tgc-mus :is(.tgc-titulo,.tgc-editar,.tgc-tarjeta,.tgc-guard,.tgc-lista,.tgc-globo,.tgc-hoja){opacity:0 !important;pointer-events:none !important;visibility:hidden;}' +
        '#tg-cubo.tgc-ret .tgc-enter{animation:tgc-rise2 1.8s;}' +
        '@keyframes tgc-rise2{0%{transform:translateY(50vh) scale(0);}40%{transform:translateY(-2vh) scale(.97);}100%{transform:translateY(0) scale(1);}}' +
        '#tg-cubo.tgc-ret .tgc-stage{transition:none;}' +
        '#tg-cubo.tgc-ret .tgc-nav{animation-name:tgc-nav-in2;transition:opacity .22s ease,visibility 0s;}' +
        '#tg-cubo.tgc-ret .tgc-nb{animation-name:tgc-nb-in2;}' +
        '@keyframes tgc-nav-in2{from{transform:translate(-50%,calc(100% + 40px));}}' +
        '@keyframes tgc-nb-in2{from{transform:translateY(60px);opacity:0;}}' +
        '#tg-cubo:not(.tgc-mus) .tgm{visibility:hidden;pointer-events:none;transition:visibility 0s linear .35s;}' +
        '@keyframes tgm-cubo-in{from{transform:scale(.15);opacity:0;}to{transform:scale(1);opacity:1;}}' +
        '#tg-cubo .tgc-cab-mus{opacity:0;animation:none;}#tg-cubo.tgc-mus .tgc-cab-mus{opacity:1;}#tg-cubo.tgc-mus .tgc-cab:not(.tgc-cab-mus){opacity:0;}' +
        '#tg-cubo.tgc-mus-ini .tgc-cab:not(.tgc-cab-mus){animation:none;}#tg-cubo.tgc-mus-ini .tgc-cab-mus{animation:tgc-cab-in .6s ease .1s backwards;}' +
        '#tg-cubo .tgm{position:absolute;inset:0;z-index:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:calc(var(--tgc-st) + 76px) 24px calc(28px + env(safe-area-inset-bottom,0px));box-sizing:border-box;color:#fff;text-align:center;pointer-events:none;touch-action:none;-webkit-user-select:none;user-select:none;}' +
        '#tg-cubo.tgc-mus .tgm{pointer-events:auto;}' +
        '#tg-cubo .tgm-it{opacity:0;transform:translateY(90px) scale(.5);transition:opacity .2s ease,transform .3s ease;}' +
        '#tg-cubo.tgc-mus.tgc-on .tgm-it{opacity:1;transform:none;transition:opacity .45s ease calc(var(--i) * 110ms + 260ms),transform .75s var(--tgc-rebote) calc(var(--i) * 110ms + 260ms);}' +
        '#tg-cubo .tgm-art{width:min(74vw,340px,calc(var(--tgc-h,100vh) * .36));aspect-ratio:1;border-radius:28px;overflow:hidden;background:rgba(255,255,255,.14);box-shadow:0 18px 50px rgba(0,0,0,.45);display:grid;place-items:center;margin-bottom:26px;}' +
        '#tg-cubo .tgm-art img{width:100%;height:100%;object-fit:cover;}#tg-cubo .tgm-art svg{width:42%;height:42%;fill:currentColor;opacity:.9;}' +
        '#tg-cubo .tgm-art,#tg-cubo .tgm-cabtxt{position:relative;top:-32px;}' +
        '#tg-cubo .tgm{transition:padding-right .55s cubic-bezier(.22,1,.36,1);}#tg-cubo .tgm.tgm-con-lista{padding-right:min(46vw,560px);}' +
        '#tg-cubo .tgm-ctl{position:relative;}' +
        '#tg-cubo .tgm-btn.tgm-lista{position:absolute;left:calc(100% + 22px);top:50%;margin-top:-27px;}' +
        '#tg-cubo .tgm-vacio .tgm-ctl .tgm-lista{pointer-events:auto;}' +
        '#tg-cubo .tgm-panel{position:absolute;top:calc(var(--tgc-st) + 90px);bottom:calc(40px + env(safe-area-inset-bottom,0px));right:max(32px,4vw);width:min(40vw,480px);display:flex;align-items:center;opacity:0;transform:translateX(60px);pointer-events:none;visibility:hidden;transition:opacity .4s ease,transform .55s cubic-bezier(.22,1,.36,1),visibility 0s linear .55s;text-align:left;}' +
        '#tg-cubo .tgm.tgm-con-lista .tgm-panel{opacity:1;transform:none;pointer-events:auto;visibility:visible;transition:opacity .45s ease .12s,transform .6s cubic-bezier(.22,1,.36,1) .08s,visibility 0s;}' +
        '#tg-cubo:not(.tgc-mus) .tgm.tgm-con-lista .tgm-panel{opacity:0;transform:translateY(70%) scale(.92);pointer-events:none;visibility:hidden;transition:opacity .32s ease,transform .5s cubic-bezier(.5,0,.8,.4),visibility 0s linear .5s;}' + // al ir al cubo: baja y se desvanece
        '#tg-cubo.tgc-ret.tgc-mus .tgm.tgm-con-lista .tgm-panel{transition:opacity .45s ease .3s,transform .65s cubic-bezier(.22,1,.36,1) .25s,visibility 0s;}' + // al volver a la música: sube después de los datos de la canción
        '#tg-cubo .tgm-panel .tg-gc{width:100%;max-height:100%;animation:none;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);box-shadow:0 18px 50px rgba(0,0,0,.3);-webkit-backdrop-filter:blur(60px);backdrop-filter:blur(60px);}' +
        '#tg-cubo.tgc-baja .tgm-panel .tg-gc{background:rgba(0,0,0,.6);-webkit-backdrop-filter:none;backdrop-filter:none;}' +
        '#tg-cubo .tgm-panel .tg-gc-fila:hover{background:rgba(255,255,255,.1);}' +
        '#tg-cubo .tgm-panel .tg-gc-menu,#tg-cubo .tgm-panel .tg-gc-conf > div{background:rgba(30,32,38,.92);}' +
        '#tg-cubo .tgm-cabtxt{max-width:min(88vw,520px);text-shadow:0 2px 12px rgba(0,0,0,.6);}' +
        '#tg-cubo .tgm-tit{font-weight:700;font-size:clamp(20px,5.6vw,27px);line-height:1.2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}' +
        '#tg-cubo .tgm-sub{font-size:16px;opacity:.8;margin-top:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}#tg-cubo .tgm-sub:empty{display:none;}' +
        '#tg-cubo .tgm-tit,#tg-cubo .tgm-sub{padding:14px 18px;margin-left:-18px;margin-right:-18px;}#tg-cubo .tgm-tit{margin-top:-14px;margin-bottom:-14px;}#tg-cubo .tgm-sub{margin-top:-8px;margin-bottom:-14px;}' +
        '#tg-cubo .tgm-barra-caja{width:min(88vw,420px);margin-top:26px;text-shadow:0 2px 10px rgba(0,0,0,.6);}' +
        '#tg-cubo .tgm-barra{position:relative;height:28px;cursor:pointer;touch-action:none;}' +
        '#tg-cubo .tgm-barra::before{content:"";position:absolute;left:0;right:0;top:50%;height:5px;margin-top:-2.5px;border-radius:3px;background:rgba(255,255,255,.3);}' +
        '#tg-cubo .tgm-prog{position:absolute;left:0;top:50%;height:5px;margin-top:-2.5px;width:0;border-radius:3px;background:#fff;pointer-events:none;}' +
        '#tg-cubo .tgm-tiempos{display:flex;justify-content:space-between;font-size:12.5px;opacity:.85;font-variant-numeric:tabular-nums;}' +
        '#tg-cubo .tgm-ctl{display:flex;align-items:center;justify-content:center;gap:22px;margin-top:16px;}' +
        '#tg-cubo .tgm-btn{width:54px;height:54px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;cursor:pointer;color:#fff;background:rgba(255,255,255,.16);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);transition:transform .15s ease,filter .15s ease;}' +
        '#tg-cubo.tgc-baja .tgm-btn{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(0,0,0,.5);}' +
        '#tg-cubo .tgm-btn:hover{filter:brightness(1.2);}#tg-cubo .tgm-btn:active{transform:scale(.93);}' +
        '#tg-cubo .tgm-btn svg{width:26px;height:26px;fill:currentColor;pointer-events:none;}' +
        '#tg-cubo .tgm-play{width:74px;height:74px;background:var(--tg-burbuja-bg,rgba(0,89,255,.7));color:var(--tg-burbuja-texto,#fff);}#tg-cubo .tgm-play svg{width:36px;height:36px;}' +
        '#tg-cubo.tgc-mus.tgc-on .tgm-vacio .tgm-barra-caja,#tg-cubo.tgc-mus.tgc-on .tgm-vacio .tgm-ctl{opacity:.35 !important;}#tg-cubo .tgm-vacio .tgm-barra-caja,#tg-cubo .tgm-vacio .tgm-ctl{pointer-events:none;}' +
        '#tg-cubo.tgc-off .tgm{opacity:0;transition:opacity .25s ease;}' +
        '@media (prefers-reduced-motion:reduce){#tg-cubo .tgm-it,#tg-cubo.tgc-mus.tgc-on .tgm-it{transition:opacity .2s ease;transform:none;}#tg-cubo.tgc-ret .tgc-enter{animation:none;}}' +
        '#tg-cubo.tgc-off .tgc-fondo,#tg-cubo.tgc-off .tgc-velo{transition-delay:.6s;}' +
        '@keyframes tgc-sale{to{transform:translateY(70vh) rotate(-360deg) scale(0);}}' +
        '@media (prefers-reduced-motion:reduce){#tg-cubo.tgc-off .tgc-enter{animation:none;}#tg-cubo.tgc-off .tgc-stage{opacity:0;}#tg-cubo.tgc-off .tgc-fondo,#tg-cubo.tgc-off .tgc-velo{transition-delay:0s;}}' +
        '@media (prefers-reduced-motion:reduce){#tg-cubo .tgc-titulo-c.tgc-nuevo{animation:none;}#tg-cubo .tgc-titulo,#tg-cubo .tgc-editar,#tg-cubo .tgc-tarjeta,#tg-cubo .tgc-menu{transition:none;}}' +
        // MENÚS de arriba (los tres puntos y el de conversaciones guardadas) y ALERTAS tipo iOS: aparecen sin rebote (solo escala y fade suaves)
        '#tg-cubo .tgc-menu.tgc-abierto{transition:opacity .16s ease,transform .2s ease-out;}' +
        '#tg-cubo .tgc-dlg-fondo.tgc-dlg-on .tgc-dlg{transition:transform .2s ease-out;}' +
        // OPACIDAD de la interfaz = la de la barra de abajo (.75, sin blur): botones solo en Baja; menús de arriba y de edición de abajo en Media y Baja
        '#tg-cubo.tgc-baja .tgc-back,#tg-cubo.tgc-baja .tgc-mas,#tg-cubo.tgc-baja .tgc-editar,#tg-cubo.tgc-baja .tgc-back:hover,#tg-cubo.tgc-baja .tgc-mas:hover,#tg-cubo.tgc-baja .tgc-editar:hover{background:rgba(0,0,0,.75);}' +
        '#tg-cubo.tgc-baja .tgc-menu,#tg-cubo.tgc-media .tgc-menu,#tg-cubo.tgc-baja .tgc-tarjeta,#tg-cubo.tgc-media .tgc-tarjeta,#tg-cubo.tgc-baja .tgc-hoja-caja,#tg-cubo.tgc-media .tgc-hoja-caja,#tg-cubo.tgc-media .tgc-nav{background:rgba(0,0,0,.75);}' +
        // ventana baja (p. ej. un cuadrito 1:1): se compacta la interfaz para que nada se salga (el tamaño del cubo ya se ajusta solo al alto, ver --tgc-cap)
        '@media (max-height:560px){#tg-cubo{--tgc-res:calc(270px + var(--tgc-st) + env(safe-area-inset-bottom,0px));}' +
        '#tg-cubo .tgc-titulo-t{font-size:16px;}#tg-cubo .tgc-titulo-s{font-size:11px;}' +
        '#tg-cubo .tgc-editar{height:38px;padding:0 18px;font-size:14px;border-radius:19px;}#tg-cubo .tgc-op{padding:10px 14px;font-size:14px;}#tg-cubo{--tgc-fila:40px;}#tg-cubo .tgc-prev{height:128px;}#tg-cubo .tgc-prev-cubo{--ps:80px;}#tg-cubo .tgc-dlg-cuerpo{padding:14px 16px 12px;}#tg-cubo .tgc-dlg-b{padding:10px 12px;font-size:16px;}' +
        '#tg-cubo .tgc-nav{bottom:calc(10px + env(safe-area-inset-bottom,0px));padding:5px;border-radius:26px;}' +
        '#tg-cubo .tgc-nb{height:36px;border-radius:18px;font-size:16px;}' +
        '#tg-cubo .tgc-sel{left:5px;top:5px;height:36px;border-radius:18px;width:calc((100% - 30px) / 6);}' +
        '#tg-cubo .tgc-tarjeta{bottom:calc(10px + env(safe-area-inset-bottom,0px));}}';
      (document.head || document.documentElement).appendChild(e);
    }

    function flechaRegresar() {
      const sv = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
      sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('aria-hidden', 'true');
      p.setAttribute('d', 'M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z'); p.setAttribute('fill', 'currentColor');
      sv.appendChild(p);
      return sv;
    }

    function iconoSvg(d) {
      const sv = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path');
      sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('aria-hidden', 'true');
      p.setAttribute('d', d); p.setAttribute('fill', 'currentColor');
      sv.appendChild(p);
      return sv;
    }
    const ICO_PUNTOS = 'M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z';
    const ICO_CASA = 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z';
    const ICO_CUBO = 'M12 2l9 5-9 5-9-5zM2.5 8.6l8.5 4.8V22l-8.5-4.8zM21.5 8.6L13 13.4V22l8.5-4.8z';
    const ICO_NOTA = 'M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z';
    // ---- PANTALLA DE MÚSICA (dentro del cubo): lo que suena, sin marco y centrado; los elementos salen de abajo uno por uno con escala ----
    function crearPantallaMusica(alSubir) {
      const API = () => (window.__tgMedios && window.__tgMedios.audio) || null;
      const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
      const fmt = (v) => { if (!isFinite(v) || v < 0) v = 0; const m = Math.floor(v / 60), sg = Math.floor(v % 60); return m + ':' + (sg < 10 ? '0' : '') + sg; };
      const raiz = el('div', 'tgm'); let idx = 0;
      const it = (c, t) => { const e = el(t || 'div', 'tgm-it ' + c); e.style.setProperty('--i', idx++); raiz.appendChild(e); return e; };
      const art = it('tgm-art'), cab = it('tgm-cabtxt'), tit = el('div', 'tgm-tit'), sub = el('div', 'tgm-sub'); cab.append(tit, sub);
      const caja = it('tgm-barra-caja'), barra = el('div', 'tgm-barra'), prog = el('div', 'tgm-prog'); barra.appendChild(prog);
      const tm = el('div', 'tgm-tiempos'), t1 = el('span', null, '0:00'), t2 = el('span', null, '0:00'); tm.append(t1, t2); caja.append(barra, tm);
      const ctl = it('tgm-ctl');
      const btn = (k, label, cls) => { const b = el('button', 'tgm-btn' + (cls ? ' ' + cls : '')); b.type = 'button'; b.setAttribute('aria-label', label); const a = API(); if (a && a.icono) b.appendChild(a.icono(k)); else b.appendChild(iconoSvg(ICO_NOTA)); ctl.appendChild(b); return b; };
      const bAtras = btn('atras', 'Retroceder 10 segundos'), bPlay = btn('play', 'Reproducir', 'tgm-play'), bAdel = btn('adelante', 'Adelantar 10 segundos');
      // botón de LISTA (a la derecha de los controles): en pantalla ancha corre el reproductor a la izquierda y saca a la derecha las canciones reconocidas; en angosta abre la ventana de siempre
      const bLista = el('button', 'tgm-btn tgm-lista'); bLista.type = 'button'; bLista.setAttribute('aria-label', 'Canciones reconocidas');
      bLista.appendChild(iconoSvg('M3 5h12v2H3zm0 6h12v2H3zm0 6h12v2H3zM19 4.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm0 6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm0 6a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z'));
      ctl.appendChild(bLista);
      const panelL = el('div', 'tgm-panel'); panelL.setAttribute('data-lenis-prevent', ''); raiz.appendChild(panelL);
      const cerrarLista = () => { raiz.classList.remove('tgm-con-lista'); setTimeout(() => { if (!raiz.classList.contains('tgm-con-lista')) panelL.replaceChildren(); }, 450); };
      ['pointerdown', 'touchstart', 'wheel'].forEach((t) => panelL.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
      panelL.addEventListener('tg-gc-cerrar', () => raiz.classList.remove('tgm-con-lista'));
      bLista.addEventListener('click', (e) => {
        e.stopPropagation();
        if (typeof window.tgGestionarCanciones !== 'function') return;
        if (window.innerWidth < 800) { window.tgGestionarCanciones(); return; }
        if (raiz.classList.contains('tgm-con-lista')) { const xx = panelL.querySelector('.tg-gc-x'); if (xx) xx.click(); else cerrarLista(); return; }
        window.tgGestionarCanciones(panelL); raiz.classList.add('tgm-con-lista');
      });
      window.addEventListener('resize', () => { if (window.innerWidth < 800 && raiz.classList.contains('tgm-con-lista')) { const xx = panelL.querySelector('.tg-gc-x'); if (xx) xx.click(); } });
      let portadaAntes = null, suenaAntes = null, arr = false;
      const rep = () => {
        const a = API(), hay = !!(a && a.hay && a.hay());
        raiz.classList.toggle('tgm-vacio', !hay);
        const inf = hay ? a.info() : null;
        const tt = hay ? (inf.titulo || '') : 'No hay música sonando', ss = hay ? (inf.artista || '') : 'Toca una canción y aquí la verás';
        if (tit.textContent !== tt) tit.textContent = tt; if (sub.textContent !== ss) sub.textContent = ss;
        const pf = hay && inf.portada ? inf.portada : 'nota';
        if (pf !== portadaAntes) { portadaAntes = pf; art.replaceChildren(); if (pf !== 'nota') { const im = document.createElement('img'); im.alt = ''; im.src = pf; art.appendChild(im); } else art.appendChild(iconoSvg(ICO_NOTA)); }
        const x = hay ? a.tiempos() : { t: 0, d: NaN, suena: false }, ok = isFinite(x.d) && x.d > 0;
        if (!arr) { prog.style.width = (ok ? Math.min(100, x.t / x.d * 100) : 0) + '%'; t1.textContent = fmt(x.t); }
        t2.textContent = fmt(x.d);
        if (x.suena !== suenaAntes) { suenaAntes = x.suena; bPlay.replaceChildren(a && a.icono ? a.icono(x.suena ? 'pausa' : 'play') : iconoSvg(ICO_NOTA)); bPlay.setAttribute('aria-label', x.suena ? 'Pausar' : 'Reproducir'); }
      };
      bPlay.addEventListener('click', () => { const a = API(); if (a) a.alternar(); });
      bAtras.addEventListener('click', () => { const a = API(); if (a) a.atras(); });
      bAdel.addEventListener('click', () => { const a = API(); if (a) a.adelante(); });
      const frac = (e) => { const r = barra.getBoundingClientRect(); return r.width ? Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) : 0; };
      barra.addEventListener('pointerdown', (e) => { e.stopPropagation(); arr = true; try { barra.setPointerCapture(e.pointerId); } catch (x) { /* sin captura */ } prog.style.width = frac(e) * 100 + '%'; });
      barra.addEventListener('pointermove', (e) => { if (!arr) return; prog.style.width = frac(e) * 100 + '%'; const a = API(), d = a && a.hay() ? a.tiempos().d : NaN; if (isFinite(d)) t1.textContent = fmt(frac(e) * d); });
      barra.addEventListener('pointerup', (e) => { if (!arr) return; arr = false; const a = API(); if (a) a.ir(frac(e)); rep(); });
      barra.addEventListener('pointercancel', () => { arr = false; rep(); });
      // deslizar hacia ARRIBA (o rueda hacia arriba) = volver al cubo
      let y0 = null, x0 = 0, ult = 0;
      raiz.addEventListener('pointerdown', (e) => { if (e.target.closest('button, .tgm-barra')) return; y0 = e.clientY; x0 = e.clientX; });
      const fin = (e) => { if (y0 == null) return; const dy = e.clientY - y0, dx = e.clientX - x0; y0 = null; if (dy < -60 && Math.abs(dy) > Math.abs(dx) * 1.2) alSubir(); };
      raiz.addEventListener('pointerup', fin); raiz.addEventListener('pointercancel', () => { y0 = null; });
      raiz.addEventListener('wheel', (e) => { if (e.deltaY < -40 && performance.now() - ult > 700) { ult = performance.now(); alSubir(); } }, { passive: true });
      let off = null; const a0 = API(); if (a0 && a0.suscribir) off = a0.suscribir(rep);
      const timer = setInterval(rep, 1000); // por si algún aviso no llega (la canción se cierra, cambian los datos…)
      rep();
      return { raiz: raiz, rep: rep, destruir: () => { clearInterval(timer); if (off) off(); } };
    }
    const ICO_EXPORTAR = 'M9 16h6v-6h4l-7-7-7 7h4v6zm-4 2h14v2H5v-2z';
    const ICO_IMPORTAR = 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z';
    const ICO_BROCHA = 'M7 14c-1.66 0-3 1.34-3 3 0 1.31-1.16 2-2 2 .92 1.22 2.49 2 4 2 2.21 0 4-1.79 4-4 0-1.66-1.34-3-3-3zm13.71-9.37l-1.34-1.34c-.39-.39-1.02-.39-1.41 0L9 12.25 11.75 15l8.96-8.96c.39-.39.39-1.02 0-1.41z';

    // ---------- cuaterniones [x, y, z, w] ----------
    function mul(a, b) {
      return [
        a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
        a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
        a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
        a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
      ];
    }
    function norm(q) { const l = Math.hypot(q[0], q[1], q[2], q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; }
    function ejeAngulo(x, y, z, a) { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; }
    function punto(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]; }
    function slerp(a, b, t) {
      let d = punto(a, b);
      if (d < 0) { b = [-b[0], -b[1], -b[2], -b[3]]; d = -d; }
      if (d > 0.9995) return norm([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, a[3] + (b[3] - a[3]) * t]);
      const th = Math.acos(d), s = Math.sin(th), w1 = Math.sin((1 - t) * th) / s, w2 = Math.sin(t * th) / s;
      return [a[0] * w1 + b[0] * w2, a[1] * w1 + b[1] * w2, a[2] * w1 + b[2] * w2, a[3] * w1 + b[3] * w2];
    }
    function rotarVec(q, v) {
      const r = mul(mul(q, [v[0], v[1], v[2], 0]), [-q[0], -q[1], -q[2], q[3]]);
      return [r[0], r[1], r[2]];
    }
    function aMatriz(q) {
      const x = q[0], y = q[1], z = q[2], w = q[3];
      const m = [
        1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0,
        2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
        2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0,
        0, 0, 0, 1
      ];
      return 'matrix3d(' + m.map((v) => v.toFixed(6)).join(',') + ')';
    }

    // ---------- las 24 orientaciones en las que una cara queda de frente (+ inclinación hacia abajo) ----------
    const objetivos = [[0, 0, 0, 1]];
    const gens = [ejeAngulo(1, 0, 0, H), ejeAngulo(0, 1, 0, H)];
    for (let g = 0; g < objetivos.length && objetivos.length < 24; g++) {
      for (let j = 0; j < 2; j++) {
        const c = norm(mul(gens[j], objetivos[g]));
        if (!objetivos.some((o) => Math.abs(punto(c, o)) > 0.999)) objetivos.push(c);
      }
    }
    const inclinacionAbajo = ejeAngulo(1, 0, 0, -0.18);
    function masCercano(q) {
      let mejor = objetivos[0], bd = -1;
      for (let i = 0; i < objetivos.length; i++) { const d = Math.abs(punto(q, objetivos[i])); if (d > bd) { bd = d; mejor = objetivos[i]; } }
      return mejor;
    }
    function etiquetaFrente(q) {
      let idx = 0, bz = -Infinity;
      for (let i = 0; i < NORMALES.length; i++) { const z = rotarVec(q, NORMALES[i])[2]; if (z > bz) { bz = z; idx = i; } }
      return ETIQUETAS[idx];
    }

    // ---------- caras con acceso directo: cada cara guarda el enlace de un chat ----------
    const CARAS_LS = 'tgCuboCaras', CARAS_PREF = 'geminiCuboCaras';
    let carasCache = null;
    const idDeUrlCubo = (u) => { const m = String(u || '').match(/\/app\/([^/?#]+)/); return m ? m[1] : ''; };
    function leerCaras() {
      if (carasCache) return carasCache;
      let c = {};
      try { const p = JSON.parse(localStorage.getItem(CARAS_LS) || '{}'); if (p && typeof p === 'object' && !Array.isArray(p)) c = p; } catch (e) { c = {}; }
      return (carasCache = c);
    }
    // las pegatinas de una cara cuyo acceso se borró con «Solo borrar acceso directo» quedan en c._o[et] (siguen viéndose y vuelven a ser editables al guardar otro chat ahí)
    function contPeg(et) { const c = leerCaras(); return c[et] || (c._o && c._o[et]) || null; }
    // PRECARGA: las imágenes de las pegatinas se leen de IndexedDB y se decodifican desde que carga la página (y los estilos del cubo se inyectan ya),
    // así que al abrir el cubo ya están listas y la animación va fluida. La caché vive mientras la página esté abierta (no se libera al cerrar el cubo).
    const PEG_URLS = {}, PEG_IMGS = {};
    const PEG_COMP_TAG = '[comp25]';
    function nombreConEtiquetaComp(nombre, mime) {
      const base = (nombre && typeof nombre === 'string') ? nombre : ('pegatina.' + ((mime === 'image/png') ? 'png' : (mime === 'image/jpeg' ? 'jpg' : 'webp')));
      if (base.indexOf(PEG_COMP_TAG) >= 0) return base;
      const dot = base.lastIndexOf('.');
      return dot > 0 ? (base.slice(0, dot) + ' ' + PEG_COMP_TAG + base.slice(dot)) : (base + ' ' + PEG_COMP_TAG);
    }
    function comprimirPegatina(blob) {
      return new Promise((resolve) => {
        try {
          if (!blob || blob.type === 'image/gif' || !/^image\//.test(blob.type || '')) { resolve(blob); return; }
          if (typeof blob.name === 'string' && blob.name.indexOf(PEG_COMP_TAG) >= 0) { resolve(blob); return; }
          const url = URL.createObjectURL(blob);
          const img = new Image();
          img.onload = () => {
            try {
              const w = Math.max(1, Math.round((img.naturalWidth || img.width) * 0.75));
              const h = Math.max(1, Math.round((img.naturalHeight || img.height) * 0.75));
              const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
              const ctx = cv.getContext('2d');
              if (!ctx) { URL.revokeObjectURL(url); resolve(blob); return; }
              ctx.drawImage(img, 0, 0, w, h);
              const outType = (blob.type === 'image/jpeg') ? 'image/jpeg' : 'image/webp';
              cv.toBlob((res) => {
                URL.revokeObjectURL(url);
                if (!res) { resolve(blob); return; }
                const elegido = res.size < blob.size ? res : blob;
                const nombre = nombreConEtiquetaComp(blob.name, elegido.type || outType);
                try { resolve(new File([elegido], nombre, { type: elegido.type || outType, lastModified: Date.now() })); }
                catch (e) { resolve(elegido); }
              }, outType, 0.75);
            } catch (e) { URL.revokeObjectURL(url); resolve(blob); }
          };
          img.onerror = () => { URL.revokeObjectURL(url); resolve(blob); };
          img.src = url;
        } catch (e) { resolve(blob); }
      });
    }
    function precargarPegatinas() {
      try {
        ETIQUETAS.forEach((et) => {
          const g = contPeg(et);
          ((g && Array.isArray(g.s)) ? g.s : []).forEach((sp) => {
            const id = sp && sp.i; if (!id || PEG_IMGS[id]) return;
            PEG_IMGS[id] = true; // marcada para no leerla dos veces
            bdLeer('peg-' + id).then(async (b) => {
              if (b && b.type !== 'image/gif' && !(typeof b.name === 'string' && b.name.indexOf(PEG_COMP_TAG) >= 0)) {
                const comp = await comprimirPegatina(b);
                if (comp !== b) { b = comp; try { await bdGuardar('peg-' + id, b); } catch (e) { /* nada */ } }
              }
              if (!b) { delete PEG_IMGS[id]; return; }
              if (!PEG_URLS[id]) PEG_URLS[id] = URL.createObjectURL(b);
              const im = new Image(); im.src = PEG_URLS[id]; PEG_IMGS[id] = im;
              if (im.decode) im.decode().catch(() => { /* se decodifica al mostrarla */ });
            }).catch(() => { delete PEG_IMGS[id]; });
          });
        });
      } catch (e) { /* sin precarga */ }
    }
    // las caras pueden llegar un poco después desde las preferencias, por eso se reintenta alguna vez
    [600, 2500, 6000].forEach((ms) => setTimeout(() => { try { estilos(); } catch (e) { /* nada */ } precargarPegatinas(); }, ms));
    function guardarCaras(c) {
      carasCache = c;
      try { localStorage.setItem(CARAS_LS, JSON.stringify(c)); } catch (e) { /* sin localStorage */ }
      try { prefsGuardar({ [CARAS_PREF]: c }); } catch (e) { /* sin preferencias */ }
    }
    // si localStorage está vacío (WebView nuevo o borrado), se recuperan las caras de las preferencias
    try {
      prefsLeer([CARAS_PREF], (r) => {
        const p = r && r[CARAS_PREF];
        if (p && typeof p === 'object' && !Array.isArray(p) && Object.keys(p).length && !Object.keys(leerCaras()).length) guardarCaras(p);
      });
    } catch (e) { /* sin preferencias */ }

    // nombre del chat: el de la lista lateral; si no está dibujada, el recordado; si no, el inicio de la primera pregunta
    function tituloChatActual(id) {
      let t = '';
      try {
        document.querySelectorAll('gem-nav-list-item[data-test-id="conversation"] a[href*="/app/"]').forEach((a) => {
          if (!t && idDeUrlCubo(a.getAttribute('href')) === id) t = (a.getAttribute('aria-label') || a.textContent || '').replace(/\s+/g, ' ').trim();
        });
      } catch (e) { /* sin lista */ }
      if (!t) { try { t = (JSON.parse(localStorage.getItem('tgTitulosChats') || '{}') || {})[id] || ''; } catch (e) { /* sin títulos */ } }
      if (!t) { const q = document.querySelector('#chat-history user-query'); if (q) t = (q.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 40); }
      return t || 'este chat';
    }
    // abrir un chat sin recargar: navegación SPA (pushState + popstate), con respaldo si la SPA no navegó (igual que los borradores)
    function irAChat(href) {
      let u; try { u = new URL(href, location.href); } catch (e) { return; }
      if (u.origin !== location.origin) { location.assign(u.href); return; }
      const destino = u.pathname + u.search;
      if (destino === location.pathname + location.search) return; // ya estás en ese chat
      history.pushState(history.state, '', destino);
      window.dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
      setTimeout(() => { if (location.pathname + location.search === destino && enEstadoCero()) location.assign(u.href); }, 3500);
    }
    const avisoCubo = (texto) => notificar({ id: 'tg-cubo-cara', titulo: 'Cubo', texto: texto, duracion: 4000 });
    function guardarEnCara(et) { // guarda (o sobrescribe) el chat actual en la cara
      const id = idDeUrlCubo(location.pathname);
      if (!id) { avisoCubo('Abre un chat para guardarlo en la cara ' + et + ' del cubo'); return false; }
      const nombre = tituloChatActual(id);
      const nuevas = Object.assign({}, leerCaras()); const prev = nuevas[et]; nuevas[et] = { u: location.pathname + location.search, t: nombre, f: Date.now() }; if (prev && Array.isArray(prev.s) && prev.s.length) nuevas[et].s = prev.s; // sobrescribir conserva las pegatinas de la cara
      else if (nuevas._o && nuevas._o[et] && Array.isArray(nuevas._o[et].s) && nuevas._o[et].s.length) { nuevas[et].s = nuevas._o[et].s; nuevas._o = Object.assign({}, nuevas._o); delete nuevas._o[et]; } // recupera las que quedaron al borrar el acceso
      guardarCaras(nuevas);
      avisoCubo('Se ha guardado ' + nombre + ' en la cara ' + et + ' del cubo');
      return true;
    }
    // ---- ACCESOS DIRECTOS A DOCUMENTOS (visor de PDF, etc.): la cara guarda el chat (u) + los datos del documento (d = { n: nombre, a: aria-label del botón, e: extensión }) ----
    // Al tocar la cara: se abre el chat sin recargar y se pulsa el botón REAL del archivo en ese chat (su código solo funciona dentro de su chat, por eso se guarda también el enlace).
    let docPend = null; // documento que espera una cara (se pone desde el menú de tres puntitos del visor; se limpia al cerrar el cubo)
    const normDoc = (t) => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();
    function buscarChipDoc(d) {
  const nn = normDoc(d.n), na = normDoc(d.a);
  const base = nn.replace(/\.[a-z0-9]{1,5}$/i, '');
  const SEL = '.new-file-preview-file, immersive-entry-chip, [class*="entry-chip"], uploader-file-preview, gem-attachment, [data-test-id*="file"]';
  const cands = Array.from(document.querySelectorAll(SEL)).filter((el) =>
    !el.closest('input-container, #tg-cubo, #tg-borradores, #tg-documentos'));
  const dat = cands.map((el) => {
    const b = el.matches('button,[role="button"],a') ? el : (el.querySelector('button,[role="button"],a') || el);
    return { b: b, txt: normDoc((b.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.textContent || '')) };
  });
  const hit = (x, s) => s && x.txt.indexOf(s) >= 0;
  const r = dat.find((x) => hit(x, na) || hit(x, nn)) || dat.find((x) => base.length > 3 && hit(x, base));
  if (r) return r.b;
  // RESPALDO: si no se ubicó por los métodos de arriba, se usa el DOM guardado del botón (d.h)
  if (d.h) {
    const dec = (t) => String(t || '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    const limpiar = (t) => String(t || '').replace(/\s_ngcontent-[^=\s>]*="[^"]*"/g, '').replace(/\sjslog="[^"]*"/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim();
    const mA = d.h.match(/<button[^>]*\saria-label="([^"]*)"/), mF = d.h.match(/filename-label[^>]*>([^<]*)</);
    const ah = normDoc(dec(mA && mA[1])), fl = normDoc(dec(mF && mF[1])), hl = limpiar(d.h);
    const conts = Array.from(document.querySelectorAll('[data-test-id="uploaded-file"], .new-file-preview-container')).filter((el) =>
      !el.closest('input-container, #tg-cubo, #tg-borradores, #tg-documentos'));
    const c2 = conts.find((c) => limpiar(c.outerHTML) === hl)
      || conts.find((c) => { const b = c.querySelector('button'); return ah && b && normDoc(b.getAttribute('aria-label')) === ah; })
      || conts.find((c) => { const f = c.querySelector('.filename-label'); return fl && f && normDoc(f.textContent) === fl; });
    if (c2) return c2.querySelector('button,[role="button"],a') || c2;
  }
  return null;
}
    // ícono del tipo de documento (hoja con esquina doblada, color según la extensión) a la IZQUIERDA del nombre; solo para accesos a documentos. SVG creado con createElementNS (Trusted Types bloquea innerHTML)
    function iconoDocSvg(ext) {
      const NS = 'http://www.w3.org/2000/svg', e = String(ext || '').trim().toUpperCase();
      const col = e === 'PDF' ? '#e5483f' : /^DOCX?$/.test(e) ? '#4285f4' : /^XLSX?$|^CSV$/.test(e) ? '#0f9d58' : /^PPTX?$/.test(e) ? '#f4511e' : '#9aa0a6';
      const sv = document.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('aria-hidden', 'true');
      sv.style.cssText = 'width:1.15em;height:1.15em;vertical-align:-0.22em;margin-right:0.35em;display:inline-block;flex:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.35));';
      const add = (tag, at) => { const n = document.createElementNS(NS, tag); Object.keys(at).forEach((k) => n.setAttribute(k, at[k])); sv.appendChild(n); };
      add('path', { d: 'M6 2h8l6 6v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z', fill: col });
      add('path', { d: 'M14 2v6h6z', fill: '#fff', 'fill-opacity': '0.4' });
      add('rect', { x: '7', y: '12', width: '10', height: '1.8', rx: '0.9', fill: '#fff' });
      add('rect', { x: '7', y: '16', width: '7', height: '1.8', rx: '0.9', fill: '#fff' });
      return sv;
    }
    function ponerNombreDoc(el, tx, d) { // texto (y, si es un documento, su ícono a la izquierda); no reconstruye si ya está igual
      const k = d ? 'd:' + (d.e || '') : 'c';
      if (el._tgK === k && el.textContent === tx) return;
      el._tgK = k; el.textContent = tx;
      if (d) el.insertBefore(iconoDocSvg(d.e), el.firstChild);
    }
   function abrirDocumento(d, destino, mismoChat) {
  window.__tgAbriendoDocCubo = performance.now();
  const ini = performance.now(), espera = mismoChat ? 0 : 900;
  
  const t = setInterval(() => {
    const dt = performance.now() - ini;
    if (dt < espera) return;
    if (location.pathname + location.search !== destino) { clearInterval(t); return; }
    const b = buscarChipDoc(d);
    if (b && b.isConnected) {
      clearInterval(t);
      setTimeout(() => { window.__tgAbriendoDocCubo = performance.now(); ['pointerdown', 'mousedown', 'pointerup', 'mouseup'].forEach((ev) => b.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, view: window }))); b.click(); }, 0);
      return;
    }
    // no está: solo se espera a que aparezca (sin mover el chat, que daba tirones)
    if (dt > 25000) {
      clearInterval(t);
      const vistos = Array.from(document.querySelectorAll('.new-file-preview-file, immersive-entry-chip, [class*="entry-chip"]')).length;
      avisoCubo('No se encontró «' + d.n + '» (chips vistos: ' + vistos + ')');
    }
  }, 300);
}
    function guardarDocEnCara(et) { // guarda (o sobrescribe) la cara con el documento pendiente + el chat actual; conserva sus pegatinas
      const dp = docPend; if (!dp) return false;
      const id = idDeUrlCubo(location.pathname);
      if (!id) { avisoCubo('Abre el chat del documento para guardarlo en la cara ' + et + ' del cubo'); return false; }
      const nuevas = Object.assign({}, leerCaras()); const prev = nuevas[et];
      nuevas[et] = { u: location.pathname + location.search, t: dp.n, f: Date.now(), d: { n: dp.n, a: dp.a, e: dp.e, h: dp.h || '' } };
      if (prev && Array.isArray(prev.s) && prev.s.length) nuevas[et].s = prev.s;
      else if (nuevas._o && nuevas._o[et] && Array.isArray(nuevas._o[et].s) && nuevas._o[et].s.length) { nuevas[et].s = nuevas._o[et].s; nuevas._o = Object.assign({}, nuevas._o); delete nuevas._o[et]; }
      guardarCaras(nuevas);
      docPend = null;
      avisoCubo('Se ha guardado el documento ' + dp.n + ' en la cara ' + et + ' del cubo');
      return true;
    }
    // lee el documento abierto en el visor y lo deja pendiente (con el DOM de su botón). Devuelve true si lo logró.
    function detectarDocAbierto(panel, avisar) {
      if (!idDeUrlCubo(location.pathname)) { if (avisar) avisoCubo('Abre el chat del documento para guardarlo en el cubo'); return false; }
      const el = (panel || document).querySelector('.drive-viewer-toolstrip-name');
      const n = el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : '';
      if (!n) { if (avisar) avisoCubo('No se pudo leer el nombre del documento'); return false; }
      const chip = buscarChipDoc({ n: n, a: '' });
      const cont = chip ? (chip.closest('[data-test-id="uploaded-file"], .new-file-preview-container') || chip) : null;
      docPend = { n: n.slice(0, 200), a: chip ? String(chip.getAttribute('aria-label') || '').slice(0, 300) : '', e: chip ? String((chip.querySelector('.extension-label') || {}).textContent || '').trim().slice(0, 12) : '', h: cont ? String(cont.outerHTML || '').slice(0, 6000) : '' };
      return true;
    }
    window.tgCuboGuardarDoc = function (panel) { // lo llama el menú de tres puntitos del visor de documentos
      if (abierto || pantallaBloqueada) return;
      if (!detectarDocAbierto(panel, true)) return;
      abrir();
    };
    // ---- ARCHIVO .gvc (exportar / importar el cubo entero) ----
    // Texto: «GVC1:<gz|js>:<crc32 en hex>:<base64>». El base64 es un JSON (comprimido con gzip si el navegador puede) con { formato, version, creado, caras, huerfanas, pegatinas }.
    // `pegatinas` guarda cada imagen/GIF en base64, así que el archivo lleva TODO: accesos directos (chats), pegatinas y sus imágenes. Se descodifica con decodificarGVC().
    const GVC_TIPOS = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif', 'image/bmp', 'image/svg+xml'];
    const GVC_MAX_PEG = 12, GVC_PESO = 8 * 1024 * 1024, GVC_MAX_ARCHIVO = 160 * 1024 * 1024;
    const GVC_TABLA = (function () { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; } return t; })();
    function gvcCrc32(bytes) { let c = 0xFFFFFFFF; for (let i = 0; i < bytes.length; i++) c = GVC_TABLA[(c ^ bytes[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
    function bytesABase64(bytes) { let r = ''; const CH = 0x8000; for (let i = 0; i < bytes.length; i += CH) r += String.fromCharCode.apply(null, bytes.subarray(i, i + CH)); return btoa(r); }
    function base64ABytes(b64) { const bin = atob(b64), out = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
    function blobABase64(blob) { return new Promise((ok, fallo) => { const r = new FileReader(); r.onload = () => { const t = String(r.result); ok(t.slice(t.indexOf(',') + 1)); }; r.onerror = () => fallo(r.error); r.readAsDataURL(blob); }); }
    async function gvcFlujo(flujo, bytes) { const w = flujo.writable.getWriter(); w.write(bytes); w.close(); return new Uint8Array(await new Response(flujo.readable).arrayBuffer()); }
    async function codificarGVC(datos) {
      let bytes = new TextEncoder().encode(JSON.stringify(datos)), modo = 'js';
      if (typeof CompressionStream === 'function') { try { bytes = await gvcFlujo(new CompressionStream('gzip'), bytes); modo = 'gz'; } catch (e) { bytes = new TextEncoder().encode(JSON.stringify(datos)); modo = 'js'; } }
      return 'GVC1:' + modo + ':' + gvcCrc32(bytes).toString(16).padStart(8, '0') + ':' + bytesABase64(bytes);
    }
    async function decodificarGVC(texto) {
      const t = String(texto).replace(/^\uFEFF/, '').trim();
      const p1 = t.indexOf(':'), p2 = t.indexOf(':', p1 + 1), p3 = t.indexOf(':', p2 + 1);
      if (p1 !== 4 || t.slice(0, 4) !== 'GVC1' || p2 < 0 || p3 < 0) throw new Error('cabecera');
      const modo = t.slice(p1 + 1, p2), suma = t.slice(p2 + 1, p3);
      let bytes = base64ABytes(t.slice(p3 + 1).replace(/\s+/g, ''));
      if (gvcCrc32(bytes).toString(16).padStart(8, '0') !== suma) throw new Error('corrupto');
      if (modo === 'gz') { if (typeof DecompressionStream !== 'function') throw new Error('sin-gzip'); bytes = await gvcFlujo(new DecompressionStream('gzip'), bytes); }
      else if (modo !== 'js') throw new Error('modo');
      return JSON.parse(new TextDecoder().decode(bytes));
    }
    // comprueba y limpia lo que trae el archivo (no se fía de nada): devuelve { caras, huerfanas, pegatinas: { id: { blob } } }
    function validarGVC(d) {
      if (!d || typeof d !== 'object' || d.formato !== 'gemini-vibes-cubo') throw new Error('formato');
      if (!(+d.version >= 1) || +d.version > 1) throw new Error('version');
      const num = (v, a, b, def) => { v = +v; return isFinite(v) ? Math.max(a, Math.min(b, v)) : def; };
      const src = (d.pegatinas && typeof d.pegatinas === 'object') ? d.pegatinas : {}, todas = {};
      Object.keys(src).forEach((id) => {
        const pg = src[id];
        if (!/^[A-Za-z0-9_-]{1,40}$/.test(id) || !pg || typeof pg.datos !== 'string' || GVC_TIPOS.indexOf(pg.tipo) < 0) return;
        let bytes; try { bytes = base64ABytes(pg.datos); } catch (e) { return; }
        if (!bytes.length || bytes.length > GVC_PESO) return;
        todas[id] = new Blob([bytes], { type: pg.tipo });
      });
      const lista = (l) => (Array.isArray(l) ? l : []).filter((sp) => sp && typeof sp.i === 'string' && todas[sp.i]).slice(0, GVC_MAX_PEG).map((sp) => ({ i: sp.i, x: num(sp.x, 0, 1, 0.5), y: num(sp.y, 0, 1, 0.5), w: num(sp.w, 0.08, 1, 0.38), r: num(sp.r, -180, 180, 0) }));
      const sc = (d.caras && typeof d.caras === 'object') ? d.caras : {}, so = (d.huerfanas && typeof d.huerfanas === 'object') ? d.huerfanas : {};
      const caras = {}, huerfanas = {}, usadas = {};
      ETIQUETAS.forEach((et) => {
        const r = sc[et];
        if (r && typeof r === 'object' && typeof r.u === 'string' && r.u.length <= 2000 && r.u.charAt(0) === '/' && r.u.charAt(1) !== '/') { // solo rutas de esta misma página
          const c = { u: r.u, t: String(r.t == null ? '' : r.t).slice(0, 200), f: num(r.f, 0, 8.64e15, Date.now()) };
          if (r.d && typeof r.d === 'object' && typeof r.d.n === 'string' && r.d.n) c.d = { n: r.d.n.slice(0, 200), a: String(r.d.a == null ? '' : r.d.a).slice(0, 300), e: String(r.d.e == null ? '' : r.d.e).slice(0, 12), h: String(r.d.h == null ? '' : r.d.h).slice(0, 6000) };
          const l = lista(r.s); if (l.length) { c.s = l; l.forEach((sp) => { usadas[sp.i] = 1; }); }
          caras[et] = c;
        }
        const o = so[et];
        if (o && typeof o === 'object') { const l = lista(o.s); if (l.length) { huerfanas[et] = { s: l }; l.forEach((sp) => { usadas[sp.i] = 1; }); } }
      });
      if (!Object.keys(caras).length && !Object.keys(huerfanas).length) throw new Error('vacio');
      const pegatinas = {}; Object.keys(usadas).forEach((id) => { pegatinas[id] = { blob: todas[id] }; });
      return { caras: caras, huerfanas: huerfanas, pegatinas: pegatinas };
    }
    // entrega el archivo: 1) app con el manejador 'guardarArchivoCubo' (nombre, base64) → true; 2) compartir como archivo (móvil); 3) descarga normal
    async function entregarArchivoGVC(nombre, texto) {
      const fl = window.flutter_inappwebview;
      if (ES_APP_FLUTTER && fl && fl.callHandler) { try { const r = await fl.callHandler('guardarArchivoCubo', nombre, bytesABase64(new TextEncoder().encode(texto))); if (r === true) return 'app'; } catch (e) { /* sin manejador */ } }
      const blob = new Blob([texto], { type: 'application/octet-stream' });
      if (ES_APP_FLUTTER) { try { const f = new File([blob], nombre, { type: 'application/octet-stream' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: nombre }); return 'compartido'; } } catch (e) { if (e && e.name === 'AbortError') return 'cancelado'; } }
      const url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = nombre; a.style.display = 'none'; (document.body || document.documentElement).appendChild(a); a.click();
      setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
      return 'descarga';
    }
    function intercambiarCaras(a, b) { // intercambia TODO lo de dos caras: el acceso directo con sus pegatinas (si una está vacía, es un «mover»); lo mismo con las pegatinas que quedaron en una cara vacía
      const c = Object.assign({}, leerCaras()); c._o = Object.assign({}, c._o);
      const ra = c[a], rb = c[b], oa = c._o[a], ob = c._o[b];
      if (rb) c[a] = rb; else delete c[a];
      if (ra) c[b] = ra; else delete c[b];
      if (ob) c._o[a] = ob; else delete c._o[a];
      if (oa) c._o[b] = oa; else delete c._o[b];
      guardarCaras(c);
    }
    function eliminarCara(et, limpiarPeg) { // limpiarPeg: también se borran las pegatinas; si no, se quedan en la cara
      const c = Object.assign({}, leerCaras());
      if (!c[et]) return;
      const pegs = Array.isArray(c[et].s) ? c[et].s : [];
      if (limpiarPeg) pegs.forEach((pg) => { bdBorrar('peg-' + pg.i).catch(() => { /* ya no estaba */ }); }); // se van también las imágenes de sus pegatinas
      else if (pegs.length) { c._o = Object.assign({}, c._o); c._o[et] = { s: pegs }; }
      delete c[et]; guardarCaras(c);
      avisoCubo('Se ha eliminado el acceso directo de la cara ' + et + ' del cubo');
    }
    function usarCara(et) {
      const g = leerCaras()[et];
      if (g && g.u) { const mismo = g.u === location.pathname + location.search;
      if (g.d && g.d.n) { const m = { n: g.d.n, t: Date.now() }; window.tgDocCubo = m; try { sessionStorage.setItem('tgDocCubo', JSON.stringify(m)); } catch (e) { /* nada */ } } // este documento lo abre el cubo: la vigilancia de inmersivos no lo cierra
      irAChat(g.u); if (g.d && g.d.n) abrirDocumento(g.d, g.u, mismo); return false; }        // la cara ya tiene acceso directo (si es un documento, también se abre)
      return guardarEnCara(et);
    }

    // «Menú principal»: navegación SPA (sin recargar la página); si la SPA no navegó y aún se ve un chat, se recarga como respaldo
    function irAlMenuPrincipal() {
      const href = 'https://gemini.google.com/app?hl=es_419';
      let u; try { u = new URL(href); } catch (e) { return; }
      if (u.origin !== location.origin) { location.assign(href); return; }
      const destino = u.pathname + u.search;
      if (destino === location.pathname + location.search) return; // ya estás ahí
      history.pushState(history.state, '', destino);
      window.dispatchEvent(new PopStateEvent('popstate', { state: history.state }));
      setTimeout(() => { if (location.pathname + location.search === destino && document.querySelector('#chat-history user-query')) location.assign(href); }, 3500);
    }

    // ---------- abrir / cerrar ----------
    let abierto = null;
    // movimiento del cubo, ajustable EN VIVO desde la consola (también con el cubo abierto): tgCuboAjustes({ sens: 0.006 }); sin argumentos solo muestra los valores
    //   sens = giro por píxel (más bajo = menos sensible) · sensY = giro vertical respecto al horizontal · acel = ayuda extra al arrastrar rápido (0 = ninguna)
    //   suavizado = 0.1 (muy suave/lento) … 1 (sin suavizado, directo) · inercia / inerciaMax = empuje al soltar · acomodo = ms que tarda en acomodarse de frente
    const AJ = { sens: 0.0068, sensY: 0.8, acel: 0.5, suavizado: 0.55, inercia: 300, inerciaMax: 240, acomodo: 420 };
    window.tgCuboAjustes = function (o) {
      if (o && typeof o === 'object') Object.keys(o).forEach((k) => { if (k in AJ && isFinite(+o[k])) AJ[k] = +o[k]; });
      return Object.assign({}, AJ);
    };
    // SENSIBILIDAD (slider de Personalizar > Cubo): 0 a 100 → giro por píxel de 0.0015 a 0.009 (curva exponencial: cada paso se nota igual). Por defecto 45 (≈ la mitad que antes).
    // Se guarda en localStorage (tgCuboSens) y en las preferencias (geminiCuboSens; content.dart debe tenerla en clavesValidas). window.tgCuboSens() lee; tgCuboSens(v) aplica; tgCuboSens(v, true) además guarda en preferencias.
    const SENS_LS = 'tgCuboSens', SENS_PREF = 'geminiCuboSens', SENS_DEF = 45;
    let sensValor = SENS_DEF, sensLocal = false;
    const aplicarSens = (v) => { sensValor = Math.round(Math.max(0, Math.min(100, +v))); AJ.sens = 0.0015 * Math.pow(6, sensValor / 100); };
    try { const g = localStorage.getItem(SENS_LS); if (g !== null && g !== '' && isFinite(+g)) { aplicarSens(+g); sensLocal = true; } else aplicarSens(SENS_DEF); } catch (e) { aplicarSens(SENS_DEF); }
    if (!sensLocal) { try { prefsLeer([SENS_PREF], (r) => { const p = r && r[SENS_PREF]; if (p !== undefined && p !== null && p !== '' && isFinite(+p)) aplicarSens(+p); }); } catch (e) { /* sin preferencias */ } }
    window.tgCuboSens = function (v, guardar) {
      if (v !== undefined && v !== null && isFinite(+v)) {
        aplicarSens(+v); sensLocal = true;
        try { localStorage.setItem(SENS_LS, String(sensValor)); } catch (e) { /* sin localStorage */ }
        if (guardar) { try { prefsGuardar({ [SENS_PREF]: sensValor }); } catch (e) { /* sin preferencias */ } }
      }
      return sensValor;
    };
    // color del cubo = color de tu burbuja (claridad según el control «Tono»); se pinta al abrir y cada vez que cambias algo en Personalizar
    function pintarColoresCubo(root) {
      const bh = burbuja.h, bs = burbuja.s, bl = burbujaL(burbuja);
      const alfaCubo = nivelBlur === 'baja' ? 1 : 0.65; // Media y Alta semitransparentes; Baja: caras sólidas
      root.style.setProperty('--tgc-c1', 'hsla(' + bh + ',' + bs + '%,' + bl.toFixed(1) + '%,' + alfaCubo + ')');
      root.style.setProperty('--tgc-c2', 'hsla(' + bh + ',' + bs + '%,' + Math.max(4, bl * 0.62).toFixed(1) + '%,' + alfaCubo + ')');
      root.style.setProperty('--edge', 'hsl(' + bh + ',' + bs + '%,' + Math.min(98, bl + 22).toFixed(1) + '%)');
      root.style.setProperty('--tgc-txt', burbujaTexto(burbuja));
      root.style.setProperty('--tgc-sh', bl > 68 ? '0 2px 10px rgba(255,255,255,.35)' : '0 3px 14px rgba(0,0,0,.4)');
    }
    function abrir(op) {
      const gcv = document.querySelector('.tg-gc-velo'); // ventana «Canciones reconocidas»: al pasar al cubo se quita
      if (gcv && !abierto && !pantallaBloqueada) { const gx = gcv.querySelector('.tg-gc-x'); if (gx) gx.click(); else gcv.remove(); }
      op = op || {}; // op.musica: se abre directo en la pantalla de música SIN armar el cubo (el cubo se prepara cuando el usuario lo pide desde ahí)
      if (abierto || pantallaBloqueada) return;
      if (!op.musica && !docPend) { try { detectarDocAbierto(null, false); } catch (e) { /* sin documento abierto */ } } // cubo abierto con Alt+Q, mantener el botón o sacudir con un documento abierto: se detecta para guardarlo
      estilos();
      const root = document.createElement('div'); root.id = 'tg-cubo';
      if (nivelBlur === 'baja') root.classList.add('tgc-baja'); else root.classList.add(nivelBlur === 'media' ? 'tgc-media' : 'tgc-alta');
      // el cubo toma el color de tu burbuja y su claridad sigue el slider "Tono (oscuro, color, blanco)" de Personalizar (burbujaL: 12 oscuro … 50 color … 96 blanco)
      pintarColoresCubo(root);
      const stage = document.createElement('div'); stage.className = 'tgc-stage'; stage.setAttribute('tabindex', '-1');
      stage.setAttribute('role', 'img'); stage.setAttribute('aria-label', 'Cubo 3D. Arrastra o usa las flechas para girarlo.');
      const enter = document.createElement('div'); enter.className = 'tgc-enter';
      const press = document.createElement('div'); press.className = 'tgc-press';
      const cube = document.createElement('div'); cube.className = 'tgc-cube';
      const labs = [], labObj = [null, null, null, null, null, null], labAng = [0, 0, 0, 0, 0, 0], somb = [], sombVal = [-1, -1, -1, -1, -1, -1], nombres = [], carasEl = [], capas = [], sondas = [];
      for (let i = 0; i < 6; i++) {
        const f = document.createElement('div'); f.className = 'tgc-face tgc-f' + i;
        const et = document.createElement('span'); et.className = 'tgc-label';
        const letra = document.createElement('span'); letra.textContent = ETIQUETAS[i]; et.appendChild(letra);
        const nom = document.createElement('span'); nom.className = 'tgc-nombre'; et.appendChild(nom); nombres.push(nom); // nombre del chat guardado, o «(Vacío)»
        const so = document.createElement('div'); so.className = 'tgc-sombra'; f.appendChild(so); somb.push(so);
        f.appendChild(et); labs.push(et); cube.appendChild(f); carasEl.push(f);
        // 3 puntos invisibles (esquina sup. izq., sup. der. e inf. izq.): midiendo dónde caen en pantalla se sabe cómo está girada la cara y se puede mover una pegatina siguiendo al dedo
        // las pegatinas viven en una capa que gira como la letra (se voltean solas y quedan siempre derechas); las sondas van en esa capa
        const capa = document.createElement('div'); capa.className = 'tgc-pegcapa'; f.appendChild(capa); capas.push(capa);
        sondas.push([['0', '0'], ['100%', '0'], ['0', '100%']].map((pt) => { const sd = document.createElement('i'); sd.className = 'tgc-sonda'; sd.style.left = pt[0]; sd.style.top = pt[1]; capa.appendChild(sd); return sd; }));
      }
      press.appendChild(cube); enter.appendChild(press); stage.appendChild(enter);
      // botón INVISIBLE grande en medio del cubo: desde él se ejecutan el pulso y el mantener pulsado (solo si el dedo no arrastra)
      const hit = document.createElement('button'); hit.type = 'button'; hit.className = 'tgc-hit'; hit.tabIndex = -1; hit.setAttribute('aria-label', 'Usar la cara enfocada del cubo'); stage.appendChild(hit);
      // barra de navegación de abajo: primero sube la barra y luego sus botones, uno por uno
      const nav = document.createElement('div'); nav.className = 'tgc-nav'; nav.setAttribute('role', 'group'); nav.setAttribute('aria-label', 'Caras del cubo');
      const sel = document.createElement('div'); sel.className = 'tgc-sel'; nav.appendChild(sel); // selector gris: se desliza hasta la cara enfocada
      const botonesNav = ['A', 'B', '1', '2', '3', '4'].map((et, i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'tgc-nb'; b.textContent = et; b.setAttribute('aria-label', 'Ir a la cara ' + et);
        b.style.animationDelay = (0.5 + i * 0.09) + 's';
        b.addEventListener('click', () => irACara(et));
        nav.appendChild(b); return b;
      });
      const volver = document.createElement('button'); volver.type = 'button'; volver.className = 'tgc-back';
      volver.setAttribute('aria-label', 'Regresar'); volver.appendChild(flechaRegresar());
      // título de arriba (nombre del chat de la cara enfocada, o la invitación a guardar), botón «Editar» y tarjetita de opciones
      const titulo = document.createElement('div'); titulo.className = 'tgc-titulo tgc-oculto';
      const tTxt = document.createElement('div'); tTxt.className = 'tgc-titulo-t';
      const tSub = document.createElement('div'); tSub.className = 'tgc-titulo-s';
      const tHint = document.createElement('div'); tHint.className = 'tgc-titulo-u'; tHint.style.display = 'none'; // pista del modo mover (antes del cubo, debajo de título y subtítulo)
      const tCont = document.createElement('div'); tCont.className = 'tgc-titulo-c'; tCont.appendChild(tTxt); tCont.appendChild(tSub); tCont.appendChild(tHint); titulo.appendChild(tCont);
      const cab = document.createElement('div'); cab.className = 'tgc-cab'; cab.textContent = 'Accesos Directos'; // encabezado fijo de arriba
      const editar = document.createElement('button'); editar.type = 'button'; editar.className = 'tgc-editar'; editar.textContent = 'Editar'; editar.style.display = 'none';
      const tarjeta = document.createElement('div'); tarjeta.className = 'tgc-tarjeta';
      const opSobre = document.createElement('button'); opSobre.type = 'button'; opSobre.className = 'tgc-op';
      const opBorrar = document.createElement('button'); opBorrar.type = 'button'; opBorrar.className = 'tgc-op tgc-peligro'; opBorrar.textContent = 'Eliminar acceso directo';
      const opPeg = document.createElement('button'); opPeg.type = 'button'; opPeg.className = 'tgc-op'; opPeg.textContent = 'Añadir pegatinas';
      const opMover = document.createElement('button'); opMover.type = 'button'; opMover.className = 'tgc-op'; opMover.textContent = 'Mover o intercambiar acceso directo';
      tarjeta.appendChild(opSobre); tarjeta.appendChild(opPeg); tarjeta.appendChild(opMover); tarjeta.appendChild(opBorrar);
      // botón de tres puntos (arriba a la derecha) con un menú contextual: «Menú principal» y «Personalizar»
      const mas = document.createElement('button'); mas.type = 'button'; mas.className = 'tgc-mas'; mas.setAttribute('aria-label', 'Más opciones'); mas.setAttribute('aria-haspopup', 'menu'); mas.appendChild(iconoSvg(ICO_PUNTOS));
      const menu = document.createElement('div'); menu.className = 'tgc-menu'; menu.setAttribute('role', 'menu');
      const itemMenu = (ico, texto) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tgc-mi'; b.setAttribute('role', 'menuitem'); b.appendChild(iconoSvg(ico)); const t = document.createElement('span'); t.textContent = texto; b.appendChild(t); menu.appendChild(b); return b; };
      const miCasa = itemMenu(ICO_CASA, 'Menú principal'), miPers = itemMenu(ICO_BROCHA, 'Personalizar'), miCubo = itemMenu(ICO_CUBO, 'Cubo'), miMusica = itemMenu(ICO_NOTA, 'Música');
      // «Cubo» abre otro menú contextual con «Exportar Cubo» e «Importar Cubo» (archivo .gvc)
      const menuCubo = document.createElement('div'); menuCubo.className = 'tgc-menu'; menuCubo.setAttribute('role', 'menu');
      const itemCubo = (ico, texto) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tgc-mi'; b.setAttribute('role', 'menuitem'); b.appendChild(iconoSvg(ico)); const t = document.createElement('span'); t.textContent = texto; b.appendChild(t); menuCubo.appendChild(b); return b; };
      const miExp = itemCubo(ICO_EXPORTAR, 'Exportar Cubo'), miImp = itemCubo(ICO_IMPORTAR, 'Importar Cubo');
      const guard = document.createElement('button'); guard.type = 'button'; guard.className = 'tgc-mas tgc-guard'; guard.setAttribute('aria-label', 'Conversaciones guardadas'); guard.setAttribute('aria-haspopup', 'menu');
      guard.appendChild(iconoSvg('M12 2l9 5-9 5-9-5zM2.5 8.6l8.5 4.8V22l-8.5-4.8zM21.5 8.6L13 13.4V22l8.5-4.8z')); // cubo isométrico
      const globo = document.createElement('button'); globo.type = 'button'; globo.className = 'tgc-globo'; globo.textContent = 'Mira todas tus conversaciones guardadas aquí en el acceso';
      const lista = document.createElement('div'); lista.className = 'tgc-menu tgc-lista'; lista.setAttribute('role', 'menu');
      root.appendChild(guard); root.appendChild(lista);
      // el globo sale una sola vez en la vida (queda anotado en localStorage) y se va a los 5 s
      let globoVisto = false;
      try { globoVisto = localStorage.getItem('tgCuboGloboVisto') === '1'; localStorage.setItem('tgCuboGloboVisto', '1'); } catch (e) { /* sin localStorage */ }
      if (!globoVisto) {
        root.appendChild(globo);
        setTimeout(() => { globo.classList.add('tgc-oculto'); setTimeout(() => globo.remove(), 250); }, 5000);
      }
      root.appendChild(stage); root.appendChild(nav); root.appendChild(cab); root.appendChild(titulo); root.appendChild(volver); root.appendChild(mas); root.appendChild(editar); root.appendChild(tarjeta); root.appendChild(menu); root.appendChild(menuCubo);
      let modoMus = !!op.musica, mus = null;
      const cabMus = document.createElement('div'); cabMus.className = 'tgc-cab tgc-cab-mus'; cabMus.textContent = 'Música'; // el encabezado cambia de «Accesos Directos» a «Música»
      mus = crearPantallaMusica(() => irCubo());
      root.insertBefore(mus.raiz, volver); root.insertBefore(cabMus, volver);
      if (modoMus) root.classList.add('tgc-mus', 'tgc-mus-ini'); // tgc-mus-ini: el cubo y su barra ni se dibujan hasta que el usuario los pida
      // detrás del cubo se ve solo tu fondo de pantalla (imagen o video): difuminado en Medio y Alta, nítido en Baja
      const fondo = document.createElement('div'); fondo.className = 'tgc-fondo';
      root.insertBefore(fondo, root.firstChild);
      const velo = document.createElement('div'); velo.className = 'tgc-velo'; // 2.ª capa: el blur (solo en Medio y Alta) va encima del fondo
      root.insertBefore(velo, stage);
      let vid = null; // video de la página principal: se pausa mientras el cubo está abierto (ahorra recursos) y el del cubo continúa por donde iba
      const principal = fondoGeminiTipo === 'video' && fondoGeminiActual ? document.querySelector('#tg-fondo-video video.tg-medio-video') : null;
      ponerMedio(fondo, fondoGeminiActual, fondoGeminiTipo);
      if (principal) {
        const t = principal.currentTime, cv = fondo.querySelector('video.tg-medio-video');
        vid = { principal: principal, cv: cv, quiere: principal._tgQuiere };
        principal._tgQuiere = false; principal.pause();
        if (cv && isFinite(t)) {
          const ir = () => { try { cv.currentTime = t; } catch (e) { /* sin ajustar */ } };
          if (cv.readyState >= 1) ir(); else cv.addEventListener('loadedmetadata', ir, { once: true });
        }
      }
      (document.body || document.documentElement).appendChild(root);
      // alto real disponible (ventana pequeña, barra del navegador móvil…): el CSS calcula el tamaño del cubo y la interfaz con él
      const ajustarAlto = () => { try { const h = root.clientHeight || window.innerHeight; if (h) root.style.setProperty('--tgc-h', h + 'px'); } catch (e) { /* sin medida */ } };
      ajustarAlto(); window.addEventListener('resize', ajustarAlto);
      requestAnimationFrame(() => requestAnimationFrame(() => { if (root.isConnected && !est.cerrando) root.classList.add('tgc-on'); }));

      const reduce = sinMovimiento();
      const est = { cerrando: false };
      let q = norm(mul(ejeAngulo(1, 0, 0, -0.61), mul(ejeAngulo(0, 1, 0, -Math.PI / 4), ejeAngulo(1, 0, 0, Math.PI / 2))));
      let anim = null, tiltTimer = null, dragging = false, movedDist = 0, moviendo = false, sobreCubo = false, cerroTarjeta = false, last = null, vx = 0, vy = 0, objetivo = null; // objetivo: orientación hacia la que va el cubo (entrada o acomodo)
      const BLOQUEO_EJE = false, ZONA_MUERTA = 2, EJE_OTRO = 0.2; // EJE_OTRO: cuánto se mueve el eje contrario al que arrastras (0 = nada, 1 = libre)
      let eje = null, acX = 0, acY = 0, pendX = 0, pendY = 0, rafArr = null;

      // si una cara queda volteada (de lado o de cabeza), su texto gira a la posición derecha más cercana (de 90 en 90 grados)
      function enderezarEtiquetas() {
        for (let i = 0; i < 6; i++) {
          const u = rotarVec(q, EJE_X[i]);
          const obj = -Math.round(Math.atan2(u[1], u[0]) * 180 / Math.PI / 90) * 90;
          if (labObj[i] === obj) continue;
          labObj[i] = obj;
          let a = obj;
          while (a - labAng[i] > 180) a -= 360;
          while (a - labAng[i] < -180) a += 360;
          labAng[i] = a; labs[i].style.transform = 'rotate(' + a + 'deg)'; capas[i].style.transform = 'rotate(' + a + 'deg)';
        }
      }
      // sombra: la luz viene de arriba a la izquierda; cada cara se oscurece según hacia dónde mira (las de la derecha quedan más oscuras) y cambia al girar
      const LUZ = norm([-0.45, -0.6, 0.66, 0]).slice(0, 3);
      function sombrear() {
        const base = nivelBlur === 'baja' ? 0.1 : 0;
        for (let i = 0; i < 6; i++) {
          const n = rotarVec(q, NORMALES[i]), d = n[0] * LUZ[0] + n[1] * LUZ[1] + n[2] * LUZ[2];
          const a = Math.min(0.55, Math.max(0, (0.7 - d) * 0.38) + base); // base = 10 % de oscuridad en todas las caras (en Media y Alta no lleva tinte)
          if (Math.abs(a - sombVal[i]) < 0.008) continue;
          sombVal[i] = a; somb[i].style.opacity = a.toFixed(3);
        }
      }
      const render = () => { cube.style.transform = aMatriz(q); enderezarEtiquetas(); sombrear(); };
      const aplicarArrastre = (dx, dy) => { q = norm(mul(mul(ejeAngulo(0, 1, 0, dx * AJ.sens), ejeAngulo(1, 0, 0, -dy * AJ.sens * AJ.sensY)), q)); };
      // el giro sigue al dedo con suavizado: cada fotograma aplica una parte de lo pendiente (sin perder nada), así no se siente tosco ni a tirones
      function pasoArrastre() {
        rafArr = null;
        if (est.cerrando) { pendX = pendY = 0; return; }
        const f = Math.max(0.05, Math.min(1, AJ.suavizado));
        let ax = pendX * f, ay = pendY * f;
        if (Math.abs(pendX) < 0.05) ax = pendX;
        if (Math.abs(pendY) < 0.05) ay = pendY;
        pendX -= ax; pendY -= ay;
        aplicarArrastre(ax, ay); render(); actualizarTitulo();
        if (Math.abs(pendX) > 0.05 || Math.abs(pendY) > 0.05) rafArr = requestAnimationFrame(pasoArrastre); else pendX = pendY = 0;
      }
      function vaciarArrastre() { if (rafArr) { cancelAnimationFrame(rafArr); rafArr = null; } if (pendX || pendY) { aplicarArrastre(pendX, pendY); pendX = pendY = 0; } }
      const limpiarTilt = () => { if (tiltTimer) { clearTimeout(tiltTimer); tiltTimer = null; } };
      function acomodar(destino, ms, inclinarTras) {
        if (anim) cancelAnimationFrame(anim);
        limpiarTilt();
        objetivo = destino; // se sabe al instante qué cara le va a tocar, sin esperar a que termine de girar
        actualizarTitulo();
        const desde = q, t0 = performance.now(), dur = reduce ? 1 : ms;
        (function paso(now) {
          if (est.cerrando) { anim = null; return; }
          const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 3);
          q = norm(slerp(desde, destino, e));
          render();
          if (t < 1) anim = requestAnimationFrame(paso);
          else {
            anim = null;
            if (typeof inclinarTras === 'number') tiltTimer = setTimeout(() => { tiltTimer = null; acomodar(norm(mul(inclinacionAbajo, destino)), 340); }, inclinarTras);
          }
        })(t0);
      }
      // gira hasta dejar de frente la cara pedida, por el camino más corto
      function irACara(et) {
        if (est.cerrando || dragging) return;
        cerrarMenu();
        let mejor = null, bd = -1;
        objetivos.forEach((o) => { const d = Math.abs(punto(q, o)); if (d > bd && etiquetaFrente(o) === et) { bd = d; mejor = o; } });
        if (mejor) acomodar(mejor, 600, 250);
      }

      // ---- título, «Editar» y tarjeta: siguen a la cara que está enfocada (la que se usaría al tocar el cubo) ----
      const chatId = idDeUrlCubo(location.pathname);
      const chat = chatId ? { id: chatId, nombre: tituloChatActual(chatId) } : null; // chat abierto al abrir el cubo (puede no haber)
      let asig = null, hojaAsig = null; // asig: importación por caras { d, fuentes, i, pares } mientras se eligen las caras destino en el cubo real
      let caraTit = null, moverEt = null, hoja = null, volviendoA = null, nombreMover = ''; // moverEt: cara de origen mientras se elige con qué cara intercambiarla (hoja abierta)
      const UMBRAL_ENFOQUE = Math.cos(10 * Math.PI / 180); // |punto| de cuaterniones: la cara cuenta como enfocada si está a menos de ~20° de quedar de frente (el reposo inclinado, ~10°, sí)
      function caraEnfoque() { // null = posición intermedia (p. ej. la diagonal del inicio): no hay cara enfocada, no se guarda nada y el toque no hace nada
        const qq = dragging || !objetivo ? q : objetivo; // mientras gira o se acomoda: la orientación hacia la que va
        const c = masCercano(qq);
        return Math.abs(punto(qq, c)) < UMBRAL_ENFOQUE ? null : etiquetaFrente(c);
      }
      // ---- PEGATINAS: imágenes o GIF puestos sobre una cara con acceso directo ----
      // Datos: caras[et].s = [{ i: id, x, y, w, r }] (x e y = centro, w = ancho; en fracción de la cara; r = giro en grados). La imagen se guarda en IndexedDB ('peg-<id>').
      // Solo responden con el editor (tarjeta) abierto: tocar una la selecciona (reescalar abajo a la derecha, eliminar arriba a la izquierda), mantenerla pulsada la agranda un poco
      // y arrastrarla la mueve. El cubo NO gira al tocarlas. Al perder el foco (tocar otra cosa o cerrar el editor) las herramientas desaparecen.
      const PEG_MAX = 12, PEG_PESO = 8 * 1024 * 1024;
      const ICO_PAPELERA = 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z';
      const ICO_ROTAR = 'M7.11 8.53 5.7 7.11C4.8 8.27 4.24 9.61 4.07 11h2.02c.14-.87.49-1.72 1.02-2.47zM6.09 13H4.07c.17 1.39.72 2.73 1.62 3.89l1.41-1.42c-.52-.75-.87-1.59-1.01-2.47zm1.01 5.32c1.16.9 2.51 1.44 3.9 1.61V17.9c-.87-.15-1.71-.49-2.46-1.03L7.1 18.32zM13 4.07V1L8.45 5.55 13 10V6.09c2.84.48 5 2.94 5 5.91s-2.16 5.43-5 5.91v2.02c3.95-.49 7-3.85 7-7.93s-3.05-7.44-7-7.93z';
      const ICO_ESCALAR = 'M21 11V3h-8l3.29 3.29-10 10L3 13v8h8l-3.29-3.29 10-10z';
      const pegEls = {}, pegUrls = PEG_URLS; let pegSel = null, pegListas = false, tPopPeg = null; // pegListas: se activan al terminar de girar la entrada del cubo (antes no se cargan ni se ven)
      const tarjetaAbierta = () => tarjeta.classList.contains('tgc-abierta');
      const cerrarTarjeta = () => { tarjeta.classList.remove('tgc-abierta', 'tgc-sub'); nav.classList.remove('tgc-bajada'); root.classList.remove('tgc-ed-on'); deseleccionarPeg(); };
      function datoPeg(id) { for (let i = 0; i < 6; i++) { const g = contPeg(ETIQUETAS[i]); if (g && Array.isArray(g.s)) { const sp = g.s.find((x) => x.i === id); if (sp) return { s: sp, g: g, i: i }; } } return null; }
      const guardarPeg = () => guardarCaras(Object.assign({}, leerCaras()));
      // cómo está la cara en pantalla ahora mismo (sirve aunque esté girada o en perspectiva): vectores del ancho y el alto completos
      function mapaCara(i) {
        const c = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
        const o = c(sondas[i][0]), x = c(sondas[i][1]), y = c(sondas[i][2]);
        return { ex: [x[0] - o[0], x[1] - o[1]], ey: [y[0] - o[0], y[1] - o[1]] };
      }
      function aLocal(m, dx, dy) { const det = m.ex[0] * m.ey[1] - m.ex[1] * m.ey[0]; if (Math.abs(det) < 1) return [0, 0]; return [(dx * m.ey[1] - dy * m.ey[0]) / det, (m.ex[0] * dy - m.ex[1] * dx) / det]; }
      function colocarPeg(sp, el, i) { // aplica ancho, giro y posición dejando la pegatina (ya rotada) siempre dentro de la cara
        const fw = carasEl[i].offsetWidth || 1;
        sp.r = isFinite(+sp.r) ? +sp.r : 0;
        el.style.setProperty('--r', sp.r + 'deg');
        const rad = sp.r * Math.PI / 180, co = Math.abs(Math.cos(rad)), si = Math.abs(Math.sin(rad));
        sp.w = Math.max(0.08, Math.min(1, sp.w)); el.style.width = (sp.w * 100) + '%';
        let h = el.offsetHeight / fw, ex = sp.w * co + h * si, ey = sp.w * si + h * co; // ancho y alto que ocupa girada
        const m = Math.max(ex, ey);
        if (m > 1) { sp.w = Math.max(0.08, sp.w / m); el.style.width = (sp.w * 100) + '%'; h = el.offsetHeight / fw; ex = sp.w * co + h * si; ey = sp.w * si + h * co; }
        const hx = Math.min(0.5, ex / 2), hy = Math.min(0.5, ey / 2);
        sp.x = Math.max(hx, Math.min(1 - hx, sp.x)); sp.y = Math.max(hy, Math.min(1 - hy, sp.y));
        el.style.left = (sp.x * 100) + '%'; el.style.top = (sp.y * 100) + '%';
      }
      function crearPeg(sp, i) {
        const el = document.createElement('div'); el.className = 'tgc-peg'; el.dataset.id = sp.i;
        const im = document.createElement('img'); im.alt = ''; im.draggable = false;
        im.addEventListener('load', () => {
          const d = datoPeg(sp.i); if (d && !est.cerrando) colocarPeg(d.s, el, d.i);
          el.dataset.listo = '1';
          el.classList.add('tgc-peg-vis'); // ya precargadas: aparecen directamente, sin rebote
        });
        el.appendChild(im);
        if (pegUrls[sp.i]) im.src = pegUrls[sp.i];
        else bdLeer('peg-' + sp.i).then((b) => { if (!b || est.cerrando) return; pegUrls[sp.i] = pegUrls[sp.i] || URL.createObjectURL(b); im.src = pegUrls[sp.i]; }).catch(() => { /* sin imagen */ });
        el.addEventListener('pointerdown', (ev) => pegAbajo(ev, sp.i));
        pegEls[sp.i] = el; capas[i].appendChild(el);
        colocarPeg(sp, el, i);
      }
      function sincronizarPeg() { // deja en cada cara exactamente las pegatinas guardadas (primero se quitan las que sobran en todas las caras y luego se crean las que faltan: así también se pueden cambiar de cara)
        if (!pegListas) return;
        const idsCara = [];
        for (let i = 0; i < 6; i++) {
          const ids = {}, g = contPeg(ETIQUETAS[i]);
          ((g && Array.isArray(g.s)) ? g.s : []).forEach((sp) => { ids[sp.i] = 1; });
          idsCara.push(ids);
          Array.from(capas[i].children).forEach((el) => { if (el.classList.contains('tgc-peg') && !ids[el.dataset.id]) { if (pegSel === el.dataset.id) pegSel = null; delete pegEls[el.dataset.id]; el.remove(); } });
        }
        for (let i = 0; i < 6; i++) {
          const g = contPeg(ETIQUETAS[i]);
          ((g && Array.isArray(g.s)) ? g.s : []).forEach((sp) => { if (!pegEls[sp.i]) crearPeg(sp, i); });
        }
      }
      function activarPegatinas() { if (pegListas) return; pegListas = true; sincronizarPeg(); }
      function deseleccionarPeg() {
        if (pegSel === null) return;
        const el = pegEls[pegSel]; pegSel = null; press.classList.remove('tgc-peg-grande');
        if (el) { el.classList.remove('tgc-peg-sel', 'tgc-peg-pres'); Array.from(el.children).forEach((b) => { if (b.classList.contains('tgc-peg-herr')) b.remove(); }); }
      }
      function seleccionarPeg(id) {
        if (pegSel === id) return;
        deseleccionarPeg();
        const el = pegEls[id]; if (!el) return;
        pegSel = id; el.classList.add('tgc-peg-sel'); press.classList.add('tgc-peg-grande');
        const del = document.createElement('button'); del.type = 'button'; del.className = 'tgc-peg-herr tgc-peg-del'; del.setAttribute('aria-label', 'Eliminar pegatina'); del.appendChild(iconoSvg(ICO_PAPELERA));
        const esc = document.createElement('button'); esc.type = 'button'; esc.className = 'tgc-peg-herr tgc-peg-esc'; esc.setAttribute('aria-label', 'Cambiar el tamaño de la pegatina'); esc.appendChild(iconoSvg(ICO_ESCALAR));
        const rot = document.createElement('button'); rot.type = 'button'; rot.className = 'tgc-peg-herr tgc-peg-rot'; rot.setAttribute('aria-label', 'Rotar la pegatina'); rot.appendChild(iconoSvg(ICO_ROTAR));
        del.addEventListener('pointerdown', (ev) => ev.stopPropagation());
        del.addEventListener('click', (ev) => { ev.stopPropagation(); eliminarPeg(id); });
        esc.addEventListener('pointerdown', (ev) => pegEscalar(ev, id));
        rot.addEventListener('pointerdown', (ev) => pegRotar(ev, id));
        el.appendChild(del); el.appendChild(rot); el.appendChild(esc);
      }
      function eliminarPeg(id) {
        const d = datoPeg(id); if (!d) return;
        d.g.s = d.g.s.filter((x) => x.i !== id); if (!d.g.s.length) delete d.g.s;
        bdBorrar('peg-' + id).catch(() => { /* ya no estaba */ });
        if (pegUrls[id]) { try { URL.revokeObjectURL(pegUrls[id]); } catch (e) { /* nada */ } delete pegUrls[id]; } delete PEG_IMGS[id];
        deseleccionarPeg(); sincronizarPeg(); guardarPeg();
      }
      function pegAbajo(ev, id) { // tocar = seleccionar; mantener = agrandar un poco; arrastrar = mover (el cubo no se entera)
        if (est.cerrando || !tarjetaAbierta()) return;
        ev.stopPropagation(); ev.preventDefault();
        const d = datoPeg(id), el = pegEls[id]; if (!d || !el) return;
        const lista = d.g.s, k = lista.indexOf(d.s);
        if (k >= 0 && k < lista.length - 1) { lista.splice(k, 1); lista.push(d.s); el.parentNode.appendChild(el); } // pasa al frente
        seleccionarPeg(id);
        el.classList.add('tgc-peg-pres');
        let ult = { x: ev.clientX, y: ev.clientY };
        try { el.setPointerCapture(ev.pointerId); } catch (e) { /* sin captura */ }
        const mover = (e2) => {
          if (e2.pointerId !== ev.pointerId) return;
          const dx = e2.clientX - ult.x, dy = e2.clientY - ult.y; ult = { x: e2.clientX, y: e2.clientY };
          if (!dx && !dy) return;
          const f = aLocal(mapaCara(d.i), dx, dy); d.s.x += f[0]; d.s.y += f[1]; colocarPeg(d.s, el, d.i);
        };
        const fin = (e2) => {
          if (e2.pointerId !== ev.pointerId) return;
          el.removeEventListener('pointermove', mover); el.removeEventListener('pointerup', fin); el.removeEventListener('pointercancel', fin);
          el.classList.remove('tgc-peg-pres'); guardarPeg();
        };
        el.addEventListener('pointermove', mover); el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
      }
      function pegRotar(ev, id) { // rotar desde la esquina superior derecha: sigue al dedo alrededor del centro (se pega a 0°, 90°, 180° y 270° si pasas cerca)
        ev.stopPropagation(); ev.preventDefault();
        const d = datoPeg(id), el = pegEls[id], btn = ev.currentTarget; if (!d || !el) return;
        el.classList.add('tgc-peg-pres');
        const centro = () => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
        const ang = (x, y) => { const c = centro(); return Math.atan2(y - c[1], x - c[0]) * 180 / Math.PI; };
        const a0 = ang(ev.clientX, ev.clientY), r0 = isFinite(+d.s.r) ? +d.s.r : 0;
        try { btn.setPointerCapture(ev.pointerId); } catch (e) { /* sin captura */ }
        const mover = (e2) => {
          if (e2.pointerId !== ev.pointerId) return;
          let r = r0 + (ang(e2.clientX, e2.clientY) - a0);
          r = ((r % 360) + 540) % 360 - 180; // entre -180 y 180
          for (const t of [-180, -90, 0, 90, 180]) { if (Math.abs(r - t) < 4) { r = t; break; } }
          d.s.r = Math.round(r * 10) / 10; colocarPeg(d.s, el, d.i);
        };
        const fin = (e2) => {
          if (e2.pointerId !== ev.pointerId) return;
          btn.removeEventListener('pointermove', mover); btn.removeEventListener('pointerup', fin); btn.removeEventListener('pointercancel', fin);
          el.classList.remove('tgc-peg-pres'); guardarPeg();
        };
        btn.addEventListener('pointermove', mover); btn.addEventListener('pointerup', fin); btn.addEventListener('pointercancel', fin);
      }
      function pegEscalar(ev, id) { // reescalar desde la esquina inferior derecha: el tamaño sigue a la distancia del dedo al centro
        ev.stopPropagation(); ev.preventDefault();
        const d = datoPeg(id), el = pegEls[id], btn = ev.currentTarget; if (!d || !el) return;
        el.classList.add('tgc-peg-pres');
        const centro = () => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
        const c0 = centro(), d0 = Math.hypot(ev.clientX - c0[0], ev.clientY - c0[1]) || 1, w0 = d.s.w;
        try { btn.setPointerCapture(ev.pointerId); } catch (e) { /* sin captura */ }
        const mover = (e2) => {
          if (e2.pointerId !== ev.pointerId) return;
          const c = centro(), dist = Math.hypot(e2.clientX - c[0], e2.clientY - c[1]);
          d.s.w = w0 * dist / d0; colocarPeg(d.s, el, d.i);
        };
        const fin = (e2) => {
          if (e2.pointerId !== ev.pointerId) return;
          btn.removeEventListener('pointermove', mover); btn.removeEventListener('pointerup', fin); btn.removeEventListener('pointercancel', fin);
          el.classList.remove('tgc-peg-pres'); guardarPeg();
        };
        btn.addEventListener('pointermove', mover); btn.addEventListener('pointerup', fin); btn.addEventListener('pointercancel', fin);
      }
      // tocar cualquier cosa que no sea una pegatina quita el foco (y con él las herramientas)
      root.addEventListener('pointerdown', (e) => { if (pegSel !== null && !(e.target && e.target.closest && e.target.closest('.tgc-peg'))) deseleccionarPeg(); }, true);
      // botón «Añadir pegatinas»: imágenes o GIF (los GIF se mueven tal cual); hasta 8 MB cada una y 12 por cara
      const archivoPeg = document.createElement('input'); archivoPeg.type = 'file'; archivoPeg.accept = 'image/*'; archivoPeg.multiple = true; archivoPeg.hidden = true; root.appendChild(archivoPeg);
      opPeg.addEventListener('click', () => { if (est.cerrando) return; archivoPeg.value = ''; archivoPeg.click(); });
      archivoPeg.addEventListener('change', async () => {
        const archivos = Array.from(archivoPeg.files || []); archivoPeg.value = '';
        const et = caraEnfoque(), g0 = et ? leerCaras()[et] : null;
        if (!g0 || est.cerrando) return;
        const i = ETIQUETAS.indexOf(et);
        let nuevoId = null, k = 0, noImg = false;
        for (const f of archivos) {
          if (!/^image\//.test(f.type || '')) { noImg = true; continue; }
          if (f.size > PEG_PESO) { avisoCubo('«' + f.name + '» pesa más de 8 MB'); continue; }
          const gAct = leerCaras()[et];
          if (!gAct || (Array.isArray(gAct.s) ? gAct.s.length : 0) >= PEG_MAX) { avisoCubo('Máximo ' + PEG_MAX + ' pegatinas por cara'); break; }
          const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
          const fComp = await comprimirPegatina(f);
          try { await bdGuardar('peg-' + id, fComp); } catch (e) { avisoCubo('No se pudo guardar la pegatina'); continue; }
          const todas = Object.assign({}, leerCaras()), gg = Object.assign({}, todas[et]);
          gg.s = (gg.s || []).concat([{ i: id, x: 0.5 + ((k % 5) - 2) * 0.06, y: 0.5 + ((k % 5) - 2) * 0.06, w: 0.38 }]); todas[et] = gg; guardarCaras(todas);
          nuevoId = id; k++;
        }
        if (noImg) avisoCubo('Solo se pueden añadir imágenes o GIF');
        if (est.cerrando) return;
        sincronizarPeg();
        if (nuevoId && pegEls[nuevoId]) { if (!tarjetaAbierta()) return; seleccionarPeg(nuevoId); }
      });
      function actualizarTitulo(forzar) {
        const et = caraEnfoque(), g = et ? leerCaras()[et] : null;
        const clave = (et || '-') + '|' + (g ? g.u + '|' + g.t : '') + (docPend ? '|doc' : '');
        if (!forzar && clave === caraTit) return;
        if (caraTit === null || caraTit.split('|')[0] !== (et || '-')) { if (moverEt) { /* eligiendo cara: la tarjeta se queda detrás */ } else if (volviendoA && volviendoA === et) volviendoA = null; else cerrarTarjeta(); }
        caraTit = clave;
        const iNav = botonesNav.findIndex((b) => b.textContent === et);
        sel.style.opacity = iNav < 0 ? '0' : '1';
        if (iNav >= 0) sel.style.transform = 'translateX(calc(' + iNav * 100 + '% + ' + iNav * 4 + 'px))';
        const todas = leerCaras(); // el nombre de cada cara, debajo de su letra
        for (let i = 0; i < 6; i++) { const gi = todas[ETIQUETAS[i]], tx = gi ? (gi.t || 'Chat guardado') : '(Vacío)'; ponerNombreDoc(nombres[i], tx, gi && gi.d ? gi.d : null); }
        if (asig) { // importación por caras: se pide dejar de frente la cara que se va a reemplazar
          const sf = asig.fuentes[asig.i], rf = asig.d.caras[sf];
          titulo.classList.remove('tgc-oculto'); editar.style.display = 'none';
          tTxt.textContent = 'Mueve el cubo';
          tSub.classList.add('tgc-largo'); tSub.style.display = ''; tSub.textContent = 'para reemplazar la cara con «' + ((rf && rf.t) || 'Chat guardado') + '» (cara ' + sf + ' del archivo · ' + (asig.i + 1) + ' de ' + asig.fuentes.length + ')';
          tHint.style.display = ''; tHint.textContent = !et ? 'Deja una cara de frente para elegirla' : asig.pares.some((p) => p[1] === et) ? 'Esa cara ya está elegida · cara ' + et : 'Toca el cubo para reemplazar la cara ' + et;
          return;
        }
        if (moverEt) { // modo mover: el título pide girar el cubo y se confirma tocándolo
          titulo.classList.remove('tgc-oculto'); editar.style.display = 'none';
          tTxt.textContent = 'Mueve el cubo';
          tSub.classList.add('tgc-largo'); tSub.style.display = ''; tSub.textContent = 'para intercambiar la posición del acceso «' + nombreMover + '» con otra cara';
          tHint.style.display = ''; tHint.textContent = (et && et !== moverEt) ? 'Toca el cubo para confirmar · cara ' + et : 'Deja otra cara de frente para elegirla';
          pintarHoja();
          return;
        }
        tHint.style.display = 'none'; tSub.classList.remove('tgc-largo');
        titulo.classList.toggle('tgc-oculto', !et);
        if (!et) { editar.style.display = 'none'; return; }
        ponerNombreDoc(tTxt, docPend ? (g ? 'Toca para reemplazar con el documento' : 'Toca para guardar el documento') : (g ? (g.t || 'Chat guardado') : 'Toca para guardar el acceso directo'), (g && g.d && !docPend) ? g.d : null);
        tSub.textContent = docPend ? '(' + docPend.n + ')' : (g ? '' : '(' + (chat ? chat.nombre : 'abre un chat para guardarlo') + ')');
        tSub.style.display = (docPend || !g) ? '' : 'none';
        editar.style.display = (g && !docPend) ? '' : 'none';
        if (!reduce) { tCont.classList.remove('tgc-nuevo'); void tCont.offsetWidth; tCont.classList.add('tgc-nuevo'); }
      }
      function abrirTarjeta() {
        const ef = caraEnfoque(), g = ef ? leerCaras()[ef] : null;
        if (!g) return;
        const puede = !!chat && idDeUrlCubo(g.u) !== chat.id; // sobrescribir solo si hay un chat abierto y es distinto al guardado
        opSobre.style.display = puede ? '' : 'none';
        opSobre.textContent = 'Sobrescribir con "' + (chat ? chat.nombre : '') + '"';
        cerrarMenu(); tarjeta.classList.add('tgc-abierta'); nav.classList.add('tgc-bajada'); root.classList.add('tgc-ed-on'); // la barra baja para dejar sitio a la tarjeta y «Editar» se esconde
      }
      editar.addEventListener('click', () => { if (est.cerrando) return; if (tarjetaAbierta()) cerrarTarjeta(); else abrirTarjeta(); });
      opSobre.addEventListener('click', () => { if (est.cerrando) return; const et = caraEnfoque(); if (!et) return; cerrarTarjeta(); guardarEnCara(et); actualizarTitulo(true); }); // te quedas en el cubo
      // ---- MOVER O INTERCAMBIAR el acceso directo de una cara con otra ----
      // «Mover o intercambiar» baja y oscurece la tarjeta y abre encima una hoja estilo iOS: las demás caras (3 a la vista, el resto con scroll) y «Cancelar» aparte, que vuelve a la tarjeta.
      // Mientras la hoja está abierta el título pide mover el cubo; tocar una cara de la hoja gira el cubo hasta ella, y para confirmar hay que tocar el cubo con la cara destino de frente.
      function pintarHoja() { // resalta en la hoja la cara que está de frente
        if (!hoja) return;
        const ef = caraEnfoque();
        Array.from(hoja.querySelectorAll('.tgc-hoja-op')).forEach((b) => {
          const act = b.dataset.et === ef; b.classList.toggle('tgc-hoja-act', act);
          if (act) { const l = b.parentNode, t0 = b.offsetTop, t1 = t0 + b.offsetHeight; if (t0 < l.scrollTop) l.scrollTop = t0; else if (t1 > l.scrollTop + l.clientHeight) l.scrollTop = t1 - l.clientHeight; }
        });
      }
      function abrirHoja() {
        if (hoja || est.cerrando) return;
        const src = caraEnfoque(), g = src ? leerCaras()[src] : null;
        if (!g) return;
        moverEt = src; nombreMover = g.t || 'Chat guardado'; deseleccionarPeg();
        const h = document.createElement('div'); h.className = 'tgc-hoja'; h.setAttribute('role', 'dialog'); h.setAttribute('aria-label', 'Mover o intercambiar acceso directo');
        const caja = document.createElement('div'); caja.className = 'tgc-hoja-caja';
        const lista = document.createElement('div'); lista.className = 'tgc-hoja-lista';
        const todas = leerCaras();
        ETIQUETAS.forEach((et) => {
          if (et === src) return;
          const gi = todas[et], b = document.createElement('button'); b.type = 'button'; b.className = 'tgc-hoja-op'; b.dataset.et = et;
          const l = document.createElement('span'); l.className = 'tgc-hoja-l'; l.textContent = et;
          const n = document.createElement('span'); n.className = 'tgc-hoja-n'; n.textContent = gi ? (gi.t || 'Chat guardado') : '(Vacío)';
          b.appendChild(l); b.appendChild(n);
          b.addEventListener('click', () => { if (est.cerrando) return; irACara(et); });
          lista.appendChild(b);
        });
        caja.appendChild(lista); h.appendChild(caja);
        const canc = document.createElement('button'); canc.type = 'button'; canc.className = 'tgc-hoja-cancel'; canc.textContent = 'Cancelar';
        canc.addEventListener('click', () => { if (est.cerrando) return; cancelarMover(); });
        const cajaC = document.createElement('div'); cajaC.className = 'tgc-hoja-caja'; cajaC.appendChild(canc); h.appendChild(cajaC); // «Cancelar» va aparte, en su propia tarjeta
        root.appendChild(h); hoja = h; root.classList.add('tgc-mover'); tarjeta.classList.add('tgc-sub');
        requestAnimationFrame(() => requestAnimationFrame(() => { if (hoja === h) h.classList.add('tgc-hoja-on'); }));
        actualizarTitulo(true);
      }
      function cerrarHoja() { // quita la hoja y sale del modo; devuelve la cara de origen
        if (!hoja) return null;
        const h = hoja, src = moverEt; hoja = null; moverEt = null;
        root.classList.remove('tgc-mover'); h.classList.remove('tgc-hoja-on');
        setTimeout(() => h.remove(), reduce ? 0 : 230);
        return src;
      }
      function cancelarMover() { // «Cancelar»: vuelve a la tarjeta de la cara de origen
        const src = cerrarHoja(); if (!src) return;
        tarjeta.classList.remove('tgc-sub');
        if (caraEnfoque() !== src) { volviendoA = src; setTimeout(() => { volviendoA = null; }, 1200); irACara(src); }
        actualizarTitulo(true);
      }
      function confirmarMover() { // tocar el cubo con la cara destino de frente
        const src = moverEt, dst = caraEnfoque();
        if (!src || est.cerrando) return;
        if (!dst) { avisoCubo('Deja otra cara de frente para elegirla'); return; }
        if (dst === src) { avisoCubo('Elige otra cara: esa es la del acceso que vas a mover'); return; }
        const gs = leerCaras()[src], gd = leerCaras()[dst];
        pulsarCubo(); cerrarHoja(); cerrarTarjeta();
        intercambiarCaras(src, dst); sincronizarPeg(); actualizarTitulo(true); brillarTitulo();
        const n1 = '«' + ((gs && gs.t) || 'Chat guardado') + '»';
        avisoCubo(gd ? 'Se intercambiaron ' + n1 + ' (cara ' + src + ') y «' + (gd.t || 'Chat guardado') + '» (cara ' + dst + ')' : 'Se movió ' + n1 + ' de la cara ' + src + ' a la cara ' + dst);
      }
      // ---- IMPORTAR SOLO ALGUNAS CARAS: se eligen en la vista previa (en orden) y luego se toca en el cubo real la cara que reemplaza a cada una, en ese mismo orden ----
      function cerrarAsig() { if (hojaAsig) { const h = hojaAsig; hojaAsig = null; h.classList.remove('tgc-hoja-on'); setTimeout(() => h.remove(), reduce ? 0 : 230); } if (asig) { asig = null; actualizarTitulo(true); } }
      function iniciarAsignacion(d, fuentes) {
        if (est.cerrando || !fuentes.length) return;
        if (hoja) cerrarHoja();
        cerrarTarjeta(); cerrarMenu();
        asig = { d: d, fuentes: fuentes, i: 0, pares: [] };
        const h = document.createElement('div'); h.className = 'tgc-hoja'; h.setAttribute('role', 'dialog'); h.setAttribute('aria-label', 'Importar caras');
        const cajaC = document.createElement('div'); cajaC.className = 'tgc-hoja-caja';
        const canc = document.createElement('button'); canc.type = 'button'; canc.className = 'tgc-hoja-cancel'; canc.textContent = 'Cancelar importación';
        canc.addEventListener('click', () => { if (!est.cerrando) cerrarAsig(); });
        cajaC.appendChild(canc); h.appendChild(cajaC); root.appendChild(h); hojaAsig = h;
        requestAnimationFrame(() => requestAnimationFrame(() => { if (hojaAsig === h) h.classList.add('tgc-hoja-on'); }));
        actualizarTitulo(true);
      }
      function confirmarAsignacion() { // tocar el cubo con la cara destino de frente
        if (!asig || est.cerrando) return;
        const dst = caraEnfoque();
        if (!dst) { avisoCubo('Deja una cara de frente para elegirla'); return; }
        if (asig.pares.some((p) => p[1] === dst)) { avisoCubo('Esa cara ya está elegida: elige otra'); return; }
        pulsarCubo();
        asig.pares.push([asig.fuentes[asig.i], dst]); asig.i++;
        if (asig.i < asig.fuentes.length) { actualizarTitulo(true); return; }
        const a = asig; cerrarAsig();
        aplicarSeleccion(a.d, a.pares).catch((e) => { console.warn('[tg] no se pudo importar las caras:', e); avisoCubo('No se pudo importar las caras'); });
      }
      async function aplicarSeleccion(d, pares) { // reemplaza solo las caras elegidas (pares = [[cara del archivo, cara del cubo], ...]); el resto del cubo queda igual
        if (hoja) cerrarHoja();
        cerrarTarjeta();
        const c0 = leerCaras(), o0 = c0._o || {}, viejos = {};
        pares.forEach((p) => { [c0[p[1]], o0[p[1]]].forEach((h) => { (h && Array.isArray(h.s) ? h.s : []).forEach((sp) => { viejos[sp.i] = 1; }); }); });
        const mapa = {};
        for (const p of pares) { const r = d.caras[p[0]]; for (const sp of ((r && r.s) || [])) { if (mapa[sp.i] || !d.pegatinas[sp.i]) continue; const nid = idPegNuevo(); try { await bdGuardar('peg-' + nid, d.pegatinas[sp.i].blob); mapa[sp.i] = nid; } catch (e) { /* esa imagen no se pudo guardar */ } } }
        const remap = (l) => (l || []).filter((sp) => mapa[sp.i]).map((sp) => ({ i: mapa[sp.i], x: sp.x, y: sp.y, w: sp.w, r: sp.r }));
        const nuevas = Object.assign({}, c0), huer = Object.assign({}, o0); let nPeg = 0;
        pares.forEach((p) => {
          const r = d.caras[p[0]], n = { u: r.u, t: r.t, f: r.f }, l = remap(r.s); if (r.d) n.d = r.d; if (l.length) { n.s = l; nPeg += l.length; }
          nuevas[p[1]] = n; delete huer[p[1]];
        });
        delete nuevas._o; if (Object.keys(huer).length) nuevas._o = huer;
        guardarCaras(nuevas);
        Object.keys(viejos).forEach((id) => { bdBorrar('peg-' + id).catch(() => { /* ya no estaba */ }); if (pegUrls[id]) { try { URL.revokeObjectURL(pegUrls[id]); } catch (e) { /* nada */ } delete pegUrls[id]; } delete PEG_IMGS[id]; });
        sincronizarPeg(); actualizarTitulo(true); brillarTitulo();
        avisoCubo('Se reemplazaron ' + pares.length + (pares.length === 1 ? ' cara' : ' caras') + ' (' + pares.map((p) => p[0] + ' → ' + p[1]).join(', ') + ') y ' + nPeg + (nPeg === 1 ? ' pegatina' : ' pegatinas'));
      }
      opMover.addEventListener('click', () => { if (est.cerrando || dlg) return; abrirHoja(); });
      // ---- confirmación al eliminar: alerta estilo iOS (tarjeta con blur centrada, fondo difuminado y tintado con el color de la interfaz) ----
      let dlg = null;
      function cerrarDialogo() { if (!dlg) return; const d = dlg; dlg = null; d.classList.remove('tgc-dlg-on'); setTimeout(() => d.remove(), reduce ? 0 : 200); }
      function preguntarBorrar(et) {
        if (dlg || est.cerrando) return;
        const g = leerCaras()[et], hayPeg = !!(g && Array.isArray(g.s) && g.s.length);
        const fondoD = document.createElement('div'); fondoD.className = 'tgc-dlg-fondo';
        const caja = document.createElement('div'); caja.className = 'tgc-dlg'; caja.setAttribute('role', 'alertdialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-labelledby', 'tgc-dlg-t'); caja.setAttribute('aria-describedby', 'tgc-dlg-m');
        const cuerpo = document.createElement('div'); cuerpo.className = 'tgc-dlg-cuerpo';
        const tt = document.createElement('div'); tt.className = 'tgc-dlg-t'; tt.id = 'tgc-dlg-t'; tt.textContent = '¿Deseas eliminar este acceso directo?';
        const mm = document.createElement('div'); mm.className = 'tgc-dlg-m'; mm.id = 'tgc-dlg-m'; mm.textContent = 'Tendrás que volver a buscar el chat, abrir el cubo de accesos directos y enlazarlo aquí después.';
        cuerpo.appendChild(tt); cuerpo.appendChild(mm); caja.appendChild(cuerpo);
        const boton = (texto, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tgc-dlg-b' + (cls ? ' ' + cls : ''); b.textContent = texto; b.addEventListener('click', () => { if (est.cerrando) return; fn(); }); caja.appendChild(b); return b; };
        const borrar = (limpiar) => { cerrarDialogo(); cerrarTarjeta(); eliminarCara(et, limpiar); sincronizarPeg(); actualizarTitulo(true); };
        if (hayPeg) boton('Borrar y limpiar pegatinas', 'tgc-dlg-peligro', () => borrar(true)); // solo aparece si la cara tiene pegatinas
        boton('Solo borrar acceso directo', 'tgc-dlg-peligro', () => borrar(false));
        const cancelar = boton('Cancelar', 'tgc-dlg-cancel', cerrarDialogo);
        fondoD.appendChild(caja); root.appendChild(fondoD); dlg = fondoD;
        requestAnimationFrame(() => requestAnimationFrame(() => { if (dlg === fondoD) fondoD.classList.add('tgc-dlg-on'); }));
        try { cancelar.focus({ preventScroll: true }); } catch (e) { /* sin foco */ }
      }
      opBorrar.addEventListener('click', () => { if (est.cerrando) return; const et = caraEnfoque(); if (!et || !leerCaras()[et]) return; preguntarBorrar(et); });
      // ---- EXPORTAR / IMPORTAR el cubo entero (archivo .gvc) ----
      let ocupadoGVC = false;
      const idPegNuevo = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      async function exportarCubo() {
        if (ocupadoGVC) return;
        const c = leerCaras(), o = c._o || {};
        if (!ETIQUETAS.some((et) => c[et] || o[et])) { avisoCubo('El cubo está vacío: no hay nada que exportar'); return; }
        ocupadoGVC = true;
        try {
          avisoCubo('Preparando el archivo del cubo…');
          const copiar = (h) => { const r = {}; if (h.u !== undefined) { r.u = h.u; r.t = h.t; r.f = h.f; if (h.d && h.d.n) r.d = { n: h.d.n, a: h.d.a || '', e: h.d.e || '', h: h.d.h || '' }; } if (Array.isArray(h.s) && h.s.length) r.s = h.s.map((sp) => ({ i: sp.i, x: sp.x, y: sp.y, w: sp.w, r: sp.r || 0 })); return r; };
          const caras = {}, huerfanas = {}, ids = {};
          ETIQUETAS.forEach((et) => {
            if (c[et]) { caras[et] = copiar(c[et]); (c[et].s || []).forEach((sp) => { ids[sp.i] = 1; }); }
            if (o[et] && Array.isArray(o[et].s) && o[et].s.length) { huerfanas[et] = copiar(o[et]); o[et].s.forEach((sp) => { ids[sp.i] = 1; }); }
          });
          const pegatinas = {};
          for (const id of Object.keys(ids)) { try { const b = await bdLeer('peg-' + id); if (b) pegatinas[id] = { tipo: b.type || 'image/png', datos: await blobABase64(b) }; } catch (e) { /* esa imagen ya no está */ } }
          const texto = await codificarGVC({ formato: 'gemini-vibes-cubo', version: 1, creado: new Date().toISOString(), caras: caras, huerfanas: huerfanas, pegatinas: pegatinas });
          const f = new Date(), z = (n) => String(n).padStart(2, '0');
          const nombre = 'cubo-gemini-vibes-' + f.getFullYear() + z(f.getMonth() + 1) + z(f.getDate()) + '-' + z(f.getHours()) + z(f.getMinutes()) + '.gvc';
          const modo = await entregarArchivoGVC(nombre, texto);
          if (modo === 'app') avisoCubo('Cubo exportado: ' + nombre);
          else if (modo === 'compartido') avisoCubo('Cubo listo: elige dónde guardarlo');
          else if (modo === 'descarga') avisoCubo('Cubo exportado: se descargó ' + nombre);
        } catch (e) { console.warn('[tg] no se pudo exportar el cubo:', e); avisoCubo('No se pudo exportar el cubo'); }
        finally { ocupadoGVC = false; }
      }
      let archivoCubo = null;
      function importarCubo() {
        if (ocupadoGVC || est.cerrando) return;
        if (!archivoCubo) {
          archivoCubo = document.createElement('input'); archivoCubo.type = 'file'; archivoCubo.hidden = true; root.appendChild(archivoCubo); // sin «accept»: algunos móviles no reconocen .gvc y lo dejarían gris
          archivoCubo.addEventListener('change', async () => {
            const f = archivoCubo.files && archivoCubo.files[0]; archivoCubo.value = '';
            if (!f || est.cerrando) return;
            if (f.size > GVC_MAX_ARCHIVO) { avisoCubo('El archivo es demasiado grande para ser un cubo'); return; }
            ocupadoGVC = true;
            try {
              const datos = validarGVC(await decodificarGVC(await f.text()));
              if (!est.cerrando) vistaPreviaImportar(datos);
            } catch (e) {
              avisoCubo(e && e.message === 'sin-gzip' ? 'Este navegador no puede leer el archivo comprimido' : e && e.message === 'version' ? 'Este cubo es de una versión más nueva: actualiza la extensión' : 'El archivo no es un cubo válido (.gvc)');
            } finally { ocupadoGVC = false; }
          });
        }
        archivoCubo.value = ''; archivoCubo.click();
      }
      async function aplicarImportacion(d) { // reemplaza el cubo actual por el del archivo
        if (hoja) cerrarHoja();
        cerrarTarjeta();
        const c0 = leerCaras(), o0 = c0._o || {}, viejos = {};
        ETIQUETAS.forEach((et) => { [c0[et], o0[et]].forEach((h) => { (h && Array.isArray(h.s) ? h.s : []).forEach((sp) => { viejos[sp.i] = 1; }); }); });
        const mapa = {}; // las imágenes entran con ids nuevos (así no choca nada con lo anterior)
        for (const id of Object.keys(d.pegatinas)) { const nid = idPegNuevo(); try { await bdGuardar('peg-' + nid, d.pegatinas[id].blob); mapa[id] = nid; } catch (e) { /* esa imagen no se pudo guardar */ } }
        const remap = (l) => (l || []).filter((sp) => mapa[sp.i]).map((sp) => ({ i: mapa[sp.i], x: sp.x, y: sp.y, w: sp.w, r: sp.r }));
        const nuevas = {}, huer = {}; let nAcc = 0, nPeg = 0;
        ETIQUETAS.forEach((et) => {
          const r = d.caras[et];
          if (r) { const n = { u: r.u, t: r.t, f: r.f }, l = remap(r.s); if (r.d) n.d = r.d; if (l.length) { n.s = l; nPeg += l.length; } nuevas[et] = n; nAcc++; }
          const h = d.huerfanas[et];
          if (h) { const l = remap(h.s); if (l.length) { huer[et] = { s: l }; nPeg += l.length; } }
        });
        if (Object.keys(huer).length) nuevas._o = huer;
        guardarCaras(nuevas);
        Object.keys(viejos).forEach((id) => { bdBorrar('peg-' + id).catch(() => { /* ya no estaba */ }); if (pegUrls[id]) { try { URL.revokeObjectURL(pegUrls[id]); } catch (e) { /* nada */ } delete pegUrls[id]; } delete PEG_IMGS[id]; });
        sincronizarPeg(); actualizarTitulo(true); brillarTitulo();
        avisoCubo('Cubo reemplazado: ' + nAcc + (nAcc === 1 ? ' acceso directo' : ' accesos directos') + ' y ' + nPeg + (nPeg === 1 ? ' pegatina' : ' pegatinas'));
      }
      function vistaPreviaImportar(d) { // aviso estilo iOS con el cubo del archivo en 3D (gira solo; se puede arrastrar) para reemplazar o cancelar
        if (dlg || est.cerrando) return;
        const urls = {}; Object.keys(d.pegatinas).forEach((id) => { urls[id] = URL.createObjectURL(d.pegatinas[id].blob); });
        const nAcc = ETIQUETAS.filter((et) => d.caras[et]).length, nPeg = Object.keys(d.pegatinas).length;
        const fondoD = document.createElement('div'); fondoD.className = 'tgc-dlg-fondo';
        const caja = document.createElement('div'); caja.className = 'tgc-dlg'; caja.setAttribute('role', 'alertdialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-labelledby', 'tgc-dlg-t'); caja.setAttribute('aria-describedby', 'tgc-dlg-m');
        const cuerpo = document.createElement('div'); cuerpo.className = 'tgc-dlg-cuerpo';
        const tt = document.createElement('div'); tt.className = 'tgc-dlg-t'; tt.id = 'tgc-dlg-t'; tt.textContent = '¿Reemplazar el cubo actual?';
        // vista previa 3D: mismas posiciones de caras que el cubo real
        const prev = document.createElement('div'); prev.className = 'tgc-prev'; const cubo = document.createElement('div'); cubo.className = 'tgc-prev-cubo';
        const carasPrev = {};
        ETIQUETAS.forEach((et, i) => {
          const f = document.createElement('div'); f.className = 'tgc-prev-f tgc-pf' + i; f.dataset.et = et; carasPrev[et] = f;
          const r = d.caras[et], h = r || d.huerfanas[et];
          const l = document.createElement('div'); l.className = 'tgc-prev-l'; l.textContent = et;
          const n = document.createElement('div'); n.className = 'tgc-prev-n'; n.textContent = r ? (r.t || 'Chat guardado') : '(Vacío)';
          f.appendChild(l); f.appendChild(n);
          ((h && h.s) || []).forEach((sp) => {
            if (!urls[sp.i]) return;
            const pg = document.createElement('div'); pg.className = 'tgc-prev-p'; pg.style.left = (sp.x * 100) + '%'; pg.style.top = (sp.y * 100) + '%'; pg.style.width = (sp.w * 100) + '%'; pg.style.setProperty('--r', sp.r + 'deg');
            const im = document.createElement('img'); im.alt = ''; im.src = urls[sp.i]; pg.appendChild(im); f.appendChild(pg);
          });
          cubo.appendChild(f);
        });
        prev.appendChild(cubo);
        let yaw = -32, pitch = -20, arr = null, pausa = 0, tUlt = 0, rafP = null;
        const pintar = () => { cubo.style.transform = 'rotateX(' + pitch + 'deg) rotateY(' + yaw + 'deg)'; };
        pintar();
        const liberar = () => { if (rafP) { cancelAnimationFrame(rafP); rafP = null; } Object.keys(urls).forEach((id) => { try { URL.revokeObjectURL(urls[id]); } catch (e) { /* nada */ } }); };
        const paso = (t) => {
          if (!prev.isConnected) { rafP = null; liberar(); return; } // el aviso se cerró (también con Esc o al cerrar el cubo): se limpia todo
          const dt = Math.min(64, t - (tUlt || t)); tUlt = t;
          if (!reduce && !arr && t > pausa) { yaw += 24 * dt / 1000; pintar(); } // gira solo (24° por segundo)
          rafP = requestAnimationFrame(paso);
        };
        rafP = requestAnimationFrame(paso);
        prev.addEventListener('pointerdown', (e) => { arr = { x: e.clientX, y: e.clientY }; try { prev.setPointerCapture(e.pointerId); } catch (er) { /* sin captura */ } });
        prev.addEventListener('pointermove', (e) => { if (!arr) return; yaw += (e.clientX - arr.x) * 0.6; pitch = Math.max(-80, Math.min(80, pitch - (e.clientY - arr.y) * 0.6)); arr = { x: e.clientX, y: e.clientY }; pintar(); });
        const soltarP = () => { if (arr) { arr = null; pausa = performance.now() + 1800; } };
        prev.addEventListener('pointerup', soltarP); prev.addEventListener('pointercancel', soltarP);
        const mm = document.createElement('div'); mm.className = 'tgc-dlg-m'; mm.id = 'tgc-dlg-m';
        mm.textContent = 'Este cubo tiene ' + nAcc + (nAcc === 1 ? ' acceso directo' : ' accesos directos') + ' y ' + nPeg + (nPeg === 1 ? ' pegatina' : ' pegatinas') + '. Gira la vista previa para verlo. Al reemplazar se borra todo lo que hay ahora en tu cubo.';
        const fila = document.createElement('div'); fila.style.cssText = 'display:none;justify-content:center;flex-wrap:wrap;gap:8px;margin:6px 0 2px;'; // letras de las caras con acceso (modo «Seleccionar caras»)
        cuerpo.appendChild(tt); cuerpo.appendChild(prev); cuerpo.appendChild(fila); cuerpo.appendChild(mm); caja.appendChild(cuerpo);
        const botones = []; let aplicando = false;
        const boton = (texto, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'tgc-dlg-b' + (cls ? ' ' + cls : ''); b.textContent = texto; b.addEventListener('click', () => { if (est.cerrando || aplicando) return; fn(); }); caja.appendChild(b); botones.push(b); return b; };
        const btnRep = boton('Reemplazar cubo actual', 'tgc-dlg-peligro', async () => {
          aplicando = true; botones.forEach((b) => { b.disabled = true; });
          try { await aplicarImportacion(d); cerrarDialogo(); }
          catch (e) { console.warn('[tg] no se pudo importar el cubo:', e); aplicando = false; botones.forEach((b) => { b.disabled = false; }); avisoCubo('No se pudo importar el cubo'); }
        });
        // ---- «Seleccionar caras»: se tocan (en la vista previa o en las letras) las caras a importar, en el orden deseado; luego se elige en el cubo real qué cara reemplaza cada una ----
        const sel = [], mmOrig = mm.textContent, ttOrig = tt.textContent; let modoSel = false, tapIni = null;
        const chips = {};
        ['A', 'B', '1', '2', '3', '4'].filter((et) => d.caras[et]).forEach((et) => {
          const b = document.createElement('button'); b.type = 'button'; b.textContent = et;
          b.style.cssText = 'min-width:44px;height:34px;padding:0 12px;border-radius:17px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:inherit;font:700 15px system-ui,-apple-system,sans-serif;cursor:pointer;';
          b.addEventListener('click', () => { if (modoSel) alternarSel(et); });
          chips[et] = b; fila.appendChild(b);
        });
        const btnSel = boton('Seleccionar caras', '', () => entrarSel());
        const btnCont = boton('Continuar', 'tgc-dlg-cancel', () => { if (!sel.length) return; const fuentes = sel.slice(); cerrarDialogo(); iniciarAsignacion(d, fuentes); });
        const btnVolver = boton('Volver', '', () => salirSel());
        btnCont.style.display = 'none'; btnVolver.style.display = 'none';
        function pintarSel() {
          Object.keys(chips).forEach((et) => { const n = sel.indexOf(et) + 1; chips[et].textContent = n ? et + ' · ' + n : et; chips[et].style.background = n ? 'rgba(77,163,255,.55)' : 'rgba(255,255,255,.1)'; });
          Object.keys(carasPrev).forEach((et) => {
            const f = carasPrev[et], n = sel.indexOf(et) + 1; let b = f.querySelector('.tgc-ord');
            f.style.boxShadow = n ? 'inset 0 0 0 3px #4da3ff' : '';
            if (!n) { if (b) b.remove(); return; }
            if (!b) { b = document.createElement('div'); b.className = 'tgc-ord'; b.style.cssText = 'position:absolute;top:5px;right:5px;min-width:22px;height:22px;border-radius:11px;background:#4da3ff;color:#fff;font:700 13px/22px system-ui,sans-serif;text-align:center;'; f.appendChild(b); }
            b.textContent = String(n);
          });
          btnCont.textContent = sel.length ? 'Continuar (' + sel.length + ')' : 'Continuar'; btnCont.disabled = !sel.length;
          if (modoSel) mm.textContent = sel.length ? 'Orden: ' + sel.join(' → ') + '. Después tocarás en tu cubo la cara que reemplaza a cada una, en ese orden.' : 'Toca las caras del cubo (o sus letras) en el orden en que quieras importarlas. Solo esas caras reemplazarán las de tu cubo.';
        }
        function alternarSel(et) { if (!modoSel || !d.caras[et]) return; const i = sel.indexOf(et); if (i >= 0) sel.splice(i, 1); else sel.push(et); pintarSel(); }
        function entrarSel() { modoSel = true; tt.textContent = 'Elige las caras a importar'; fila.style.display = 'flex'; btnRep.style.display = 'none'; btnSel.style.display = 'none'; btnCont.style.display = ''; btnVolver.style.display = ''; pintarSel(); }
        function salirSel() { modoSel = false; sel.length = 0; pintarSel(); tt.textContent = ttOrig; mm.textContent = mmOrig; fila.style.display = 'none'; btnRep.style.display = ''; btnSel.style.display = ''; btnCont.style.display = 'none'; btnVolver.style.display = 'none'; }
        prev.addEventListener('pointerdown', (e) => { tapIni = { x: e.clientX, y: e.clientY }; });
        prev.addEventListener('pointerup', (e) => { // un toque (sin arrastrar) sobre una cara de la vista previa la marca o desmarca
          const t0 = tapIni; tapIni = null;
          if (!modoSel || !t0 || Math.hypot(e.clientX - t0.x, e.clientY - t0.y) > 6) return;
          const el = document.elementFromPoint(e.clientX, e.clientY), f = el && el.closest ? el.closest('.tgc-prev-f') : null;
          if (f && f.dataset.et) alternarSel(f.dataset.et);
        });
        const cancelar = boton('Cancelar', 'tgc-dlg-cancel', cerrarDialogo);
        fondoD.appendChild(caja); root.appendChild(fondoD); dlg = fondoD;
        requestAnimationFrame(() => requestAnimationFrame(() => { if (dlg === fondoD) fondoD.classList.add('tgc-dlg-on'); }));
        try { cancelar.focus({ preventScroll: true }); } catch (e) { /* sin foco */ }
      }
      const menuAbierto = () => menu.classList.contains('tgc-abierto') || menuCubo.classList.contains('tgc-abierto') || lista.classList.contains('tgc-abierto');
      const cerrarMenu = () => { menu.classList.remove('tgc-abierto'); menuCubo.classList.remove('tgc-abierto'); lista.classList.remove('tgc-abierto'); };
      function alternarLista() {
        if (est.cerrando) return;
        if (lista.classList.contains('tgc-abierto')) { cerrarMenu(); return; }
        cerrarTarjeta(); cerrarMenu();
        lista.textContent = '';
        const todas = leerCaras();
        ['A', 'B', '1', '2', '3', '4'].filter((et) => todas[et]).forEach((et) => {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'tgc-mi'; b.setAttribute('role', 'menuitem');
          const l = document.createElement('span'); l.className = 'tgc-letra'; l.textContent = et;
          const t = document.createElement('span'); t.className = 'tgc-txt'; t.textContent = todas[et].t || 'Chat guardado';
          b.appendChild(l); b.appendChild(t); b.addEventListener('click', () => irACara(et)); lista.appendChild(b);
        });
        if (!lista.firstChild) { const v = document.createElement('div'); v.className = 'tgc-vacio'; v.textContent = 'Aún no hay conversaciones guardadas'; lista.appendChild(v); }
        lista.classList.add('tgc-abierto'); globo.remove();
      }
      guard.addEventListener('click', alternarLista); globo.addEventListener('click', alternarLista);
      mas.addEventListener('click', () => { if (est.cerrando) return; if (menu.classList.contains('tgc-abierto') || menuCubo.classList.contains('tgc-abierto')) cerrarMenu(); else { cerrarTarjeta(); cerrarMenu(); menu.classList.add('tgc-abierto'); } });
      miCasa.addEventListener('click', () => { if (est.cerrando) return; cerrar(); irAlMenuPrincipal(); });
      miCubo.addEventListener('click', () => { // en la pantalla de música vuelve al cubo; en el cubo abre «Exportar / Importar Cubo»
        if (est.cerrando) return;
        if (modoMus) { cerrarMenu(); irCubo(); return; }
        menu.classList.remove('tgc-abierto'); menuCubo.classList.add('tgc-abierto');
      });
      miMusica.addEventListener('click', () => { if (est.cerrando) return; cerrarMenu(); irMusica(); });
      miExp.addEventListener('click', () => { if (est.cerrando) return; cerrarMenu(); exportarCubo(); });
      miImp.addEventListener('click', () => { if (est.cerrando) return; cerrarMenu(); importarCubo(); });
      miPers.addEventListener('click', () => { if (est.cerrando) return; cerrarMenu(); try { abrirPanelPersonalizar(); } catch (e) { console.warn('[tg] no se pudo abrir Personalizar:', e); } });

      function cerrar() {
        if (est.cerrando) return;
        est.cerrando = true; docPend = null; asig = null;
        try { if (mus) mus.destruir(); } catch (e) { /* sin música */ }
        if (anim) { cancelAnimationFrame(anim); anim = null; }
        limpiarTilt();
        document.removeEventListener('keydown', alTeclear, true);
        document.removeEventListener('tg-bloqueo-cambio', alBloquear); window.removeEventListener('resize', ajustarAlto);
        document.removeEventListener('tg-cubo-estilo', alEstilo); document.removeEventListener('tg-fondos-cambiados', alFondo);
        if (rafE) cancelAnimationFrame(rafE); if (rafF) cancelAnimationFrame(rafF); clearTimeout(tSyncFondo); clearTimeout(largoT);
        if (vid) { // el video de la página continúa donde lo dejó el del cubo (sin volver al principio)
          try { if (vid.cv && isFinite(vid.cv.currentTime)) vid.principal.currentTime = vid.cv.currentTime; } catch (e) { /* sin ajustar */ }
          vid.principal._tgQuiere = vid.quiere;
          try { sincronizarVideos(); } catch (e) { /* sin videos */ }
        }
        root.classList.remove('tgc-on'); root.classList.add('tgc-off');
        setTimeout(() => { ponerMedio(fondo, '', 'imagen'); root.remove(); if (abierto === est) abierto = null; }, reduce ? 280 : 920); // el fondo se va cuando el cubo ya bajó (0,6 s + 0,28 s de fade)
      }
      est.cerrar = cerrar;

      // ---- en vivo: lo que cambies en Personalizar (color/tono de burbuja, nivel de blur, fondo) se ve al momento en el cubo ----
      let rafE = null, rafF = null, tSyncFondo = null;
      function sincronizarEstilo() {
        if (est.cerrando) return;
        root.classList.toggle('tgc-baja', nivelBlur === 'baja'); root.classList.toggle('tgc-media', nivelBlur === 'media'); root.classList.toggle('tgc-alta', nivelBlur === 'alta');
        pintarColoresCubo(root);
        sombVal.fill(-1); sombrear(); // las sombras de las caras dependen del nivel
      }
      function sincronizarFondo() {
        if (est.cerrando) return;
        ponerMedio(fondo, fondoGeminiActual, fondoGeminiTipo); // si no cambió, no hace nada (el video no se reinicia)
        const nuevo = fondoGeminiTipo === 'video' && fondoGeminiActual ? document.querySelector('#tg-fondo-video video.tg-medio-video') : null;
        if (nuevo) {
          if (!vid || vid.principal !== nuevo) { vid = { principal: nuevo, cv: fondo.querySelector('video.tg-medio-video'), quiere: nuevo._tgQuiere }; nuevo._tgQuiere = false; try { nuevo.pause(); } catch (e) { /* sin pausa */ } } // el video nuevo de la página también espera mientras el cubo está abierto
        } else vid = null;
      }
      const alEstilo = () => { if (rafE || est.cerrando) return; rafE = requestAnimationFrame(() => { rafE = null; sincronizarEstilo(); }); };
      const alFondo = () => { // el video nuevo de la página puede tardar un poco en existir: se revisa otra vez enseguida
        if (est.cerrando) return;
        if (!rafF) rafF = requestAnimationFrame(() => { rafF = null; sincronizarFondo(); });
        clearTimeout(tSyncFondo); tSyncFondo = setTimeout(sincronizarFondo, 450);
      };
      document.addEventListener('tg-cubo-estilo', alEstilo); document.addEventListener('tg-fondos-cambiados', alFondo);

      let tPulso = null, largoT = null, largoHecho = false;
      const pulsarCubo = () => { // agranda suave y vuelve; parte del tamaño que tenga (si lo mantenías, de ahí)
        if (reduce) return;
        clearTimeout(tPulso); press.classList.remove('tgc-vuelve'); press.classList.add('tgc-pulso');
        tPulso = setTimeout(() => { press.classList.remove('tgc-pulso'); press.classList.add('tgc-vuelve'); tPulso = setTimeout(() => press.classList.remove('tgc-vuelve'), 520); }, 320);
      };
      const brillarTitulo = () => { if (reduce) return; titulo.classList.remove('tgc-brillo'); void titulo.offsetWidth; titulo.classList.add('tgc-brillo'); };
      titulo.addEventListener('animationend', (e) => { if (e.target === titulo) titulo.classList.remove('tgc-brillo'); });

      stage.addEventListener('pointerdown', (e) => {
        if (est.cerrando) return;
        if (moverEt) { cerroTarjeta = menuAbierto(); cerrarMenu(); } // eligiendo cara para mover: la tarjeta de atrás no se toca
        else { cerroTarjeta = tarjetaAbierta() || menuAbierto(); cerrarTarjeta(); cerrarMenu(); } // un toque con la tarjeta o el menú abiertos solo los cierra
        // la animación en curso (entrada o acomodo) NO se corta al tocar: solo cuando empieza un arrastre de verdad (un toque no mueve nada)
        dragging = true; moviendo = false; movedDist = 0; vx = vy = 0; eje = null; acX = 0; acY = 0;
        sobreCubo = e.target === hit; // solo cuenta el botón invisible del centro
        last = { x: e.clientX, y: e.clientY, t: performance.now() };
        largoHecho = false; clearTimeout(largoT); largoT = null;
        if (sobreCubo && !cerroTarjeta && !moverEt) largoT = setTimeout(() => { // mantener 300 ms sin mover: abre el editor de la cara enfocada (si tiene chat guardado)
          largoT = null;
          if (!dragging || moviendo || est.cerrando) return;
          const ef = caraEnfoque();
          if (!ef || !leerCaras()[ef]) return;
          largoHecho = true; abrirTarjeta(); pulsarCubo(); // el editor aparece con el pulso de agrandado (aunque el dedo siga encima)
        }, 300);
        stage.classList.add('tgc-drag', 'tgc-pressed');
        try { stage.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
      });
      stage.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const now = performance.now(), dt = Math.max(1, now - last.t);
        let dx = e.clientX - last.x, dy = e.clientY - last.y;
        movedDist += Math.hypot(dx, dy);
        vx = vx * 0.5 + (dx / dt) * 0.5; vy = vy * 0.5 + (dy / dt) * 0.5;
        last = { x: e.clientX, y: e.clientY, t: now };
        if (!moviendo) {
          acX += dx; acY += dy;
          if (Math.abs(acX) + Math.abs(acY) < 3) return; // aún es un toque: no gira ni se corta la animación
          moviendo = true; clearTimeout(largoT); largoT = null; dx = acX; dy = acY;            // empieza el arrastre: lo acumulado se aplica de una vez, sin salto
          if (anim) { cancelAnimationFrame(anim); anim = null; }
          limpiarTilt();
        }
        if (BLOQUEO_EJE) {
          if (!eje) {
            acX += dx; acY += dy;
            if (Math.abs(acX) + Math.abs(acY) < ZONA_MUERTA) return; // aún es un toque: no gira
            eje = Math.abs(acX) >= Math.abs(acY) ? 'x' : 'y';
            dx = acX; dy = acY; // el movimiento acumulado se aplica de una vez, sin salto
          }
          if (eje === 'x') { dy *= EJE_OTRO; vy *= EJE_OTRO; } else { dx *= EJE_OTRO; vx *= EJE_OTRO; } // el eje contrario se mueve, pero solo un poquito
        }
        const gan = 1 + AJ.acel * Math.min(1, Math.hypot(vx, vy) / 1.2); // arrastre lento = preciso; rápido = un poco más de giro
        pendX += dx * gan; pendY += dy * gan;
        if (!rafArr) rafArr = requestAnimationFrame(pasoArrastre);
      });
      function soltar(cancelado) {
        if (!dragging) return;
        dragging = false;
        clearTimeout(largoT); largoT = null;
        const fueLargo = largoHecho; largoHecho = false;
        stage.classList.remove('tgc-drag', 'tgc-pressed');
        if (!moviendo) {
          if (asig) { if (!cancelado && sobreCubo && !fueLargo) confirmarAsignacion(); return; } // importación por caras: tocar el cubo asigna la cara de frente
          if (moverEt) { if (!cancelado && sobreCubo && !fueLargo) confirmarMover(); return; } // eligiendo cara: tocar el cubo confirma el intercambio con la cara de frente
          if (fueLargo) return; // el editor ya se abrió al mantener: soltar no hace nada más // fue un toque: no se mueve nada. Solo cuenta si hay una cara enfocada (si aún gira, la cara hacia la que va); en diagonal no hace nada
          if (!cancelado && sobreCubo && !cerroTarjeta) {
            const cara = caraEnfoque();
            if (cara) {
              pulsarCubo(); // el cubo se agranda y vuelve a su tamaño
              if (docPend) { if (guardarDocEnCara(cara)) { actualizarTitulo(true); brillarTitulo(); } return; } // documento pendiente: se guarda en esta cara y TE QUEDAS en el cubo
              const g = leerCaras()[cara];
              if (g && g.u) setTimeout(() => { if (est.cerrando) return; cerrar(); setTimeout(() => usarCara(cara), reduce ? 0 : 600); }, reduce ? 0 : 320); // con chat guardado: tras el pulso baja el cubo y el chat empieza a cargar
              else if (usarCara(cara)) { actualizarTitulo(true); brillarTitulo(); } // cara vacía: guarda el chat y TE QUEDAS en el cubo
            }
          }
          return;
        }
        if (performance.now() - last.t > 120 || (BLOQUEO_EJE && !eje)) vx = vy = 0;
        vaciarArrastre();
        const guardado = q, tope = (v) => Math.max(-AJ.inerciaMax, Math.min(AJ.inerciaMax, v * AJ.inercia));
        aplicarArrastre(tope(vx), tope(vy));
        const recto = masCercano(q);
        q = guardado;
        acomodar(recto, AJ.acomodo, 250);
      }
      stage.addEventListener('pointerup', () => soltar(false));
      stage.addEventListener('pointercancel', () => soltar(true));
      volver.addEventListener('click', cerrar);

      function alTeclear(e) {
        if (est.cerrando) return;
        if (document.getElementById('tg-personalizar-backdrop')) return; // con Personalizar abierto, el teclado es del panel (Esc, flechas de los controles…)
        if (dlg) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrarDialogo(); } else if (/^Arrow/.test(e.key)) { e.preventDefault(); e.stopPropagation(); } return; } // con el diálogo abierto, Esc lo cancela y el cubo no se mueve
        if (asig && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrarAsig(); return; }
        if (hoja && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancelarMover(); return; } // con la hoja de mover abierta, Esc la cancela (las flechas siguen girando el cubo)
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (tarjetaAbierta() || menuAbierto()) { cerrarTarjeta(); cerrarMenu(); } else cerrar(); return; }
        if (modoMus) { if (/^Arrow/.test(e.key)) { e.preventDefault(); e.stopPropagation(); if (e.key === 'ArrowUp') irCubo(); } return; } // en la pantalla de música las flechas no giran el cubo (↑ vuelve a él)
        const mapa = { ArrowLeft: [0, 1, 0, -H], ArrowRight: [0, 1, 0, H], ArrowUp: [1, 0, 0, -H], ArrowDown: [1, 0, 0, H] }, m = mapa[e.key];
        if (!m || e.ctrlKey || e.altKey || e.metaKey) return;
        e.preventDefault(); e.stopPropagation();
        acomodar(masCercano(norm(mul(ejeAngulo(m[0], m[1], m[2], m[3]), masCercano(q)))), 450, 250);
      }
      function alBloquear() { if (pantallaBloqueada) cerrar(); }
      document.addEventListener('keydown', alTeclear, true);
      document.addEventListener('tg-bloqueo-cambio', alBloquear);
      abierto = est;
      function irMusica() { // el cubo y la barra bajan achicándose (siguen cargados) y salen los datos de la canción de uno en uno
        if (est.cerrando || modoMus) return;
        cerrarTarjeta(); cerrarMenu(); modoMus = true; mus.rep();
        root.classList.remove('tgc-ret'); root.classList.add('tgc-mus');
      }
      function irCubo() { // el cubo sale desde el centro y la barra desde abajo (la primera vez, si se abrió directo en música, es cuando se prepara)
        if (est.cerrando || !modoMus) return;
        modoMus = false; cerrarMenu();
        if (est.iniciarCubo) { const f = est.iniciarCubo; est.iniciarCubo = null; f(true); } // sin girar: sube desde abajo como siempre
        root.classList.add('tgc-ret'); root.classList.remove('tgc-mus', 'tgc-mus-ini');
        // tgc-ret se queda hasta volver a Música: si se quitara, la animación de subir del cubo y de la barra se repetiría
      }
      est.irMusica = irMusica; est.irCubo = irCubo;

      function iniciarCubo(sinGiro) {
      if (op.musica && !docPend) { try { detectarDocAbierto(null, false); } catch (e) { /* sin documento abierto */ } }
      // entrada: gira 360 grados conservando la inclinación isométrica final
      const finalQ = q;
      objetivo = finalQ;
      actualizarTitulo(true);
      precargarPegatinas(); activarPegatinas(); // las pegatinas ya están en la caché: se ponen desde el principio, sin esperar a que termine de girar
      const qEntrada = (e) => norm(mul(finalQ, ejeAngulo(0, 0, -1, -Math.PI * 2 * (1 - e))));
      if (reduce || sinGiro) { render(); activarPegatinas(); }
      else {
        q = qEntrada(0); render();
        const t0 = performance.now();
        anim = requestAnimationFrame(function paso(now) {
          if (est.cerrando) { anim = null; return; }
          const t = Math.max(0, Math.min(1, (now - t0) / 1400)), e = 1 - Math.pow(1 - t, 3);
          q = qEntrada(e); render();
          if (t < 1) anim = requestAnimationFrame(paso); else { anim = null; activarPegatinas(); } // al terminar de girar: aparecen las pegatinas
        });
        setTimeout(() => { if (!est.cerrando) activarPegatinas(); }, 1550); // por si el giro se corta al arrastrar el cubo
      }
      }
      if (op.musica) est.iniciarCubo = iniciarCubo; else iniciarCubo();
    }

    // ---------- atajo: Alt + Q ----------
    window.addEventListener('keydown', (e) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.code === 'KeyQ' || (e.key || '').toLowerCase() === 'q') {
        e.preventDefault(); e.stopImmediatePropagation();
        if (e.repeat) return;
        if (abierto) abierto.cerrar(); else abrir();
      }
    }, true);

    // ---------- mantener pulsado el botón del menú principal (200 ms): sirve también en móvil ----------
    const SEL_MENU = 'button[aria-label="Menú principal"], button[aria-label="Main menu"], button[aria-label^="Abrir el menú para ver las acciones de la conversación"], button[aria-label^="Open menu for conversation actions"]'; // menú principal y los tres puntos de la conversación
    let pulsT = null, pulsX = 0, pulsY = 0, suprimirClic = 0;
    const cancelarPuls = () => { if (pulsT) { clearTimeout(pulsT); pulsT = null; } };
    const esMenu = (e) => !!(e.target && e.target.closest && e.target.closest(SEL_MENU));
    document.addEventListener('pointerdown', (e) => {
      if (e.button || abierto || pantallaBloqueada || !esMenu(e)) return;
      cancelarPuls();
      pulsX = e.clientX; pulsY = e.clientY;
      pulsT = setTimeout(() => { pulsT = null; suprimirClic = performance.now() + 1000; abrir(); }, 200);
    }, true);
    document.addEventListener('pointermove', (e) => { if (pulsT && Math.hypot(e.clientX - pulsX, e.clientY - pulsY) > 10) cancelarPuls(); }, true);
    document.addEventListener('pointerup', cancelarPuls, true);
    document.addEventListener('pointercancel', cancelarPuls, true);
    document.addEventListener('click', (e) => { // el clic que sigue a la pulsación larga no debe abrir/cerrar el menú
      if (performance.now() < suprimirClic && esMenu(e)) { e.preventDefault(); e.stopImmediatePropagation(); suprimirClic = 0; }
    }, true);
    document.addEventListener('contextmenu', (e) => { if ((pulsT || performance.now() < suprimirClic) && esMenu(e)) e.preventDefault(); }, true);
    // desde Dart (al sacudir el teléfono): espera de 1 s entre sacudidas y vibración corta cuando el cubo realmente se abre
    let ultimaSacudidaCubo = -1e9;
    window.tgAbrirCubo = function () {
      const ahora = performance.now();
      if (ahora - ultimaSacudidaCubo < 1000) return;      // cooldown de 1 s
      if (abierto || pantallaBloqueada) return;           // ya abierto o con la pantalla de bloqueo: ni abre ni vibra
      ultimaSacudidaCubo = ahora;
      try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) { /* sin vibración */ }
      abrir();
    };
    window.tgAbrirMusica = function () { // lo usa el mini reproductor del menú lateral: abre la pantalla de música (con el cubo ya abierto, solo cambia de pantalla)
      if (abierto) { if (abierto.irMusica) abierto.irMusica(); return; }
      if (pantallaBloqueada) return;
      abrir({ musica: true });
    };
    window.tgCuboBorrarCara = function (et) { // libera una cara (por ejemplo 'A' o '3'); sin argumento libera todas
      const c = Object.assign({}, leerCaras());
      if (et === undefined || et === null) Object.keys(c).forEach((k) => { delete c[k]; });
      else delete c[String(et).toUpperCase()];
      guardarCaras(c);
    };
  })();
