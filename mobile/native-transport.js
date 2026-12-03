import {NativeModules,NativeEventEmitter} from 'react-native';
export async function openEngine(){
 const native=NativeModules.SuishoEngine;
 if(!native)throw Error('水匠ネイティブエンジンが搭載されていません');
 const emitter=new NativeEventEmitter(native);
 const listeners=new Set();
 const sub=emitter.addListener('SuishoLine',line=>{for(const fn of listeners)fn(line)});
 try{await native.start()}catch(e){sub.remove();throw e}
 return {send(command){native.send(command)},subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)},async close(){sub.remove();listeners.clear();await native.stop()}};
}
