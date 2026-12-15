// Parte de Gemini Vibes — módulo agrupado por funcionalidad a partir del content.js original.
// El guard `if (location.hostname !== 'gemini.google.com') return;` del original se omite aquí
// (no es válido `return` a nivel top de script); el manifest.json ya restringe la inyección a
// https://gemini.google.com/* con "matches", así que el efecto es idéntico.
// Todos los módulos de esta extensión se ejecutan en el MISMO mundo aislado y en el orden exacto
// del manifest, así que las `const`/`let`/`function` de nivel superior de un módulo anterior son
// visibles aquí, y las de este módulo lo serán para los que carguen después.

// ============================================================================================
// PANEL DE PERSONALIZACIÓN — menú de ajustes propio, ítems de fondo, actualizaciones
// ============================================================================================

function crearItemPersonalizar(menu) {
    const items = [...menu.querySelectorAll('.mat-mdc-menu-item')];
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
      ponerTexto(item, ETIQUETA_PERSONALIZAR);
    } else {
      item = document.createElement('button');
      item.className = 'mat-mdc-menu-item mat-focus-indicator lm-menu-item-theme';
      item.setAttribute('role', 'menuitem');
      item.appendChild(h('mat-icon', {
        role: 'img', class: 'mat-icon notranslate lm-icon-m lumi-symbols mat-ligature-font mat-icon-no-color', 'aria-hidden': 'true',
        'data-mat-icon-type': 'font', fonticon: ICONO_PERSONALIZAR, 'data-mat-icon-name': ICONO_PERSONALIZAR
      }));
      item.appendChild(h('span', { class: 'mat-mdc-menu-item-text' }, ETIQUETA_PERSONALIZAR));
    }
    item.id = ID_ITEM_PERSONALIZAR;
    ponerIcono(item, 'personalizar');
    item.setAttribute('type', 'button');
    item.removeAttribute('disabled');
    item.setAttribute('aria-disabled', 'false');
    item.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      abrirPanelPersonalizar();
      cerrarMenuAjustes();
    });
    return item;
  }

  // ===== DEBUG: BORRAR TODOS LOS DATOS =====
  // Solo existe el botón si la app corre en modo debug (Dart pone window.TG_DEBUG = true). Borra localStorage "tg-*", IndexedDB de fondos y todas las
  // preferencias, y pide a Dart (handler 'tgBorrarDatos') limpiar su almacén y reiniciar la app. Si Dart no tiene el handler, solo recarga la página.
  const TG_CLAVES_PREFS = ['geminiAudioBienvenida', 'geminiAudioBienvenidaEdicion', 'geminiAudioBienvenidaNombre', 'geminiAudioBienvenidaOriginal', 'geminiAudioBienvenidaOriginalNombre',
    'geminiBienvenidaActiva', 'geminiBloqueoActivo', 'geminiBlurNivel', 'geminiBurbuja', 'geminiFondo', 'geminiFondoBloqueo', 'geminiFondoBloqueoTipo', 'geminiFondoTipo',
    'geminiLenis', 'geminiPerfil', 'geminiPinBloqueo', 'geminiSinBlur', 'geminiSinFade', 'geminiTema', 'geminiVibesActivo', 'geminiFixVisto', 'geminiOnboardingVisto', 'geminiCuboSens'];
  function tgModoDebug() { try { return ES_APP_FLUTTER && (window.TG_DEBUG === true || window.TG_DEBUG === 'true'); } catch (e) { return false; } }
  function borrarTodosLosDatos() {
    try { Object.keys(localStorage).filter((k) => k.indexOf('tg-') === 0).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* sin localStorage */ }
    try { ['tg-fondos-extension', typeof BD_NOMBRE === 'string' ? BD_NOMBRE : null].filter(Boolean).forEach((n) => indexedDB.deleteDatabase(n)); } catch (e) { /* sin indexedDB */ }
    try { prefsBorrar(TG_CLAVES_PREFS); } catch (e) { /* sin almacén */ }
    const recargar = () => setTimeout(() => { try { location.reload(); } catch (e) { /* nada */ } }, 400);
    try {
      const fl = window.flutter_inappwebview;
      if (fl && typeof fl.callHandler === 'function') { const r = fl.callHandler('tgBorrarDatos'); if (r && r.catch) r.catch(recargar); return; } // Dart limpia y reinicia
    } catch (e) { /* sin puente */ }
    recargar();
  }

  function abrirPanelPersonalizar() {
    actualizarFondoMenuLateral();
    const previo = document.getElementById('tg-personalizar-backdrop');
    if (previo) { if (previo._limpiar) previo._limpiar(); previo.remove(); }

    const SVG_CERRAR = () => hs('svg', { viewBox: '0 0 24 24' }, hs('path', { d: 'M6 6l12 12M18 6L6 18' }));
    const SVG_IMAGEN = () => hs('svg', { class: 'tg-p-ico', viewBox: '0 0 24 24' },
      hs('rect', { x: 3, y: 4, width: 18, height: 16, rx: 3 }), hs('circle', { cx: 9, cy: 10, r: 1.8 }), hs('path', { d: 'M21 16l-5-5-8 9' }));
    const SVG_RESET = () => hs('svg', { class: 'tg-p-ico', viewBox: '0 0 24 24' },
      hs('path', { d: 'M4 12a8 8 0 1 0 3-6.2' }), hs('path', { d: 'M4 4v5h5' }));

    const COLORES = [
      { n: 'Azul', h: 221, s: 100 }, { n: 'Violeta', h: 265, s: 85 }, { n: 'Rosa', h: 330, s: 85 },
      { n: 'Rojo', h: 3, s: 85 }, { n: 'Naranja', h: 24, s: 95 }, { n: 'Ámbar', h: 44, s: 95 },
      { n: 'Verde', h: 145, s: 65 }, { n: 'Turquesa', h: 174, s: 80 }, { n: 'Cian', h: 195, s: 90 },
      { n: 'Gris', h: 215, s: 0 }
    ];

    const swMusica = (titulo, sub, ref) => h('div', { class: 'tg-p-toggle', style: 'margin-top:12px' },
      h('span', { class: 'tg-p-toggle-txt' }, h('span', { class: 'tg-p-toggle-tit' }, titulo), h('span', { class: 'tg-p-toggle-sub' }, sub)),
      h('button', { class: 'tg-p-switch', type: 'button', role: 'switch', 'aria-checked': 'false', 'aria-label': titulo, 'data-r': ref },
        h('span', { class: 'tg-p-sw-track' }),
        h('span', { class: 'tg-p-sw-handle' }, hs('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, hs('path', { d: 'M19.69 5.23 8.96 15.96l-4.23-4.23L2.96 13.5l6 6L21.46 7z' })))));
    const backdrop = h('div', { id: 'tg-personalizar-backdrop' },
      h('div', { id: 'tg-personalizar-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Personalizar' },
        h('div', { class: 'tg-p-top' },
          h('h2', { class: 'tg-p-header' }, 'Personalizar'),
          h('button', { class: 'tg-p-cerrar', type: 'button', 'aria-label': 'Cerrar' }, SVG_CERRAR())
        ),
        h('section', { class: 'tg-p-seccion tg-p-seccion-vibes' },
          h('div', { class: 'tg-p-toggle' },
            h('span', { class: 'tg-p-toggle-txt' },
              h('span', { class: 'tg-p-toggle-tit' }, 'Gemini Vibes'),
              h('span', { class: 'tg-p-toggle-sub' }, 'Apágalo para volver a la estética normal de Gemini')
            ),
            h('button', { class: 'tg-p-switch', type: 'button', role: 'switch', 'aria-checked': 'true', 'aria-label': 'Activar o desactivar Gemini Vibes', 'data-r': 'sw-vibes' },
              h('span', { class: 'tg-p-sw-track' }),
              h('span', { class: 'tg-p-sw-handle' },
                hs('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
                  hs('path', { d: 'M19.69 5.23 8.96 15.96l-4.23-4.23L2.96 13.5l6 6L21.46 7z' }))
              )
            )
          ),
          h('div', { class: 'tg-p-toggle', style: 'margin-top:12px' },
            h('span', { class: 'tg-p-toggle-txt' },
              h('span', { class: 'tg-p-toggle-tit' }, 'Mostrar bienvenida'),
              h('span', { class: 'tg-p-toggle-sub' }, 'Al entrar a la página (sin depender del bloqueo)')
            ),
            h('button', { class: 'tg-p-switch', type: 'button', role: 'switch', 'aria-checked': 'true', 'aria-label': 'Mostrar la pantalla de bienvenida al entrar a la página', 'data-r': 'sw-bienvenida' },
              h('span', { class: 'tg-p-sw-track' }),
              h('span', { class: 'tg-p-sw-handle' },
                hs('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
                  hs('path', { d: 'M19.69 5.23 8.96 15.96l-4.23-4.23L2.96 13.5l6 6L21.46 7z' }))
              )
            )
          ),
        ),
        h('section', { class: 'tg-p-seccion tg-p-seccion-vibes' },
          h('h3', { class: 'tg-p-titulo' }, 'Música'),
          h('p', { class: 'tg-p-sub' }, 'Todo lo de la música en un solo lugar: canciones reconocidas, reproductor y bienvenida.'),
          swMusica('Reproducir la música que mencione Gemini', 'Si la respuesta nombra una canción que subiste, suena con fade 1 s después de que termine', 'sw-musica-gemini'),
          swMusica('Pasar a la siguiente canción en las notas (.txt)', 'Si una nota (.txt) nombra varias canciones, al terminar una suena la siguiente en el orden en que aparecen en el texto', 'sw-musica-sig-txt'),
          h('p', { class: 'tg-p-sub', style: 'margin-top:12px' }, 'Reproductor flotante sobre la nota: desliza a la izquierda para la canción siguiente y a la derecha para la anterior (en el orden del texto). Hacia abajo lo oculta.'),
          h('button', { class: 'tg-p-btn', type: 'button', 'data-r': 'gestionar-canciones', style: 'margin-top:12px' }, 'Gestionar canciones reconocidas'),
          crearFilaMusica()
        ),
        h('section', { class: 'tg-p-seccion' },
          h('h3', { class: 'tg-p-titulo' }, 'Burbuja de tus mensajes'),
          h('p', { class: 'tg-p-sub' }, 'Elige el color, qué tan oscuro o claro es y cuánto se transparenta.'),
          h('div', { class: 'tg-p-grid' },
            h('div', { class: 'tg-p-controles' },
              h('div', { class: 'tg-p-fila' },
                h('div', { class: 'tg-p-fila-cab' }, h('span', null, 'Colores')),
                h('div', { class: 'tg-p-colores', 'data-r': 'colores' })
              ),
              h('div', { class: 'tg-p-fila' },
                h('div', { class: 'tg-p-fila-cab' },
                  h('span', null, 'Tono (oscuro, color, blanco)'),
                  h('span', { class: 'tg-p-valor', 'data-r': 'tono-valor' })
                ),
                h('input', { class: 'tg-p-rango', type: 'range', min: 0, max: 100, step: 1, 'data-r': 'tono', 'aria-label': 'Tono' }),
                h('div', { class: 'tg-p-rampa-eti' },
                  h('button', { type: 'button', 'data-tono': '0' }, 'Oscuro'),
                  h('button', { type: 'button', 'data-tono': '50' }, 'Color'),
                  h('button', { type: 'button', 'data-tono': '100' }, 'Blanco')
                )
              ),
              h('div', { class: 'tg-p-fila' },
                h('div', { class: 'tg-p-fila-cab' },
                  h('span', null, 'Transparencia'),
                  h('span', { class: 'tg-p-valor', 'data-r': 'alfa-valor' })
                ),
                h('input', { class: 'tg-p-rango', type: 'range', min: 20, max: 100, step: 1, 'data-r': 'alfa', 'aria-label': 'Opacidad de la burbuja' })
              )
            ),
            h('div', null,
              h('div', { class: 'tg-p-vista', 'data-r': 'vista' },
                h('span', { class: 'tg-p-vista-eti' }, 'Vista previa'),
                h('div', { class: 'tg-p-msg-ia' }, '¿Cómo se ve tu burbuja?'),
                h('div', { class: 'tg-p-msg-usuario' }, 'Así se verán tus mensajes')
              ),
              h('div', { class: 'tg-p-acciones' },
                h('button', { class: 'tg-p-btn', type: 'button', 'data-r': 'reset-burbuja' }, SVG_RESET(), 'Restablecer')
              )
            )
          )
        ),
        h('section', { class: 'tg-p-seccion' },
          h('h3', { class: 'tg-p-titulo' }, 'Cubo'),
          h('p', { class: 'tg-p-sub' }, 'Qué tanto gira el cubo al arrastrarlo con el dedo o el ratón.'),
          h('div', { class: 'tg-p-fila' },
            h('div', { class: 'tg-p-fila-cab' },
              h('span', null, 'Sensibilidad'),
              h('span', { class: 'tg-p-valor', 'data-r': 'cubo-sens-valor' })
            ),
            h('input', { class: 'tg-p-rango', type: 'range', min: 0, max: 100, step: 1, 'data-r': 'cubo-sens', 'aria-label': 'Sensibilidad del cubo', style: '--ramp:linear-gradient(to right, rgba(255,255,255,0.22), rgba(255,255,255,0.75))' }),
            h('div', { class: 'tg-p-rampa-eti' }, h('span', null, 'Baja'), h('span', null, 'Alta'))
          )
        ),
        h('section', { class: 'tg-p-seccion' },
          h('h3', { class: 'tg-p-titulo' }, 'Fondos de pantalla'),
          h('p', { class: 'tg-p-sub' }, 'Toca el fondo para cambiarlo (imagen, GIF o video).'),
          h('div', { class: 'tg-p-fondos' },
            h('div', { class: 'tg-p-fondo-col' },
              h('div', { class: 'tg-p-toggle-espacio', 'aria-hidden': 'true' }),
              h('button', { class: 'tg-p-fondo', type: 'button', 'data-r': 'fondo-gemini', 'aria-label': 'Cambiar el fondo de la pantalla de Gemini' },
                h('span', { class: 'tg-m-lateral' }, h('i'), h('i'), h('i')),
                h('span', { class: 'tg-m-chat' },
                  h('span', { class: 'tg-m-usuario' }),
                  h('span', { class: 'tg-m-ia' }),
                  h('span', { class: 'tg-m-input' })
                ),
                h('span', { class: 'tg-p-cambiar' }, SVG_IMAGEN(), 'Cambiar fondo')
              ),
              h('span', { class: 'tg-p-fondo-nombre' }, 'Pantalla de Gemini'),
              h('button', { class: 'tg-p-btn', type: 'button', 'data-r': 'reset-gemini', hidden: true }, SVG_RESET(), 'Fondo por defecto')
            ),
            h('div', { class: 'tg-p-fondo-col' },
              h('div', { class: 'tg-p-toggle' },
                h('span', { class: 'tg-p-toggle-txt' },
                  h('span', { class: 'tg-p-toggle-tit' }, 'Pantalla de bloqueo'),
                  h('span', { class: 'tg-p-toggle-sub' }, 'Mostrar al entrar a la página')
                ),
                h('button', { class: 'tg-p-switch', type: 'button', role: 'switch', 'aria-checked': 'false', 'aria-label': 'Mostrar la pantalla de bloqueo al entrar a la página', 'data-r': 'sw-bloqueo' },
                  h('span', { class: 'tg-p-sw-track' }),
                  h('span', { class: 'tg-p-sw-handle' },
                    hs('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' },
                      hs('path', { d: 'M19.69 5.23 8.96 15.96l-4.23-4.23L2.96 13.5l6 6L21.46 7z' }))
                  )
                )
              ),
              h('button', { class: 'tg-p-fondo', type: 'button', 'data-r': 'fondo-bloqueo', 'aria-label': 'Cambiar el fondo de la pantalla de bloqueo' },
                h('span', { class: 'tg-m-bloqueo' },
                  h('span', { class: 'tg-m-hora', 'data-r': 'hora' }),
                  h('span', { class: 'tg-m-fecha', 'data-r': 'fecha' }),
                  h('span', { class: 'tg-m-tecla' }, 'Espacio')
                ),
                h('span', { class: 'tg-p-cambiar' }, SVG_IMAGEN(), 'Cambiar fondo')
              ),
              h('span', { class: 'tg-p-fondo-nombre' }, 'Pantalla de Bloqueo'),
              h('button', { class: 'tg-p-btn', type: 'button', 'data-r': 'reset-bloqueo', hidden: true }, SVG_RESET(), 'Restablecer fondo')
            )
          )
        )
      )
    );

    const q = (r) => backdrop.querySelector('[data-r="' + r + '"]');
    const panel = backdrop.querySelector('#tg-personalizar-panel');

    // ---- interruptor general Gemini Vibes ----
    (function () {
      const swV = q('sw-vibes');
      const pintarVibes = () => {
        swV.setAttribute('aria-checked', vibesOn ? 'true' : 'false');
        panel.classList.toggle('tg-vibes-apagado', !vibesOn);
      };
      swV.addEventListener('click', () => { cambiarVibes(!vibesOn); pintarVibes(); });
      pintarVibes();
    })();

    // ---- rendimiento: nivel de blur (Baja / Media / Alta) ----
    (function () {
      const OPC = [
        { v: 'baja', t: 'Baja', d: 'Sin ningún desenfoque: ni cristal, ni filtros en las animaciones. Fade lite (el fondo en degradé) y transparencia de tu burbuja fija en 10 %. La más ligera.' },
        { v: 'media', t: 'Media', d: 'Desenfoque en burbujas, caja de escribir, botones de arriba, barra lateral y menús. Fade lite (fondo en degradé). En el bloqueo, solo el fondo del PIN.' },
        { v: 'alta', t: 'Alta', d: 'Todos los efectos de desenfoque al máximo, tal como están diseñados.' }
      ];
      const fila = h('div', { class: 'tg-p-colores' });
      const desc = h('p', { class: 'tg-p-sub', style: 'margin-top:10px' }, '');
      const botones = OPC.map((o) => {
        const b = h('button', { class: 'tg-p-btn', type: 'button', 'data-nivel': o.v }, o.t);
        b.addEventListener('click', () => { cambiarNivelBlur(o.v); pintarNivel(); try { pintarBurbuja(); } catch (e) { /* el panel aún se está creando */ } });
        fila.appendChild(b);
        return b;
      });
      function pintarNivel() {
        botones.forEach((b) => { const on = b.getAttribute('data-nivel') === nivelBlur; b.style.background = on ? 'var(--p-hover)' : ''; b.style.outline = on ? '2px solid var(--p-texto)' : ''; });
        const o = OPC.filter((x) => x.v === nivelBlur)[0];
        desc.textContent = o ? o.d : '';
      }
      const swL = h('button', { class: 'tg-p-switch', type: 'button', role: 'switch', 'aria-checked': lenisUsuario ? 'true' : 'false', 'aria-label': 'Scroll suave (Lenis)' },
        h('span', { class: 'tg-p-sw-track' }),
        h('span', { class: 'tg-p-sw-handle' },
          hs('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, hs('path', { d: 'M19.69 5.23 8.96 15.96l-4.23-4.23L2.96 13.5l6 6L21.46 7z' }))));
      swL.addEventListener('click', () => { cambiarLenis(!lenisUsuario); swL.setAttribute('aria-checked', lenisUsuario ? 'true' : 'false'); });
      const filaLenis = h('div', { class: 'tg-p-toggle', style: 'margin-top:12px' },
        h('span', { class: 'tg-p-toggle-txt' },
          h('span', { class: 'tg-p-toggle-tit' }, 'Scroll suave (Lenis)'),
          h('span', { class: 'tg-p-toggle-sub' }, 'Apágalo para usar el scroll nativo. En pantallas táctiles ya no se usa.')),
        swL);
      const swF = h('button', { class: 'tg-p-switch', type: 'button', role: 'switch', 'aria-checked': sinFadeScroll ? 'true' : 'false', 'aria-label': 'Quitar difuminado del scroll' },
        h('span', { class: 'tg-p-sw-track' }),
        h('span', { class: 'tg-p-sw-handle' },
          hs('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, hs('path', { d: 'M19.69 5.23 8.96 15.96l-4.23-4.23L2.96 13.5l6 6L21.46 7z' }))));
      swF.addEventListener('click', () => { cambiarSinFade(!sinFadeScroll); swF.setAttribute('aria-checked', sinFadeScroll ? 'true' : 'false'); });
      const filaFade = h('div', { class: 'tg-p-toggle', style: 'margin-top:12px' },
        h('span', { class: 'tg-p-toggle-txt' },
          h('span', { class: 'tg-p-toggle-tit' }, 'Quitar difuminado del scroll'),
          h('span', { class: 'tg-p-toggle-sub' }, 'Sin degradado arriba ni abajo del chat, en todos los niveles.')),
        swF);
      panel.appendChild(h('section', { class: 'tg-p-seccion tg-p-seccion-vibes' },
        h('h3', { class: 'tg-p-titulo' }, 'Rendimiento'),
        h('p', { class: 'tg-p-sub' }, 'Elige cuánto desenfoque (blur) usa la interfaz. Si va lento, baja el nivel.'),
        fila,
        desc,
        filaFade,
        filaLenis));
      pintarNivel();
    })();

    // ---- burbuja ----
    const contColores = q('colores');
    const sliderTono = q('tono');
    const sliderAlfa = q('alfa');
    const botonesColor = COLORES.map((c) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tg-p-color'; b.title = c.n; b.setAttribute('aria-label', c.n);
      b.style.background = 'hsl(' + c.h + ', ' + c.s + '%, 50%)';
      b.addEventListener('click', () => { burbuja.h = c.h; burbuja.s = c.s; cambioBurbuja(); });
      contColores.appendChild(b);
      return b;
    });
    const libre = document.createElement('label');
    libre.className = 'tg-p-color tg-p-color-libre'; libre.title = 'Color personalizado';
    const inputColor = document.createElement('input');
    inputColor.type = 'color'; inputColor.setAttribute('aria-label', 'Color personalizado');
    libre.appendChild(inputColor);
    contColores.appendChild(libre);
    inputColor.addEventListener('input', () => {
      const hsl = hexAHsl(inputColor.value);
      burbuja.h = hsl.h; burbuja.s = Math.max(hsl.s, 0); cambioBurbuja();
    });

    function hexAHsl(hex) {
      const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
      let h = 0, s = 0;
      if (d) {
        s = d / (1 - Math.abs(2 * l - 1));
        if (max === r) h = ((g - b) / d) % 6; else if (max === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
        h = Math.round(h * 60); if (h < 0) h += 360;
      }
      return { h: h, s: Math.round(s * 100), l: Math.round(l * 100) };
    }
    function hslAHex(h, s, l) {
      s /= 100; l /= 100;
      const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
      const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
      return '#' + [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, '0')).join('');
    }

    function pintarBurbuja() {
      const solido = burbujaCSS(burbuja, false);
      backdrop.style.setProperty('--tg-pers-bg', burbujaCSS(Object.assign({}, burbuja, { alfa: alfaBurbuja(burbuja) })));
      backdrop.style.setProperty('--tg-pers-texto', burbujaTexto(burbuja));
      backdrop.style.setProperty('--tg-pers-solido', solido);
      const h = burbuja.h, s = burbuja.s;
      sliderTono.style.setProperty('--ramp', 'linear-gradient(to right, hsl(' + h + ',' + s + '%,12%), hsl(' + h + ',' + s + '%,50%), hsl(' + h + ',' + s + '%,96%))');
      sliderAlfa.style.setProperty('--ramp', 'linear-gradient(to right, ' + burbujaCSS({ h: h, s: s, tono: burbuja.tono, alfa: 15 }) + ', ' + solido + '), repeating-conic-gradient(rgba(128,128,128,0.45) 0 25%, transparent 0 50%) 0 0 / 10px 10px');
      sliderTono.value = burbuja.tono;
      const alfaFija = nivelBlur === 'baja';
      sliderAlfa.value = alfaBurbuja(burbuja);
      sliderAlfa.disabled = alfaFija;
      sliderAlfa.setAttribute('aria-disabled', alfaFija ? 'true' : 'false');
      sliderAlfa.title = alfaFija ? 'Bloqueado en 10 % con el nivel de desenfoque Baja' : '';
      q('tono-valor').textContent = burbuja.tono < 25 ? 'Oscuro' : burbuja.tono > 75 ? 'Blanco' : 'Color';
      q('alfa-valor').textContent = (100 - alfaBurbuja(burbuja)) + '% transparente' + (alfaFija ? ' (bloqueado en Baja)' : '');
      botonesColor.forEach((b, i) => b.classList.toggle('tg-sel', COLORES[i].h === burbuja.h && COLORES[i].s === burbuja.s));
      const esLibre = !COLORES.some((c) => c.h === burbuja.h && c.s === burbuja.s);
      libre.classList.toggle('tg-sel', esLibre);
      inputColor.value = hslAHex(burbuja.h, burbuja.s, 50);
      backdrop.querySelectorAll('[data-tono]').forEach((b) => b.classList.toggle('tg-sel', +b.dataset.tono === burbuja.tono));
    }
    function cambioBurbuja() { pintarBurbuja(); aplicarBurbuja(true); }

    sliderTono.addEventListener('input', () => { burbuja.tono = +sliderTono.value; cambioBurbuja(); });
    sliderAlfa.addEventListener('input', () => { burbuja.alfa = +sliderAlfa.value; cambioBurbuja(); });
    backdrop.querySelectorAll('[data-tono]').forEach((b) => b.addEventListener('click', () => { burbuja.tono = +b.dataset.tono; cambioBurbuja(); }));
    q('reset-burbuja').addEventListener('click', () => { restablecerBurbuja(); pintarBurbuja(); });

    // ---- fondos ----
    function urlBloqueoPorDefecto() {
      return urlFondoBloqueoDefecto();
    }
    function pintarFondos() {
      ponerMedio(q('vista'), fondoGeminiActual, fondoGeminiTipo);
      ponerMedio(q('fondo-gemini'), fondoGeminiActual, fondoGeminiTipo);
      if (bloqueoFondoPersonalizado) ponerMedio(q('fondo-bloqueo'), bloqueoFondoPersonalizado, bloqueoFondoTipo);
      else ponerMedio(q('fondo-bloqueo'), urlBloqueoPorDefecto(), 'imagen');
      q('reset-bloqueo').hidden = !bloqueoFondoPersonalizado;
      q('reset-gemini').hidden = fondoPorDefecto || !hayFondoDefecto(); // solo se ofrece si el fondo actual es uno propio
    }
    function pintarReloj() {
      const ahora = new Date();
      q('hora').textContent = ahora.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      q('fecha').textContent = ahora.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
    }
    q('fondo-gemini').addEventListener('click', () => fileInput.click());
    q('fondo-bloqueo').addEventListener('click', () => bloqueoFileInput.click());
    q('reset-gemini').addEventListener('click', () => { restablecerFondoGemini(); pintarFondos(); });
    const sw = q('sw-bloqueo');
    const pintarSwitch = () => sw.setAttribute('aria-checked', bloqueoActivoGuardado() ? 'true' : 'false');
    sw.addEventListener('click', () => { guardarBloqueoActivo(!bloqueoActivoGuardado()); pintarSwitch(); });
    pintarSwitch();
    const swBv = q('sw-bienvenida');
    const pintarSwitchBv = () => swBv.setAttribute('aria-checked', bienvenidaActivaGuardada() ? 'true' : 'false');
    swBv.addEventListener('click', () => { guardarBienvenidaActiva(!bienvenidaActivaGuardada()); pintarSwitchBv(); });
    pintarSwitchBv();
    const swMg = q('sw-musica-gemini');
    const mgOn = () => { try { return localStorage.getItem('tg-musica-gemini') === '1'; } catch (e) { return false; } };
    const pintarSwitchMg = () => swMg.setAttribute('aria-checked', mgOn() ? 'true' : 'false');
    swMg.addEventListener('click', () => { try { localStorage.setItem('tg-musica-gemini', mgOn() ? '0' : '1'); } catch (e) { /* sin almacenamiento */ } pintarSwitchMg(); });
    pintarSwitchMg();
    const conmutarMusica = (ref, clave) => { // interruptores de Personalizar > Música (se guardan en localStorage)
      const b = q(ref), on = () => { try { return localStorage.getItem(clave) === '1'; } catch (e) { return false; } };
      const pintar = () => b.setAttribute('aria-checked', on() ? 'true' : 'false');
      b.addEventListener('click', () => { try { localStorage.setItem(clave, on() ? '0' : '1'); } catch (e) { /* sin almacenamiento */ } pintar(); });
      pintar();
    };
    conmutarMusica('sw-musica-sig-txt', 'tg-musica-sig-txt');
    q('gestionar-canciones').addEventListener('click', () => { if (typeof window.tgGestionarCanciones === 'function') window.tgGestionarCanciones(); });
    // ---- sensibilidad del cubo (se aplica al instante, también con el cubo abierto) ----
    const sliderCubo = q('cubo-sens');
    const pintarCuboSens = () => { const v = typeof window.tgCuboSens === 'function' ? window.tgCuboSens() : 45; sliderCubo.value = v; q('cubo-sens-valor').textContent = v + ' %'; };
    sliderCubo.addEventListener('input', () => { if (typeof window.tgCuboSens === 'function') window.tgCuboSens(+sliderCubo.value); pintarCuboSens(); });
    sliderCubo.addEventListener('change', () => { if (typeof window.tgCuboSens === 'function') window.tgCuboSens(+sliderCubo.value, true); });
    pintarCuboSens();
    q('reset-bloqueo').addEventListener('click', () => {
      bloqueoFondoPersonalizado = '';
      bloqueoFondoTipo = 'imagen';
      aplicarFondoBloqueo(document.getElementById('tg-bloqueo-fondo'));
      bdBorrar('bloqueo').catch(() => { });
      liberarUrlVideo('bloqueo');
      const alm = almacenLocal();
      if (alm) alm.remove(['geminiFondoBloqueo', 'geminiFondoBloqueoTipo']);
      pintarFondos();
    });
    document.addEventListener('tg-fondos-cambiados', pintarFondos);

    // ---- cierre ----
    function onTecla(e) { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } }
    function limpiar() {
      document.removeEventListener('tg-fondos-cambiados', pintarFondos);
      document.removeEventListener('keydown', onTecla, true);
    }
    function cerrar() {
      limpiar();
      backdrop.classList.remove('tg-visible');
      setTimeout(() => backdrop.remove(), 200);
    }
    backdrop._limpiar = limpiar;
    document.addEventListener('keydown', onTecla, true);
    backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) cerrar(); });
    backdrop.querySelector('.tg-p-cerrar').addEventListener('click', cerrar);
    panel.addEventListener('click', (e) => e.stopPropagation());

    // ---- DEBUG: borrar todos los datos y reiniciar (SOLO app en modo debug; hasta abajo del todo) ----
    // Dart (content.dart) debe inyectar window.TG_DEBUG = kDebugMode ANTES de este script. En release, o en la extensión de Chrome, el botón no existe.
    if (tgModoDebug()) {
      panel.appendChild(h('section', { class: 'tg-p-seccion' },
        h('h3', { class: 'tg-p-titulo' }, 'Debug'),
        h('p', { class: 'tg-p-sub' }, 'Solo visible en modo debug. Borra TODOS los datos guardados (ajustes, fondos, PIN, música, bienvenida vista) y reinicia la app como si fuera la primera vez.'),
        (() => {
          const bd = h('button', { class: 'tg-p-btn', type: 'button', style: 'color:#ff6b6b;border-color:rgba(255,107,107,0.55);' }, SVG_RESET(), 'Borrar todos los datos y reiniciar');
          bd.addEventListener('click', () => {
            if (!window.confirm('⚠️ ADVERTENCIA\n\nSe borrarán TODOS los datos de Gemini Vibes: ajustes, fondos, música, PIN y la bienvenida vista.\nLa app se reiniciará como si fuera la primera vez.\n\nEsta acción no se puede deshacer. ¿Continuar?')) return;
            borrarTodosLosDatos();
          });
          return bd;
        })()));
    }

    pintarBurbuja();
    pintarFondos();
    pintarReloj();
    document.body.appendChild(backdrop);
    requestAnimationFrame(() => { backdrop.classList.add('tg-visible'); backdrop.querySelector('.tg-p-cerrar').focus({ preventScroll: true }); });
  }

  // ===== PANEL "ACTUALIZACIONES GEMINI VIBES" (SOLO app móvil) =====
  // Habla con content.dart por el handler 'tgActualizaciones' ('estado' | 'verificar' | 'actualizar').
  // Reutiliza los mismos ids y clases del panel Personalizar (mismo cristal, mismas píldoras).
  function llamarActualizaciones(accion, ...extra) {
    if (!esAppMovil()) return Promise.reject(new Error('Solo disponible en la app móvil.'));
    return Promise.resolve(window.flutter_inappwebview.callHandler('tgActualizaciones', accion, ...extra));
  }
  function fechaLarga(iso) {
    if (!iso) return 'Sin datos';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return 'Sin datos';
    const dia = d.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const hora = d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
    return dia.charAt(0).toUpperCase() + dia.slice(1) + ' · ' + hora;
  }

  // Estilos del panel de actualizaciones (se crean una vez). Reutiliza el contenedor y las variables del panel Personalizar
  // (#tg-personalizar-backdrop / #tg-personalizar-panel), así hereda el cristal, el tema claro/oscuro y las reglas de nivel de blur:
  //   ALTA  → cabecera con fondo de pantalla desenfocado en dos capas (blur progresivo: más fuerte hacia abajo) + degradé hacia el panel.
  //   MEDIA y BAJA → fade LITE: el fondo SIN desenfoque, solo oscurecido y con el mismo degradé (sin filter ni backdrop-filter).
  //   BAJA además deja el panel con fondo opaco (lo hace la hoja tg-blur).
  despuesDeBienvenida(function () {
    const est = document.createElement('style');
    est.id = 'tg-actualizaciones-style';
    est.textContent = `
      #tg-personalizar-panel.tg-u-panel {
        width: min(420px, calc(100vw - 28px)); max-height: min(90vh, 760px); padding: 0;
        display: flex; flex-direction: column; overflow: hidden; position: relative;
      }
      .tg-u-x {
        position: absolute; top: 12px; left: 12px; z-index: 3; width: 40px; height: 40px; padding: 0; border-radius: 50%; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center; color: #fff;
        border: 1px solid rgba(255, 255, 255, 0.28); background: rgba(0, 0, 0, calc(0.45 + var(--tg-sb-extra-nb, 0)));
        -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); transition: transform 0.2s ease;
        -webkit-tap-highlight-color: transparent; outline: 0;
      }
      .tg-u-x:hover, .tg-u-x:active { transform: scale(1.08); }
      .tg-u-x svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

      .tg-u-cab {
        position: relative; isolation: isolate; flex: none; color: #fff; text-align: center;
        display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 18px 20px 26px;
        text-shadow: 0 2px 10px rgba(0, 0, 0, 0.45);
      }
      .tg-u-fondos {
        position: absolute; inset: 0; z-index: -1; overflow: hidden; pointer-events: none;
        
        -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 52%, rgba(0, 0, 0, 0.55) 80%, transparent 100%);
        mask-image: linear-gradient(to bottom, #000 0%, #000 52%, rgba(0, 0, 0, 0.55) 80%, transparent 100%);
      }
      .tg-u-fondo { position: absolute; inset: -24px; background-size: cover; background-position: center; filter: blur(7px) brightness(0.62) saturate(1.2); }
      .tg-u-fondo-b {
        filter: blur(20px) brightness(1) saturate(1.2);
        -webkit-mask-image: linear-gradient(to bottom, transparent 15%, #000 85%); mask-image: linear-gradient(to bottom, transparent 15%, #000 85%);
      }
      
      

      .tg-u-titulo { margin-top: 6px; font-size: 15px; font-weight: 600; letter-spacing: 0.01em; padding: 0 44px; }
      .tg-u-marca { display: flex; flex-direction: column; align-items: center; gap: 10px; margin-top: 4px; }
      .tg-u-logo-caja { display: block; width: 72px; height: 72px; }
      .tg-u-logo { display: block; width: 72px; height: 72px; object-fit: contain; }
      .tg-u-nombre { font-size: clamp(26px, 8vw, 32px); font-weight: 500; line-height: 1.1; letter-spacing: -0.01em; }
      .tg-u-sub { min-height: 20px; font-size: 14px; opacity: 0.92; }

      .tg-u-cuerpo { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 4px 18px 20px; }
      .tg-u-eti { font-size: 13px; font-weight: 600; color: var(--tg-u-acento, #4a8cff); filter: brightness(1.25); }
      .tg-u-notas {
        width: 100%; max-height: 180px; min-height: 84px; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
        padding: 12px 14px; border-radius: 16px; background: var(--p-card); border: 1px solid var(--p-borde); color: var(--p-texto);
        font-size: 13.5px; line-height: 1.45; text-align: left; white-space: pre-wrap; overflow-wrap: anywhere;
        scrollbar-width: thin; scrollbar-color: var(--p-borde) transparent; outline: 0;
      }
      .tg-u-btn {
        display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-width: 220px; height: 46px; padding: 0 26px; margin-top: 4px;
        border: 0; border-radius: 9999px; cursor: pointer; font: inherit; font-size: 15px; font-weight: 500;
        background: var(--tg-u-acento, #0059ff); color: var(--tg-u-acento-texto, #fff);
        transition: transform 0.2s ease, opacity 0.2s ease; -webkit-tap-highlight-color: transparent; outline: 0;
      }
      @media (hover: hover) { .tg-u-btn:hover { transform: scale(1.04); } }
      .tg-u-btn:active { transform: scale(0.97); }
      .tg-u-btn:disabled { opacity: 0.65; cursor: default; transform: none; }
      .tg-u-btn:focus-visible, .tg-u-x:focus-visible { box-shadow: 0 0 0 3px var(--p-hover); }
      .tg-u-spin { display: none; width: 20px; height: 20px; }
      .tg-u-btn[data-ocupado] .tg-u-spin { display: inline-block; }
      @keyframes tgUSpin { to { transform: rotate(360deg); } }
      .tg-u-ok { display: flex; align-items: center; gap: 10px; margin-top: 6px; font-size: 18px; font-weight: 500; color: var(--p-texto); text-align: center; }
      .tg-u-ok svg { width: 26px; height: 26px; flex: none; fill: none; stroke: var(--tg-u-acento, #4a8cff); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; filter: brightness(1.25); }
      .tg-u-err { font-size: 13px; color: #ff9b9b; text-align: center; }
      .tg-u-pie { font-size: 11.5px; color: var(--p-suave); text-align: center; line-height: 1.35; }
      .tg-u-btn[hidden], .tg-u-ok[hidden], .tg-u-err[hidden] { display: none !important; }
      @media (prefers-reduced-motion: reduce) { .tg-u-spin { animation: none; } .tg-u-btn, .tg-u-x { transition: none; } }
    `;
    (document.head || document.documentElement).appendChild(est);
  });

  function abrirPanelActualizaciones() {
    if (!esAppMovil()) return;
    actualizarFondoMenuLateral();
    const previo = document.getElementById('tg-personalizar-backdrop');
    if (previo) { if (previo._limpiar) previo._limpiar(); previo.remove(); }

    const SVG_CERRAR = () => hs('svg', { viewBox: '0 0 24 24' }, hs('path', { d: 'M6 6l12 12M18 6L6 18' }));
    const SVG_OK = () => hs('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, hs('circle', { cx: 12, cy: 12, r: 9 }), hs('path', { d: 'M8 12.5l2.7 2.7L16 9.5' }));
    // si por algo no llega Gemini.png desde Flutter, se dibuja la estrella de Gemini
    const ESTRELLA = () => hs('svg', { class: 'tg-u-logo', viewBox: '0 0 24 24', 'aria-hidden': 'true' },
      hs('defs', null, hs('linearGradient', { id: 'tg-u-grad', x1: 0, y1: 1, x2: 1, y2: 0 },
        hs('stop', { offset: '0%', 'stop-color': '#4285f4' }), hs('stop', { offset: '50%', 'stop-color': '#9b72cb' }), hs('stop', { offset: '100%', 'stop-color': '#d96570' }))),
      hs('path', { fill: 'url(#tg-u-grad)', d: 'M12 1.5c.6 5.6 4.9 9.9 10.5 10.5-5.6.6-9.9 4.9-10.5 10.5C11.4 17 7.1 12.7 1.5 12 7.1 11.4 11.4 7.1 12 1.5z' }));

    const backdrop = h('div', { id: 'tg-personalizar-backdrop' },
      h('div', { id: 'tg-personalizar-panel', class: 'tg-u-panel', role: 'dialog', 'aria-modal': 'true', 'aria-label': ETIQUETA_ACTUALIZAR },
        h('button', { class: 'tg-u-x', type: 'button', 'aria-label': 'Cerrar' }, SVG_CERRAR()),
        h('div', { class: 'tg-u-cab' },
          h('div', { class: 'tg-u-fondos', 'aria-hidden': 'true' }, h('div', { class: 'tg-u-fondo' }), h('div', { class: 'tg-u-fondo tg-u-fondo-b' })),
          h('div', { class: 'tg-u-titulo', 'data-r': 'titulo' }),
          h('div', { class: 'tg-u-marca' },
            h('span', { class: 'tg-u-logo-caja', 'data-r': 'logo' }),
            h('span', { class: 'tg-u-nombre', 'data-r': 'nombre' })),
          h('div', { class: 'tg-u-sub', 'data-r': 'sub' })
        ),
        h('div', { class: 'tg-u-cuerpo' },
          h('div', { class: 'tg-u-eti' }, 'Notas de versión:'),
          h('div', { class: 'tg-u-notas', 'data-r': 'notas', 'data-lenis-prevent': '', tabindex: 0 }),
          h('div', { class: 'tg-u-ok', 'data-r': 'ok', hidden: true }, SVG_OK(), h('span', null, 'La extensión está actualizada')),
          crearFilaMusica(),
          h('button', { class: 'tg-u-btn', type: 'button', 'data-r': 'btn' }, h('span', { class: 'tg-u-spin', 'aria-hidden': 'true' }), h('span', { 'data-r': 'btn-txt' }, 'Buscar actualizaciones')),
          h('div', { class: 'tg-u-err', 'data-r': 'err', role: 'status', hidden: true }),
          h('div', { class: 'tg-u-pie', 'data-r': 'pie' })
        )
      )
    );
    const q = (r) => backdrop.querySelector('[data-r="' + r + '"]');

    // colores: el botón toma el color de TU burbuja (así combina con la personalización)
    backdrop.style.setProperty('--tg-u-acento', burbujaCSS(burbuja, false));
    backdrop.style.setProperty('--tg-u-acento-texto', burbujaTexto(burbuja));
    // fondo de la cabecera: tu fondo de pantalla de Gemini (imagen/GIF). Con video o sin fondo queda el degradé (un video aquí costaría fps)
    if (fondoGeminiTipo === 'imagen' && fondoGeminiActual) {
      const bg = 'url("' + String(fondoGeminiActual).replace(/"/g, '%22') + '")';
      backdrop.querySelectorAll('.tg-u-fondo').forEach((f) => { f.style.backgroundImage = bg; });
    }

    // icono Gemini.png (llega de Flutter como data URL y se guarda en memoria)
    function ponerLogo() {
      const caja = q('logo');
      caja.textContent = '';
      const srcLogo = window.__tgIconoCache || urlLogoGemini(); // Gemini.png (el que manda Dart por TG_LOGO_GEMINI o, en la extensión, el de la carpeta)
      caja.appendChild(srcLogo ? h('img', { class: 'tg-u-logo', src: srcLogo, alt: '' }) : ESTRELLA());
    }
    ponerLogo();

    // ---- estado de la pantalla: 'inicio' | 'buscando' | 'nueva' | 'alDia' | 'actualizando' ----
    const S = { fase: 'inicio', d: null, error: '', notas: null };
    function render() {
      const d = S.d;
      const nueva = S.fase === 'nueva' || S.fase === 'actualizando';
      const alDia = S.fase === 'alDia';
      const kern = S.fase === 'kernel'; // hay versión nueva, pero necesita instalar una app nueva (kernel distinto)
      const ocupado = S.fase === 'buscando' || S.fase === 'actualizando';
      q('titulo').textContent = kern ? 'Actualización de la app' : nueva ? 'Nueva actualización' : 'Actualizaciones';
      q('nombre').textContent = 'Gemini Vibes ' + ((nueva || kern) ? ((d && d.remotaVersion) || 'nueva versión') : TG_VERSION);
      q('sub').textContent = kern ? 'Requiere instalar la nueva versión de la app'
        : nueva ? '¡Más hermoso que nunca!'
          : !d ? '' : (d.origen === 'asset' || !d.instaladaIso) ? 'Versión incluida en la app' : 'Actualizado el ' + fechaLarga(d.instaladaIso);
      const textoNotas = kern ? 'Esta actualización cambia partes internas de la app, por eso no se puede instalar desde aquí. Para seguir actualizando, busca la nueva versión de la app en GitHub, descárgala e instálala.'
        : nueva ? (((d && d.remotaNotas) || '').trim() || 'Esta versión no incluye notas.') : (TG_NOTAS_VERSION.trim() || 'Sin notas de versión.');
      if (S.notas !== textoNotas) { S.notas = textoNotas; q('notas').textContent = textoNotas; q('notas').scrollTop = 0; }
      q('ok').hidden = !alDia;
      const btn = q('btn');
      btn.hidden = alDia;
      btn.disabled = ocupado;
      btn.toggleAttribute('data-ocupado', ocupado);
      try { const sp = btn.querySelector('.tg-u-spin'); if (sp && tgForma) { if (ocupado) tgForma.montar(sp); else tgForma.parar(sp); } } catch (e) { /* sin figura: el botón sigue funcionando */ }
      q('btn-txt').textContent = S.fase === 'buscando' ? 'Buscando…' : S.fase === 'actualizando' ? 'Actualizando…' : kern ? 'Ir a GitHub' : nueva ? 'Actualizar' : 'Buscar actualizaciones';
      q('err').textContent = S.error;
      q('err').hidden = !S.error;
      q('pie').textContent = S.fase === 'actualizando' ? 'Aplicando… la página de Gemini se recargará en un momento.'
        : kern ? 'Tu versión actual seguirá funcionando hasta que instales la nueva app.'
          : nueva ? 'Esta actualización reiniciará la página de Gemini para incluir los nuevos cambios'
            : !d ? '' : 'Última comprobación de actualizaciones: ' + (d.verificadaIso ? fechaLarga(d.verificadaIso) : 'Nunca');
    }
    const msj = (e) => String((e && e.message) || e);

    q('btn').addEventListener('click', () => {
      if (S.fase === 'buscando' || S.fase === 'actualizando') return;
      if (S.fase === 'kernel') { abrirGithubApp(); return; }
      if (S.fase === 'nueva') { // ACTUALIZAR: Dart guarda el script y recarga la página
        S.fase = 'actualizando'; S.error = ''; render();
        llamarActualizaciones('actualizar').then((r) => {
          if (r && r.ok !== false) {
            S.d = Object.assign(S.d || {}, r);
            if (!r.recargando) S.fase = r.hayNueva ? 'nueva' : 'alDia'; // con recargando se queda en "Actualizando…" hasta que la página se reinicia
          } else { S.fase = 'nueva'; S.error = (r && r.error) || 'No se pudo actualizar.'; }
        }).catch((e) => { S.fase = 'nueva'; S.error = msj(e); }).then(render);
      } else { // BUSCAR
        S.fase = 'buscando'; S.error = ''; render();
        llamarActualizaciones('verificar').then((r) => {
          if (r && r.ok !== false) { S.d = Object.assign(S.d || {}, r); S.fase = kernelRemotoDistinto(r) ? 'kernel' : r.hayNueva ? 'nueva' : 'alDia'; }
          else { S.fase = 'inicio'; S.error = (r && r.error) || 'No se pudo comprobar.'; }
        }).catch((e) => { S.fase = 'inicio'; S.error = msj(e); }).then(render);
      }
    });

    function onTecla(e) { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); } }
    function limpiar() { document.removeEventListener('keydown', onTecla, true); }
    function cerrar() { limpiar(); backdrop.classList.remove('tg-visible'); setTimeout(() => backdrop.remove(), 200); }
    backdrop._limpiar = limpiar;
    document.addEventListener('keydown', onTecla, true);
    backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) cerrar(); });
    backdrop.querySelector('.tg-u-x').addEventListener('click', cerrar);
    backdrop.querySelector('#tg-personalizar-panel').addEventListener('click', (e) => e.stopPropagation());

    render();
    document.body.appendChild(backdrop);
    requestAnimationFrame(() => backdrop.classList.add('tg-visible'));
    // estado inicial: si ya se había encontrado una versión nueva, se abre directo en la pantalla "Nueva actualización"
    llamarActualizaciones('estado', !window.__tgIconoCache).then((r) => {
      if (r && r.icono) { window.__tgIconoCache = r.icono; ponerLogo(); }
      if (r && r.ok !== false) { S.d = r; S.fase = kernelRemotoDistinto(r) ? 'kernel' : r.hayNueva ? 'nueva' : 'inicio'; }
      else S.error = (r && r.error) || 'No se pudo consultar.';
    }).catch((e) => { S.error = msj(e); }).then(render);
  }

  function marcarCapasMenu(menu) {
    if (!vibesOn) return;
    actualizarFondoMenuLateral();
    const panel = (menu.closest && menu.closest('.mat-mdc-menu-panel')) || menu;
    const capas = new Set([menu]);
    let el = menu;
    while (el && el !== panel) { capas.add(el); el = el.parentElement; }
    menu.querySelectorAll('.mat-mdc-menu-content').forEach((c) => capas.add(c));
    [...menu.children].forEach((c) => capas.add(c));
    capas.delete(panel);
    panel.setAttribute('data-tg-menu-capa', 'blur');
    capas.forEach((c) => c.setAttribute('data-tg-menu-capa', 'limpia'));
  }

  function crearItemPersonalizarMovil(lista, cfg) {
    cfg = cfg || { id: ID_ITEM_PERSONALIZAR_MOVIL, etiqueta: ETIQUETA_PERSONALIZAR, icono: SVG_MENU.personalizar, accion: abrirPanelPersonalizar };
    const items = [...lista.querySelectorAll(':scope > .mat-mdc-list-item')];
    // plantilla: un botón normal (sin flecha a la derecha ni enlace) para heredar el estilo exacto de Gemini
    const plantilla =
      items.find((i) => i.tagName === 'BUTTON' && !i.classList.contains('mdc-list-item--with-trailing-meta')) ||
      items.find((i) => !i.classList.contains('mdc-list-item--with-trailing-meta'));
    if (!plantilla) return null;
    const item = plantilla.cloneNode(true);
    ['id', 'jslog', 'data-test-id', 'aria-describedby', 'cdk-describedby-host', 'aria-controls', 'aria-haspopup',
      'aria-expanded', 'href', 'target', 'rel', 'routerlink', 'queryparamshandling']
      .forEach((a) => item.removeAttribute(a));
    item.querySelectorAll('[id], [jslog]').forEach((e) => { e.removeAttribute('id'); e.removeAttribute('jslog'); });
    item.id = cfg.id;
    item.setAttribute('type', 'button');
    item.setAttribute('role', 'button');
    item.removeAttribute('disabled');
    item.setAttribute('aria-disabled', 'false');
    ponerTexto(item, cfg.etiqueta);
    // icono: se reemplaza el glifo de Gemini por el mismo icono SVG que usa el menú de escritorio
    const contIcono = item.querySelector('gem-icon') || item.querySelector('mat-icon');
    if (contIcono) {
      contIcono.querySelectorAll('mat-icon').forEach((m) => m.remove());
      const span = h('span', { class: 'tg-menu-ico-m', 'aria-hidden': 'true' }, cfg.icono());
      contIcono.appendChild(span);
    }
    item.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      cfg.accion();
      cerrarMenuAjustes();
    });
    return item;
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
