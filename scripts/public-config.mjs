import {clerkFrontendDomain} from '../web/auth-identity.js';
export function publicConfig(env){
 const clerkKey=env.PUBLIC_CLERK_PUBLISHABLE_KEY||'';if(clerkKey)clerkFrontendDomain(clerkKey);
 const supabaseUrl=env.PUBLIC_SUPABASE_URL||'',supabaseKey=env.PUBLIC_SUPABASE_PUBLISHABLE_KEY||env.PUBLIC_SUPABASE_ANON_KEY||'';
 if(!!supabaseUrl!==!!supabaseKey)throw new Error('Set both PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_PUBLISHABLE_KEY, or leave both empty for local mode.');
 if(supabaseUrl){const url=new URL(supabaseUrl);if(url.protocol!=='https:'||url.username||url.password)throw new Error('Use the HTTPS Supabase project URL.');}
 if(supabaseKey.startsWith('sb_secret_'))throw new Error('A secret key cannot be included in a browser build. Use the publishable key.');
 if(supabaseKey.split('.').length===3){try{if(JSON.parse(Buffer.from(supabaseKey.split('.')[1],'base64url')).role!=='anon')throw new Error('wrong-role');}catch{throw new Error('Use the Supabase anon key, never a service-role or secret key.');}}
 return {clerkKey,supabaseUrl,supabaseKey};
}
