// Servidor HTTP local para os exercícios REST do capítulo 8.
// Node.js sem framework; arquivos de backup não fazem parte do diretório público.
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const root = __dirname;
const pastaBackup = process.env.BRILHO_BACKUP_DIR || path.join(root,'.backups');
const tipos = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png'};
function json(res,status,dados) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(status===204?undefined:JSON.stringify(dados));
}
async function lerCorpo(req) {
  let bytes=0; const partes=[];
  for await(const parte of req){bytes+=parte.length;if(bytes>5*1024*1024) throw Object.assign(new Error('Dados excedem 5 MB.'),{status:413});partes.push(parte);}
  try { return JSON.parse(Buffer.concat(partes).toString('utf8')); } catch { throw Object.assign(new Error('JSON inválido.'),{status:400}); }
}
function valido(s) {
  return s && Number.isSafeInteger(s.nextId) && s.nextId>0 && s.db && ['clientes','veiculos','servicos','ordens','agenda'].every(k=>Array.isArray(s.db[k])) && Object.keys(s.db).length===5;
}
async function tratarAPI(req,res,pathname) {
  // O identificador é aleatório por navegador; a API é uma demonstração local.
  const m=pathname.match(/^\/api\/backups\/([0-9a-f-]{36})$/i);
  if(!m) return json(res,404,{erro:'Rota desconhecida.'});
  const arquivo=path.join(pastaBackup,m[1]+'.json');
  if(req.method==='GET') {
    try{return json(res,200,JSON.parse(await fs.readFile(arquivo,'utf8')));}catch(e){if(e.code==='ENOENT')return json(res,404,{erro:'Cópia inexistente.'});throw e;}
  }
  if(req.method==='DELETE') {
    try{await fs.unlink(arquivo);return json(res,204);}catch(e){if(e.code==='ENOENT')return json(res,404,{erro:'Cópia inexistente.'});throw e;}
  }
  if(!['POST','PUT'].includes(req.method))return json(res,405,{erro:'Método não permitido.'});
  const snapshot=await lerCorpo(req);
  if(!valido(snapshot))return json(res,400,{erro:'Estrutura inválida.'});
  const registro={atualizado:new Date().toISOString(),snapshot};
  await fs.mkdir(pastaBackup,{recursive:true});
  try {
    if(req.method==='POST') await fs.writeFile(arquivo,JSON.stringify(registro,null,2),{flag:'wx',mode:0o600});
    else {await fs.access(arquivo);await fs.writeFile(arquivo,JSON.stringify(registro,null,2),{mode:0o600});}
  } catch(e){if(e.code==='EEXIST')return json(res,409,{erro:'Cópia já existe.'});if(e.code==='ENOENT')return json(res,404,{erro:'Cópia inexistente.'});throw e;}
  return json(res,req.method==='POST'?201:200,registro);
}
const servidor=http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://localhost');
    // Evita requisições de páginas de outra origem ao serviço local.
    if(req.headers.origin && req.headers.origin!==`http://${req.headers.host}`)return json(res,403,{erro:'Origem não permitida.'});
    if(url.pathname.startsWith('/api/'))return await tratarAPI(req,res,url.pathname);
    if(!['GET','HEAD'].includes(req.method))return json(res,405,{erro:'Método não permitido.'});
    const nome=url.pathname==='/'?'index.html':decodeURIComponent(url.pathname).slice(1);
    // Lista de arquivos públicos; impede exposição de backups, testes e servidor.
    if(!/^(index\.html|manifest\.json|sw\.js|(?:css|js|icons|vendor|data)\/[\w.-]+)$/.test(nome))return json(res,404,{erro:'Arquivo não encontrado.'});
    const arquivo=nome==='vendor/axios.min.js'?path.join(root,'node_modules/axios/dist/axios.min.js'):path.join(root,nome);
    let bytes;try{bytes=await fs.readFile(arquivo);}catch(e){if(e.code==='ENOENT')return json(res,404,{erro:'Arquivo não encontrado.'});throw e;}
    res.writeHead(200,{'Content-Type':tipos[path.extname(nome)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(req.method==='HEAD'?undefined:bytes);
  }catch(e){console.error(e);if(!res.headersSent)json(res,e.status||500,{erro:e.status?e.message:'Falha no servidor.'});else res.end();}
});
if(require.main===module)servidor.listen(Number(process.env.PORT)||5500,'127.0.0.1',()=>console.log('Brilho Auto: http://127.0.0.1:'+servidor.address().port+'/'));
module.exports=servidor;
