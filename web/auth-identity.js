export function clerkFrontendDomain(key){
 if(!/^pk_(test|live)_[A-Za-z0-9+/=_-]+$/.test(key||''))throw new Error('Use a Clerk Publishable Key beginning pk_test_ or pk_live_.');
 let decoded;try{decoded=atob(key.replace(/^pk_(test|live)_/,'').replace(/-/g,'+').replace(/_/g,'/'));}catch{throw new Error('The Clerk Publishable Key is malformed.');}
 if(!decoded.endsWith('$'))throw new Error('The Clerk Publishable Key is malformed.');const domain=decoded.slice(0,-1);
 if(domain.length>253||!domain.split('.').every(label=>/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(label))||!domain.includes('.'))throw new Error('The Clerk key must contain a valid Frontend API hostname.');
 return domain;
}
export function normalizeClerkUser(user,session){if(!user||!session||(session.status&&session.status!=='active'))return null;if(!/^user_[A-Za-z0-9]+$/.test(user.id||'')||typeof session.id!=='string'||!session.id)throw new Error('Clerk returned an invalid account identity.');return {id:user.id,sessionId:session.id,email:user.primaryEmailAddress?.emailAddress||'',user_metadata:{display_name:user.fullName||user.firstName||user.username||'Your workspace'}};}
export async function clerkAccessToken(clerk,userId,sessionId){
 const same=()=>clerk?.user?.id===userId&&clerk?.session?.id===sessionId&&(!clerk.session.status||clerk.session.status==='active'),session=clerk?.session;
 if(!session||!same())throw new Error('The signed-in account changed. Reopen this workspace before saving.');
 const token=await session.getToken();if(!same())throw new Error('The signed-in account changed. Reopen this workspace before saving.');
 if(!token)throw new Error('Your Clerk session expired. Please sign in again.');return token;
}
