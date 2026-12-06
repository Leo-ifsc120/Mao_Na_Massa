// Cap. 8 — Fetch, Promises, async/await, Axios e métodos HTTP.
// Fetch é nativo; Axios é carregado se instalado pelo npm no servidor local.
function buscarJSON(url) {
  return fetch(url).then(resposta => {
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    return resposta.json();
  });
}
async function requisicaoREST(url, metodo = 'GET', dados) {
  const opcoes = {method: metodo, headers: {'Accept': 'application/json'}};
  if (dados !== undefined) {
    opcoes.headers['Content-Type'] = 'application/json';
    opcoes.body = JSON.stringify(dados);
  }
  const resposta = await fetch(url, opcoes);
  if (!resposta.ok) {
    const erro = new Error(`HTTP ${resposta.status}`);
    erro.status = resposta.status;
    throw erro;
  }
  return resposta.status === 204 ? null : resposta.json();
}
// O script local é opcional: se indisponível, Fetch mantém todas as funções.
let carregamentoAxios;
function carregarAxios() {
  if (window.axios) return Promise.resolve(true);
  if (!carregamentoAxios) carregamentoAxios = new Promise(resolve => {
    const script = document.createElement('script');
    script.src = './vendor/axios.min.js';
    script.onload = () => resolve(Boolean(window.axios));
    script.onerror = () => {carregamentoAxios = null; resolve(false);};
    document.head.appendChild(script);
  });
  return carregamentoAxios;
}
async function getComAxios(url) {
  if (await carregarAxios()) {
    try { return (await window.axios.get(url)).data; }
    catch (e) { e.status = e.response?.status; throw e; }
  }
  return requisicaoREST(url);
}
async function postComAxios(url, dados) {
  if (await carregarAxios()) {
    try { return (await window.axios.post(url, dados)).data; }
    catch (e) { e.status = e.response?.status; throw e; }
  }
  return requisicaoREST(url, 'POST', dados);
}
