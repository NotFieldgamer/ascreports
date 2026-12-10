import test from 'node:test';
import assert from 'node:assert/strict';
import {WorkspaceSync,WorkspaceConflict,WorkspaceSetupRequired,supabaseWorkspaceRepository} from '../web/workspace-sync.js';
import {authView} from '../web/account-view.js';
import {setStorageOwner,readWorkspace,writeWorkspace,clearWorkspaceCache,workspaceKey} from '../web/storage.js';

test('workspace caches are isolated by account and explicit logout removes only that cache',()=>{
 const cache=new Map();globalThis.localStorage={getItem:k=>cache.get(k)||null,setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)};
 setStorageOwner('alice');writeWorkspace({profiles:[{name:'Alice private chart'}]});setStorageOwner('bob');assert.equal(readWorkspace(),null);writeWorkspace({profiles:[{name:'Bob private chart'}]});setStorageOwner('alice');assert.equal(readWorkspace().profiles[0].name,'Alice private chart');clearWorkspaceCache('alice');assert.equal(readWorkspace(),null);assert.ok(cache.has(workspaceKey('bob')));setStorageOwner('local');assert.equal(readWorkspace(),null);
});
test('serialized saves keep the latest edit that arrives while a previous save is in flight',async()=>{
 const calls=[];let finishFirst;const first=new Promise(resolve=>{finishFirst=resolve;});
 const sync=new WorkspaceSync({load:async()=>({revision:3,payload:{profiles:[]}}),save:async(payload,revision)=>{calls.push({payload,revision});if(calls.length===1)await first;return revision+1;}},{delay:10000});
 await sync.load();sync.enqueue({profiles:[{name:'First'}]});const saving=sync.flush();sync.enqueue({profiles:[{name:'Latest'}]});finishFirst();await saving;
 assert.equal(calls.length,2);assert.deepEqual(calls.map(c=>c.revision),[3,4]);assert.equal(calls[1].payload.profiles[0].name,'Latest');assert.equal(sync.revision,5);assert.equal(sync.pending,false);sync.dispose();
});
test('a cloud revision conflict preserves the draft and cannot be retried into an overwrite',async()=>{
 let writes=0;const states=[];const sync=new WorkspaceSync({load:async()=>null,save:async()=>{writes++;throw new WorkspaceConflict();}},{delay:10000,onStatus:s=>states.push(s.state)});
 sync.enqueue({profiles:[{name:'Unsynced'}]});await assert.rejects(sync.flush(),/another device/);assert.equal(sync.queued.profiles[0].name,'Unsynced');await assert.rejects(sync.retry(),/another device/);assert.equal(writes,1);assert.ok(states.includes('conflict'));sync.dispose();
});
test('temporary failures keep the latest draft and retry from the last successful revision',async()=>{
 let fail=true;const sync=new WorkspaceSync({load:async()=>({revision:8,payload:{profiles:[]}}),save:async(_,rev)=>{if(fail)throw new Error('offline');return rev+1;}},{delay:10000});await sync.load();sync.enqueue({profiles:[{name:'Offline draft'}]});await assert.rejects(sync.flush(),/offline/);assert.equal(sync.revision,8);fail=false;await sync.retry();assert.equal(sync.revision,9);assert.equal(sync.pending,false);sync.dispose();
});
test('repository requests are account-filtered and map server conflicts without retrying',async()=>{
 const seen=[];const client={from:table=>({select:columns=>({eq:(column,user)=>({maybeSingle:async()=>{seen.push([table,columns,column,user]);return {data:{revision:2,payload:{profiles:[]}}};}})})}),rpc:async(name,args)=>{seen.push([name,args]);return {error:{message:'workspace_conflict'}};}};
 const repo=supabaseWorkspaceRepository(client,'alice-id');assert.equal((await repo.load()).revision,2);assert.equal(seen[0][3],'alice-id');await assert.rejects(repo.save({profiles:[]},2),WorkspaceConflict);assert.equal(seen[1][1].expected_revision,2);
});
test('unfinished database setup has a clear signed-in state and never loses an unsaved draft',async()=>{
 const client={from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>({error:{code:'PGRST205'}})})})}),rpc:async()=>({error:{code:'PGRST202'}})},repo=supabaseWorkspaceRepository(client,'user_fixture');
 await assert.rejects(repo.load(),WorkspaceSetupRequired);
 const sync=new WorkspaceSync(repo,{delay:10000});sync.enqueue({profiles:[{name:'Pending setup draft'}]});await assert.rejects(sync.flush(),WorkspaceSetupRequired);assert.equal(sync.queued.profiles[0].name,'Pending setup draft');sync.dispose();
 const html=authView({user:{id:'user_fixture',email:'owner@example.com'},storageSetupNeeded:true,databasePending:false},true);assert.ok(html.includes('Private chart saving is awaiting database setup'));assert.ok(html.includes('Retry opening my charts'));assert.ok(!html.includes('id="clerk-auth"'));
});
