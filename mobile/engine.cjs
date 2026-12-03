// Transport contract: send(command), subscribe(lineHandler) -> unsubscribe.
function parseInfo(line){
 if(!line.startsWith('info '))return null;
 const score=line.match(/\bscore (cp|mate) (-?\d+)(?=\s|$)/);
 if(!score||/\b(?:lowerbound|upperbound)\b/.test(line))return null;
 const pv=line.match(/\bpv (.+)$/);
 return {kind:score[1],value:Number(score[2]),pv:pv?pv[1].trim().split(/\s+/):[],depth:Number(line.match(/\bdepth (\d+)/)?.[1]||0)};
}
function comment(before,after){
 if(before.kind!=='cp'||after.kind!=='cp')return '詰みを含む局面です。読み筋を確認してください。';
 const loss=before.value+after.value;
 if(loss>=600)return '大悪手候補：形勢を大きく損ねました。';
 if(loss>=300)return '悪手候補：評価値が大きく低下しました。';
 if(loss>=100)return '疑問手候補：別の指し手を検討できます。';
 return '評価値の大きな低下はありません。';
}
function request(transport,command,done,timeout=10000){
 return new Promise((resolve,reject)=>{
 const candidates=new Map();let last=null,finished=false,unsubscribe=()=>{};
 const finish=(err,result)=>{if(finished)return;finished=true;clearTimeout(timer);unsubscribe();err?reject(err):resolve(result)};
 const timer=setTimeout(()=>finish(new Error('USI応答タイムアウト。エンジンを再起動してください。')),timeout);
 try{unsubscribe=transport.subscribe(line=>{const info=parseInfo(line);if(info){const rank=Number(line.match(/\bmultipv (\d+)/)?.[1]||1);candidates.set(rank,info);if(rank===1)last=info}if(done(line))finish(null,{line,info:last,candidates:[...candidates.entries()].sort((a,b)=>a[0]-b[0]).map(([rank,v])=>({...v,rank}))})});transport.send(command)}catch(e){finish(e)}
 });
}
async function initialize(t,multiPV=1){await request(t,'usi',l=>l==='usiok');if(multiPV===3)t.send('setoption name MultiPV value 3');await request(t,'isready',l=>l==='readyok');t.send('usinewgame')}
async function evaluate(t,moves,nodes=10000,thinkMs=0){
 if(!Number.isSafeInteger(thinkMs)||thinkMs<0||thinkMs>120000)throw new Error('探索時間が不正です');
 if(!Number.isSafeInteger(nodes)||nodes<1||nodes>1000000)throw new Error('Invalid nodes');
 if(!moves.every(m=>/^(?:[1-9][a-i][1-9][a-i]\+?|[PLNSGBR]\*[1-9][a-i])$/.test(m)))throw new Error('Invalid move');
 t.send('position startpos'+(moves.length?' moves '+moves.join(' '):''));
 const r=await request(t,thinkMs?'go movetime '+thinkMs:'go nodes '+nodes,l=>l.startsWith('bestmove '),thinkMs?thinkMs+15000:10000);
 if(!r.info)throw new Error('評価値がありません');
 return {...r.info,bestmove:r.line.split(/\s+/)[1],candidates:r.candidates};
}
module.exports={parseInfo,comment,initialize,evaluate};
