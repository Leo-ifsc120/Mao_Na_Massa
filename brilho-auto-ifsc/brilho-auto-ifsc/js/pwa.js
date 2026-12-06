// Instalação e registro do service worker, independentes da SPA.
const instalar = document.getElementById('install-app');
const estadoPWA = document.getElementById('pwa-status');
let pedidoInstalacao = null;
const instalada = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function atualizarInstalacao() { instalar.hidden = instalada(); }
window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  pedidoInstalacao = event;
  atualizarInstalacao();
});
instalar.addEventListener('click', async () => {
  if (!window.isSecureContext || location.protocol === 'file:') {
    alert('Abra pelo Live Server em localhost ou por HTTPS para instalar.'); return;
  }
  if (!pedidoInstalacao) {
    alert('Use a opção Instalar aplicativo no menu do Chrome ou Edge, quando disponível. Se ainda não aparecer, aguarde o carregamento e atualize a página.'); return;
  }
  const pedido = pedidoInstalacao;
  pedidoInstalacao = null;
  try { await pedido.prompt(); await pedido.userChoice; }
  catch (error) { console.warn('Instalação indisponível.', error); }
});
window.addEventListener('appinstalled', () => {
  pedidoInstalacao = null; instalar.hidden = true;
});
matchMedia('(display-mode: standalone)').addEventListener('change', atualizarInstalacao);
atualizarInstalacao();
if ('serviceWorker' in navigator && window.isSecureContext && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').then(async () => {
    await navigator.serviceWorker.ready;
    estadoPWA.textContent = 'Disponível offline';
  }).catch(error => {
    console.error('Falha ao registrar o service worker:', error);
    estadoPWA.textContent = 'Modo offline indisponível';
  });
} else { estadoPWA.textContent = 'Use localhost ou HTTPS'; }
