// Cap. 7 e 8 — estado da SPA, JSON, requisição assíncrona e armazenamento local.
const CHAVE_DADOS = 'brilho-auto-dados-v1';
const categoriasJSON = {PEQUENO:'Pequeno', MEDIO:'Médio', GRANDE:'Grande', MOTO:'Moto', PADRAO:'Padrão'};
function normalizarJSON(dados) {
  const procurar = (lista, id) => lista.find(x => x.id === id);
  return {
    clientes: dados.clientes.map(c => ({...c, tipo:c.tipo === 'fisica' ? 'Pessoa física' : 'Pessoa jurídica', pontos:dados.pontuacoes.find(p => p.id_cliente === c.id)?.quantidade || 0})),
    veiculos: dados.veiculos.map(v => {
      const modelo = procurar(dados.modelos,v.id_modelo);
      return {...v, cliente:v.id_cliente, modelo:modelo.descricao, marca:procurar(dados.marcas,modelo.id_marca).nome, cor:procurar(dados.cores,v.id_cor).nome, categoria:categoriasJSON[modelo.categoria]};
    }),
    servicos: dados.servicos.map(s => ({...s,categoria:categoriasJSON[s.categoria],icone:'✧'})),
    ordens: dados.ordens_servico.map(o => {
      const itens = dados.itens_os.filter(i => i.id_ordem_servico === o.id);
      return {...o,veiculo:o.id_veiculo,servico:itens.map(i=>procurar(dados.servicos,i.id_servico).descricao).join(' + '),id_servico:itens[0]?.id_servico,ids_servicos:itens.map(i=>i.id_servico),pointsAdded:o.status==='FECHADA'};
    }),
    agenda: dados.agendamentos || []
  };
}
function snapshotValido(s) {
  if (!s || !s.db || !Number.isSafeInteger(s.nextId) || s.nextId < 1) return false;
  if (!Object.keys(db).every(k => Array.isArray(s.db[k]))) return false;
  const d = s.db;
  if (!Object.keys(db).every(k => d[k].every(x => x && Number.isSafeInteger(x.id)) && new Set(d[k].map(x=>x.id)).size===d[k].length)) return false;
  return d.clientes.every(c=>typeof c.nome==='string' && Number.isFinite(c.pontos)) && d.veiculos.every(v=>d.clientes.some(c=>c.id===v.cliente) && categoriasVeiculo.includes(v.categoria)) && d.servicos.every(s=>typeof s.descricao==='string' && Number.isFinite(s.valor) && Number.isFinite(s.pontos)) && d.ordens.every(o=>d.veiculos.some(v=>v.id===o.veiculo) && statusOrdem.includes(o.status) && Number.isFinite(o.total) && typeof o.servico==='string') && d.agenda.every(a=>d.veiculos.some(v=>v.id===a.veiculo) && d.servicos.some(s=>s.id===a.servico) && d.clientes.some(c=>c.id===a.cliente));
}
function aplicarSnapshot(s) {
  if (!snapshotValido(s)) throw new Error('Estrutura de dados inválida.');
  Object.keys(db).forEach(k=>{db[k]=s.db[k];});
  nextId = Math.max(200,s.nextId,...db.ordens.map(o=>o.id+1),...db.agenda.map(a=>a.id+1));
}
function obterSnapshot() { return {db, nextId}; }
async function carregarDados(dadosIniciais) {
  let raw;
  try { raw = localStorage.getItem(CHAVE_DADOS); } catch(e) { console.warn(e); }
  if (raw) {
    try { aplicarSnapshot(JSON.parse(raw)); return; }
    catch(e) { console.warn('Dados locais inválidos.',e); alert('Dados locais inválidos; usando a base inicial.'); }
  }
  aplicarSnapshot({db:normalizarJSON(dadosIniciais),nextId:200});
}
function salvarDados() {
  try { localStorage.setItem(CHAVE_DADOS, JSON.stringify(obterSnapshot())); return true; }
  catch (erro) { console.error(erro); alert('Não foi possível gravar os dados locais.'); return false; }
}
