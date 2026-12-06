// Autenticação local demonstrativa. Não substitui autenticação no servidor.
const Auth = (() => {
  let usuario = null; // Sessão em memória: recarregar ou fechar exige novo login.
  const el = id => document.getElementById(id);
  const login = el('login-screen');
  const app = el('app-shell');
  const form = el('login-form');
  const senha = el('login-password');
  const erro = el('login-error');
  function mensagem(texto) { erro.textContent = texto; erro.hidden = !texto; }
  const deHex = hex => Uint8Array.from(hex.match(/.{2}/g), x => parseInt(x, 16));
  async function validarSenha(texto, registro) {
    if (!/^[a-f0-9]{32}$/i.test(registro.salt) || !/^[a-f0-9]{64}$/i.test(registro.senha) || !Number.isInteger(registro.iteracoes) || registro.iteracoes < 100000 || registro.iteracoes > 1000000) return false;
    const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(texto), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({name:'PBKDF2', hash:'SHA-256', salt:deHex(registro.salt), iterations:registro.iteracoes}, chave, 256);
    const resultado = new Uint8Array(bits), esperado = deHex(registro.senha);
    let diferenca = 0;
    for (let i = 0; i < esperado.length; i++) diferenca |= resultado[i] ^ esperado[i];
    return diferenca === 0;
  }
  async function autenticar(email, texto) {
    const dados = await buscarJSON('./data/lavacao-full.json');
    if (!Array.isArray(dados.usuarios)) throw new Error('Tabela de usuários inválida');
    const registro = dados.usuarios.find(u => typeof u.email === 'string' && u.email.toLowerCase() === email.trim().toLowerCase());
    if (!registro || !['COMUM','ADMINISTRADOR'].includes(registro.perfil) || !(await validarSenha(texto, registro))) return false;
    await carregarDados(dados);
    usuario = Object.freeze({id:registro.id, nome:registro.nome, email:registro.email, perfil:registro.perfil});
    return true;
  }
  function exibirApp() {
    el('user-name').textContent = usuario.nome;
    el('user-role').textContent = usuario.perfil === 'ADMINISTRADOR' ? 'Administrador' : 'Usuário comum';
    el('user-avatar').textContent = String(usuario.nome).trim().slice(0,2).toUpperCase();
    login.hidden = true; app.hidden = false;
    exibirRota();
  }
  function sair() {
    usuario = null;
    closeModal(); el('modalbody').innerHTML = ''; limparTelas();
    el('user-name').textContent = ''; el('user-role').textContent = ''; el('user-avatar').textContent = '';
    app.hidden = true; login.hidden = false;
    form.reset(); mensagem(''); senha.type = 'password';
    el('toggle-password').textContent = 'Mostrar'; el('toggle-password').setAttribute('aria-pressed','false');
    history.replaceState(null, '', '#dashboard'); el('login-email').focus();
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const botao = el('login-submit');
    if (botao.disabled || usuario) return;
    mensagem(''); botao.disabled = true; botao.textContent = 'Verificando…';
    try {
      if (!globalThis.crypto?.subtle) throw new Error('Contexto não seguro');
      if (await autenticar(el('login-email').value, senha.value)) { form.reset(); exibirApp(); }
      else mensagem('E-mail ou senha inválidos.');
    } catch (error) {
      console.error('Falha no login:', error);
      mensagem('Não foi possível acessar os usuários. Abra pelo localhost ou HTTPS e confira os arquivos do projeto.');
    } finally { senha.value = ''; botao.disabled = false; botao.textContent = 'Entrar no sistema →'; }
  });
  el('toggle-password').addEventListener('click', () => {
    const mostrar = senha.type === 'password'; senha.type = mostrar ? 'text' : 'password';
    el('toggle-password').textContent = mostrar ? 'Ocultar' : 'Mostrar';
    el('toggle-password').setAttribute('aria-pressed', String(mostrar));
  });
  el('logout').addEventListener('click', sair);
  return Object.freeze({autenticado: () => usuario !== null, administrador: () => usuario?.perfil === 'ADMINISTRADOR'});
})();
