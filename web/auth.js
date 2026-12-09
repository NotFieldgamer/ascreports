import {APP_CONFIG,authConfigured} from './config.js';
import {clerkFrontendDomain,normalizeClerkUser} from './auth-identity.js';
let initialization=null,clerk=null,mounted=null,mountEpoch=0;
const scripts=new Map();
function loadScript(id,src,key=''){
 if(scripts.has(id))return scripts.get(id);
 const pending=new Promise((resolve,reject)=>{const script=document.createElement('script');script.id=id;script.src=src;script.async=true;script.crossOrigin='anonymous';if(key)script.setAttribute('data-clerk-publishable-key',key);const fail=()=>{clearTimeout(timer);scripts.delete(id);script.remove();reject(new Error('Clerk sign-in could not load. Check your connection and retry.'));};const timer=setTimeout(fail,20000);script.onload=()=>{clearTimeout(timer);resolve();};script.onerror=fail;document.head.appendChild(script);});scripts.set(id,pending);return pending;
}
export async function initializeAuth(){
 if(!authConfigured)return null;if(initialization)return initialization;
 initialization=(async()=>{const domain=clerkFrontendDomain(APP_CONFIG.clerkKey);await loadScript('ascreports-clerk-ui','https://'+domain+'/npm/@clerk/ui@1/dist/ui.browser.js');await loadScript('ascreports-clerk-sdk','https://'+domain+'/npm/@clerk/clerk-js@6/dist/clerk.browser.js',APP_CONFIG.clerkKey);clerk=window.Clerk;if(typeof clerk?.load!=='function')throw new Error('Clerk did not initialize. Please reload.');const dark=document.documentElement.dataset.theme==='dark';await clerk.load({ui:{ClerkUI:window.__internal_ClerkUICtor},signInUrl:location.origin+'/?auth=signin',signUpUrl:location.origin+'/?auth=signup',appearance:{variables:{colorPrimary:'#5c6bd7',colorBackground:dark?'#253147':'#ffffff',colorText:dark?'#d7e2f7':'#293b60',colorTextSecondary:dark?'#abc0df':'#6b7891',colorInputBackground:dark?'#202b40':'#f7f9fd',colorInputText:dark?'#d7e2f7':'#293b60',fontFamily:'Manrope, Arial, sans-serif',borderRadius:'12px'},elements:{rootBox:{width:'100%'},cardBox:{width:'100%',maxWidth:'100%'},card:{boxShadow:'none',background:'transparent'}}}});return clerk;})();
 try{return await initialization;}catch(error){initialization=null;throw error;}
}
export function activeClerk(){return clerk;}
export async function verifiedUser(){const c=await initializeAuth();return c?normalizeClerkUser(c.user,c.session):null;}
export async function signOut(){const c=await initializeAuth();if(c?.session)await c.signOut({sessionId:c.session.id});}
export async function manageAccount(){const c=await initializeAuth();if(!c?.user)throw new Error('Sign in with Clerk to manage your account.');c.openUserProfile();}
export function observeAuth(listener){if(!clerk)return ()=>{};const identity=(user,session)=>[user?.id,session?.id,session?.status].join('|');let previous=identity(clerk.user,clerk.session);return clerk.addListener(({user,session})=>{const next=identity(user,session);if(next===previous)return;previous=next;listener(normalizeClerkUser(user,session));});}
export function unmountAuthWidgets(){mountEpoch++;if(mounted&&clerk){if(mounted.mode==='signup')clerk.unmountSignUp(mounted.node);else clerk.unmountSignIn(mounted.node);}mounted=null;}
export async function mountAuthWidgets(account){
 const node=document.querySelector('#clerk-auth');if(!node||!authConfigured||account.user)return;const ticket=++mountEpoch;
 try{const c=await initializeAuth();if(ticket!==mountEpoch||!node.isConnected||normalizeClerkUser(c.user,c.session))return;if(location.hash&&!location.hash.startsWith('#/')){const url=new URL(location.href);url.hash='';history.replaceState({},'',url);}node.textContent='';const mode=account.authMode==='signup'?'signup':'signin',props={routing:'hash',signInUrl:location.origin+'/?auth=signin',signUpUrl:location.origin+'/?auth=signup',forceRedirectUrl:location.origin+'/#overview'};mounted={mode,node};if(mode==='signup')c.mountSignUp(node,props);else c.mountSignIn(node,props);}
 catch(error){if(ticket===mountEpoch&&node.isConnected){node.textContent=error.message;node.setAttribute('role','alert');}}
}
