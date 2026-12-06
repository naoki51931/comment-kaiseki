const {test}=require('node:test');const assert=require('node:assert/strict');const {parseInfo,comment,initialize,evaluate}=require('./engine.cjs');
test('parse cp',()=>assert.deepEqual(parseInfo('info depth 12 score cp -42 pv 7g7f'),{kind:'cp',value:-42,pv:['7g7f'],depth:12}));
test('ignore bound',()=>assert.equal(parseInfo('info score cp 20 lowerbound'),null));
test('side to move conversion',()=>assert.match(comment({kind:'cp',value:400},{kind:'cp',value:300}),/大悪手/));
test('USI transport',async()=>{let listener;const t={subscribe(fn){listener=fn;return()=>{listener=null}},send(cmd){if(cmd==='usi')listener('usiok');if(cmd==='isready')listener('readyok');if(cmd.startsWith('go ')){listener('info depth 10 score cp 50 pv 7g7f');listener('bestmove 7g7f')}}};await initialize(t);assert.equal((await evaluate(t,[])).bestmove,'7g7f')});
