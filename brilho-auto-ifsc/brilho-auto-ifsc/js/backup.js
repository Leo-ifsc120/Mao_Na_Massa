// Exercício aplicado de REST (cap. 8): backup do estado operacional no servidor local.
// Não inclui credenciais. Não é sincronização automática, nem autorização de produção.
const CHAVE_BACKUP = 'brilho-auto-id-backup';
function idBackup() {
  let id = localStorage.getItem(CHAVE_BACKUP);
  if (!id) { id = crypto.randomUUID(); localStorage.setItem(CHAVE_BACKUP,id); }
  return id;
}
function telaBackup() {
  return head('Backup REST','Pratique GET, POST, PUT e DELETE com os dados da lavação.') + `
  <article class="panel card">
    <h2 class="h5">Cópia de segurança local</h2>
    <p>O cadastro diário permanece no navegador. Use estes comandos para guardar uma cópia no servidor Node.js deste computador.</p>
    <div class="d-flex flex-wrap gap-2 mb-3">
      <button class="btn btn-primary primary" onclick="executarBackup('POST')">POST · Criar</button>
      <button class="btn btn-outline-secondary light" onclick="executarBackup('GET')">GET · Consultar</button>
      <button class="btn btn-outline-secondary light" onclick="executarBackup('PUT')">PUT · Atualizar</button>
      <button class="btn btn-outline-danger" onclick="executarBackup('DELETE')">DELETE · Excluir cópia</button>
      <button class="btn btn-outline-secondary light" onclick="restaurarBackup()">Restaurar cópia</button>
    </div>
    <p id="api-feedback" class="alert alert-info mb-0" role="status">Execute npm start para usar a API. Os demais módulos também funcionam no Live Server.</p>
    <div class="accordion mt-3" id="ajuda-api"><div class="accordion-item"><h3 class="accordion-header"><button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#explica-api" aria-expanded="false" aria-controls="explica-api">Como funciona a API?</button></h3><div id="explica-api" class="accordion-collapse collapse"><div class="accordion-body">GET e POST usam Axios quando instalado; PUT e DELETE usam Fetch. O servidor armazena arquivos JSON. Excluir a cópia não apaga os cadastros no navegador. O recurso não funciona quando o servidor está desligado.</div></div></div></div>
  </article>`;
}
function feedbackAPI(texto,erro=false) {
  const el=document.getElementById('api-feedback');
  if(el){el.textContent=texto;el.className='alert '+(erro?'alert-danger':'alert-info')+' mb-0';}
}
let backupOcupado=false;
async function executarBackup(metodo,restaurar=false) {
  if(!Auth.autenticado() || backupOcupado) return;
  if(metodo==='DELETE' && !confirm('Excluir somente a cópia do servidor?')) return;
  backupOcupado=true; feedbackAPI('Requisição em andamento…');
  try {
    const url='./api/backups/'+idBackup();
    let resultado;
    if(metodo==='GET') resultado=await getComAxios(url);
    else if(metodo==='POST') resultado=await postComAxios(url,obterSnapshot());
    else resultado=await requisicaoREST(url,metodo,metodo==='PUT'?obterSnapshot():undefined);
    if(!Auth.autenticado()) return;
    if(restaurar) {
      // Restauração pode alterar o estado de ordens fechadas: apenas administrador.
      if(!Auth.administrador()) throw new Error('A restauração exige administrador.');
      if(!confirm('Substituir os cadastros locais pela cópia do servidor?')) return;
      aplicarSnapshot(resultado.snapshot); salvarDados(); render();
      feedbackAPI('Cópia restaurada.');
    } else feedbackAPI(metodo==='DELETE'?'Cópia excluída.':`${metodo} concluído. ${resultado.snapshot.db.clientes.length} clientes, ${resultado.snapshot.db.ordens.length} ordens. Atualização: ${new Date(resultado.atualizado).toLocaleString('pt-BR')}.`);
  } catch(e) {
    feedbackAPI(e.status===404?'Cópia não encontrada. Crie com POST.':e.status===409?'Já existe uma cópia. Use PUT.':`Falha: ${e.message}. Verifique se o servidor local está ativo.`,true);
  } finally {backupOcupado=false;}
}
function restaurarBackup() {
  if(!Auth.administrador()) {feedbackAPI('Somente administradores podem restaurar uma cópia.',true);return;}
  executarBackup('GET',true);
}
