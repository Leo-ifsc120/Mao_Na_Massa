// Cap. 2 — JavaScript: estado, validação e regras de negócio.
// Estado compartilhado: preenchido pelo Fetch ao iniciar a aplicação.
const db = {clientes: [], veiculos: [], servicos: [], ordens: [], agenda: []};
const money=v=>v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"}), getClient=id=>db.clientes.find(x=>x.id==id)?.nome||"Cliente", getCar=id=>db.veiculos.find(x=>x.id==id), getService=id=>db.servicos.find(x=>x.id==id);
const categoriasVeiculo = ["Pequeno", "Médio", "Grande", "Moto"];
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
}
function opcoesCategoria(atual = "") {
  return '<option value="" disabled '+(!atual?'selected':'')+'>Selecione o tamanho</option>' + categoriasVeiculo.map(c => `<option ${c===atual?'selected':''}>${c}</option>`).join("");
}
// Serviços Padrão são comuns aos três tamanhos de carro; motos têm catálogo próprio.
function servicoCompativel(veiculo, servico) {
  return Boolean(veiculo && servico && categoriasVeiculo.includes(veiculo.categoria) &&
    (servico.categoria === veiculo.categoria || (servico.categoria === "Padrão" && veiculo.categoria !== "Moto")));
}
function servicosPorVeiculo(idVeiculo) {
  const veiculo = getCar(idVeiculo);
  return db.servicos.filter(servico => servicoCompativel(veiculo, servico));
}
function opcoesVeiculo(clientId = null) {
  return '<option value="">Selecione o veículo</option>' + db.veiculos.filter(v => clientId === null || v.cliente === Number(clientId)).map(v => `<option value="${v.id}">${escapeHTML(v.placa)} · ${escapeHTML(v.modelo)} · ${escapeHTML(v.categoria)} — ${escapeHTML(getClient(v.cliente))}</option>`).join("");
}
function atualizarServicosPorVeiculo() {
  const f = document.getElementById("dataform");
  const veiculo = getCar(f.elements.veiculo.value);
  const select = f.elements.servico;
  const lista = veiculo ? servicosPorVeiculo(veiculo.id) : [];
  select.innerHTML = `<option value="">${!veiculo ? 'Selecione o veículo primeiro' : lista.length ? 'Selecione um serviço compatível' : 'Nenhum serviço compatível cadastrado'}</option>` + lista.map(s => `<option value="${s.id}">${escapeHTML(s.descricao)} — ${money(s.valor)} (${escapeHTML(s.categoria)})</option>`).join("");
  select.disabled = lista.length === 0;
  f.querySelector('[type="submit"]').disabled = lista.length === 0;
  document.getElementById('categoria-veiculo').textContent = veiculo ? `Tamanho: ${veiculo.categoria} · ${lista.length} serviço(s) compatível(is).` : 'Selecione um veículo para consultar os serviços disponíveis.';
}
function configurarFiltroServicos() {
  const f = document.getElementById("dataform");
  f.elements.veiculo.addEventListener('change', atualizarServicosPorVeiculo);
  atualizarServicosPorVeiculo();
}
const avisoCategoria = '<div class="notice field full" id="categoria-veiculo" role="status" aria-live="polite"></div>';
let nextId=200;
const statusOrdem = ["ABERTA", "EM ANDAMENTO", "FECHADA", "CANCELADA"];
// Somente administradores podem alterar ordens fechadas; canceladas permanecem bloqueadas.
function statusFinal(status) { return status === "CANCELADA"; }
function podeAlterarStatus(o) {
  return Auth.autenticado() && !statusFinal(o.status) && (o.status !== "FECHADA" || Auth.administrador());
}
// CPF/CNPJ: o documento depende do tipo do cliente (DOM, cap. 2).
function tipoDocumento(tipo) {
  return tipo === "Pessoa física" ? "cpf" : tipo === "Pessoa jurídica" ? "cnpj" : null;
}
function digitosDocumento(valor) {
  return String(valor ?? "").replace(/\D/g, "");
}
function formatarDocumento(tipo, valor) {
  const d = digitosDocumento(valor);
  if (tipo === "Pessoa física" && d.length === 11)
    return d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  if (tipo === "Pessoa jurídica" && d.length === 14)
    return d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  return d;
}
function documentoCliente(c) {
  const campo = tipoDocumento(c.tipo);
  return campo ? formatarDocumento(c.tipo, c[campo]) : "";
}
function documentoValido(tipo, valor) {
  const campo = tipoDocumento(tipo);
  // Validação de formato e quantidade de dígitos, sem consulta ou validação fiscal.
  return campo !== null && /^[0-9.\/-]+$/.test(String(valor)) &&
    digitosDocumento(valor).length === (campo === "cpf" ? 11 : 14);
}
function configurarDocumentoCliente(cliente) {
  const f = document.getElementById("dataform");
  const campo = f.elements.documento;
  const label = document.querySelector('label[for="campo-documento"]');
  function atualizar(valor) {
    const tipo = f.elements.tipo.value;
    const fisica = tipo === "Pessoa física";
    label.textContent = fisica ? "CPF" : "CNPJ";
    campo.placeholder = fisica ? "000.000.000-00" : "00.000.000/0000-00";
    campo.maxLength = fisica ? 14 : 18;
    campo.value = valor;
    campo.setCustomValidity("");
  }
  campo.inputMode = "numeric";
  atualizar(cliente ? documentoCliente(cliente) : "");
  f.elements.tipo.addEventListener("change", () => atualizar(""));
  campo.addEventListener("input", () => campo.setCustomValidity(""));
  campo.addEventListener("blur", () => {
    if (documentoValido(f.elements.tipo.value, campo.value))
      campo.value = formatarDocumento(f.elements.tipo.value, campo.value);
  });
}
function formularioCliente(c = null) {
  if (!Auth.autenticado()) return;
  const tipo = c?.tipo || "Pessoa física";
  form({title:c ? "Editar cliente" : "Novo cliente", inputs:
    inp("Nome completo / Razão social", "nome", c?.nome || "") +
    inp("Celular", "celular", c?.celular || "") +
    inp("E-mail", "email", c?.email || "", "email") +
    sel("Tipo de cadastro", "tipo", ["Pessoa física", "Pessoa jurídica"].map(t => `<option ${t===tipo?"selected":""}>${t}</option>`).join("")) +
    inp("CPF/CNPJ", "documento", "", "text", true)
  }, () => c ? updateClient(c.id) : saveClient());
  configurarDocumentoCliente(c);
}
function dadosClienteFormulario() {
  const formCliente = document.getElementById("dataform");
  const f = new FormData(formCliente);
  const tipo = f.get("tipo"), valor = String(f.get("documento") || "").trim();
  const campo = tipoDocumento(tipo);
  if (!documentoValido(tipo, valor)) {
    const input = formCliente.elements.documento;
    input.setCustomValidity(campo === "cpf" ? "Informe um CPF com 11 dígitos." : "Informe um CNPJ com 14 dígitos.");
    input.reportValidity();
    return null;
  }
  return {nome:f.get("nome"), celular:f.get("celular"), email:f.get("email"), tipo,
    [campo]:formatarDocumento(tipo, valor)};
}
function openClient() { formularioCliente(); }
function saveClient() {
  if (!Auth.autenticado()) return;
  const dados = dadosClienteFormulario();
  if (!dados) return;
  db.clientes.push({id:Math.max(0,...db.clientes.map(c=>c.id))+1, ...dados, pontos:0});
  salvarDados(); closeModal(); render();
}
function editClient(id) {
  const c = db.clientes.find(x => x.id === id);
  if (c) formularioCliente(c);
}
function updateClient(id) {
  if (!Auth.autenticado()) return;
  const c = db.clientes.find(x => x.id === id);
  if (!c) return;
  const dados = dadosClienteFormulario();
  if (!dados) return;
  // Remove o documento incompatível quando o tipo é alterado.
  delete c.cpf; delete c.cnpj;
  Object.assign(c, dados);
  salvarDados(); closeModal(); render();
}
function openCar(){form({title:"Novo veículo",inputs:inp("Placa","placa")+inp("Modelo","modelo")+inp("Marca","marca")+inp("Cor","cor")+sel("Proprietário","cliente",db.clientes.map(c=>`<option value="${c.id}">${escapeHTML(c.nome)}</option>`).join(""),true)+sel("Categoria de tamanho","categoria",opcoesCategoria())},()=>saveCar())}
function saveCar(){ if(!Auth.autenticado())return;let f=new FormData(document.getElementById("dataform"));if(!categoriasVeiculo.includes(f.get("categoria")))return alert("Selecione uma categoria válida.");db.veiculos.push({id:Math.max(0,...db.veiculos.map(c=>c.id))+1,placa:f.get("placa").toUpperCase(),modelo:f.get("modelo"),marca:f.get("marca"),cor:f.get("cor"),cliente:+f.get("cliente"),categoria:f.get("categoria")});salvarDados();closeModal();render()}
function editCar(id){let c=db.veiculos.find(x=>x.id===id);form({title:"Editar veículo",inputs:inp("Placa","placa",c.placa)+inp("Modelo","modelo",c.modelo)+inp("Marca","marca",c.marca)+inp("Cor","cor",c.cor)+sel("Proprietário","cliente",db.clientes.map(x=>`<option value="${x.id}" ${x.id===c.cliente?"selected":""}>${escapeHTML(x.nome)}</option>`).join(""),true)+sel("Categoria de tamanho","categoria",opcoesCategoria(c.categoria))},()=>updateCar(id))}
function updateCar(id){ if(!Auth.autenticado())return;let f=new FormData(document.getElementById("dataform")),c=db.veiculos.find(x=>x.id===id);if(!categoriasVeiculo.includes(f.get("categoria")))return alert("Selecione uma categoria válida.");Object.assign(c,{placa:f.get("placa").toUpperCase(),modelo:f.get("modelo"),marca:f.get("marca"),cor:f.get("cor"),cliente:+f.get("cliente"),categoria:f.get("categoria")});salvarDados();closeModal();render()}
function openService(){form({title:"Novo serviço",inputs:inp("Descrição","descricao")+inp("Valor (R$)","valor","","number")+inp("Pontos","pontos","","number")+sel("Categoria","categoria",["Pequeno","Médio","Grande","Moto","Padrão"].map(x=>`<option>${x}</option>`).join(""))},()=>saveService())}
function saveService(){ if(!Auth.autenticado())return;let f=new FormData(document.getElementById("dataform"));db.servicos.push({id:Math.max(0,...db.servicos.map(s=>s.id))+1,descricao:f.get("descricao"),valor:+f.get("valor"),pontos:+f.get("pontos"),categoria:f.get("categoria"),icone:"✨"});salvarDados();closeModal();render()}
function editService(id){let s=getService(id);form({title:"Editar serviço",inputs:inp("Descrição","descricao",s.descricao)+inp("Valor (R$)","valor",s.valor,"number")+inp("Pontos","pontos",s.pontos,"number")+sel("Categoria","categoria",["Pequeno","Médio","Grande","Moto","Padrão"].map(x=>`<option ${x===s.categoria?"selected":""}>${x}</option>`).join(""))},()=>updateService(id))}
function updateService(id){ if(!Auth.autenticado())return;let f=new FormData(document.getElementById("dataform")),s=getService(id);Object.assign(s,{descricao:f.get("descricao"),valor:+f.get("valor"),pontos:+f.get("pontos"),categoria:f.get("categoria")});salvarDados();closeModal();render()}
function openOrder(){if(!Auth.autenticado())return;form({title:"Nova ordem de serviço",inputs:sel("Veículo","veiculo",opcoesVeiculo(),true)+avisoCategoria+sel("Serviço compatível","servico","",true)+inp("Data","data",new Date().toLocaleDateString('sv-SE'),"date")+inp("Desconto (R$)","desconto","0","number")},()=>saveOrder());configurarFiltroServicos()}
function saveOrder(){ if(!Auth.autenticado())return;let f=new FormData(document.getElementById("dataform")),s=getService(+f.get("servico")),v=getCar(+f.get("veiculo")),discount=+f.get("desconto");if(!servicoCompativel(v,s))return alert("O serviço precisa ser compatível com o tamanho do veículo.");if(!Number.isFinite(discount)||discount<0||discount>s.valor)return alert("O desconto deve estar entre zero e o valor do serviço.");db.ordens.unshift({id:nextId++,total:Math.round((s.valor-discount)*100)/100,agenda:f.get("data"),desconto:discount,veiculo:v.id,status:"ABERTA",servico:s.descricao,id_servico:s.id});salvarDados();closeModal();go("ordens")}
function alterarStatusOrdem(id, novoStatus) {
  if (!Auth.autenticado()) return false;
  const o = db.ordens.find(x=>x.id===id);
  if (!o || !statusOrdem.includes(novoStatus) || statusFinal(o.status) || o.status===novoStatus) return false;
  if (!podeAlterarStatus(o)) {
    alert("Somente administradores podem alterar ordens fechadas. Faça login com uma conta autorizada.");
    if (current === "ordens") filterRows(); else render();
    return false;
  }
  o.status = novoStatus;
  if (novoStatus === "FECHADA" && !o.pointsAdded) {
    const car = getCar(o.veiculo);
    const client = db.clientes.find(c=>c.id===car?.cliente);
    const ids = o.ids_servicos || [o.id_servico];
    const pontos = ids.reduce((total, id) => total + (getService(id)?.pontos || 0), 0);
    if (client) client.pontos += pontos;
    o.pointsAdded = true;
  }
  salvarDados();
  if (current === "ordens") filterRows(); else render();
  return true;
}
function advanceOrder(id) {
  const o = db.ordens.find(x=>x.id===id);
  if (!o || statusFinal(o.status) || o.status === "FECHADA") return;
  alterarStatusOrdem(id, o.status === "ABERTA" ? "EM ANDAMENTO" : "FECHADA");
}
function openAppointment(){if(!Auth.autenticado())return;form({title:"Novo agendamento",inputs:sel("Cliente","cliente",'<option value="">Selecione o cliente</option>'+db.clientes.map(c=>`<option value="${c.id}">${escapeHTML(c.nome)}</option>`).join(""),true)+sel("Veículo","veiculo",'<option value="">Selecione o cliente primeiro</option>',true)+avisoCategoria+sel("Serviço compatível","servico","",true)+inp("Data","data",new Date().toLocaleDateString('sv-SE'),"date")+inp("Horário","hora","14:00","time")},()=>saveAppointment());const f=document.getElementById("dataform");f.elements.cliente.addEventListener('change',()=>{f.elements.veiculo.innerHTML=opcoesVeiculo(f.elements.cliente.value);atualizarServicosPorVeiculo()});configurarFiltroServicos()}
function saveAppointment(){ if(!Auth.autenticado())return;let f=new FormData(document.getElementById("dataform")),v=getCar(+f.get("veiculo")),s=getService(+f.get("servico"));if(!v||v.cliente!==+f.get("cliente"))return alert("Selecione um veículo do cliente.");if(!servicoCompativel(v,s))return alert("Selecione um serviço compatível com o tamanho do veículo.");db.agenda.push({id:nextId++,cliente:+f.get("cliente"),veiculo:v.id,servico:s.id,data:f.get("data"),hora:f.get("hora"),status:"Aguardando"});salvarDados();closeModal();render()}
function confirmAppointment(id){ if(!Auth.autenticado())return;let a=db.agenda.find(x=>x.id===id);a.status="Confirmado";salvarDados();render()}
function addPoints(id){let c=db.clientes.find(x=>x.id===id);modal("Adicionar pontos",`<div class="notice">Cliente: <b>${escapeHTML(c.nome)}</b> · Saldo atual: ${c.pontos} pontos</div><div class="field"><label>Quantidade de pontos</label><input id="pointvalue" type="number" min="1" value="10"></div><div class="modalfoot"><button class="btn btn-outline-secondary light" onclick="closeModal()">Cancelar</button><button class="btn btn-primary primary" onclick="creditarPontos(${id})">Adicionar pontos</button></div>`)}

function creditarPontos(id) { if(!Auth.autenticado())return;
  const quantidade = Number(document.getElementById('pointvalue').value);
  if (!Number.isSafeInteger(quantidade) || quantidade < 1) return alert('Informe uma quantidade inteira positiva.');
  db.clientes.find(x => x.id === id).pontos += quantidade;
  salvarDados(); closeModal(); render();
}
