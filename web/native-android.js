const CHUNK=64*1024,MAX_BYTES=128*1024*1024;
let installed=null,busy=false;
export function isNativeAndroid(){return typeof globalThis.window?.AscreportsNative?.postMessage==='function';}
export function nativeAppVersion(){return (globalThis.navigator?.userAgent||'').match(/AscreportsNative\/([\d.]+)/)?.[1]||'2.0.0';}

export function createNativeExporter(bridge,{randomId=()=>crypto.randomUUID(),timeout=600000}={}){
 const waiting=new Map();
 bridge.onmessage=event=>{
  let message;try{message=JSON.parse(event.data);}catch{return;}
  const pending=waiting.get(message.id);if(!pending)return;
  waiting.delete(message.id);clearTimeout(pending.timer);
  if(message.status==='error')pending.reject(new Error(message.error||'The file could not be saved.'));
  else if(message.status==='cancelled')pending.reject(new Error('Export cancelled.'));
  else pending.resolve(message.status);
 };
 const request=message=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{waiting.delete(message.id);reject(new Error('Saving timed out. Please retry.'));},timeout);
  waiting.set(message.id,{resolve,reject,timer});
  try{bridge.postMessage(JSON.stringify(message));}catch(error){clearTimeout(timer);waiting.delete(message.id);reject(error);}
 });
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
 installed ||= createNativeExporter(window.AscreportsNative);
 return installed(blob,name);
}
export function nativeExportError(error){window.dispatchEvent(new CustomEvent('ascreports-native-export-error',{detail:error.message}));}
export function initializeNativeAndroid(){
 if(!isNativeAndroid())return false;
 document.documentElement.dataset.native='android';
 const bridge=window.AscreportsNative;
 installed ||= createNativeExporter(bridge);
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
