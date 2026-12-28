import {clerkFrontendDomain} from './auth-identity.js';
export const GOOGLE_SETUP_MESSAGE='Google sign-in is awaiting the app owner’s OAuth setup. You can still sign in with email and password.';
export function validGoogleClientId(value){return typeof value==='string'&&/^[0-9]{3,32}-[A-Za-z0-9_-]{3,256}\.apps\.googleusercontent\.com$/.test(value);}
export async function resolveGoogleClientId(config,{fetch:fetcher=globalThis.fetch}={}){
 if(validGoogleClientId(config.googleWebClientId))return config.googleWebClientId;
 try{
  const response=await fetcher('https://ascreports.vercel.app/android-auth.json',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(8000)});
  if(response.ok){const value=await response.json();
   if(value.schemaVersion===1&&value.clerkDomain===clerkFrontendDomain(config.clerkKey)&&validGoogleClientId(value.googleWebClientId))return value.googleWebClientId;
  }
 }catch{}
 const error=new Error(GOOGLE_SETUP_MESSAGE);error.code='GOOGLE_SETUP_REQUIRED';throw error;
}
export async function completeGoogleClerkSignIn(clerk,credential,urls){
 try{
  if(clerk.user&&clerk.session?.status==='active')throw new Error('already_signed_in');
  if(typeof clerk.authenticateWithGoogleOneTap!=='function'||typeof clerk.handleGoogleOneTapCallback!=='function')throw new Error('unsupported_sdk');
  const flow=await clerk.authenticateWithGoogleOneTap({token:credential.token});
  credential.token='';
  await clerk.handleGoogleOneTapCallback(flow,urls);
 }catch(error){
  // Do not forward/log SDK error objects: they can contain an authentication request.
  throw new Error(error.code==='AUTH_CANCELLED'?'Google sign-in cancelled.':'Clerk could not complete Google sign-in. Check the Google connection setup or use email sign-in.');
 }finally{credential.token='';}
}
