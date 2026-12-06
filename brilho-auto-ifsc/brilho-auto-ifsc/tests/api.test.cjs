const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const {randomUUID}=require('node:crypto');
(async()=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'brilho-api-'));
  process.env.BRILHO_BACKUP_DIR=dir;
  const server=require('../server.cjs');
  try {
    await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok);});
    const base='http://127.0.0.1:'+server.address().port;
    const url=base+'/api/backups/'+randomUUID();
    const snapshot={db:{clientes:[],veiculos:[],servicos:[],ordens:[],agenda:[]},nextId:200};
    const send=(method,body)=>fetch(url,{method,headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
    assert.equal((await send('GET')).status,404);
    assert.equal((await send('POST',{})).status,400);
    assert.equal((await send('POST',snapshot)).status,201);
    assert.equal((await send('POST',snapshot)).status,409);
    assert.equal((await (await send('GET')).json()).snapshot.nextId,200);
    snapshot.nextId=201;
    assert.equal((await send('PUT',snapshot)).status,200);
    assert.equal((await (await send('GET')).json()).snapshot.nextId,201);
    assert.equal((await send('DELETE')).status,204);
    assert.equal((await send('GET')).status,404);
    assert.equal((await fetch(base+'/manifest.json')).status,200);
    assert.equal((await fetch(base+'/server.cjs')).status,404);
    assert.equal((await fetch(base+'/.backups/anything.json')).status,404);
    console.log('PASS: API REST real GET/POST/PUT/DELETE, erros e arquivos públicos.');
  } finally {await new Promise(ok=>server.close(ok));await fs.rm(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});
