import {createNativeChannel} from './native-channel.js';
const CHUNK=64*1024,MAX_BYTES=128*1024*1024;
let installed=null,busy=false;
export function isNativeAndroid(){return typeof globalThis.window?.AscreportsNative?.postMessage==='function';}
export function nativeAppVersion(){return (globalThis.navigator?.userAgent||'').match(/AscreportsNative\/([\d.]+)/)?.[1]||'2.0.0';}

export function createNativeExporter(bridge,{randomId=()=>crypto.randomUUID(),timeout=600000,channel=createNativeChannel(bridge,{timeout})}={}){
 const request=async message=>(await channel.request(message)).status;
 return async function exportFile(blob,name){
  if(busy)throw new Error('Finish saving the current file first.');
  if(blob.size>MAX_BYTES)throw new Error('Keep each export under 128 MB.');
  busy=true;const id=randomId();
  try{
   if(await request({type:'begin',id,name,mime:blob.type||'text/plain',size:blob.size})!=='ready')throw new Error('Android could not prepare the file.');
   let sequence=0;
   for(let offset=0;offset<blob.size;offset+=CHUNK){
    const bytes=new Uint8Array(await blob.slice(offset,offset+CHUNK).arrayBuffer());
    let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);
    if(await request({type:'chunk',id,sequence:sequence++,data:btoa(binary)})!=='chunk')throw new Error('The file transfer was interrupted.');
   }
   if(await request({type:'finish',id})!=='saved')throw new Error('Android did not confirm saving this file.');
  }catch(error){try{bridge.postMessage(JSON.stringify({type:'cancel',id}));}catch{}throw error;}
  finally{busy=false;}
 };
}
export function saveNativeBlob(blob,name){
 if(!isNativeAndroid())throw new Error('The Android file saver is unavailable.');
 return nativeClient().exporter(blob,name);
}
function nativeClient(){
 if(!installed){const bridge=window.AscreportsNative,channel=createNativeChannel(bridge);installed={channel,exporter:createNativeExporter(bridge,{channel})};}
 return installed;
}
export async function requestNativeGoogleCredential(webClientId){
 if(!isNativeAndroid())throw new Error('Open the installed Android app to use native Google sign-in.');
 const channel=nativeClient().channel,id='google-'+crypto.randomUUID();
 try{
  const result=await channel.request({type:'google-sign-in',id,webClientId},{timeout:180000});
  if(result.status!=='google-token'||typeof result.token!=='string'||result.token.length<100||result.token.length>20000)throw new Error('Google did not return a usable sign-in credential.');
  return result;
 }catch(error){try{channel.post({type:'google-cancel',id});}catch{}throw error;}
}
export async function clearNativeGoogleState(){
 if(!isNativeAndroid())return;
 await nativeClient().channel.request({type:'google-clear',id:'clear-'+crypto.randomUUID()},{timeout:15000});
}
export function nativeExportError(error){window.dispatchEvent(new CustomEvent('ascreports-native-export-error',{detail:error.message}));}
export function initializeNativeAndroid(){
 if(!isNativeAndroid())return false;
 document.documentElement.dataset.native='android';
 const bridge=window.AscreportsNative;
 nativeClient();
 const theme=()=>bridge.postMessage(JSON.stringify({type:'theme',dark:document.documentElement.dataset.theme==='dark'}));
 new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});theme();
 window.addEventListener('ascreports-native-keyboard',event=>{document.documentElement.dataset.keyboard=event.detail;});
 document.addEventListener('click',event=>{
  const anchor=event.target.closest?.('a[download]');if(!anchor)return;
  const url=new URL(anchor.href,location.href);if(url.origin!==location.origin&&url.protocol!=='blob:')return;
  event.preventDefault();
  void (async()=>{const response=await fetch(url);if(!response.ok)throw new Error('This export could not be opened.');await saveNativeBlob(await response.blob(),anchor.download||url.pathname.split('/').pop()||'Ascreports-export');})().catch(nativeExportError);
 });
 bridge.postMessage(JSON.stringify({type:'ready'}));
 return true;
}
