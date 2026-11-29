// Offline notation-only comments; not an engine evaluation.
function analyze(input) {
 const text=input.trim();
 if(!text) throw new Error('棋譜を入力してください');
 const usi=text.match(/(?:^|\s)moves\s+([^\r\n]+)/);
 let moves;
 if(usi) { moves=usi[1].trim().split(/\s+/); if(!moves.every(m=>/^(?:[1-9][a-i][1-9][a-i]\+?|[PLNSGBR]\*[1-9][a-i])$/.test(m))) throw new Error('USI形式が不正です'); }
 else moves=text.split(/\r?\n/).map(l=>l.match(/^\s*\d+\s+((?:[１-９1-9][一二三四五六七八九]|同)[^\r\n]*|[+-]\d{4}[A-Z]{2})/u)?.[1] || l.match(/^[+-]\d{4}[A-Z]{2}/)?.[0]).filter(Boolean);
 if(!moves.length) throw new Error('対応形式: KIF・CSA・USI（moves付き）');
 return moves.map((move,i)=>({ply:i+1,move,comment: /打|\*/.test(move)?'持ち駒を投入した手です。':/成|\+$/.test(move)&&!/不成/.test(move)?'駒を成る表記があります。':'指し手を記録しました。局面評価は未実装です。'}));
}
module.exports={analyze};
