import {importCSV,exportCSV} from './csv.js';
import {generate,verify,validateModel} from './engine.js';
import {trainPreset} from './preset.js';
const $=id=>document.getElementById(id);
let model=trainPreset(),rows=[],revision=0;
function readModel() {
 if($('constraints').value.length>50000)throw new Error('Constraint JSON limit: 50,000 characters.');
 return {parameters:[...$('parameters').children].map((_,i)=>({name:$(`name-${i}`).value,values:$(`values-${i}`).value.split('\n')})),constraints:JSON.parse($('constraints').value)};
}
function invalidate() {
 revision++;rows=[];$('export').disabled=true;$('source').textContent='Model changed';$('status').textContent='Generate or import again to evaluate the current model.';
 for(const id of ['coverage','row-count','candidate-count','invalid-count'])$(id).textContent='—';
 $('pair-count').textContent='Not yet measured';$('space-count').textContent='Full valid assignments';$('reduction').textContent='Deterministic selection';$('matrix').replaceChildren(text('caption','Generate or import a suite to inspect test cases.'));$('matrix-summary').textContent='No suite loaded';$('health').textContent='Not evaluated';$('diagnostics').replaceChildren(text('p','Current model has not been evaluated.','muted'));
}
$('parameters').addEventListener('input',invalidate);$('constraints').addEventListener('input',invalidate);
function text(tag,value,className) {const el=document.createElement(tag);el.textContent=value;if(className)el.className=className;return el;}
function editor() {
 $('parameters').replaceChildren();
 model.parameters.forEach((p,i)=>{
 const div=text('div','','parameter'),left=text('div','','parameter-name');
 const label=text('label',`Parameter ${i+1}`);label.htmlFor=`name-${i}`;
 const input=document.createElement('input');input.id=`name-${i}`;input.value=p.name;
 const remove=text('button','Remove','remove');remove.type='button';remove.setAttribute('aria-label',`Remove parameter ${i+1}`);remove.addEventListener('click',()=>{try{model=readModel();model.parameters.splice(i,1);editor();invalidate();}catch(e){$('error').hidden=false;$('error').textContent=e.message;}});
 left.append(label,input,remove);
 const right=text('div',''),vl=text('label','Values · one per line');vl.htmlFor=`values-${i}`;
 const values=document.createElement('textarea');values.id=`values-${i}`;values.value=p.values.join('\n');values.setAttribute('aria-label',`${p.name} values`);
 right.append(vl,values);div.append(left,right);$('parameters').append(div);
 });
 $('constraints').value=JSON.stringify(model.constraints,null,2);
}
function render(report,kind='generated') {
 $('coverage').textContent=`${Number(report.percentage.toFixed(2))}%`;
 $('pair-count').textContent=`${report.coveredPairs} / ${report.feasiblePairs} feasible pairs`;
 $('row-count').textContent=rows.length.toLocaleString('en-US');
 $('candidate-count').textContent=report.candidateCount.toLocaleString('en-US');
 $('invalid-count').textContent=report.invalidRows.length;
 const raw=validateModel(model);
 $('space-count').textContent=`of ${raw.toLocaleString('en-US')} raw assignments`;
 $('reduction').textContent=kind==='imported'?'Imported cases · no reduction claim':`${(100*(1-rows.length/report.candidateCount)).toFixed(1)}% fewer than valid space`;
 $('matrix').replaceChildren();
 const head=document.createElement('thead'),hr=document.createElement('tr');
 ['#',...model.parameters.map(p=>p.name)].forEach(v=>{const th=text('th',v);th.scope='col';hr.append(th);});head.append(hr);
 const body=document.createElement('tbody'),invalid=new Set(report.invalidRows.map(r=>r.row));
 rows.slice(0,200).forEach((row,i)=>{const tr=document.createElement('tr');if(invalid.has(i+1))tr.className='invalid';[String(i+1).padStart(2,'0'),...row].forEach(v=>tr.append(text('td',v)));body.append(tr);});
 $('matrix').append(head,body);$('matrix-summary').textContent=`${rows.length>200?`Showing first 200 of ${rows.length}`:`${rows.length} cases`} · ${model.parameters.length} parameters`;
 const healthy=!report.invalidRows.length&&!report.missingPairs.length;
 $('health').textContent=healthy?'All checks passed':'Review required';
 $('diagnostics').replaceChildren();
 if(healthy)$('diagnostics').append(text('p','✓ No invalid rows. Every feasible pair is covered.','pass'));
 for(const [title,items] of [['Invalid rows',report.invalidRows.map(r=>`Row ${r.row}: ${r.reasons.join('; ')}`)],['Missing feasible pairs',report.missingPairs]]) {
 const details=document.createElement('details');details.append(text('summary',`${title} (${items.length})`));const ul=document.createElement('ul');for(const item of items)ul.append(text('li',item));details.append(ul);$('diagnostics').append(details);
 }
 $('export').disabled=false;
}
$('generate').addEventListener('click',()=>{
 try {model=readModel();const suite=generate(model);rows=suite.rows;render(verify(model,rows));$('source').textContent='Generated suite';$('status').textContent='Generated deterministically. Coverage independently checked against all valid assignments.';$('error').hidden=true;}
 catch(e){invalidate();$('error').hidden=false;$('error').textContent=e.message;}
});
editor();
$('reset').addEventListener('click',()=>{model=trainPreset();editor();invalidate();$('error').hidden=true;$('source').textContent='Train ticket preset';});
$('add-parameter').addEventListener('click',()=>{
 try {model=readModel();if(model.parameters.length>=10)throw new Error('Parameter limit: at most 10.');let n=1;while(model.parameters.some(p=>p.name===`Parameter${n}`))n++;model.parameters.push({name:`Parameter${n}`,values:['Value 1','Value 2']});editor();invalidate();}
 catch(e){$('error').hidden=false;$('error').textContent=e.message;}
});
$('csv-file').addEventListener('change',async event=>{
 const file=event.target.files[0];if(!file)return;
 invalidate();const started=revision;
 try {
  if(file.size>2000000)throw new Error('CSV file size limit: 2 MB.');
  const next=readModel();const content=await file.text();if(started!==revision)return;
  const imported=importCSV(content,next);const report=verify(next,imported);model=next;rows=imported;render(report,'imported');
  $('source').textContent='Imported suite';$('status').textContent='CSV validated. Constraint-invalid rows are highlighted and excluded from coverage.';$('error').hidden=true;
 }catch(e){if(started===revision){invalidate();$('error').hidden=false;$('error').textContent=e.message;}}
 finally{event.target.value='';}
});
$('export').addEventListener('click',()=>{
 const blob=new Blob([exportCSV(model,rows)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob);
 const a=document.createElement('a');a.href=url;a.download='pairwise-suite.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});