import {createClient} from '@supabase/supabase-js';
import {APP_CONFIG,cloudConfigured} from './config.js';
import {WorkspaceSync,supabaseWorkspaceRepository} from './workspace-sync.js';
let client;
export function cloudClient(){if(!cloudConfigured)return null;return client??=createClient(APP_CONFIG.supabaseUrl,APP_CONFIG.supabaseKey,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,storageKey:'ascreports-auth-v1'}});}
export async function verifiedUser(){const c=cloudClient();if(!c)return null;const {data:session,error}=await c.auth.getSession();if(error)throw error;if(!session.session)return null;const {data,error:verification}=await c.auth.getUser();if(verification)throw new Error('Your session could not be verified. Please sign in again.');return data.user;}
export async function signIn(email,password){const {data,error}=await cloudClient().auth.signInWithPassword({email:email.trim(),password});if(error)throw new Error(error.message);return data;}
export async function signUp(email,password,name){if(password.length<8)throw new Error('Use a password with at least eight characters.');const {data,error}=await cloudClient().auth.signUp({email:email.trim(),password,options:{data:{display_name:name.trim()},emailRedirectTo:location.origin+'/'}});if(error)throw new Error(error.message);return data;}
export async function resetPassword(email){const {error}=await cloudClient().auth.resetPasswordForEmail(email.trim(),{redirectTo:location.origin+'/?recovery=1'});if(error)throw new Error(error.message);}
export async function updatePassword(password){if(password.length<8)throw new Error('Use a password with at least eight characters.');const {error}=await cloudClient().auth.updateUser({password});if(error)throw new Error(error.message);}
export async function signOut(){const {error}=await cloudClient().auth.signOut({scope:'local'});if(error)throw new Error(error.message);}
export async function forgetLocalSession(){await cloudClient()?.auth.stopAutoRefresh();for(const key of Object.keys(localStorage))if(key.startsWith('ascreports-auth-v1'))localStorage.removeItem(key);location.replace(location.origin+'/');}
export function createWorkspaceSync(user,onStatus){return new WorkspaceSync(supabaseWorkspaceRepository(cloudClient(),user.id),{onStatus});}
export function evidenceFor(user){const bucket=cloudClient().storage.from('ascreports-evidence'),path=id=>{if(!/^[a-zA-Z0-9-]+$/.test(id))throw new Error('Invalid screenshot identifier.');return user.id+'/'+id;};return {
  async put(id,file){const {error}=await bucket.upload(path(id),file,{contentType:file.type,upsert:false});if(error)throw new Error('The screenshot could not be uploaded. Check your connection and private storage setup.');},
  async get(id){const {data,error}=await bucket.download(path(id));if(error)throw new Error('This screenshot could not be downloaded. Please retry after reconnecting.');return data;},
  async remove(id){const {error}=await bucket.remove([path(id)]);if(error)throw new Error('The screenshot could not be removed. Please retry.');}
};}
