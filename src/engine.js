export const LIMITS = Object.freeze({assignments:50000,parameters:10,values:12,constraints:40});
export function validateModel(model) {
  const fail = message => { throw new Error(message); };
  if (!model || !Array.isArray(model.parameters) || !Array.isArray(model.constraints)) fail('Model needs parameters and constraints arrays.');
  const ps = model.parameters;
  if(ps.length < 2 || ps.length > LIMITS.parameters) fail('Parameter limit: use 2–10 parameters.');
  const names = new Set(); let product=1;
  for(const p of ps) {
    if(!p || typeof p.name !== 'string' || !p.name.trim() || p.name.length>64 || names.has(p.name)) fail('Parameter names must be nonempty and unique (max 64 characters).');
    names.add(p.name);
    if(!Array.isArray(p.values) || p.values.length<1 || p.values.length>LIMITS.values || p.values.some(v=>typeof v!=='string'||!v.trim()||v.length>100) || new Set(p.values).size!==p.values.length) fail('Parameter values must be unique nonempty strings (1–12, max 100 characters).');
    product*=p.values.length;
    if(product>LIMITS.assignments) fail('Assignment limit: the raw space exceeds 50,000. Reduce domains.');
  }
  if(model.constraints.length>LIMITS.constraints) fail('Constraint limit: at most 40.');
  for(const c of model.constraints) {
    if(!c || !['notEqual','forbid'].includes(c.type)) fail('Constraint type must be notEqual or forbid.');
    if(c.type==='notEqual') {
      if(!names.has(c.left)||!names.has(c.right)||c.left===c.right || Object.keys(c).some(k=>!['type','left','right'].includes(k))) fail('Constraint notEqual requires two distinct known parameter references.');
    } else {
      if(!c.when || typeof c.when!=='object' || Array.isArray(c.when) || !Object.keys(c.when).length || Object.keys(c).some(k=>!['type','when'].includes(k))) fail('Constraint forbid needs a nonempty when object.');
      for(const [name,value] of Object.entries(c.when)) if(!names.has(name)||!ps.find(p=>p.name===name).values.includes(value)) fail('Constraint references an unknown parameter or value.');
    }
  }
  return product;
}
export function enumerate(model) {
  validateModel(model);
  let rows = [[]];
  for (const p of model.parameters) rows = rows.flatMap(row => p.values.map(v => [...row,v]));
  rows=rows.filter(row=>violations(model,row).length===0);
  if(!rows.length) throw new Error('Contradictory constraints: no valid full assignment.');
  return rows;
}
export function violations(model,row) {
  const value = name=>row[model.parameters.findIndex(p=>p.name===name)];
  return model.constraints.flatMap((c,i)=> {
    const fails=c.type==='notEqual' ? value(c.left)===value(c.right) : Object.entries(c.when).every(([k,v])=>value(k)===v);
    return fails ? [`Rule ${i+1}: ${c.type==='notEqual' ? `${c.left} must differ from ${c.right}` : `forbidden combination ${Object.entries(c.when).map(([k,v])=>`${k}=${v}`).join(', ')}`}`] : [];
  });
}
function pairsFor(row) {
 const keys=[];
 for(let i=0;i<row.length;i++)for(let j=i+1;j<row.length;j++)keys.push(JSON.stringify([i,row[i],j,row[j]]));
 return keys;
}
export function generate(model) {
 const candidates=enumerate(model), ids=new Map();
 const covers=candidates.map(row=>pairsFor(row).map(key=>{if(!ids.has(key))ids.set(key,ids.size);return ids.get(key);}));
 const uncovered=new Set(ids.values()), rows=[];
 while(uncovered.size) {
   let best=-1,score=0;
   for(let i=0;i<candidates.length;i++) {let n=0;for(const id of covers[i])if(uncovered.has(id))n++;if(n>score){best=i;score=n;}}
   rows.push(candidates[best]);for(const id of covers[best])uncovered.delete(id);
 }
 return {rows,candidateCount:candidates.length};
}
// Verification never trusts the generator's chosen pairs or its counters.
export function verify(model,rows) {
 const candidates=enumerate(model), feasible=new Set(), covered=new Set(), invalidRows=[];
 for(const row of candidates)for(let a=0;a<row.length;a++)for(let b=a+1;b<row.length;b++)feasible.add(JSON.stringify([a,row[a],b,row[b]]));
 if(!Array.isArray(rows)||rows.length>50000)throw new Error('Suite row limit: at most 50,000 rows.');
 rows.forEach((row,index)=>{
   const reasons=[];
   if(!Array.isArray(row)||row.length!==model.parameters.length)reasons.push('Wrong number of values.');
   else {
     model.parameters.forEach((p,i)=>{if(!p.values.includes(row[i]))reasons.push(`${p.name}: unknown value ${JSON.stringify(row[i])}.`);});
     reasons.push(...violations(model,row));
   }
   if(reasons.length)invalidRows.push({row:index+1,reasons});
   else for(let a=0;a<row.length;a++)for(let b=a+1;b<row.length;b++)covered.add(JSON.stringify([a,row[a],b,row[b]]));
 });
 const missingPairs=[...feasible].filter(k=>!covered.has(k)).map(k=>{const [a,x,b,y]=JSON.parse(k);return `${model.parameters[a].name}=${x} × ${model.parameters[b].name}=${y}`;});
 return {candidateCount:candidates.length,feasiblePairs:feasible.size,coveredPairs:covered.size,percentage:100*covered.size/feasible.size,invalidRows,missingPairs};
}
