import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
test('loopback server serves ES modules at root and project subpath without private files',async()=>{
 assert.ok(existsSync(new URL('../server.js',import.meta.url)),'static server exists');
 const child=spawn(process.execPath,['server.js','--port','0'],{cwd:new URL('..',import.meta.url),stdio:['ignore','pipe','pipe']});
 try {
 const [data]=await once(child.stdout,'data');const base=data.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
 for(const prefix of ['', '/pairwise-test-designer']){
 const res=await fetch(base+prefix+'/src/engine.js');assert.equal(res.status,200);assert.match(res.headers.get('content-type'),/javascript/);assert.match(await res.text(),/function generate/);
 assert.equal((await fetch(base+prefix+'/package.json')).status,404);
 assert.equal((await fetch(base+prefix+'/%2e%2e%2fpackage.json')).status,404);
 }
 assert.equal((await fetch(base+'/src/engine.js',{method:'POST'})).status,405);
 } finally {child.kill();await once(child,'exit');}
});
