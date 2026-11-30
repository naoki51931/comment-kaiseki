import React,{useState,useEffect,useRef} from 'react';
import {View,Text,TextInput,Button,ScrollView,ActivityIndicator,StyleSheet,NativeModules,Pressable} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {WebView} from 'react-native-webview';
import * as Picker from 'expo-document-picker';
import {File} from 'expo-file-system';
import Storage from '@react-native-async-storage/async-storage';
const {analyzePosition}=require('./position.cjs');
import {openEngine} from './native-transport';
const {initialize,evaluate,comment}=require('./engine.cjs');
const {move:legalMove}=require('./rules.cjs');
const URL='https://kifu-comment-lab.com/';
export default function App(){return <SafeAreaProvider><MainScreen/></SafeAreaProvider>}
function MainScreen(){
 const [mode,setMode]=useState('offline'),[attempt,setAttempt]=useState(0),[kifu,setKifu]=useState(''),[rows,setRows]=useState([]),[error,setError]=useState('');
 const [menu,setMenu]=useState(false),[editor,setEditor]=useState('board'),[ply,setPly]=useState(0),[custom,setCustom]=useState(null),[piece,setPiece]=useState('P'),[side,setSide]=useState(0);
 const [selected,setSelected]=useState(null),[promote,setPromote]=useState(false);
 const [customHands,setCustomHands]=useState([{},{}]),[customTurn,setCustomTurn]=useState(0);
 const hands=editor==='position'?customHands:replayHands(kifu,ply);
 const scrollRef=useRef(null),boardY=useRef(0);
 const [initialScore,setInitialScore]=useState(null);
 const currentScore=ply===0?initialScore:rows.find(r=>r.ply===ply)?.score;
 const jumpTo=p=>{setEditor('board');setPly(p);scrollRef.current?.scrollTo({y:boardY.current,animated:true})};
 const timer=useRef(null), lock=useRef(false);
 const [busy,setBusy]=useState(false),[progress,setProgress]=useState('');
 // Local mode is always available; remote mode is opt-in.
 useEffect(()=>{let active=true; Storage.getItem('offline-kifu').then(v=>{if(active&&v)setKifu(v)}).catch(()=>{});return()=>{active=false}},[]);
 useEffect(()=>{if(mode==='loading'){timer.current=setTimeout(()=>setMode('offline'),5000);return()=>clearTimeout(timer.current)}},[mode,attempt]);
 const offline=()=>{clearTimeout(timer.current);setMode('offline')};
 const retry=()=>{if(lock.current)return;setAttempt(a=>a+1);setMode('loading')};
 const importEval=async()=>{if(lock.current)return;lock.current=true;setBusy(true);setError('');try{const native=NativeModules.SuishoEngine;if(!native)throw Error('Androidエンジンが必要です');const r=await Picker.getDocumentAsync({copyToCacheDirectory:true});if(!r.canceled){await native.importEvaluation(r.assets[0].uri);lock.current=false;setBusy(false);setProgress('評価関数を保存しました。棋譜コメント解析を実行できます。')}}catch(e){setError(e.message)}finally{lock.current=false;setBusy(false)}};
 const run=async()=>{if(lock.current)return;lock.current=true;setBusy(true);setError('');setRows([]);setInitialScore(null);let t;try{const result=analyzePosition(kifu);setProgress('エンジン起動中');t=await openEngine();await initialize(t);let before=await evaluate(t,[]),moves=[],out=[];setInitialScore(before.kind==='cp'?String(before.value):'詰み筋 '+String(before.value));for(const row of result){moves.push(row.usi);const after=await evaluate(t,moves);const sign=row.ply%2?-1:1;out.push({...row,comment:comment(before,after),score:after.kind==='cp'?(sign*after.value>0?'+':'')+String(sign*after.value):((sign*after.value>0?'先手':'後手')+'勝ちの詰み筋（'+Math.abs(after.value)+'手）'),best:japaneseMoves([before.bestmove],makeBoard(kifu,row.ply-1),(row.ply-1)%2),pv:japaneseMoves(before.pv,makeBoard(kifu,row.ply-1),(row.ply-1)%2),depth:before.depth});setRows([...out]);setProgress(row.ply+'/'+result.length+' 手');before=after;}await Storage.setItem('offline-kifu',kifu);setProgress('解析完了')}catch(e){setError(e.message);setProgress('解析中断')}finally{try{if(t)await t.close()}catch(e){setError(e.message)}lock.current=false;setBusy(false)}};
 useEffect(()=>{setSelected(null)},[ply,editor,kifu]);
 const play=key=>{if(busy)return;try{const history=kifu.trim()?analyzePosition(kifu).slice(0,ply):[],b=makeBoard(kifu,ply),turn=ply%2;
 if(b[key]?.s===turn){setSelected(key);return}if(!selected)return;
 if(ply!==moveCount(kifu))throw Error('途中局面の編集は未対応です。最終局面を選択してください');
 const drop=selected.startsWith('*'),v=drop?{p:selected.slice(1)}:b[selected];legalMove(b,hands[turn],turn,selected,key,drop?false:promote);
 const line=(ply+1)+' '+key[0]+'一二三四五六七八九'[Number(key[2])-1]+names[v.p]+(drop?'打':(promote?'成':'')+'('+selected[0]+selected[2]+')');
 setKifu(history.map(r=>r.ply+' '+r.move).concat(line).join('\n'));setPly(ply+1);setRows([]);setInitialScore(null);setSelected(null);setPromote(false);setError('');
 }catch(e){setError(e.message)}};
 const pick=async()=>{try{const r=await Picker.getDocumentAsync({copyToCacheDirectory:true});if(!r.canceled){const f=new File(r.assets[0].uri);if(f.size>2000000)throw new Error('2MB以下の棋譜を選択してください');setKifu(await f.text());setPly(0);setCustom(null);setEditor('board');setRows([]);setInitialScore(null);setError('')}}catch(e){setError(e.message)}};
 return <SafeAreaView style={s.root}>{mode!=='offline'?<><Button title="オフライン版を開く" onPress={offline}/>{mode==='loading'&&<ActivityIndicator/>}<WebView key={attempt} source={{uri:URL}} onLoadEnd={()=>{}} onLoad={e=>{if(e.nativeEvent.url.startsWith(URL)){clearTimeout(timer.current);setMode(m=>m==='loading'?'online':m)}}} onError={offline} onHttpError={e=>{if(e.nativeEvent.statusCode>=500||e.nativeEvent.url===URL)offline()}} originWhitelist={['https://*']} /></>:<ScrollView ref={scrollRef} contentContainerStyle={s.body} keyboardShouldPersistTaps="handled"><Text style={s.title}>Kifu Comment Lab</Text><Button title="☰ メニュー" onPress={()=>setMenu(v=>!v)}/>{menu&&<View><Button title="棋譜編集" disabled={busy} onPress={()=>{setEditor('kifu');setMenu(false)}}/><Button title="局面編集" disabled={busy} onPress={()=>{setCustom(makeBoard(kifu,ply));setCustomHands(replayHands(kifu,ply));setCustomTurn(ply%2);setEditor('position');setMenu(false)}}/><Button title="将棋盤" onPress={()=>{setEditor('board');setMenu(false)}}/></View>}{editor==='kifu'&&<View><Text>盤上で駒を選択して移動先をタップ（最終局面）</Text><Button title={promote?'成る：ON':'成る：OFF'} onPress={()=>setPromote(v=>!v)} disabled={busy}/></View>}<View onLayout={e=>{boardY.current=e.nativeEvent.layout.y}}><HandView side={1} hand={hands[1]} selected={selected} onPick={p=>{if(!busy&&editor==='kifu'&&ply%2===1){setSelected('*'+p);setPromote(false)}}}/><BoardView selected={selected} board={editor==='position'&&custom?custom:makeBoard(kifu,ply)} onSquare={(key)=>{if(editor==='position'&&!busy)setCustom(b=>({...b,[key]:piece?{p:piece,s:side}:null}));else if(editor==='kifu')play(key)}}/><HandView side={0} hand={hands[0]} selected={selected} onPick={p=>{if(!busy&&editor==='kifu'&&ply%2===0){setSelected('*'+p);setPromote(false)}}}/>{editor!=='position'&&<View style={{gap:8,marginTop:8}}><View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Button title="初期" onPress={()=>setPly(0)}/><Text style={{fontSize:20,fontWeight:'bold'}}>{ply} / {moveCount(kifu)} 手</Text><Button title="最終" onPress={()=>setPly(moveCount(kifu))}/></View><View style={{flexDirection:'row',gap:10}}>{[[-1,'◀ 前へ'],[1,'次へ ▶']].map(([d,label])=>{const disabled=d<0?ply===0:ply>=moveCount(kifu);return <Pressable key={d} accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={()=>setPly(v=>Math.max(0,Math.min(moveCount(kifu),v+d)))} style={{flex:1,minHeight:64,backgroundColor:disabled?'#ddd':'#2196f3',borderRadius:6,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:22,fontWeight:'bold',color:disabled?'#555':'#fff'}}>{label}</Text></Pressable>})}</View><Text style={{fontSize:22,fontWeight:'bold',textAlign:'center'}}>先手基準評価値：{currentScore??'未解析'}</Text></View>}</View>{editor!=='position'&&<View style={{gap:4}}><Text style={{fontSize:18,fontWeight:'bold'}}>棋譜一覧（タップで局面へ移動）</Text><ScrollView nestedScrollEnabled style={{maxHeight:220}}>{safeRows(kifu).map(r=><Pressable key={r.ply} accessibilityRole="button" onPress={()=>jumpTo(r.ply)} style={{padding:12,backgroundColor:ply===r.ply?'#d9edff':'#f5f5f5',borderBottomWidth:1,borderColor:'#ddd'}}><Text>{r.ply}手目 {r.move}　{rows.find(v=>v.ply===r.ply)?.score??'未解析'}</Text></Pressable>)}</ScrollView></View>}{editor==='position'&&<View><Text>局面編集（盤上の駒配置）</Text><Button title={side===0?'先手：切替':'後手：切替'} onPress={()=>setSide(v=>1-v)}/><View style={{flexDirection:'row',flexWrap:'wrap'}}>{['P','L','N','S','G','B','R','K','+P','+L','+N','+S','+B','+R',''].map(p=><Pressable key={p||'empty'} onPress={()=>setPiece(p)} style={{padding:8,backgroundColor:piece===p?'#edbb70':'#eee'}}><Text>{names[p]||'消去'}</Text></Pressable>)}</View><Button title={customTurn===0?"手番：先手":"手番：後手"} onPress={()=>setCustomTurn(v=>1-v)} disabled={busy}/><Text>持ち駒編集（配置側の駒）</Text>{["P","L","N","S","G","B","R"].map(p=><View key={p} style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between"}}><Text>{names[p]} {customHands[side][p]||0}</Text>{[-1,1].map(d=><Button key={d} title={d>0?"+":"−"} disabled={busy} onPress={()=>setCustomHands(h=>h.map((v,i)=>i===side?{...v,[p]:Math.max(0,Math.min(18,(v[p]||0)+d))}:v))}/>)}</View>)}<Button title="平手に戻す" onPress={()=>{setCustom(makeBoard("",0));setCustomHands([{},{}]);setCustomTurn(0)}}/><Text selectable>SFEN: {boardSfen(custom)} {customTurn?'w':'b'} {handSfen(customHands)} 1</Text><Text>編集局面は棋譜解析にはまだ反映されません。</Text></View>}<Text>オフラインモード（試作版）</Text><Text>棋譜は端末内のみで処理します。平手KIFを水匠で探索します。初回は展開済みの nn.bin を選択してください。完全な合法手検証は未搭載です。</Text><Button title="水匠5 評価関数を選択" onPress={importEval} disabled={busy}/><Button title="棋譜ファイル読み込み" onPress={pick} disabled={busy}/><Button title="棋譜を貼り付け" onPress={()=>{setEditor('kifu');setMenu(false)}} disabled={busy}/>{editor==='kifu'&&<View style={{gap:8}}><Text>棋譜テキストを長押しして貼り付けてください（KIF形式）</Text><TextInput editable={!busy} multiline value={kifu} onChangeText={v=>{setKifu(v);setRows([]);setInitialScore(null);setPly(0)}} placeholder="ここを長押しして棋譜を貼り付ける" style={s.input}/><Button title="貼り付けた棋譜を表示" disabled={busy} onPress={()=>{try{analyzePosition(kifu);setPly(0);setEditor("board");setError("");Storage.setItem("offline-kifu",kifu).catch(()=>{});scrollRef.current?.scrollTo({y:boardY.current,animated:true})}catch(e){setError(e.message)}}}/></View>}<Button title="棋譜コメント解析" onPress={run} disabled={busy}/>{busy&&<View><ActivityIndicator/><Text>処理中です。完了までお待ちください。</Text></View>}<Text>{progress}</Text>{!!error&&<Text accessibilityRole="alert">{error}</Text>}{rows.map(r=><Pressable accessibilityRole="button" onPress={()=>jumpTo(r.ply)} key={r.ply} style={s.item}><Text>{r.ply}手目 {r.move}</Text><Text>{r.comment}</Text><Text>先手基準評価値: {r.score}</Text><Text>指す前の最善手: {r.best}</Text><Text>読み筋: {r.pv}</Text><Text>探索深さ: {r.depth}手</Text><Text style={{color:'#1565c0'}}>タップして局面を表示</Text></Pressable>)}<Button title="Web版に接続（任意）" onPress={retry} disabled={busy}/></ScrollView>}</SafeAreaView>
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:'#fff'},body:{padding:20,paddingBottom:32,gap:14},title:{fontSize:24,fontWeight:'bold'},input:{minHeight:160,borderWidth:1,borderColor:'#888',padding:12,textAlignVertical:'top'},item:{padding:10,borderBottomWidth:1,borderColor:'#ccc'}});

const names={P:'歩',L:'香',N:'桂',S:'銀',G:'金',B:'角',R:'飛',K:'玉','+P':'と','+L':'成香','+N':'成桂','+S':'成銀','+B':'馬','+R':'龍'};
function safeRows(kifu){try{return analyzePosition(kifu)}catch{return []}}
function moveCount(kifu){try{return analyzePosition(kifu).length}catch{return 0}}
function makeBoard(kifu,ply){
 const b={};const put=(x,y,p,s)=>b[x+','+y]={p,s};
 for(let x=1;x<=9;x++){put(x,1,'LNSGKGSNL'[x-1],1);put(x,3,'P',1);put(x,7,'P',0);put(x,9,'LNSGKGSNL'[x-1],0)}
 put(2,2,'B',1);put(8,2,'R',1);put(2,8,'R',0);put(8,8,'B',0);
 if(!ply)return b;
 try{for(const row of analyzePosition(kifu).slice(0,ply)){const u=row.usi,rank=c=>'abcdefghi'.indexOf(c)+1,d=u[2]+','+rank(u[3]);if(u[1]==='*'){b[d]={p:u[0],s:(row.ply-1)%2}}else{const f=u[0]+','+rank(u[1]),v=b[f];delete b[f];b[d]={...v,p:u.endsWith('+')?'+'+v.p:v.p}}}}catch{}
 return b;
}
function boardSfen(b){if(!b)return '';return Array.from({length:9},(_,y)=>{let out='',empty=0;for(let x=9;x>=1;x--){const v=b[x+','+(y+1)];if(!v){empty++;continue}if(empty){out+=empty;empty=0}out+=v.s?v.p.toLowerCase():v.p}return out+(empty||'')}).join('/')}
function BoardView({board,onSquare,selected}){return <View style={{width:'100%',aspectRatio:1,backgroundColor:'#e8bd79',borderWidth:1}}>{Array.from({length:9},(_,y)=><View key={y} style={{flex:1,flexDirection:'row'}}>{Array.from({length:9},(_,i)=>{const key=(9-i)+','+(y+1),v=board[key];return <Pressable key={key} accessibilityLabel={key+' '+(v?names[v.p]:'空')} onPress={()=>onSquare(key)} style={{flex:1,backgroundColor:selected===key?'#f5e58b':'transparent',borderWidth:0.5,borderColor:'#79552d',alignItems:'center',justifyContent:'center'}}><Text adjustsFontSizeToFit numberOfLines={1} style={{fontSize:20,color:'#21170d',fontWeight:'bold',transform:[{rotate:v?.s?'180deg':'0deg'}]}}>{v?names[v.p]:''}</Text></Pressable>})}</View>)}</View>}

function replayHands(kifu,ply){const h=[{},{}],b=makeBoard('',0);if(!ply)return h;try{for(const row of analyzePosition(kifu).slice(0,ply)){const u=row.usi,s=(row.ply-1)%2,rank=c=>'abcdefghi'.indexOf(c)+1,d=u[2]+','+rank(u[3]);if(u[1]==='*'){h[s][u[0]]=(h[s][u[0]]||0)-1;b[d]={p:u[0],s}}else{const f=u[0]+','+rank(u[1]),v=b[f],target=b[d];if(target){const p=target.p.replace('+','');h[s][p]=(h[s][p]||0)+1}delete b[f];b[d]={...v,p:u.endsWith('+')?'+'+v.p:v.p}}}}catch{}return h}
function handSfen(h){return h.map((v,s)=>'RBGSNLP'.split('').map(p=>v[p]>0?(v[p]>1?v[p]:'')+(s?p.toLowerCase():p):'').join('')).join('')||'-'}
function HandView({side,hand,onPick,selected}){return <View style={{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:6}}><Text>{side?'後手':'先手'} 持ち駒：</Text>{'RBGSNLP'.split('').filter(p=>hand[p]>0).map(p=><Pressable key={p} onPress={()=>onPick(p)} style={{padding:6,backgroundColor:selected==='*'+p?'#f5e58b':'#e8bd79'}}><Text>{names[p]}×{hand[p]}</Text></Pressable>)}</View>}

function japaneseMoves(moves,initial,turn){
 const b={...initial},out=[],rank='abcdefghi',kanji='一二三四五六七八九';
 for(const u of moves){
 if(u==='resign'){out.push('投了');break}if(u==='win'){out.push('入玉宣言勝ち');break}
 if(!u||u==='none'||u==='(none)'){out.push('指し手なし');break}
 if(!/^(?:[1-9][a-i][1-9][a-i]\+?|[PLNSGBR]\*[1-9][a-i])$/.test(u)){out.push('未対応の指し手');break}
 const drop=u[1]==='*',d=u[2]+','+(rank.indexOf(u[3])+1),f=u[0]+','+(rank.indexOf(u[1])+1),v=drop?{p:u[0],s:turn}:b[f];
 if(!v||v.s!==turn||!names[v.p]){out.push('読み筋を表示できません');break}
 out.push((turn?'△':'▲')+'１２３４５６７８９'[Number(u[2])-1]+kanji[rank.indexOf(u[3])]+names[v.p]+(drop?'打':u.endsWith('+')?'成':'')+(drop?'':'('+u[0]+(rank.indexOf(u[1])+1)+')'));
 if(!drop)delete b[f];b[d]={p:u.endsWith('+')?'+'+v.p:v.p,s:turn};turn=1-turn;
 }
 return out.join(' ')||'読み筋なし';
}
