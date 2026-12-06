const test=require('node:test'),assert=require('node:assert/strict');
const {analyzePosition}=require('./position.cjs');
const {analyzeGame}=require('./full-analysis.cjs');
const kifu='手合割：平手\n1 ７六歩(77)\n2 ３四歩(33)\n3 ２二角成(88)\n4 同銀(31)';
test('KIF conversion including promotion and same square',()=>{assert.deepEqual(analyzePosition(kifu).map(r=>r.usi),['7g7f','3c3d','8h2b+','3a2b'])});
test('invalid origin rejected',()=>assert.throws(()=>analyzePosition('1 ７六歩(75)')));
test('full analysis with simulated USI',async()=>{let handler,idx=0;const scores=[100,200,50,0,-20],progress=[];const t={subscribe(fn){handler=fn;return()=>{handler=null}},send(cmd){if(cmd==='usi')handler('usiok');else if(cmd==='isready')handler('readyok');else if(cmd.startsWith('go ')){handler('info depth 5 score cp '+scores[idx++]+' pv 7g7f');handler('bestmove 7g7f')}}};const rows=await analyzeGame(t,kifu,{onProgress:(n,total)=>progress.push([n,total])});assert.deepEqual(rows.map(r=>r.score),[-200,50,0,-20]);assert.match(rows[0].comment,/悪手/);assert.equal(rows[0].bestmove,'7g7f');assert.deepEqual(progress,[[1,4],[2,4],[3,4],[4,4]])});
test('already aborted analysis',async()=>{await assert.rejects(analyzeGame({},kifu,{signal:{aborted:true}}),/中断/)});
