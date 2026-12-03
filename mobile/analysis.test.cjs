const {test}=require('node:test');const assert=require('node:assert/strict');const {analyze}=require('./analysis.cjs');
test('USI',()=>assert.equal(analyze('position startpos moves 7g7f 3c3d').length,2));
test('KIF',()=>assert.equal(analyze('1 ７六歩(77)\n2 ３四歩(33)').length,2));
test('CSA',()=>assert.equal(analyze('+7776FU\n-3334FU').length,2));
test('invalid',()=>assert.throws(()=>analyze('invalid')));
