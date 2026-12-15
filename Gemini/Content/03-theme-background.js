// Parte de Gemini Vibes — módulo agrupado por funcionalidad a partir del content.js original.
// El guard `if (location.hostname !== 'gemini.google.com') return;` del original se omite aquí
// (no es válido `return` a nivel top de script); el manifest.json ya restringe la inyección a
// https://gemini.google.com/* con "matches", así que el efecto es idéntico.
// Todos los módulos de esta extensión se ejecutan en el MISMO mundo aislado y en el orden exacto
// del manifest, así que las `const`/`let`/`function` de nivel superior de un módulo anterior son
// visibles aquí, y las de este módulo lo serán para los que carguen después.

// ============================================================================================
// NOTIFICACIONES — sistema de tarjetas/avisos (toast) usado por el resto de módulos
// ============================================================================================

function avisarTg(texto) {
    try {
      let t = document.getElementById('tg-toast');
      if (!t) {
        t = document.createElement('div');
        t.id = 'tg-toast';
        t.setAttribute('role', 'status');
        t.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:2147483647;max-width:min(90vw,520px);' +
          'padding:12px 18px;border-radius:14px;background:rgba(0,0,0, calc(0.82 + var(--tg-sb-extra-nb, 0)));color:#fff;font:14px/1.35 "Google Sans","Segoe UI",system-ui,sans-serif;' +
          'text-align:center;pointer-events:none;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);';
        (document.body || document.documentElement).appendChild(t);
      }
      t.textContent = texto;
      clearTimeout(t._tgT);
      t._tgT = setTimeout(() => t.remove(), 5000);
    } catch (e) { /* nunca debe romper la página */ }
  }     // último clic/toque: de ahí nace el zoom
  function sinMovimiento() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }

  // ============================================================================================
  // NOTIFICACIONES estilo iOS: banners que bajan desde arriba y se ven en la parte superior de la pantalla, en cualquier lugar de Gemini.
  //   notificar('texto')  |  notificar('Título', 'texto')  |  notificar({ titulo, texto, icono, duracion, hora, id, onClick, acciones })
  //   - icono: URL de imagen (por defecto el de Gemini de esta extensión). duracion: ms (por defecto 4000; 0 = no se cierra sola).
  //   - hora: texto de la derecha (por defecto "ahora"). id: si se repite, reemplaza la notificación anterior con ese id.
  //   - onClick: se ejecuta al tocarla. acciones: [{ texto, onClick, destructiva, cerrar }] (máx. 4; cerrar:false = no se cierra al tocar ese botón).
  //   - PILA: si llega otra y la anterior sigue ahí, la nueva va al frente y las anteriores quedan detrás, un poco más abajo y más pequeñas (se ven 3 capas).
  //   - Tocar la pila la EXPANDE: se ven todas en lista (con scroll si no caben), sin temporizador, y arriba a la derecha sale un botón redondo "X" que las quita todas.
  //     Para volver a plegarla: tocar fuera de ellas (o Esc). Al plegarla, los temporizadores vuelven a correr.
  //   - Pila plegada: deslizar hacia arriba descarta la de enfrente. Expandida: deslizar hacia un lado descarta esa.
  //   - Las que tienen acciones: estando expandidas (o si es la única) hay que MANTENER el toque y se abren mostrando los botones. Tocarla de nuevo cierra los botones.
  //   - Sigue el tema claro/oscuro (html[data-tema]) y el nivel de blur: con blur media y alta es translúcida con desenfoque; en baja es sólida.
  //   - Si la pantalla de bloqueo / bienvenida está activa, queda en cola y sale al desbloquear. También disponible como window.tgNotificar (y window.tgNotificarLimpiar para quitar todas).
  // ============================================================================================
  const NOTI_MAX = 30;    // máximo guardado: si se pasa, se descartan las más antiguas
  const NOTI_GAP = 8;     // separación entre notificaciones en la lista expandida
  const NOTI_CAPA = 8;    // cuánto baja cada capa de la pila plegada
  let notiCont = null, notiScroll = null, notiLista = null;
  let notiExp = false;    // true = pila expandida (lista completa, sin temporizador)
  const notiItems = [];   // la más nueva primero: el índice 0 es la de enfrente
  const notiCola = [];
  function notiEstilos() {
    if (document.getElementById('tg-notis-estilos')) return;
    const e = document.createElement('style'); e.id = 'tg-notis-estilos';
    const curva = 'cubic-bezier(0.22,1,0.36,1)';
    e.textContent =
      '#tg-notis{--n-bg:rgba(0,0,0,0.55);--n-t1:#fff;--n-t2:rgba(235,235,245,0.62);--n-ic:#1c1c1e;--n-sh:0 8px 30px rgba(0,0,0,0.5);--n-bd:rgba(255,255,255,0.14);--n-acc:rgba(235,235,245,0.16);' +
      '--n-top:calc(max(env(safe-area-inset-top,0px),var(--tg-safe-top,0px)) + 8px);' +
      'position:fixed;left:0;right:0;top:var(--n-top);z-index:2147483000;display:flex;flex-direction:column;align-items:center;pointer-events:none;' +
      'max-height:calc(100vh - var(--n-top) - 10px);max-height:calc(100dvh - var(--n-top) - 10px);}' +
      'html[data-tema="oscuro"] #tg-notis{--n-bg:rgba(0,0,0,0.55);--n-t1:#fff;--n-t2:rgba(235,235,245,0.62);--n-ic:#1c1c1e;--n-sh:0 8px 30px rgba(0,0,0,0.5);--n-bd:rgba(255,255,255,0.12);--n-acc:rgba(235,235,245,0.16);}' +
      // nivel de blur BAJA: totalmente opacas, sin desenfoque (en MEDIA la tarjeta y la X conservan el blur)
      'html.tg-blur-baja #tg-notis{--n-bg:#000;--n-t1:#fff;--n-t2:rgba(235,235,245,0.62);--n-ic:#1c1c1e;--n-acc:rgba(235,235,245,0.16);--n-bd:rgba(255,255,255,0.14);--n-sh:0 8px 30px rgba(0,0,0,0.5);}' +
      'html.tg-blur-baja[data-tema="oscuro"] #tg-notis{--n-bg:#000;}' +
      'html.tg-blur-baja #tg-notis .tg-noti,html.tg-blur-baja #tg-notis .tg-notis-x{-webkit-backdrop-filter:none;backdrop-filter:none;}' +
      // fondo de toda la pantalla con la pila expandida: blur 10px en blur ALTA; negro 0.6 en MEDIA o BAJA
      '#tg-notis::before{content:"";position:fixed;top:0;right:0;bottom:0;left:0;z-index:-1;pointer-events:none;opacity:0;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);transition:opacity 0.3s;}' +
      '#tg-notis.tg-exp::before{opacity:1;}' +
      'html.tg-blur-media #tg-notis::before,html.tg-blur-baja #tg-notis::before{background:rgba(0,0,0,0.6);-webkit-backdrop-filter:none;backdrop-filter:none;}' +
      // barra con el botón redondo "X" (solo cuando la pila está expandida)
      '#tg-notis .tg-notis-barra{position:relative;z-index:2;flex:none;box-sizing:border-box;width:min(calc(100% - 16px),400px);height:0;margin-bottom:0;display:flex;justify-content:flex-end;align-items:center;opacity:0;pointer-events:none;' +
      'transition:height 0.32s ' + curva + ',margin-bottom 0.32s ' + curva + ',opacity 0.22s;}' +
      '#tg-notis.tg-exp .tg-notis-barra{height:34px;margin-bottom:8px;opacity:1;}' +
      '#tg-notis .tg-notis-x{flex:none;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:var(--n-bg);-webkit-backdrop-filter:blur(var(--tg-bf14,14px)) saturate(2.2);backdrop-filter:blur(var(--tg-bf14,14px)) saturate(2.2);' +
      'box-shadow:var(--n-sh),inset 0 0 0 0.5px var(--n-bd);color:var(--n-t1);display:flex;align-items:center;justify-content:center;cursor:pointer;pointer-events:none;-webkit-tap-highlight-color:transparent;transition:transform 0.15s;}' +
      '#tg-notis.tg-exp .tg-notis-x{pointer-events:auto;}' +
      '#tg-notis .tg-notis-x:active{transform:scale(0.9);}' +
      '#tg-notis .tg-notis-x svg{width:14px;height:14px;display:block;}' +
      // zona con scroll (solo expandida) y lista donde se colocan las notificaciones
      '#tg-notis .tg-notis-scroll{flex:0 1 auto;min-height:0;width:100%;margin:-48px 0;padding:48px 0;box-sizing:border-box;pointer-events:none;overscroll-behavior:contain;}' +
      '#tg-notis.tg-exp .tg-notis-scroll{overflow-x:hidden;overflow-y:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;}' +
      '#tg-notis .tg-notis-scroll::-webkit-scrollbar{display:none;}' +
      '#tg-notis .tg-notis-lista{position:relative;width:100%;transition:height 0.32s ' + curva + ';}' +
      // envoltorio: lo coloca la lógica de la pila (posición, tamaño); la tarjeta de dentro se encarga del deslizar y de las animaciones
      '#tg-notis .tg-noti-w{position:absolute;top:0;left:0;right:0;margin:0 auto;width:min(calc(100% - 16px),400px);transform-origin:center bottom;will-change:transform;pointer-events:none;' +
      'transition:transform 0.42s ' + curva + ',height 0.32s ' + curva + ',opacity 0.3s;}' +
      '#tg-notis .tg-noti-w.tg-oculta{opacity:0;}' +
      '#tg-notis .tg-noti{pointer-events:auto;width:100%;height:100%;box-sizing:border-box;padding:11px 14px 12px 12px;border-radius:24px;' +
      'background:var(--n-bg);-webkit-backdrop-filter:blur(var(--tg-bf14,14px)) saturate(2.2);backdrop-filter:blur(var(--tg-bf14,14px)) saturate(2.2);' +
      'box-shadow:var(--n-sh),inset 0 0 0 0.5px var(--n-bd);color:var(--n-t1);font-family:"Google Sans",system-ui,-apple-system,sans-serif;overflow:hidden;' +
      'touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;cursor:default;will-change:transform;transition:transform 0.25s cubic-bezier(0.2,0.9,0.3,1);-webkit-tap-highlight-color:transparent;}' +
      '#tg-notis.tg-exp .tg-noti{touch-action:pan-y;}' +
      '#tg-notis .tg-oculta .tg-noti{pointer-events:none;}' +
      // las de atrás: solo se ve la "hoja" asomando, sin contenido
      '#tg-notis .tg-noti-cab{display:flex;gap:11px;align-items:flex-start;transition:opacity 0.25s;}' +
      '#tg-notis .tg-fondo .tg-noti-cab{opacity:0;}' +
      '.tg-noti-ic{flex:none;width:38px;height:38px;border-radius:9px;background:var(--n-ic);display:flex;align-items:center;justify-content:center;overflow:hidden;box-shadow:0 0 0 0.5px rgba(0,0,0,0.1);}' +
      '.tg-noti-ic img,.tg-noti-ic svg{display:block;width:80%;height:80%;object-fit:contain;}' +
      '.tg-noti-tx{flex:1;min-width:0;}' +
      '.tg-noti-fila{display:flex;align-items:baseline;justify-content:space-between;gap:8px;}' +
      '.tg-noti-tit{font-size:15px;font-weight:600;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '.tg-noti-hora{flex:none;font-size:13px;line-height:1.25;color:var(--n-t2);}' +
      '.tg-noti-msg{margin-top:1px;font-size:15px;line-height:1.28;word-break:break-word;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}' +
      // botones de acciones (se abren manteniendo el toque)
      '.tg-noti-acc{display:flex;gap:8px;max-height:0;margin-top:0;opacity:0;overflow:hidden;transition:max-height 0.3s ' + curva + ',margin-top 0.3s ' + curva + ',opacity 0.22s;}' +
      '.tg-abierta .tg-noti-acc{max-height:64px;margin-top:11px;opacity:1;}' +
      '.tg-noti-acc button{flex:1 1 0;min-width:0;height:36px;padding:0 10px;border:0;border-radius:14px;background:var(--n-acc);color:var(--n-t1);font:inherit;font-size:15px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;-webkit-tap-highlight-color:transparent;}' +
      '.tg-noti-acc button:active{opacity:0.6;}' +
      '.tg-noti-acc button.tg-dest{color:#ff453a;}' +
      // para medir la altura final sin animar
      '#tg-notis .tg-sinanim,#tg-notis .tg-sinanim *{transition:none !important;}';
    (document.head || document.documentElement).appendChild(e);
  }
  function notiIcono(src) {
    const ic = document.createElement('div'); ic.className = 'tg-noti-ic';
    if (src) {
      const im = document.createElement('img'); im.alt = ''; im.draggable = false; im.src = src;
      im.addEventListener('error', () => { im.remove(); ic.appendChild(notiEstrella()); });
      ic.appendChild(im);
    } else ic.appendChild(notiEstrella());
    return ic;
  }
  function notiEstrella() { // respaldo si no llega Gemini.png: la estrella de Gemini dibujada
    const ns = 'http://www.w3.org/2000/svg';
    const sv = document.createElementNS(ns, 'svg'); sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('aria-hidden', 'true');
    const df = document.createElementNS(ns, 'defs'), g = document.createElementNS(ns, 'linearGradient');
    g.setAttribute('id', 'tg-noti-g'); g.setAttribute('x1', '0'); g.setAttribute('y1', '0'); g.setAttribute('x2', '1'); g.setAttribute('y2', '1');
    [['0', '#4285f4'], ['0.55', '#9b72cb'], ['1', '#d96570']].forEach((c) => { const st = document.createElementNS(ns, 'stop'); st.setAttribute('offset', c[0]); st.setAttribute('stop-color', c[1]); g.appendChild(st); });
    df.appendChild(g); sv.appendChild(df);
    const pa = document.createElementNS(ns, 'path'); pa.setAttribute('d', 'M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10 5.2-.6 9.4-4.8 10-10z'); pa.setAttribute('fill', 'url(#tg-noti-g)');
    sv.appendChild(pa);
    return sv;
  }
  function notiCrear() {
    notiEstilos();
    if (notiCont && notiCont.isConnected) return;
    notiItems.forEach((it) => { clearTimeout(it.timer); clearTimeout(it.lp); });
    notiItems.length = 0; notiExp = false; // si la página recreó el body, lo anterior ya no existe
    const ns = 'http://www.w3.org/2000/svg';
    notiCont = document.createElement('div'); notiCont.id = 'tg-notis'; notiCont.setAttribute('aria-live', 'polite');
    const barra = document.createElement('div'); barra.className = 'tg-notis-barra';
    const x = document.createElement('button'); x.type = 'button'; x.className = 'tg-notis-x'; x.setAttribute('aria-label', 'Borrar todas las notificaciones');
    const sv = document.createElementNS(ns, 'svg'); sv.setAttribute('viewBox', '0 0 14 14'); sv.setAttribute('aria-hidden', 'true');
    const pa = document.createElementNS(ns, 'path'); pa.setAttribute('d', 'M2 2l10 10M12 2L2 12'); pa.setAttribute('fill', 'none'); pa.setAttribute('stroke', 'currentColor'); pa.setAttribute('stroke-width', '2'); pa.setAttribute('stroke-linecap', 'round');
    sv.appendChild(pa); x.appendChild(sv); barra.appendChild(x);
    x.addEventListener('click', (e) => { e.stopPropagation(); notiLimpiar(); });
    notiScroll = document.createElement('div'); notiScroll.className = 'tg-notis-scroll';
    notiLista = document.createElement('div'); notiLista.className = 'tg-notis-lista';
    notiScroll.appendChild(notiLista); notiCont.appendChild(barra); notiCont.appendChild(notiScroll);
    document.body.appendChild(notiCont);
  }
  // altura natural de la tarjeta (con o sin los botones de acciones abiertos), medida sin animar
  function notiAlto(it, abierta) {
    const w = it.w, c = it.card, era = c.classList.contains('tg-abierta'), hAnt = w.style.height;
    w.classList.add('tg-sinanim');
    c.classList.toggle('tg-abierta', abierta);
    w.style.height = 'auto';
    const h = w.offsetHeight;
    w.style.height = hAnt;
    c.classList.toggle('tg-abierta', era);
    void w.offsetHeight;
    w.classList.remove('tg-sinanim');
    return h;
  }
  // coloca todas: plegada = pila (la de enfrente arriba y las demás detrás, más abajo y más pequeñas); expandida = lista
  function notiOrdenar() {
    if (!notiCont) return;
    const n = notiItems.length;
    notiCont.classList.toggle('tg-exp', notiExp);
    if (notiExp) {
      let y = 0;
      notiItems.forEach((it, i) => {
        const w = it.w;
        w.classList.remove('tg-fondo', 'tg-oculta');
        w.style.zIndex = String(1000 - i);
        w.style.height = it.h + 'px';
        w.style.transform = 'translate3d(0,' + y + 'px,0)';
        y += it.h + NOTI_GAP;
      });
      notiLista.style.height = Math.max(0, y - NOTI_GAP) + 'px';
    } else {
      const H = n ? notiItems[0].h : 0;
      notiItems.forEach((it, i) => {
        const w = it.w, k = Math.min(i, 2);
        w.classList.toggle('tg-fondo', i > 0);
        w.classList.toggle('tg-oculta', i > 2);
        w.style.zIndex = String(1000 - i);
        w.style.height = H + 'px';
        w.style.transform = 'translate3d(0,' + (k * NOTI_CAPA) + 'px,0) scale(' + (1 - k * 0.05) + ')';
      });
      notiLista.style.height = (n ? H + (Math.min(n, 3) - 1) * NOTI_CAPA : 0) + 'px';
    }
  }
  function notiProgramar(it) {
    clearTimeout(it.timer);
    if (notiExp || it.abierta || it.p || it.cerrado || !(it.total > 0)) return;
    it.timer = setTimeout(() => notiQuitar(it), it.total);
  }
  // quita una notificación. op: { ya: sin animación, modo: 'lado' | 'limpiar', sinOrden: no recolocar las demás, retardo: ms }
  function notiQuitar(it, op) {
    if (!it || it.cerrado) return;
    op = op || {};
    it.cerrado = true; clearTimeout(it.timer); clearTimeout(it.lp);
    const exp = notiExp, i = notiItems.indexOf(it);
    if (i >= 0) notiItems.splice(i, 1);
    const w = it.w, c = it.card;
    c.style.pointerEvents = 'none';
    if (op.ya || sinMovimiento() || !c.animate) w.remove();
    else {
      let kf;
      if (op.modo === 'lado') kf = { transform: 'translateX(' + (it.dir < 0 ? '-' : '') + '110%)', opacity: 0 };
      else if (op.modo === 'limpiar') kf = { transform: 'translateY(-18px) scale(0.96)', opacity: 0 };
      else if (exp) kf = { transform: 'scale(0.94)', opacity: 0 };
      else if (i > 0) kf = { opacity: 0 }; // una de atrás: se desvanece donde está
      else kf = { transform: 'translateY(-140%)', opacity: 0 }; // la de enfrente: sube y se va (desde donde esté, también tras deslizarla)
      const an = c.animate(kf, { duration: op.modo === 'limpiar' ? 240 : 300, delay: op.retardo || 0, easing: 'cubic-bezier(0.4,0,1,1)', fill: 'forwards' });
      an.onfinish = () => w.remove();
    }
    if (op.sinOrden) return;
    if (!notiItems.length) notiExp = false;
    notiOrdenar();
  }
  function notiLimpiar() {
    const lista = notiItems.slice();
    lista.forEach((it, k) => notiQuitar(it, { modo: 'limpiar', sinOrden: true, retardo: k * 30 }));
    notiExp = false;
    notiOrdenar();
  }
  function notiExpandir() {
    if (notiExp || notiItems.length < 2) return;
    notiExp = true;
    notiItems.forEach((it) => clearTimeout(it.timer));
    notiOrdenar();
  }
  function notiColapsar() {
    if (!notiExp) return;
    notiExp = false;
    notiItems.forEach((it) => notiCerrarAcc(it, true));
    if (notiScroll) notiScroll.scrollTop = 0;
    notiOrdenar();
    notiItems.forEach(notiProgramar);
  }
  function notiPuedeAbrir(it) { return !!(it.acc && !it.abierta && !it.cerrado && (notiExp || notiItems.length === 1)); }
  function notiAbrirAcc(it) {
    if (!it.acc || it.abierta || it.cerrado) return;
    notiItems.forEach((o) => { if (o !== it) notiCerrarAcc(o, true); });
    it.h = notiAlto(it, true); // altura que tendrá con los botones; el cambio se anima por CSS
    it.abierta = true; clearTimeout(it.timer);
    it.card.classList.add('tg-abierta'); it.acc.setAttribute('aria-hidden', 'false');
    notiOrdenar();
  }
  function notiCerrarAcc(it, sinOrden) {
    if (!it.abierta) return;
    it.h = notiAlto(it, false);
    it.abierta = false;
    it.card.classList.remove('tg-abierta'); it.acc.setAttribute('aria-hidden', 'true');
    if (!sinOrden) notiOrdenar();
    notiProgramar(it);
  }
  function notiTarjeta(o) {
    const w = document.createElement('div'); w.className = 'tg-noti-w';
    const c = document.createElement('div'); c.className = 'tg-noti'; c.setAttribute('role', 'status');
    const cab = document.createElement('div'); cab.className = 'tg-noti-cab';
    const tx = document.createElement('div'); tx.className = 'tg-noti-tx';
    const fila = document.createElement('div'); fila.className = 'tg-noti-fila';
    const tit = document.createElement('span'); tit.className = 'tg-noti-tit'; tit.textContent = o.titulo || 'Gemini Vibes';
    const hora = document.createElement('span'); hora.className = 'tg-noti-hora'; hora.textContent = o.hora || 'ahora';
    fila.appendChild(tit); fila.appendChild(hora);
    const msg = document.createElement('div'); msg.className = 'tg-noti-msg'; msg.textContent = o.texto || '';
    tx.appendChild(fila); if (o.texto) tx.appendChild(msg);
    cab.appendChild(notiIcono(o.icono || window.__tgIconoCache || urlLogoGemini())); cab.appendChild(tx);
    c.appendChild(cab);
    const acciones = Array.isArray(o.acciones) ? o.acciones.filter((a) => a && typeof a === 'object').slice(0, 4) : [];
    let acc = null;
    if (acciones.length) { acc = document.createElement('div'); acc.className = 'tg-noti-acc'; acc.setAttribute('aria-hidden', 'true'); c.appendChild(acc); }
    w.appendChild(c);
    const it = {
      o, w, card: c, acc, id: (o.id !== undefined && o.id !== null) ? String(o.id) : '',
      total: (o.duracion === undefined || o.duracion === null) ? 4000 : Number(o.duracion),
      timer: 0, lp: 0, p: null, h: 0, dir: 1, abierta: false, cerrado: false
    };
    acciones.forEach((a) => {
      const bt = document.createElement('button'); bt.type = 'button'; bt.textContent = String(a.texto || a.titulo || 'Acción');
      if (a.destructiva) bt.className = 'tg-dest';
      bt.addEventListener('click', (e) => {
        e.stopPropagation();
        try { if (typeof a.onClick === 'function') a.onClick(); } catch (x) { /* nada */ }
        if (a.cerrar !== false) notiQuitar(it);
      });
      acc.appendChild(bt);
    });

    // gestos: toque (expande la pila / ejecuta onClick), mantener (abre las acciones), deslizar (descartar)
    const esFrente = () => notiItems[0] === it;
    const reponer = () => { c.style.transform = ''; c.style.opacity = ''; };
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    c.addEventListener('pointerdown', (e) => {
      if (it.cerrado || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (e.target.closest && e.target.closest('.tg-noti-acc button')) return; // los botones de acciones van aparte
      it.p = { x: e.clientX, y: e.clientY, dx: 0, dy: 0, mov: false, largo: false };
      clearTimeout(it.timer); clearTimeout(it.lp);
      c.style.transition = 'none';
      try { c.setPointerCapture(e.pointerId); } catch (x) { /* nada */ }
      if (notiPuedeAbrir(it)) it.lp = setTimeout(() => {
        if (!it.p || it.p.mov || !notiPuedeAbrir(it)) return;
        it.p.largo = true;
        try { if (navigator.vibrate) navigator.vibrate(12); } catch (x) { /* nada */ }
        notiAbrirAcc(it);
      }, 450);
    });
    c.addEventListener('pointermove', (e) => {
      const p = it.p; if (!p) return;
      p.dx = e.clientX - p.x; p.dy = e.clientY - p.y;
      if (!p.mov && Math.hypot(p.dx, p.dy) > 8) { p.mov = true; clearTimeout(it.lp); }
      if (!p.mov || p.largo) return;
      if (notiExp) { c.style.transform = 'translateX(' + p.dx + 'px)'; c.style.opacity = String(Math.max(0.25, 1 - Math.abs(p.dx) / 260)); }
      else if (esFrente()) c.style.transform = 'translateY(' + Math.min(0, p.dy) + 'px)';
    });
    const soltar = (cancelado) => {
      const p = it.p; if (!p) return;
      it.p = null; clearTimeout(it.lp); c.style.transition = '';
      if (it.cerrado) return;
      if (cancelado || p.largo) { reponer(); notiProgramar(it); return; }
      if (notiExp && Math.abs(p.dx) > 70) { it.dir = p.dx < 0 ? -1 : 1; notiQuitar(it, { modo: 'lado' }); return; }
      if (!notiExp && esFrente() && p.dy < -24) { notiQuitar(it); return; }
      reponer();
      if (!p.mov) {
        if (!notiExp && notiItems.length > 1) { notiExpandir(); return; }
        if (it.abierta) { notiCerrarAcc(it); return; }
        if (typeof o.onClick === 'function') { try { o.onClick(); } catch (x) { /* nada */ } notiQuitar(it); return; }
      }
      notiProgramar(it);
    };
    c.addEventListener('pointerup', () => soltar(false)); c.addEventListener('pointercancel', () => soltar(true));
    return it;
  }
  function notiMostrar(o) {
    notiCrear();
    const id = (o.id !== undefined && o.id !== null) ? String(o.id) : '';
    if (id) notiItems.slice().forEach((it) => { if (it.id === id) notiQuitar(it, { ya: true, sinOrden: true }); });
    while (notiItems.length >= NOTI_MAX) notiQuitar(notiItems[notiItems.length - 1], { ya: true, sinOrden: true });
    if (!notiExp) notiItems.forEach((it) => notiCerrarAcc(it, true)); // con la pila plegada no se queda ninguna abierta detrás
    const it = notiTarjeta(o);
    it.w.style.transition = 'none'; // la nueva aparece ya colocada; solo se animan las demás al bajar un puesto
    notiLista.appendChild(it.w);
    it.h = notiAlto(it, false);
    notiItems.unshift(it);
    notiOrdenar();
    void it.w.offsetHeight;
    it.w.style.transition = '';
    if (!sinMovimiento() && it.card.animate) it.card.animate([{ transform: 'translateY(-130%) scale(0.96)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(0.22,1.15,0.36,1)', fill: 'backwards' });
    notiProgramar(it);
  }
  function notificar(a, b, c) {
    let o;
    if (a && typeof a === 'object') o = a;
    else if (typeof b === 'string') o = Object.assign({}, c, { titulo: a, texto: b });
    else o = { texto: String(a === undefined || a === null ? '' : a) };
    if (pantallaBloqueada) { notiCola.push(o); return; } // bienvenida / bloqueo: espera a que se desbloquee
    notiMostrar(o);
  }
  window.tgNotificar = notificar;
  window.tgNotificarLimpiar = notiLimpiar;
  // Reemplaza los avisos (snackbar) de Gemini por notificaciones de la extensión
  (function () {
    const css = document.createElement('style');
    css.textContent = 'mat-snack-bar-container,.cdk-overlay-pane:has(>mat-snack-bar-container){opacity:0!important;pointer-events:none!important;}';
    (document.head || document.documentElement).appendChild(css);
    const vistos = new WeakSet();
    let t = 0;
    function escanear() {
      document.querySelectorAll('mat-snack-bar-container').forEach((cont) => {
        if (vistos.has(cont)) return;
        const lab = cont.querySelector('[data-test-id="label"]');
        const texto = lab && lab.textContent.replace(/\s+/g, ' ').trim();
        if (!texto) return;
        vistos.add(cont);
        const a = cont.querySelector('[data-test-id="action"]');
        const btn = a && (a.tagName === 'BUTTON' ? a : (a.querySelector('button') || a));
        const nombre = btn && btn.textContent.replace(/\s+/g, ' ').trim();
        notificar({
          texto: texto, duracion: 6000,
          acciones: nombre ? [{ texto: nombre, onClick: () => { try { btn.click(); } catch (x) { /* nada */ } } }] : undefined
        });
      });
    }
    new MutationObserver((ms) => {
      for (const m of ms) for (const n of m.addedNodes) {
        if (n.nodeType === 1 && ((n.closest && n.closest('mat-snack-bar-container')) || (n.querySelector && n.querySelector('mat-snack-bar-container')))) {
          clearTimeout(t); t = setTimeout(escanear, 60); return;
        }
      }
    }).observe(document.documentElement, { childList: true, subtree: true });
  })();
  document.addEventListener('tg-bloqueo-cambio', () => {
    if (pantallaBloqueada || !notiCola.length) return;
    setTimeout(() => { while (notiCola.length && !pantallaBloqueada) notiMostrar(notiCola.shift()); }, 600);
  });
  // pila expandida: tocar fuera de ellas (o Esc) la pliega; al cambiar el tamaño de la ventana se vuelven a medir
  document.addEventListener('pointerdown', (e) => {
    if (!notiExp) return;
    const t = e.target;
    if (t && t.closest && t.closest('#tg-notis')) return;
    notiColapsar();
  }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && notiExp) notiColapsar(); });
  let notiRz = 0;
