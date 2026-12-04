const CONTROLLER_URL = 'https://ziuapad.vercel.app/';

(() => {
  const overlay = document.getElementById('qrOverlay');
  const canvas = document.getElementById('qrCanvas');
  const link = document.getElementById('qrLink');
  let wasConnected = false;

  link.textContent = CONTROLLER_URL.replace(/^https:\/\//, '').replace(/\/$/, '');
  QR.draw(canvas, CONTROLLER_URL);

  function openQr() {
    overlay.classList.remove('hidden');
    wasConnected = Pad.fresh();
  }

  function closeQr() {
    overlay.classList.add('hidden');
  }

  document.getElementById('openQr').addEventListener('click', e => {
    e.currentTarget.blur();
    openQr();
  });
  document.getElementById('closeQr').addEventListener('click', closeQr);
  overlay.addEventListener('click', e => {
    if (e.target === overlay) closeQr();
  });

  addEventListener('keydown', e => {
    if (overlay.classList.contains('hidden')) return;
    if (e.code === 'Escape' || e.code === 'Enter') closeQr();
    e.stopImmediatePropagation();
    e.preventDefault();
  }, true);

  setInterval(() => {
    if (overlay.classList.contains('hidden')) return;
    const now = Pad.fresh();
    if (now && !wasConnected) closeQr();
    wasConnected = now;
  }, 300);
})();
