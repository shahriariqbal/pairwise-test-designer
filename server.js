import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const root=new URL('./',import.meta.url);
const port=process.argv.includes('--port')?Number(process.argv[process.argv.indexOf('--port')+1]):4173;
const server=createServer(async(req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
 try {
  let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/pairwise-test-designer(?=\/)/,'');
  if(path==='/')path='/index.html';
  if(path.includes('..')||!/^\/(index\.html|styles\.css|src\/[a-z-]+\.js|assets\/[a-z-]+\.png)$/.test(path))throw new Error('not public');
  const body=await readFile(new URL('.'+path,root));
  const type=path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':path.endsWith('.png')?'image/png':'text/html';
  res.writeHead(200,{'Content-Type':type+'; charset=utf-8','X-Content-Type-Options':'nosniff','Cache-Control':'no-store'});res.end(req.method==='HEAD'?undefined:body);
 }catch{res.writeHead(404,{'Content-Type':'text/plain'});res.end('Not found');}
});
server.on('error',error=>{console.error(error.message);process.exitCode=1;});
server.listen(port,'127.0.0.1',()=>console.log(`Pairwise Test Designer → http://127.0.0.1:${server.address().port}`));
