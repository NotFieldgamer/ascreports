import {createClient} from '@supabase/supabase-js';
import {APP_CONFIG,cloudConfigured} from './config.js';
import {activeClerk} from './auth.js';
import {clerkAccessToken} from './auth-identity.js';
import {WorkspaceSync,supabaseWorkspaceRepository} from './workspace-sync.js';
const clients=new Map();
export function cloudClient(user){
 if(!cloudConfigured)throw new Error('Clerk sign-in is ready, but private cloud saving is still awaiting database setup.');
 const key=user.id+':'+user.sessionId;if(!clients.has(key))clients.set(key,createClient(APP_CONFIG.supabaseUrl,APP_CONFIG.supabaseKey,{accessToken:()=>clerkAccessToken(activeClerk(),user.id,user.sessionId)}));return clients.get(key);
}
export function createWorkspaceSync(user,onStatus){return new WorkspaceSync(supabaseWorkspaceRepository(cloudClient(user),user.id),{onStatus});}
export function evidenceFor(user){const bucket=cloudClient(user).storage.from('ascreports-evidence'),path=id=>{if(!/^[a-zA-Z0-9-]+$/.test(id))throw new Error('Invalid screenshot identifier.');return user.id+'/'+id;};return {
  async put(id,file){const {error}=await bucket.upload(path(id),file,{contentType:file.type,upsert:false});if(error)throw new Error('The screenshot could not be uploaded. Check your connection and private storage setup.');},
  async get(id){const {data,error}=await bucket.download(path(id));if(error)throw new Error('This screenshot could not be downloaded. Please retry after reconnecting.');return data;},
  async remove(id){const {error}=await bucket.remove([path(id)]);if(error)throw new Error('The screenshot could not be removed. Please retry.');}
};}
