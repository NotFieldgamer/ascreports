export const APP_CONFIG=typeof __ASCREPORTS_CONFIG__!=='undefined'?__ASCREPORTS_CONFIG__:{supabaseUrl:'',supabaseKey:'',version:'development'};
export const cloudConfigured=!!(APP_CONFIG.supabaseUrl&&APP_CONFIG.supabaseKey);
