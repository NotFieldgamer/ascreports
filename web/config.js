export const APP_CONFIG=typeof __ASCREPORTS_CONFIG__!=='undefined'?__ASCREPORTS_CONFIG__:{clerkKey:'',supabaseUrl:'',supabaseKey:'',version:'development'};
export const authConfigured=!!APP_CONFIG.clerkKey;
export const databaseConfigured=!!(APP_CONFIG.supabaseUrl&&APP_CONFIG.supabaseKey);
export const cloudConfigured=authConfigured&&databaseConfigured;
