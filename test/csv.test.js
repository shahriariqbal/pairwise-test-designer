import test from 'node:test';
import assert from 'node:assert/strict';
const csv=await import('../src/csv.js').catch(()=>({}));
const model={parameters:[{name:'A',values:['plain','a,b','line\nnext','say "hi"']},{name:'B',values:['x']}],constraints:[]};
test('CSV reads quoted commas, escaped quotes, CRLF and embedded newlines',()=>{
 assert.equal(typeof csv.importCSV,'function');
 assert.deepEqual(csv.importCSV('A,B\r\n"a,b",x\r\n"line\nnext",x\r\n"say ""hi""",x\r\n',model),[['a,b','x'],['line\nnext','x'],['say "hi"','x']]);
});
test('CSV rejects malformed syntax, mismatched headers, shapes and unknown domains',()=>{
 for(const text of ['A,B\n"unterminated,x','A,B\n"plain"junk,x','A,B\npl"ain,x','A,B\nx','A,B\nplain,x,extra','A,A\nplain,x','B,A\nx,plain','A,C\nplain,x','A,B\nunknown,x',''])assert.throws(()=>csv.importCSV(text,model),/CSV|header|value|column/i);
 assert.throws(()=>csv.importCSV('x'.repeat(2000001),model),/limit/i);
});
test('export preserves quoting and uses reversible spreadsheet formula escaping',()=>{
 assert.equal(typeof csv.exportCSV,'function');
 const m={parameters:[{name:'=Header',values:['=1+1',"'literal",' @cmd','-4','line\nnext']},{name:'B',values:['x']}],constraints:[]};
 const rows=m.parameters[0].values.map(v=>[v,'x']);
 const out=csv.exportCSV(m,rows);assert.ok(out.includes('"\'=1+1"'));assert.ok(out.includes('"\' @cmd"'));assert.ok(out.includes('"\'\'literal"'));
 assert.deepEqual(csv.importCSV(out,m),rows);
 assert.deepEqual(csv.importCSV(csv.exportCSV(model,[['a,b','x'],['say "hi"','x']]),model),[['a,b','x'],['say "hi"','x']]);
});
