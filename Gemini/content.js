// Gemini Vibes — content.js de transición (Kernel 7)
// Para apps antiguas con Kernel 6: muestra la advertencia obligatoria de actualizar la app a Kernel 7.
const TG_KERNEL = 7;
const TG_FIX = 0;
const TG_VERSION = '0.7';
const TG_NOTAS_VERSION = `Actualización obligatoria de la app a Kernel 7.`;

(function () {
  if (window.__tgKernel7Aviso) return;
  window.__tgKernel7Aviso = true;

  function mostrarAviso() {
    if (document.getElementById('tg-kernel7-aviso')) return;
    const overlay = document.createElement('div');
    overlay.id = 'tg-kernel7-aviso';
    overlay.style.cssText = [
      'position:fixed', 'inset:0', 'z-index:2147483647',
      'display:flex', 'align-items:center', 'justify-content:center',
      'background:rgba(10,10,14,0.88)', 'backdrop-filter:blur(12px)',
      '-webkit-backdrop-filter:blur(12px)', 'padding:24px',
      'font-family:system-ui,-apple-system,sans-serif', 'color:#fff'
    ].join(';');

    const card = document.createElement('div');
    card.style.cssText = [
      'max-width:420px', 'width:100%', 'background:#18181f',
      'border:1px solid rgba(255,255,255,0.14)', 'border-radius:20px',
      'padding:24px', 'text-align:center', 'box-shadow:0 20px 50px rgba(0,0,0,0.6)'
    ].join(';');

    const title = document.createElement('h2');
    title.textContent = 'Actualización requerida (Kernel 7)';
    title.style.cssText = 'margin:0 0 12px;font-size:20px;font-weight:700;color:#fff;';

    const msg = document.createElement('p');
    msg.textContent = 'Esta versión de la app usa Kernel 6 y ya no es compatible con las nuevas actualizaciones de Gemini Vibes. Descarga e instala la nueva versión de la app con Kernel 7 desde GitHub.';
    msg.style.cssText = 'margin:0 0 20px;font-size:14px;line-height:1.5;color:rgba(255,255,255,0.82);';

    const btn = document.createElement('button');
    btn.textContent = 'Descargar nueva versión (GitHub)';
    btn.style.cssText = [
      'width:100%', 'padding:12px 16px', 'border:0', 'border-radius:12px',
      'background:#4f8cff', 'color:#fff', 'font-size:14px', 'font-weight:600',
      'cursor:pointer'
    ].join(';');
    btn.addEventListener('click', () => {
      const url = 'https://github.com/JuanDaCol07/gemini-vibe-script-content/releases';
      if (window.flutter_inappwebview && window.flutter_inappwebview.callHandler) {
        window.flutter_inappwebview.callHandler('tgAbrirEnlace', url);
      } else {
        window.open(url, '_blank');
      }
    });

    card.appendChild(title);
    card.appendChild(msg);
    card.appendChild(btn);
    overlay.appendChild(card);
    (document.body || document.documentElement).appendChild(overlay);
  }

  if (document.body) mostrarAviso();
  else document.addEventListener('DOMContentLoaded', mostrarAviso, { once: true });
})();
