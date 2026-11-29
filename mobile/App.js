import React,{useState,useEffect,useRef} from 'react';
import {View,Text,TextInput,Button,ScrollView,ActivityIndicator,StyleSheet} from 'react-native';
import {SafeAreaProvider,SafeAreaView} from 'react-native-safe-area-context';
import {WebView} from 'react-native-webview';
import * as Picker from 'expo-document-picker';
import {File} from 'expo-file-system';
import Storage from '@react-native-async-storage/async-storage';
const {analyzePosition}=require('./position.cjs');
const URL='https://kifu-comment-lab.com/';
export default function App(){return <SafeAreaProvider><MainScreen/></SafeAreaProvider>}
function MainScreen(){
 const [mode,setMode]=useState('offline'),[attempt,setAttempt]=useState(0),[kifu,setKifu]=useState(''),[rows,setRows]=useState([]),[error,setError]=useState('');
 const timer=useRef(null);
 // Local mode is always available; remote mode is opt-in.
 useEffect(()=>{let active=true; Storage.getItem('offline-kifu').then(v=>{if(active&&v)setKifu(v)}).catch(()=>{});return()=>{active=false}},[]);
 useEffect(()=>{if(mode==='loading'){timer.current=setTimeout(()=>setMode('offline'),5000);return()=>clearTimeout(timer.current)}},[mode,attempt]);
 const offline=()=>{clearTimeout(timer.current);setMode('offline')};
 const retry=()=>{setAttempt(a=>a+1);setMode('loading')};
 const run=async()=>{try{setError('');const result=analyzePosition(kifu);setRows(result);await Storage.setItem('offline-kifu',kifu)}catch(e){setError(e.message)}};
 const pick=async()=>{try{const r=await Picker.getDocumentAsync({copyToCacheDirectory:true});if(!r.canceled){const f=new File(r.assets[0].uri);if(f.size>2000000)throw new Error('2MB以下の棋譜を選択してください');setKifu(await f.text());setRows([]);setError('')}}catch(e){setError(e.message)}};
 return <SafeAreaView style={s.root}>{mode!=='offline'?<><Button title="オフライン版を開く" onPress={offline}/>{mode==='loading'&&<ActivityIndicator/>}<WebView key={attempt} source={{uri:URL}} onLoadEnd={()=>{}} onLoad={e=>{if(e.nativeEvent.url.startsWith(URL)){clearTimeout(timer.current);setMode(m=>m==='loading'?'online':m)}}} onError={offline} onHttpError={e=>{if(e.nativeEvent.statusCode>=500||e.nativeEvent.url===URL)offline()}} originWhitelist={['https://*']} /></>:<ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled"><Text style={s.title}>Kifu Comment Lab</Text><Text>オフラインモード（試作版）</Text><Text>棋譜は端末内のみで処理します。平手KIFの駒の損得を解析します。探索AI・合法手検証は未搭載です。</Text><Button title="棋譜ファイル読み込み" onPress={pick}/><TextInput multiline value={kifu} onChangeText={v=>{setKifu(v);setRows([])}} placeholder="棋譜を貼り付ける" style={s.input}/><Button title="棋譜コメント解析" onPress={run}/>{!!error&&<Text accessibilityRole="alert">{error}</Text>}{rows.map(r=><View key={r.ply} style={s.item}><Text>{r.ply}手目 {r.move}</Text><Text>{r.comment}</Text></View>)}<Button title="Web版に接続（任意）" onPress={retry}/></ScrollView>}</SafeAreaView>
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:'#fff'},body:{padding:20,paddingBottom:32,gap:14},title:{fontSize:24,fontWeight:'bold'},input:{minHeight:160,borderWidth:1,borderColor:'#888',padding:12,textAlignVertical:'top'},item:{padding:10,borderBottomWidth:1,borderColor:'#ccc'}});
