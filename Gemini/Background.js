// Gemini Vibes (segundo plano): cuando el reproductor pide «Descargar», detecta la descarga del navegador, baja el archivo
// con los permisos de la extensión (sin CORS), se lo pasa a la página en trozos para que lo guarde en su caché y,
// cuando la página confirma que quedó guardado, borra la copia que dejó el navegador en el dispositivo.
let armado = null; // { puerto, t, id }

function enviar(a, msg) { try { a.puerto.postMessage(msg); } catch (e) { /* la página ya se fue */ } }
function pedir(fn) { return new Promise((ok) => { try { fn(() => { void chrome.runtime.lastError; ok(); }); } catch (e) { ok(); } }); }
async function borrarDescarga(id) { // quita la descarga del dispositivo y de la lista del navegador
  await pedir((cb) => chrome.downloads.cancel(id, cb));
  await pedir((cb) => chrome.downloads.removeFile(id, cb));
  await pedir((cb) => chrome.downloads.erase({ id: id }, cb));
}
function aBase64(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
function unir(partes, n) {
  const u8 = new Uint8Array(n); let o = 0;
  partes.forEach((p) => { u8.set(p, o); o += p.length; });
  return u8;
}

async function traer(a, item) {
  const urls = [item.finalUrl, item.url].filter((u, i, v) => u && /^https:/i.test(u) && v.indexOf(u) === i);
  let r = null, motivo = 'sin enlace';
  for (const u of urls) {
    try { const x = await fetch(u, { credentials: 'include' }); if (x.ok) { r = x; break; } motivo = 'HTTP ' + x.status; }
    catch (e) { motivo = String(e); }
  }
  if (!r) { enviar(a, { t: 'error', msg: motivo }); return; }
  const mime = (r.headers.get('content-type') || '').split(';')[0], total = Number(r.headers.get('content-length')) || 0;
  if (/text\/html/i.test(mime) || !r.body) { enviar(a, { t: 'error', msg: 'respuesta no válida' }); return; }
  enviar(a, { t: 'inicio', total: total });
  const rd = r.body.getReader();
  let buf = [], bn = 0, n = 0, ultima = 0;
  const soltar = () => { if (!bn) return; enviar(a, { t: 'dato', b: aBase64(unir(buf, bn)) }); buf = []; bn = 0; };
  for (;;) {
    const x = await rd.read();
    if (x.done) break;
    buf.push(x.value); bn += x.value.length; n += x.value.length;
    if (bn >= 262144) soltar();
    const ahora = Date.now();
    if (ahora - ultima > 200) { ultima = ahora; enviar(a, { t: 'prog', n: n, total: total }); }
  }
  soltar();
  enviar(a, { t: 'fin', mime: mime, n: n });
}

chrome.runtime.onConnect.addListener((puerto) => {
  if (puerto.name !== 'tg-descarga') return;
  puerto.onMessage.addListener((m) => {
    if (m && m.t === 'armar') armado = { puerto: puerto, t: Date.now(), id: null };
    else if (m && m.t === 'guardado' && armado && armado.puerto === puerto && armado.id !== null) { const id = armado.id; armado = null; borrarDescarga(id); } // ya está en la caché: se borra del dispositivo
  });
  puerto.onDisconnect.addListener(() => { if (armado && armado.puerto === puerto) armado = null; });
});

chrome.downloads.onCreated.addListener((item) => {
  const a = armado;
  if (!a || a.id !== null || Date.now() - a.t > 20000) return; // solo la descarga que acaba de pedir el reproductor
  if (!/gemini\.google\.com|usercontent\.google\.com|drive\.google\.com|googleusercontent\.com/i.test([item.url, item.finalUrl, item.referrer].join(' '))) return;
  a.id = item.id;
  traer(a, item).catch((e) => enviar(a, { t: 'error', msg: String(e) }));
});