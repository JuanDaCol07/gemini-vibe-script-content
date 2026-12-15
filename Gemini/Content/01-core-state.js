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

  const TG_FIX = 167; // Reiniciar a cero si yo cambio TG_KERNEL 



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
• GIF animados en el chat: los .gif que subes, arrastras o pegas se capturan antes de que Gemini los procese y su miniatura (en la caja de escribir y en tu mensaje) se queda con el GIF original en bucle en vez de una imagen quieta.
• Pantalla de Música: el panel de canciones (cola / reconocidas) baja y se desvanece al irse al cubo, y regresa subiendo cuando se vuelve a la música.
• Reproductor flotante: al deslizarlo hacia abajo ya no se cae; viaja encogiéndose hasta el círculo de debajo de los tres puntitos y el círculo aparece con rebote y un destello de luz.
• Buscar en el TXT: la píldora queda centrada en el documento (donde van los botones de zoom, que se ocultan mientras se busca), con el mismo estilo de cápsula de los controles del visor, y el reproductor flotante sube para respetar su espacio.
• Visor de TXT: nuevo botón «Buscar» en el menú de los tres puntitos. Abre una píldora de búsqueda: escribes y se resaltan en anaranjado, palabra por palabra, todas las coincidencias del documento (sin importar mayúsculas ni tildes); flechas o Enter para ir de una a otra.
• Visor de TXT: el contexto del documento ahora cuenta el ARTISTA (de los metadatos o del nombre) y cualquier palabra del nombre de la canción (4+ letras): si se repiten 3 veces o más en todo el texto, las palabras sueltas de esa canción («TQM») se detectan en cualquier parte.
• Visor de TXT: con metadatos, el que manda es el NOMBRE de la canción; el artista ya no activa la cápsula por sí solo («fuerza regida» ya no resalta «3 TROKAS»). Solo se busca después de encontrar la canción, a hasta 10 palabras, y entonces la cápsula lo incluye.
• Visor de TXT: las canciones también se detectan por los METADATOS del mp3 (título y artista de la etiqueta ID3), además del nombre del archivo; se leen una vez y quedan guardados.
• Visor de TXT: después de detectar una canción, la cápsula sigue leyendo hasta 10 palabras (sin salir de la línea); si alguna coincide con el resto del nombre de ESA misma canción (por ejemplo el artista), la cápsula se extiende hasta ella («Cielo eterno de DannyLux»).
• Visor de TXT propio: la regla que quita la diapositiva «sin vista previa» también escondía la del visor propio (Drive deja su aviso de error dentro de la misma capa), por eso el primer TXT salía vacío. Ahora esa regla no toca las capas con el visor propio.
• Visor de TXT propio: con el texto ya montado se ocultan los mensajes de Drive («Sin vista previa disponible», «Cargando…», tarjeta TXT), que quedaban ocupando espacio al lado de la hoja.
• Visor de TXT propio: cuando Drive no puede cargar el archivo y muestra solo la tarjeta «TXT», ya no hay información del archivo activo; ahora el nombre se toma del título del visor y el texto guardado se monta igual.
• Visor de TXT propio: Gemini a veces renombra el archivo al subirlo (por ejemplo «..._2.txt» o «(2)») y el visor no lo encontraba, quedando en blanco. Ahora se busca también por el nombre sin esos sufijos.
• Visor de TXT propio: al abrir por primera vez un archivo guardado (sin reiniciar la página) ya no queda vacío: se fuerza a mostrarse aunque Drive siga "cargando" o deje la capa oculta, y se vuelve a medir hasta que la hoja tenga tamaño.
• Menú lateral abierto: se ocultan con transición los controles (mini reproductor flotante, zoom/páginas del documento y la cabecera, el botón del cubo y la barra de la pantalla del cubo/Música) y vuelven al cerrarlo.
• Cubo: nueva pantalla de MÚSICA (menú de tres puntitos → Música): el cubo y la barra bajan y salen, de uno en uno, la portada, el título y los controles de lo que suena. Desliza hacia arriba o toca «Cubo» para volver. El mini reproductor del menú lateral abre esa pantalla sin cargar el cubo hasta que lo pidas.
• Mini reproductor del menú lateral: al tocarlo se abre una ventana en el centro de la pantalla con la portada en medio, la barra con tiempos y los controles ordenados, con transición y blur según la calidad (Alta: ventana y fondo; Media: solo la ventana).
• Visor de TXT: si el documento repite 3 veces el artista o parte del nombre de una canción, también se detectan sus palabras sueltas (por ejemplo «TQM» de «TQM - Fuerza Regida»).
• Visor de TXT: las canciones también se detectan si el nombre está mal escrito en el texto (por parecido de palabras), sin volver a subir el TXT, y la cápsula muestra la palabra ya corregida.
• Visor de TXT: las canciones guardadas en la caché se resaltan en el texto (por el nombre del archivo) con una cápsula del color de tu burbuja y una nota; al tocarla suena en segundo plano.
• Visor de PDF: las flechas se acomodan por fuera de la barra con contador de páginas.
• Visor de documentos: las flechas ahora van abajo, a los lados de la barra de zoom, con su mismo tamaño y desenfoque.
• Visor de documentos: se quita el deslizamiento con el dedo para cambiar de archivo (el nuestro y el de Google).
• Visor de documentos: las flechas se ocultan junto con las herramientas.
• Visor de TXT: el zoom de los botones tiene transición y se puede controlar con dos dedos.
• Visor de TXT: 95% de ancho en vista angosta y zoom real (amplía la hoja entera).
• Visor de TXT: la hoja abre al 80% de ancho con 135px de margen arriba.
• Visor de TXT: hoja con formato fijo, adaptada a vertical, y los botones de zoom cambian su ancho sin agrandar la letra.
• Visor de documentos: los archivos sin vista previa ya no muestran ese bloque.
• Visor de documentos: carrusel propio con los archivos del mensaje desde el que abriste (sustituye las flechas de Google).
• Preguntar a Gemini: nueva posición y tamaño iniciales; al aparecer el teclado el menú sube por abajo lo justo (se detecta el teclado real, ya no el foco de la caja) y todo con transición.
• Preguntar a Gemini (móvil): al ocultar el teclado el menú vuelve a su lugar sin necesidad de salir de la caja.
• Visor de documentos: se oculta el aviso «Sin vista previa disponible».
• Preguntar a Gemini: el zoom del texto se guarda y se recuerda al volver a abrir.
• Preguntar a Gemini: al abrir se ven los archivos de tu último mensaje y la apertura es más pausada.
• Preguntar a Gemini: caja de escribir alineada, con los iconos centrados en sus botones.
• Preguntar a Gemini: «¿Cargar más chats?», botón «Volver al Chat Principal», scroll suave (Lenis) en el menú y en móvil la página ya no se desplaza al escribir.
• Preguntar a Gemini: historial sin límite y sin bloques vacíos, se actualiza solo y permite agregar archivos y multimedia.
• Al abrir un chat se cierra el panel inmersivo que se abre solo.
• Preguntar a Gemini: en nivel Bajo con tema oscuro, el fondo del menú es negro puro (AMOLED/OLED).
• Preguntar a Gemini: al abrir el menú o enviar, la vista se enfoca en tu último mensaje.
• Preguntar a Gemini: más separación entre bloques de conversación.
• Preguntar a Gemini: tu mensaje es más transparente y usa el blur de tu burbuja del chat, y el botón de enviar se colorea con fade cuando hay texto.
• Preguntar a Gemini: botón de enviar con el color de tu burbuja, «Volver a la Conversación» más oscuro y más separación entre bloques de conversación.
• Preguntar a Gemini: al arrastrar, la ventana se encoge alrededor del puntero; tus mensajes llevan el color de tu burbuja y se muestran hasta 10 bloques de conversación.
• Preguntar a Gemini: zoom del texto con dos dedos o Alt + rueda, título centrado, rebote al arrastrar, nueva curva para cambiar el tamaño y, sobre la burbuja más antigua, un aviso con el botón «Volver a la Conversación» que cierra el documento y te lleva al chat.
• Preguntar a Gemini: puedes mover el menú desde su encabezado y cambiar su tamaño desde la esquina; al volver a tocar el botón regresa a su posición y tamaño iniciales.
• Nivel Medio: la tarjeta «Preguntar a Gemini» y el menú de tres puntitos del visor tienen blur.
• Preguntar a Gemini: tu pregunta ya no sale repetida, la respuesta aparece con fade y el menú es más corto.
• Documento abierto en vista angosta: nuevo menú «Preguntar a Gemini» (en los tres puntitos) con la conversación y la caja de escribir debajo; desde ahí se envía y se lee la respuesta.
• Nivel Medio: el fondo del panel inmersivo tiene blur. En vista angosta el visor de documentos ocupa todo el ancho, sin marcos a los lados.
• La caja de escribir tiene sombra en el chat cuando no hay ningún documento abierto. En nivel Medio el panel inmersivo ya no lleva degradado.
• En PC, con un panel inmersivo abierto, el chat ahora se estira hacia los lados y aprovecha el espacio libre; la caja de escribir y las citas ya no se salen, el degradado del panel es más corto.
• Visor de documentos: botón de tres puntitos redondo con menú (imprimir, descargar, más acciones), controles flotantes por encima del fade y con aparición y desaparición con fade de opacidad.
• Visor de documentos: la barra de página y zoom queda siempre centrada abajo, en Media las cápsulas ya conservan su blur, y en Baja usan la opacidad de los botones de arriba de Gemini más 0,05.
• Visor de documentos: los botones de arriba y la barra de abajo se quedan fijos en su lugar aunque la página los oculte o mueva al tocar (en móvil), y los botones de herramientas son un poco más pequeños.
• Las citas quedan pegadas a tu burbuja, salen desde abajo de ella con una animación suave y su tamaño se ajusta al texto.
• Solo en PC (extensión de Chrome), nivel Medio: la barra lateral y todos los menús contextuales (ajustes, opciones de conversación, «+», Tema) ahora conservan su blur. En la app móvil el nivel Medio no cambia.
• Nuevo cubo: pulsa Alt + Q o mantén pulsado un instante el botón del menú principal (también en móvil) para abrirlo en medio de la pantalla con el fondo desenfocado. Gíralo con el ratón o el dedo, o toca una letra o número en la barra de abajo (siempre se acomoda de frente en una cara), toca el cubo para elegir la cara (si no tiene chat guardado, guarda el chat actual en ella y te avisa; si ya tiene uno, te lleva a él sin recargar la página; la cara se comprueba al instante, aunque el cubo aún esté girando; arriba dice «Accesos Directos», encima del cubo ves el nombre del chat de la cara enfocada y debajo un botón «Editar» para sobrescribirla o eliminarla sin salir del cubo; cada cara muestra debajo de su letra el nombre de su chat o «(Vacío)»; arriba a la derecha, un botón de tres puntos abre un menú con «Menú principal» y «Personalizar»; con el cubo en diagonal, como al abrirlo, no hay cara enfocada y tocarlo no hace nada) o usa el botón de regresar de arriba a la izquierda. El cubo toma el color de tu burbuja con la claridad del control «Tono (oscuro, color, blanco)», el texto de cada cara siempre se ve derecho y detrás se ve tu fondo de pantalla: difuminado en nivel Medio y Alta, nítido en Baja. Si el fondo es un video, continúa por donde iba (sin volver al principio) y el de la página principal se pausa mientras el cubo está abierto. El botón de regresar es negro con blur.
• El botón de contraer/expandir de las respuestas de Gemini ahora es solo la flechita, sin fondo (igual que el de tus burbujas), y tu burbuja y la respuesta quedan más cerca.
• Arreglo en móvil: las esquinas de arriba de la burbuja de respuesta ya no se recortan (el acercamiento a tu burbuja se aplica a toda la respuesta, no a la burbuja).
• Respuestas largas de Gemini: se contraen desde 100 px, quedan a 100 px con animación de 0,7 s, y una respuesta expandida que sale por completo de la pantalla vuelve a quedar contraída al regresar. La separación entre bloques (cada consulta con su respuesta) se ajusta con --tg-sep-bloques.
• Fondos en video (móvil): el video ya no se recrea si la app reenvía las preferencias (evita reinicios, tirones y cierres) y el fade de arriba/abajo con video se redibuja como máximo ~30 veces por segundo.
• En nivel Medio los botones de arriba y las notificaciones también llevan blur. Los botones de arriba conservan siempre su blur (niveles Media y Alta) y ya no cambian de opacidad al hacer scroll.
• Rendimiento en móvil: el «modo táctil rápido» (toque inmediato, caja de escribir y botones de arriba sin blur mientras escribes o haces scroll, mensajes fuera de pantalla omitidos del render) ahora se activa siempre al abrir la app y no solo al cambiar el nivel de blur. Además, los ajustes de posición de la pantalla «¿Por dónde empezamos?» solo escriben estilos cuando algo cambió y se pausan con la página oculta. No cambia ningún efecto visual.
• Nueva tarjeta «Borradores» en «¿Por dónde empezamos?»: accesos directos a los chats con texto sin enviar (se ven 3 y puedes deslizar para ver más; se guardan hasta 20). El borrador se guarda al salir de la caja de escribir. Al abrir uno, la caja se bloquea en gris oscuro («Esperando a que la página responda…») hasta que el chat carga y el texto queda puesto. Los borradores también guardan los archivos adjuntos (sin límite de peso) y los vuelven a adjuntar al abrirlos. El título ahora se anima letra por letra en una sola línea y con sombra.
• Menús interactivos (cuestionarios): botones con fondo blur estilo burbuja que entran uno a uno desde la izquierda, la opción correcta se ilumina con el color de tu burbuja, textos sin halo, botones del toolbar redondos y pequeños y nueva barra de progreso translúcida.
• Nueva última pantalla de la bienvenida: «Todo listo.» con animación letra por letra; las letras llevan blur solo en nivel Alta.
• Rendimiento en móvil: nivel Medio solo desenfoca burbujas y caja de escribir; los mensajes fuera de pantalla se omiten del render.
• La bienvenida de primera vez ahora dice «¡Hola!» y alterna con «¡Gemini de toda la vida ha recibido un glow up!».
• En la tarjeta de la pantalla de bloqueo, cuando ya hay un PIN aparece el botón «Cambiar PIN» (sin pedir el actual) y avisos sobre qué pasa si lo olvidas y cómo se guarda.
• Primera vez: nueva guía «Antes de comenzar...» (fondos, color de tu burbuja y rendimiento con ajuste automático según FPS y RAM), luego te pregunta si quieres pantalla de bloqueo y al final las novedades.
• Ahora puedes poner tu propia música de bienvenida (Personalizar y Actualizaciones). «Quitar» vuelve a la canción original.
• Las pantallas de la bienvenida funcionan como páginas: desliza hacia arriba para seguir y hacia abajo para volver.
• La música de la bienvenida ahora también suena en la extensión de Chrome (con respaldo por Web Audio si la página bloquea el audio).
• Fondo de pantalla por defecto adaptativo: horizontal o vertical según la pantalla. Botón "Fondo por defecto" en Personalizar.
• La bienvenida de actualización ahora depende de TG_FIX y no del kernel.
• Nuevo menú "Actualizaciones Gemini Vibes" en la app móvil: busca y aplica la última versión sin reiniciar la app.
• El teclado ya no redimensiona la página: la caja de escribir sube con una transición y el teclado deja de cerrarse.
• Nivel de rendimiento Medio: el fondo de "¿Por dónde empezamos?" conserva su desenfoque; la animación de desenfoque de la bienvenida solo corre en Alta.
• Las burbujas del chat solo llevan blur mientras están en pantalla (nacen sin blur y lo pierden al salir).
• Los ajustes de blur, Vibes, difuminado del scroll y scroll suave ahora se conservan al reiniciar la app.
• Todas las tarjetas de la bienvenida (guía inicial, pregunta del bloqueo y novedades) ahora son un cuadro de tamaño fijo y llevan blur (solo en nivel Alta).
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
