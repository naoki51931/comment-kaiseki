const values={P:100,L:300,N:320,S:450,G:550,B:800,R:1000,K:0,'+P':550,'+L':550,'+N':550,'+S':550,'+B':1100,'+R':1300};
const kinds={'歩':'P','香':'L','桂':'N','銀':'S','金':'G','角':'B','飛':'R','玉':'K','王':'K','と':'+P','成香':'+L','成桂':'+N','成銀':'+S','馬':'+B','龍':'+R','竜':'+R'};
function analyzePosition(input){
 const board=new Map(),hands=[{},{}],rows=[];const put=(x,y,p,s)=>board.set(x+','+y,{p,s});
 for(let x=1;x<=9;x++){put(x,1,'LNSGKGSNL'[x-1],1);put(x,3,'P',1);put(x,7,'P',0);put(x,9,'LNSGKGSNL'[x-1],0)}
 put(2,2,'B',1);put(8,2,'R',1);put(2,8,'R',0);put(8,8,'B',0);
 const norm=input.normalize('NFKC');if(/手合割\s*[:：]\s*(?!平手)[^\n]+/.test(norm)||/後手番|開始局面|変化\s*:/.test(norm))throw Error('平手の本譜のみ対応します');
 let prev=null;
 for(const line of norm.split(/\r?\n/)){
 const m=line.match(/^\s*(\d+)\s+(同\s*|[1-9][一二三四五六七八九])\s*(成香|成桂|成銀|歩|香|桂|銀|金|角|飛|玉|王|と|馬|龍|竜)(不成|成|打)?\s*(?:\(([1-9])([1-9])\))?/);
 if(!m){if(/^\s*\d+\s+(?:同|[1-9][一二三四五六七八九])/.test(line))throw Error('未対応の指し手: '+line);continue}
 const ply=Number(m[1]);if(ply!==rows.length+1)throw Error('棋譜の手数が連続していません');const s=(ply-1)%2;
 const dest=m[2].startsWith('同')?prev:[Number(m[2][0]),'一二三四五六七八九'.indexOf(m[2][1])+1];if(!dest)throw Error('同の移動先がありません');
 const key=dest.join(','),target=board.get(key),p=kinds[m[3]],drop=m[4]==='打';if(target?.s===s||target?.p==='K')throw Error(ply+'手目: 移動先が不正');
 let msg=[];
 if(drop){if(target||!(hands[s][p]>0)||p.startsWith('+')||p==='K')throw Error(ply+'手目: 持ち駒が不正');hands[s][p]--;board.set(key,{p,s});msg.push('持ち駒を投入')}
 else{if(!m[5])throw Error(ply+'手目: 移動元が必要です');const from=m[5]+','+m[6],piece=board.get(from);if(!piece||piece.s!==s||piece.p!==p)throw Error(ply+'手目: 移動元の駒が一致しません');board.delete(from);const promote=m[4]==='成';if(promote&&!['P','L','N','S','B','R'].includes(p))throw Error('成りが不正');board.set(key,{p:promote?'+'+p:p,s});if(promote)msg.push('駒を成った');if(target){const base=target.p.replace('+','');hands[s][base]=(hands[s][base]||0)+1;msg.push('相手の駒を獲得（'+target.p+'）')}}
 prev=dest;
 let score=0;for(const v of board.values())score+=(v.s===0?1:-1)*values[v.p];for(let side=0;side<2;side++)for(const [p,n] of Object.entries(hands[side]))score+=(side===0?1:-1)*values[p]*n;
 const rank=y=>'abcdefghi'[Number(y)-1];
 const usi=drop?p+'*'+dest[0]+rank(dest[1]):m[5]+rank(m[6])+dest[0]+rank(dest[1])+(m[4]==='成'?'+':'');
 rows.push({ply,usi,move:m[0].trim().replace(/^\d+\s+/,''),material:score,comment:(msg.join('。')||'駒を移動')+'。駒の損得: '+(score>0?'先手 +'+score:score<0?'後手 +'+(-score):'互角')+'（探索評価ではありません）'});
 }
 if(!rows.length)throw Error('平手KIF棋譜を入力してください');return rows;
}
module.exports={analyzePosition};
