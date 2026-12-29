import {validateModel} from './engine.js';
export function parseCSV(text) {
  if(typeof text!=='string'||text.length>2000000)throw new Error('CSV size limit: 2,000,000 characters.');
  const rows=[]; let row=[],cell='',state='start';
  text=text.replace(/^\uFEFF/,'');
  const push=()=>{row.push(cell);cell='';state='start';};
  for(let i=0;i<text.length;i++) {
    const c=text[i];
    if(state==='quoted') {
      if(c==='"') {if(text[i+1]==='"'){cell+='"';i++;}else state='closed';}
      else cell+=c;
    } else if(c===','){push();}
    else if(c==='\n'||c==='\r') {if(c==='\r'&&text[i+1]==='\n')i++;push();rows.push(row);row=[];}
    else if(c==='"'&&state==='start')state='quoted';
    else {if(c==='"'||state==='closed')throw new Error('CSV malformed quote or text after closing quote.');cell+=c;state='plain';}
  }
  if(state==='quoted')throw new Error('CSV unclosed quote.');
  if(cell||row.length||state!=='start'){push();rows.push(row);}
  return rows;
}
export function importCSV(text,model) {
 validateModel(model);
 let [header,...rows]=parseCSV(text);
 const escaped=header?.length===model.parameters.length && header.every((v,i)=>v==="'"+model.parameters[i].name);
 if(escaped){header=header.map(v=>v.slice(1));rows=rows.map(row=>row.map(v=>{if(!v.startsWith("'"))throw new Error('CSV escaped export requires a text prefix on every value.');return v.slice(1);}));}
 if(!header||header.length!==model.parameters.length||header.some((v,i)=>v!==model.parameters[i].name))throw new Error('CSV headers must match parameter names exactly, in model order.');
 if(rows.length>50000)throw new Error('CSV row limit: 50,000.');
 rows.forEach((row,i)=>{
 if(row.length!==header.length)throw new Error(`CSV record ${i+2}: wrong column count.`);
 row.forEach((v,j)=>{if(!model.parameters[j].values.includes(v))throw new Error(`CSV record ${i+2}: unknown value for ${header[j]}: ${JSON.stringify(v)}.`);});
 });
 return rows;
}
// Every cell (including headers) is explicitly text-prefixed. The importer detects
// encoded headers and removes exactly one prefix, preserving original apostrophes.
export function exportCSV(model,rows) {
 validateModel(model);
 return [model.parameters.map(p=>p.name),...rows].map(row=>row.map(v=>'"'+("'"+v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n';
}
