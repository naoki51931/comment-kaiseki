const {analyzePosition}=require('./position.cjs');
const {initialize,evaluate,comment}=require('./engine.cjs');
async function analyzeGame(transport,kifu,{nodes=10000,onProgress=()=>{},signal}={}){
 const rows=analyzePosition(kifu),moves=[],results=[];
 const check=()=>{if(signal?.aborted)throw Error('解析を中断しました')};
 check();await initialize(transport);
 let before=await evaluate(transport,moves,nodes);
 for(const row of rows){check();moves.push(row.usi);const after=await evaluate(transport,moves,nodes);check();results.push({...row,score:after.kind==='cp'?((row.ply%2?-after.value:after.value)||0):null,mate:after.kind==='mate'?after.value:null,bestmove:before.bestmove,pv:before.pv,comment:comment(before,after)});before=after;onProgress(results.length,rows.length)}
 return results;
}
module.exports={analyzeGame};
