import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,verify,validateModel} from '../src/engine.js';
const {trainPreset}=await import('../src/preset.js').catch(()=>({}));
test('train preset is an independent six-dimension course model with verified full coverage',()=>{
 assert.equal(typeof trainPreset,'function');const m=trainPreset();assert.equal(m.parameters.length,6);assert.equal(validateModel(m),2400);
 const start=performance.now(),suite=generate(m),report=verify(m,suite.rows);
 assert.equal(report.candidateCount,1600);assert.equal(report.invalidRows.length,0);assert.equal(report.percentage,100);
 assert.ok(suite.rows.every(row=>row[0]!==row[1]&&!(['Child','Senior'].includes(row[4])&&row[5]==='No preference')));
 console.log(JSON.stringify({candidates:report.candidateCount,rows:suite.rows.length,pairs:report.feasiblePairs,elapsedMs:performance.now()-start}));
});
