import React,{useState,useEffect,useRef} from 'react';
import {View,Text,TextInput,Button,ScrollView,ActivityIndicator,StyleSheet,NativeModules} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {WebView} from 'react-native-webview';
import * as Picker from 'expo-document-picker';
import {File} from 'expo-file-system';
import Storage from '@react-native-async-storage/async-storage';
const {analyzePosition}=require('./position.cjs');
import {openEngine} from './native-transport';
const {initialize,evaluate,comment}=require('./engine.cjs');
const URL='https://kifu-comment-lab.com/';
export default function App(){return <SafeAreaProvider><MainScreen/></SafeAreaProvider>}
function MainScreen(){
 const [mode,setMode]=useState('offline'),[attempt,setAttempt]=useState(0),[kifu,setKifu]=useState(''),[rows,setRows]=useState([]),[error,setError]=useState('');
 const timer=useRef(null), lock=useRef(false);
 const [busy,setBusy]=useState(false),[progress,setProgress]=useState('');
 // Local mode is always available; remote mode is opt-in.
 useEffect(()=>{let active=true; Storage.getItem('offline-kifu').then(v=>{if(active&&v)setKifu(v)}).catch(()=>{});return()=>{active=false}},[]);
 useEffect(()=>{if(mode==='loading'){timer.current=setTimeout(()=>setMode('offline'),5000);return()=>clearTimeout(timer.current)}},[mode,attempt]);
 const offline=()=>{clearTimeout(timer.current);setMode('offline')};
 const retry=()=>{setAttempt(a=>a+1);setMode('loading')};
 const importEval=async()=>{if(lock.current)return;lock.current=true;setBusy(true);setError('');try{const native=NativeModules.SuishoEngine;if(!native)throw Error('Androidエンジンが必要です');const r=await Picker.getDocumentAsync({copyToCacheDirectory:true});if(!r.canceled){await native.importEvaluation(r.assets[0].uri);setProgress('評価関数を保存しました')}}catch(e){setError(e.message)}finally{lock.current=false;setBusy(false)}};
 const run=async()=>{if(lock.current)return;lock.current=true;setBusy(true);setError('');setRows([]);let t;try{const result=analyzePosition(kifu);setProgress('エンジン起動中');t=await openEngine();await initialize(t);let before=await evaluate(t,[]),moves=[],out=[];for(const row of result){moves.push(row.usi);const after=await evaluate(t,moves);const sign=row.ply%2?-1:1;out.push({...row,comment:comment(before,after),score:after.kind==='cp'?String(sign*after.value):'詰み '+String(sign*after.value),best:before.bestmove,pv:before.pv.join(' ')});setRows([...out]);setProgress(row.ply+'/'+result.length+' 手');before=after;}await Storage.setItem('offline-kifu',kifu);setProgress('解析完了')}catch(e){setError(e.message);setProgress('解析中断')}finally{try{if(t)await t.close()}catch(e){setError(e.message)}lock.current=false;setBusy(false)}};
 const pick=async()=>{try{const r=await Picker.getDocumentAsync({copyToCacheDirectory:true});if(!r.canceled){const f=new File(r.assets[0].uri);if(f.size>2000000)throw new Error('2MB以下の棋譜を選択してください');setKifu(await f.text());setRows([]);setError('')}}catch(e){setError(e.message)}};
 return <SafeAreaView style={s.root}>{mode!=='offline'?<><Button title="オフライン版を開く" onPress={offline}/>{mode==='loading'&&<ActivityIndicator/>}<WebView key={attempt} source={{uri:URL}} onLoadEnd={()=>{}} onLoad={e=>{if(e.nativeEvent.url.startsWith(URL)){clearTimeout(timer.current);setMode(m=>m==='loading'?'online':m)}}} onError={offline} onHttpError={e=>{if(e.nativeEvent.statusCode>=500||e.nativeEvent.url===URL)offline()}} originWhitelist={['https://*']} /></>:<ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled"><Text style={s.title}>Kifu Comment Lab</Text><Text>オフラインモード（試作版）</Text><Text>棋譜は端末内のみで処理します。平手KIFを水匠で探索します。初回は展開済みの nn.bin を選択してください。完全な合法手検証は未搭載です。</Text><Button title="水匠5 評価関数を選択" onPress={importEval} disabled={busy}/><Button title="棋譜ファイル読み込み" onPress={pick} disabled={busy}/><TextInput editable={!busy} multiline value={kifu} onChangeText={v=>{setKifu(v);setRows([])}} placeholder="棋譜を貼り付ける" style={s.input}/><Button title="棋譜コメント解析" onPress={run} disabled={busy}/>{busy&&<ActivityIndicator/>}<Text>{progress}</Text>{!!error&&<Text accessibilityRole="alert">{error}</Text>}{rows.map(r=><View key={r.ply} style={s.item}><Text>{r.ply}手目 {r.move}</Text><Text>{r.comment}</Text><Text>先手基準評価値: {r.score}</Text><Text>指す前の最善手: {r.best}</Text><Text>読み筋: {r.pv}</Text></View>)}<Button title="Web版に接続（任意）" onPress={retry} disabled={busy}/></ScrollView>}</SafeAreaView>
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:'#fff'},body:{padding:20,paddingBottom:32,gap:14},title:{fontSize:24,fontWeight:'bold'},input:{minHeight:160,borderWidth:1,borderColor:'#888',padding:12,textAlignVertical:'top'},item:{padding:10,borderBottomWidth:1,borderColor:'#ccc'}});
