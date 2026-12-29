import test from 'node:test';
import assert from 'node:assert/strict';
const engine = await import('../src/engine.js').catch(() => ({}));
export const small = {parameters:[{name:'A',values:['0','1']},{name:'B',values:['0','1']},{name:'C',values:['0','1']}],constraints:[]};
test('enumerates a validated categorical model',()=>{assert.equal(typeof engine.enumerate,'function');assert.equal(engine.enumerate(small).length,8);});
test('rejects invalid and unbounded models before enumeration',()=>{
 const bad = [null, {}, {...small,parameters:[]}, {...small,parameters:[small.parameters[0],small.parameters[0]]}, {...small,parameters:[{name:'A',values:['x','x']},small.parameters[1]]}, {...small,parameters:[{name:'',values:['x']},small.parameters[1]]}, {...small,parameters:Array.from({length:8},(_,i)=>({name:`P${i}`,values:Array.from({length:10},(_,j)=>`${j}`)}))}, {...small,constraints:[{type:'javascript',code:'true'}]}, {...small,constraints:[{type:'notEqual',left:'A',right:'Missing'}]}, {...small,constraints:[{type:'forbid',when:{A:'unknown'}}]}];
 for(const model of bad) assert.throws(()=>engine.enumerate(model),/model|parameter|value|constraint|limit/i);
});
test('constraints filter full assignments and reject contradictions',()=>{
 const m={...small,constraints:[{type:'notEqual',left:'A',right:'B'},{type:'forbid',when:{A:'0',C:'1'}}]};
 assert.deepEqual(engine.enumerate(m),[['0','1','0'],['1','0','0'],['1','0','1']]);
 assert.throws(()=>engine.enumerate({...small,constraints:[{type:'forbid',when:{A:'0'}},{type:'forbid',when:{A:'1'}}]}),/no valid|contradict/i);
});
// Independent test oracle: construct assignments without using the production enumerator.
function oracle(m) {
 const rows=[]; function visit(row) { if(row.length===m.parameters.length) {
 const obj=Object.fromEntries(m.parameters.map((p,i)=>[p.name,row[i]]));
 if(m.constraints.every(c=>c.type==='notEqual'?obj[c.left]!==obj[c.right]:!Object.entries(c.when).every(([k,v])=>obj[k]===v)))rows.push(row);
 return; } for(const v of m.parameters[row.length].values)visit([...row,v]); } visit([]);
 const pairs=new Set(); for(const row of rows)for(let i=0;i<row.length;i++)for(let j=i+1;j<row.length;j++)pairs.add(JSON.stringify([i,row[i],j,row[j]]));return {rows,pairs};
}
test('greedy suite deterministically covers only extendable pairs against independent brute force',()=>{
 assert.equal(typeof engine.generate,'function');
 for(let mask=0;mask<12;mask++) {
 const m={...small,constraints:[{type:'forbid',when:{A:'0',B:'0',C:mask%2?'1':'0'}},...(mask%3===0?[{type:'notEqual',left:'A',right:'B'}]:[])]};
 const expected=oracle(m), result=engine.generate(m);
 assert.deepEqual(result,engine.generate(m));
 const got=new Set();for(const row of result.rows){assert.ok(expected.rows.some(x=>JSON.stringify(x)===JSON.stringify(row)));for(let i=0;i<row.length;i++)for(let j=i+1;j<row.length;j++)got.add(JSON.stringify([i,row[i],j,row[j]]));}
 assert.deepEqual(got,expected.pairs);assert.equal(result.candidateCount,expected.rows.length);
 }
});
test('coverage verifies imports independently, excludes invalid rows and explains missing feasible pairs',()=>{
 assert.equal(typeof engine.verify,'function');
 const m={...small,constraints:[{type:'notEqual',left:'A',right:'B'}]};
 const report=engine.verify(m,[['0','0','0'],['0','1','0'],['?','1','0'],['0']]);
 assert.equal(report.invalidRows.length,3); assert.match(report.invalidRows[0].reasons[0],/differ/);
 assert.equal(report.feasiblePairs,oracle(m).pairs.size);assert.equal(report.coveredPairs,3);
 assert.equal(report.missingPairs.length,report.feasiblePairs-3);
 assert.match(report.missingPairs[0],/=/);
 assert.equal(engine.verify(m,engine.generate(m).rows).percentage,100);
});
test('feasible denominator excludes a pair blocked only by full-assignment extensions',()=>{
 const m={...small,constraints:[{type:'forbid',when:{A:'0',B:'0',C:'0'}},{type:'forbid',when:{A:'0',B:'0',C:'1'}}]};
 const expected=oracle(m);assert.equal(expected.pairs.size,11);
 const empty=engine.verify(m,[]);assert.equal(empty.feasiblePairs,11);assert.equal(empty.coveredPairs,0);assert.equal(empty.missingPairs.length,11);assert.ok(!empty.missingPairs.includes('A=0 × B=0'));
 assert.equal(engine.verify(m,engine.generate(m).rows).percentage,100);
});
test('mixed bounded models match an independent oracle for generated and truncated suites',()=>{
 let seed=97;const random=n=>{seed=(seed*1664525+1013904223)>>>0;return seed%n;};
 for(let t=0;t<40;t++) {
 const parameters=Array.from({length:3+random(2)},(_,i)=>({name:`P${i}`,values:Array.from({length:2+random(2)},(_,j)=>String(j))}));
 const constraints=Array.from({length:3},()=>({type:'forbid',when:Object.fromEntries(parameters.filter(()=>random(3)!==0).map(p=>[p.name,p.values[random(p.values.length)]]))})).filter(c=>Object.keys(c.when).length);
 const m={parameters,constraints},expected=oracle(m);if(!expected.rows.length){assert.throws(()=>engine.generate(m),/no valid/);continue;}
 const result=engine.generate(m);assert.ok(result.rows.every(row=>expected.rows.some(valid=>JSON.stringify(valid)===JSON.stringify(row))));
 const full=engine.verify(m,result.rows);assert.equal(full.feasiblePairs,expected.pairs.size);assert.equal(full.coveredPairs,expected.pairs.size);
 const one=engine.verify(m,[result.rows[0]]);assert.equal(one.coveredPairs,parameters.length*(parameters.length-1)/2);assert.equal(one.missingPairs.length,expected.pairs.size-one.coveredPairs);
 }
});
