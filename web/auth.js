import {APP_CONFIG,authConfigured} from './config.js';
import {clerkFrontendDomain,normalizeClerkUser} from './auth-identity.js';
import {CLERK_APPEARANCE} from './clerk-appearance.js';
import {isNativeAndroid,requestNativeGoogleCredential,clearNativeGoogleState} from './native-android.js';
import {resolveGoogleClientId,completeGoogleClerkSignIn} from './native-google.js';
let initialization=null,clerk=null,mounted=null,mountEpoch=0;
const scripts=new Map();
function authURL(mode){
 const url=isNativeAndroid()?new URL('./index.html',location.href):new URL('/',location.origin);
 if(document.documentElement.dataset.surface==='android')url.searchParams.set('app','android');
 url.searchParams.set('auth',mode);
 if(mode==='complete')url.hash='overview';
 return url.href;
}
function loadScript(id,src,key=''){
 if(scripts.has(id))return scripts.get(id);
 const pending=new Promise((resolve,reject)=>{const script=document.createElement('script');script.id=id;script.src=src;script.async=true;script.crossOrigin='anonymous';if(key)script.setAttribute('data-clerk-publishable-key',key);const fail=()=>{clearTimeout(timer);scripts.delete(id);script.remove();reject(new Error('Sign-in could not load. Check your connection and try again.'));};const timer=setTimeout(fail,20000);script.onload=()=>{clearTimeout(timer);resolve();};script.onerror=fail;document.head.appendChild(script);});scripts.set(id,pending);return pending;
}
export async function initializeAuth(){
 if(!authConfigured)return null;if(initialization)return initialization;
 initialization=(async()=>{const domain=clerkFrontendDomain(APP_CONFIG.clerkKey);await loadScript('ascreports-clerk-ui','https://'+domain+'/npm/@clerk/ui@1/dist/ui.browser.js');await loadScript('ascreports-clerk-sdk','https://'+domain+'/npm/@clerk/clerk-js@6/dist/clerk.browser.js',APP_CONFIG.clerkKey);clerk=window.Clerk;if(typeof clerk?.load!=='function')throw new Error('Sign-in could not start. Reload and try again.');await clerk.load({ui:{ClerkUI:window.__internal_ClerkUICtor},signInUrl:authURL('signin'),signUpUrl:authURL('signup'),appearance:CLERK_APPEARANCE});return clerk;})();
 try{return await initialization;}catch(error){initialization=null;throw error;}
}
export function activeClerk(){return clerk;}
export async function verifiedUser(){const c=await initializeAuth();return c?normalizeClerkUser(c.user,c.session):null;}
export async function signOut(){const c=await initializeAuth();if(c?.session)await c.signOut({sessionId:c.session.id});await clearNativeGoogleState().catch(()=>{});}
export async function signInWithNativeGoogle(){
 const c=await initializeAuth();
 if(!c||!isNativeAndroid())throw new Error('Open the Android app to use Google sign-in.');
 const webClientId=await resolveGoogleClientId(APP_CONFIG);
 const credential=await requestNativeGoogleCredential(webClientId);
 await completeGoogleClerkSignIn(c,credential,{signInUrl:authURL('signin'),signUpUrl:authURL('signup'),
  continueSignUpUrl:authURL('signup'),firstFactorUrl:authURL('signin'),secondFactorUrl:authURL('signin'),
  signInForceRedirectUrl:authURL('complete'),signUpForceRedirectUrl:authURL('complete')});
 return normalizeClerkUser(c.user,c.session);
}
export async function manageAccount(){const c=await initializeAuth();if(!c?.user)throw new Error('Sign in to manage your account.');c.openUserProfile();}
export function observeAuth(listener){if(!clerk)return ()=>{};const identity=(user,session)=>[user?.id,session?.id,session?.status].join('|');let previous=identity(clerk.user,clerk.session);return clerk.addListener(({user,session})=>{const next=identity(user,session);if(next===previous)return;previous=next;listener(normalizeClerkUser(user,session));});}
export function unmountAuthWidgets(){mountEpoch++;if(mounted&&clerk){if(mounted.mode==='signup')clerk.unmountSignUp(mounted.node);else clerk.unmountSignIn(mounted.node);}mounted=null;}
export async function mountAuthWidgets(account){
 const node=document.querySelector('#clerk-auth');if(!node||!authConfigured||account.user)return;const ticket=++mountEpoch;
 try{const c=await initializeAuth();if(ticket!==mountEpoch||!node.isConnected||normalizeClerkUser(c.user,c.session))return;if(location.hash&&!location.hash.startsWith('#/')){const url=new URL(location.href);url.hash='';history.replaceState({},'',url);}node.textContent='';const mode=account.authMode==='signup'?'signup':'signin',props={routing:'hash',signInUrl:authURL('signin'),signUpUrl:authURL('signup'),forceRedirectUrl:authURL('complete')};mounted={mode,node};if(mode==='signup')c.mountSignUp(node,props);else c.mountSignIn(node,props);}
 catch(error){if(ticket===mountEpoch&&node.isConnected){node.textContent=error.message;node.setAttribute('role','alert');}}
}
