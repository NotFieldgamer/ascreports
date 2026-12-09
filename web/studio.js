import {cloudConfigured} from './config.js';
import {cloudClient,verifiedUser,signIn,signUp,resetPassword,updatePassword,signOut,forgetLocalSession,createWorkspaceSync,evidenceFor} from './cloud.js';
import {readWorkspace,writeWorkspace,setStorageOwner,clearWorkspaceCache} from './storage.js';
import {defaultGochar,calculateGochar,chosenPlanets,compareGochar,findGocharIngresses,gocharReportSections} from './gochar.js';
import {localParts} from './points.js';
import {DAY,validateProfile,validateOverrides} from './engine.js';
import {downloadJSON,downloadPDF,downloadHTML,fileName} from './report.js';

export function applyColorTheme(theme='system'){const choice=['light','dark'].includes(theme)?theme:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=choice;}
export function accountSyncLabel(account){return ({local:'On this device',saving:'Saving…',saved:'Cloud saved',error:'Sync needs attention',conflict:'Cloud copy changed'})[account.syncStatus?.state]||'On this device';}

export function createStudio(ctx){
 const {state,account}=ctx;let sync=null,epoch=0;
 const clearModels=()=>{ctx.resetModels();ctx.setGocharCache(null);};
 const syncStatus=status=>{account.syncStatus=status;const chip=document.querySelector('#sync-chip');if(chip){chip.textContent=accountSyncLabel(account);chip.dataset.status=status.state;}};
 function prepareWorkspace(payload){if(payload&&(!Array.isArray(payload.profiles)||payload.profiles.length>500))throw new Error('The saved workspace has an invalid format.');for(const p of payload?.profiles||[]){validateProfile(p);validateOverrides(p.overrides||{});}state.profiles=payload?.profiles||[];state.activeId=payload?.activeId||state.profiles[0]?.id||null;if(!state.profiles.some(p=>p.id===state.activeId))state.activeId=state.profiles[0]?.id||null;state.settings={chartStyle:'north',theme:'system',gochar:defaultGochar(),...(payload?.settings||{})};state.mobileNav=false;state.chartId=0;state.reportPreviewSection=null;clearModels();}
 function clearAccount(message=''){epoch++;sync?.dispose();sync=null;ctx.setSync(null);account.user=null;account.phase='auth';account.authMode='signin';account.message=message;account.error='';account.busy=false;state.profiles=[];state.activeId=null;state.settings={chartStyle:'north',theme:'system',gochar:defaultGochar()};clearModels();setStorageOwner('local');syncStatus({state:'local'});document.querySelector('#modal-root').innerHTML='';document.body.style.overflow='';ctx.render();}
 async function openCloud(user){
  const ticket=++epoch;sync?.dispose();ctx.setSync(null);account.phase='boot';account.busy=true;account.user=user;state.profiles=[];state.activeId=null;clearModels();ctx.render();
  const candidate=createWorkspaceSync(user,syncStatus);
  try{const payload=await candidate.load();if(ticket!==epoch){candidate.dispose();return;}sync=candidate;ctx.setSync(sync);setStorageOwner(user.id,evidenceFor(user));prepareWorkspace(payload);writeWorkspace(ctx.workspacePayload());account.phase='workspace';account.busy=false;account.error='';syncStatus({state:'saved'});if(!state.profiles.length)state.route='profiles';ctx.render();}
  catch(error){candidate.dispose();if(ticket!==epoch)return;account.phase='auth';account.busy=false;account.error=error.message;ctx.render();}
 }
 function openLocal(){epoch++;sync?.dispose();sync=null;ctx.setSync(null);account.user=null;setStorageOwner('local');prepareWorkspace(readWorkspace()||{profiles:[structuredClone(ctx.demo)],activeId:ctx.demo.id,settings:{theme:'system'}});account.phase='workspace';account.busy=false;account.error='';syncStatus({state:'local'});ctx.render();ctx.persist();}
 function gocharOptions(){return state.settings.gochar||defaultGochar();}
 function updateGochar(patch,{cache=null}={}){const next={...gocharOptions(),...patch};calculateGochar(ctx.model(),next);if(!chosenPlanets(next).length)throw new Error('Choose at least one transit planet.');state.settings.gochar=next;ctx.setGocharCache(cache);ctx.invalidateReports();ctx.persist();ctx.render(true);}
 async function action(action,button,id){
  if(action==='auth-mode'){account.authMode=id;account.error='';account.message='';ctx.render();return true;}
  if(action==='enter-local'){openLocal();return true;}
  if(action==='show-auth'){account.phase='auth';account.authMode='signin';account.busy=false;account.error='';ctx.render();return true;}
  if(action==='sign-out'){button.disabled=true;try{await sync?.flush();const previous=account.user?.id;account.busy=true;await signOut();if(previous)clearWorkspaceCache(previous);clearAccount('You have signed out.');}catch{ctx.openModal('Before you sign out',`<div class="modal-body"><p>Some changes may not have reached the cloud. Download a backup to keep them. Signing out anyway clears this account’s local session and device cache.</p></div>`,{footer:ctx.btn('Download backup','export-workspace','download')+ctx.btn('Stay signed in','close-modal')+ctx.btn('Sign out anyway','force-sign-out','external','danger')});}finally{account.busy=false;if(button.isConnected)button.disabled=false;}return true;}
  if(action==='force-sign-out'){const previous=account.user?.id;sync?.dispose();if(previous)clearWorkspaceCache(previous);clearAccount('You have signed out.');await forgetLocalSession();return true;}
  if(action==='sync-now'){button.disabled=true;try{await sync?.retry();ctx.render(true);ctx.toast('Your cloud workspace is up to date.');}finally{if(button.isConnected)button.disabled=false;}return true;}
  if(action==='reload-cloud'){ctx.openModal('Reload the cloud copy',`<div class="modal-body"><p>This replaces the open workspace with the latest saved cloud copy. Download a backup first if you have changes waiting to sync.</p></div>`,{footer:ctx.btn('Download backup','export-workspace','download')+ctx.btn('Cancel','close-modal')+ctx.btn('Reload cloud copy','reload-cloud-confirm','refresh','primary')});return true;}
  if(action==='reload-cloud-confirm'){ctx.closeModal();await openCloud(account.user);return true;}
  if(action==='set-theme'){state.settings.theme=id;ctx.persist();ctx.render(true);return true;}
  if(action==='install-app'){if(account.installPrompt){await account.installPrompt.prompt();await account.installPrompt.userChoice;account.installPrompt=null;ctx.render(true);}return true;}
  if(action==='gochar-kind'){updateGochar({kind:id});return true;}
  if(action==='gochar-now'){const options=gocharOptions(),p=localParts(new Date(),options.tz);updateGochar({wall:p.date+'T'+p.time.slice(0,5),offset:''});return true;}
  if(action==='gochar-step'){const options=gocharOptions(),next=new Date(Date.parse(options.wall+'Z')+Number(button.dataset.step)*DAY);updateGochar({wall:next.toISOString().slice(0,16)});return true;}
  if(['gochar-pdf','gochar-html','gochar-json'].includes(action)){const options=gocharOptions(),model=ctx.model(),g=calculateGochar(model,options),cache=ctx.getGocharCache(),sections=gocharReportSections(model,options,cache?.key===JSON.stringify(options)?cache.rows:null),cfg=ctx.config(),exportModel={...model,profile:{...model.profile,name:ctx.current().name+' · Gochar '+options.wall.slice(0,10)}};
   if(action==='gochar-json')downloadJSON({schemaVersion:2,profile:ctx.current(),gochar:g,sections},fileName(ctx.current().name,'gochar.json'));
   if(action==='gochar-html')downloadHTML(exportModel,sections,cfg,g.instant);
   if(action==='gochar-pdf'){button.disabled=true;const label=button.innerHTML;button.textContent='Preparing gochar PDF…';try{await downloadPDF(exportModel,sections,cfg,g.instant);}finally{if(button.isConnected){button.disabled=false;button.innerHTML=label;}}}return true;
  }
  return false;
 }
 async function submit(event){
  const form=event.target,id=form.getAttribute('id');if(!['auth-form','account-password-form','gochar-form','gochar-compare-form','gochar-ingress-form'].includes(id))return;event.preventDefault();const data=new FormData(form),button=form.querySelector('button[type="submit"]');
  try{
   if(id==='auth-form'){
    if(!cloudConfigured)throw new Error('Cloud accounts are awaiting setup. Use the local workspace for now.');account.busy=true;if(button)button.disabled=true;
    const mode=form.dataset.mode;
    if(mode==='signin'){const result=await signIn(data.get('email'),data.get('password'));await openCloud(result.user);}
    if(mode==='signup'){const result=await signUp(data.get('email'),data.get('password'),data.get('name'));if(result.session)await openCloud(result.user);else{account.message='Check your email to confirm your account, then sign in here.';account.error='';account.busy=false;ctx.render();}}
    if(mode==='reset'){await resetPassword(data.get('email'));account.message='If that address has an account, a password reset link is on its way.';account.error='';account.busy=false;ctx.render();}
    if(mode==='recovery'){await updatePassword(data.get('password'));history.replaceState({},'',location.pathname);account.authMode='signin';account.message='Password updated.';const user=await verifiedUser();if(user)await openCloud(user);else{account.busy=false;ctx.render();}}
   }
   if(id==='account-password-form'){button.disabled=true;await updatePassword(data.get('password'));form.reset();ctx.toast('Password updated.');}
   if(id==='gochar-form'){const next={...gocharOptions(),...Object.fromEntries(data),selected:data.getAll('selected')};updateGochar(next);}
   if(id==='gochar-compare-form'){const options={...gocharOptions(),compareWall:data.get('compareWall')};compareGochar(ctx.model(),options);updateGochar(options);}
   if(id==='gochar-ingress-form'){button.disabled=true;button.textContent='Calculating…';await new Promise(resolve=>setTimeout(resolve,30));const options={...gocharOptions(),months:+data.get('months')},rows=findGocharIngresses(ctx.model(),options);updateGochar(options,{cache:{key:JSON.stringify(options),rows}});}
  }catch(error){account.busy=false;const target=form.querySelector('#auth-error,#account-password-error,#gochar-error');if(target){target.hidden=false;target.textContent=error.message;}else ctx.toast(error.message,true);}
  finally{account.busy=false;if(button?.isConnected){button.disabled=false;if(id==='gochar-ingress-form')button.textContent='Calculate ingresses';}}
 }
 async function bootstrap(){
  document.addEventListener('submit',submit);
  document.addEventListener('change',event=>{if(event.target.id==='gochar-group'){const section=document.querySelector('#gochar-custom-planets');if(section)section.hidden=event.target.value!=='custom';}});
  window.addEventListener('beforeunload',event=>{if(sync?.pending){event.preventDefault();event.returnValue='';}});
  window.addEventListener('online',()=>sync?.retry().catch(()=>{}));
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();account.installPrompt=event;});
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(state.settings.theme==='system')applyColorTheme('system');});
  if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
  account.phase='auth';account.busy=false;ctx.render();
  const client=cloudClient();if(!client)return;
  client.auth.onAuthStateChange((event,session)=>{if(account.busy)return;setTimeout(()=>{
   if(event==='PASSWORD_RECOVERY'){account.user=session?.user||null;account.phase='auth';account.authMode='recovery';account.busy=false;ctx.render();}
   else if(event==='SIGNED_OUT'){clearAccount('Your session ended. Sign in to continue.');}
   else if(event==='SIGNED_IN'&&session?.user&&(account.user?.id!==session.user.id||account.phase!=='workspace'))openCloud(session.user);
  },0);});
  try{account.busy=true;const user=await verifiedUser();account.busy=false;if(user){if(new URLSearchParams(location.search).get('recovery')==='1'){account.user=user;account.authMode='recovery';ctx.render();}else await openCloud(user);}}catch(error){account.busy=false;account.error=error.message;ctx.render();}
 }
 return {bootstrap,action,openCloud,openLocal};
}
