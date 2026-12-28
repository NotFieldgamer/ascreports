import test from 'node:test';
import assert from 'node:assert/strict';
import {createNativeExporter,isNativeAndroid} from '../web/native-android.js';

function bridge({failChunk=false,cancel=false}={}){
 const messages=[],chunks=[];
 const b={postMessage(raw){const value=JSON.parse(raw);messages.push(value);if(value.type==='chunk')chunks.push(Buffer.from(value.data,'base64'));if(value.type==='cancel')return;queueMicrotask(()=>b.onmessage({data:JSON.stringify({id:value.id,status:failChunk&&value.type==='chunk'?'error':value.type==='begin'?'ready':value.type==='chunk'?'chunk':cancel?'cancelled':'saved',error:'Disk full'})}));}};
 return {b,messages,chunks};
}
test('native exports preserve PDF bytes across many acknowledged chunks',async()=>{
 const {b,messages,chunks}=bridge(),bytes=Uint8Array.from({length:190001},(_,i)=>i%256);
 await createNativeExporter(b,{randomId:()=> 'fixture'})(new Blob([bytes],{type:'application/pdf'}),'both-chart-sets.pdf');
 assert.deepEqual(Buffer.concat(chunks),Buffer.from(bytes));
 assert.equal(messages[0].size,bytes.length);assert.equal(messages[0].name,'both-chart-sets.pdf');
 assert.deepEqual(messages.filter(m=>m.type==='chunk').map(m=>m.sequence),[0,1,2]);
 assert.equal(messages.at(-1).type,'finish');
});
test('a rejected chunk cancels the native transfer and never opens a partial file',async()=>{
 const {b,messages}=bridge({failChunk:true});
 await assert.rejects(createNativeExporter(b)(new Blob(['complete report'],{type:'application/pdf'}),'report.pdf'),/Disk full/);
 assert.ok(!messages.some(m=>m.type==='finish'));assert.equal(messages.at(-1).type,'cancel');
});
test('Android picker cancellation is reported rather than claimed as a saved report',async()=>{
 const {b}=bridge({cancel:true});
 await assert.rejects(createNativeExporter(b)(new Blob([],{type:'application/json'}),'backup.json'),/cancelled/);
});
test('timeout releases the export lock and leaves later exports usable',async()=>{
 const messages=[],b={postMessage:raw=>messages.push(JSON.parse(raw))};
 await assert.rejects(createNativeExporter(b,{timeout:10})(new Blob(['x']),'slow.txt'),/timed out/);
 assert.equal(messages.at(-1).type,'cancel');
 const valid=bridge();await createNativeExporter(valid.b)(new Blob(['ok'],{type:'text/plain'}),'ok.txt');
});
test('ordinary browsers cannot activate native mode using just a URL parameter',()=>{
 assert.equal(isNativeAndroid(),false);
});
