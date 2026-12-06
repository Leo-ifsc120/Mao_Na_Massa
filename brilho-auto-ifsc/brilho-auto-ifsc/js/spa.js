// Cap. 7, pp. 106–107 — SPA com Bootstrap baseada em ocultação (.collapse).
// As seções existem no HTML; os dados são renderizados sob demanda (DOM, cap. 2).
const rotas = {
  dashboard: {titulo:'Dashboard', tela:dashboard},
  ordens: {titulo:'Ordens de serviço', tela:orders},
  agenda: {titulo:'Agendamentos', tela:appointments},
  fila: {titulo:'Fila de lavação', tela:queue},
  clientes: {titulo:'Clientes', tela:clients},
  veiculos: {titulo:'Veículos', tela:cars},
  servicos: {titulo:'Serviços', tela:services},
  fidelidade: {titulo:'Programa de fidelidade', tela:loyalty},
  backup: {titulo:'Backup REST', tela:telaBackup}
};
let current = 'dashboard';
function rotaValida(page) {return Object.hasOwn(rotas,page) ? page : 'dashboard';}
function limparTelas() {
  document.querySelectorAll('.tela').forEach(tela=>{
    tela.classList.remove('show');
    tela.innerHTML = '';
    tela.setAttribute('aria-hidden','true');
  });
}
function render() {
  limparTelas();
  if (!Auth.autenticado()) return;
  const tela = document.getElementById('tela-'+current);
  tela.innerHTML = rotas[current].tela();
  tela.classList.add('show');
  tela.setAttribute('aria-hidden','false');
}
function exibirRota() {
  if (!Auth.autenticado()) {limparTelas();return;}
  const page = rotaValida(location.hash.slice(1));
  if (location.hash !== '#'+page) history.replaceState(null,'','#'+page);
  if (current !== page) closeModal();
  current = page;
  document.querySelectorAll('.nav button[data-page]').forEach(button=>{
    const ativa = button.dataset.page===page;
    button.classList.toggle('active',ativa);
    if (ativa) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  document.getElementById('crumb').textContent = '/ '+rotas[page].titulo;
  render();
}
function go(page) {
  if (!Auth.autenticado()) return;
  page = rotaValida(page);
  if (location.hash !== '#'+page) location.hash = page;
  else exibirRota();
}
document.querySelectorAll('.nav button[data-page]').forEach(button=>{
  button.addEventListener('click',()=>{
    go(button.dataset.page);
    const menu=document.getElementById('menu');
    if (window.innerWidth<768 && menu.classList.contains('show')) bootstrap.Collapse.getOrCreateInstance(menu,{toggle:false}).hide();
  });
});
window.addEventListener('hashchange',exibirRota);
exibirRota();
