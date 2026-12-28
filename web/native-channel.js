export function createNativeChannel(bridge,{timeout=600000}={}){
 const waiting=new Map();
 bridge.onmessage=event=>{
  let value;try{value=JSON.parse(event.data);}catch{return;}
  const pending=waiting.get(value?.id);if(!pending)return;
  waiting.delete(value.id);clearTimeout(pending.timer);
  if(value.status==='error'||value.status==='cancelled'){
   const error=new Error(value.status==='cancelled'?(value.code==='AUTH_CANCELLED'?'Google sign-in cancelled.':'Action cancelled.'):(value.error||'The Android action failed.'));
   error.code=value.code||'NATIVE_ACTION_FAILED';pending.reject(error);
  }else pending.resolve(value);
 };
 return {
  post(value){bridge.postMessage(JSON.stringify(value));},
  request(value,{timeout:limit=timeout}={}){return new Promise((resolve,reject)=>{
   if(waiting.has(value.id)){reject(new Error('An Android action is already using this identifier.'));return;}
   const timer=setTimeout(()=>{waiting.delete(value.id);reject(new Error('The Android action timed out. Please retry.'));},limit);
   waiting.set(value.id,{resolve,reject,timer});
   try{bridge.postMessage(JSON.stringify(value));}catch{clearTimeout(timer);waiting.delete(value.id);reject(new Error('The Android action could not start.'));}
  });}
 };
}
