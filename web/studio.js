import {authConfigured,databaseConfigured} from './config.js';
import {isNativeAndroid} from './native-android.js';
import {createWorkspaceSync,evidenceFor} from './cloud.js';
import {initializeAuth,verifiedUser,signOut,manageAccount,observeAuth,signInWithNativeGoogle} from './auth.js';
import {readWorkspace,writeWorkspace,setStorageOwner,clearWorkspaceCache} from './storage.js';
import {defaultGochar,reopenGochar,gocharAtNow,refreshGochar,calculateGochar,chosenPlanets,compareGochar,findGocharIngresses,gocharReportSections} from './gochar.js';
import {DAY,validateProfile,validateOverrides} from './engine.js';
import {downloadJSON,downloadPDF,downloadHTML,fileName} from './report.js';

export function accountSyncLabel(account){return ({local:'On this device',saving:'Saving…',saved:'Cloud saved',error:'Sync needs attention',conflict:'Cloud copy changed'})[account.syncStatus?.state]||'On this device';}

export function createStudio(ctx){
 const {state,account}=ctx;let sync=null,epoch=0,stopObserving=null,gocharEditing=false;
 function watchAuth(){if(stopObserving)return;stopObserving=observeAuth(user=>{if(user){void openCloud(user);}else if(account.user){clearWorkspaceCache(account.user.id);clearAccount('Your session ended. Sign in to continue.');}});}
 const clearModels=()=>{ctx.resetModels();ctx.setGocharCache(null);};
 const syncStatus=status=>{account.syncStatus=status;const chip=document.querySelector('#sync-chip');if(chip){chip.textContent=accountSyncLabel(account);chip.dataset.status=status.state;}};
 function prepareWorkspace(payload){if(payload&&(!Array.isArray(payload.profiles)||payload.profiles.length>500))throw new Error('The saved workspace has an invalid format.');for(const p of payload?.profiles||[]){validateProfile(p);validateOverrides(p.overrides||{});}state.profiles=payload?.profiles||[];state.activeId=payload?.activeId||state.profiles[0]?.id||null;if(!state.profiles.some(p=>p.id===state.activeId))state.activeId=state.profiles[0]?.id||null;state.settings={chartStyle:'north',...(payload?.settings||{}),gochar:reopenGochar(payload?.settings?.gochar),theme:'light'};state.mobileNav=false;state.chartId=0;state.reportPreviewSection=null;clearModels();}
 function clearAccount(message=''){epoch++;sync?.dispose();sync=null;ctx.setSync(null);account.user=null;account.phase='auth';account.authMode='signin';account.databasePending=false;account.message=message;account.error='';account.busy=false;state.profiles=[];state.activeId=null;state.settings={chartStyle:'north',theme:'light',gochar:defaultGochar()};clearModels();setStorageOwner('local');syncStatus({state:'local'});ctx.closeModal();ctx.render();}
 async function openCloud(user){
  const ticket=++epoch;sync?.dispose();sync=null;ctx.setSync(null);account.phase='boot';account.busy=true;account.user=user;account.error='';account.message='';account.databasePending=!databaseConfigured;account.storageSetupNeeded=false;state.profiles=[];state.activeId=null;clearModels();ctx.closeModal();setStorageOwner('local');syncStatus({state:'local'});
  if(!databaseConfigured){account.phase='auth';account.busy=false;ctx.render();return;}
  ctx.render();let candidate;
  try{candidate=createWorkspaceSync(user,status=>{if(ticket===epoch)syncStatus(status);});const payload=await candidate.load();if(ticket!==epoch){candidate.dispose();return;}sync=candidate;ctx.setSync(sync);setStorageOwner(user.id,evidenceFor(user));prepareWorkspace(payload);writeWorkspace(ctx.workspacePayload());account.phase='workspace';account.busy=false;syncStatus({state:'saved'});if(!state.profiles.length)state.route='profiles';ctx.render();}
  catch(error){candidate?.dispose();if(ticket!==epoch)return;account.phase='auth';account.busy=false;account.storageSetupNeeded=error.code==='WORKSPACE_SETUP_REQUIRED';account.error=account.storageSetupNeeded?'':error.message;ctx.render();}
 }
 function openLocal(){epoch++;sync?.dispose();sync=null;ctx.setSync(null);account.user=null;account.databasePending=false;setStorageOwner('local');prepareWorkspace(readWorkspace()||{profiles:[structuredClone(ctx.demo)],activeId:ctx.demo.id,settings:{theme:'light'}});account.phase='workspace';account.busy=false;account.error='';account.message='';syncStatus({state:'local'});ctx.render();window.scrollTo(0,0);ctx.persist();}
 function gocharOptions(){return state.settings.gochar||defaultGochar();}
 function refreshClock({render=true}={}){
  if(account.phase!=='workspace'||gocharEditing||document.visibilityState==='hidden'||document.activeElement?.closest('input,select,textarea,.modal'))return;
  const previous=gocharOptions(),next=refreshGochar(previous);
  if(next.wall===previous.wall&&next.liveUTC===previous.liveUTC)return;
  state.settings.gochar=next;ctx.setGocharCache(null);ctx.invalidateReports();
  // A ticking clock is device state, not a new cloud revision every 30 seconds.
  if(render&&state.route==='transits')ctx.render(true);
 }
 function updateGochar(patch,{cache=null}={}){const next={...gocharOptions(),...patch};calculateGochar(ctx.model(),next);if(!chosenPlanets(next).length)throw new Error('Choose at least one transit planet.');gocharEditing=false;state.settings.gochar=next;ctx.setGocharCache(cache);ctx.invalidateReports();ctx.persist();ctx.render(true);}
 async function action(action,button,id){
  if(action==='native-google-sign-in'){
   if(account.user)return true;
   const ticket=epoch;button.disabled=true;const label=button.innerHTML;button.textContent='Opening Google sign-in…';
   try{await initializeAuth();watchAuth();const user=await signInWithNativeGoogle();if(ticket===epoch&&user)await openCloud(user);}
   catch(error){if(ticket===epoch){account.error=error.code==='AUTH_CANCELLED'?'':error.message;account.message=error.code==='AUTH_CANCELLED'?'Google sign-in cancelled.':'';ctx.render();}}
   finally{if(button.isConnected){button.disabled=false;button.innerHTML=label;}}return true;
  }
  if(action==='auth-mode'){account.authMode=id==='signup'?'signup':'signin';account.error='';account.message='';const url=new URL(location.href);url.searchParams.set('auth',account.authMode);url.hash='';history.replaceState({},'',url);ctx.render();return true;}
  if(action==='enter-local'){openLocal();return true;}
  if(action==='show-auth'){const ticket=++epoch,url=new URL(location.href);url.searchParams.set('auth','signin');url.hash='';history.replaceState({},'',url);account.phase='auth';account.authMode='signin';account.busy=authConfigured;account.error='';ctx.render();try{const user=await verifiedUser();if(authConfigured)watchAuth();if(ticket!==epoch)return true;if(user)await openCloud(user);else{account.busy=false;ctx.render();}}catch(error){if(ticket===epoch){account.busy=false;account.error=error.message;ctx.render();}}return true;}
  if(action==='retry-auth'){const ticket=epoch;await initializeAuth();watchAuth();const user=await verifiedUser();if(ticket!==epoch)return true;if(user)await openCloud(user);else{account.error='';ctx.render();}return true;}
  if(action==='manage-account'){await manageAccount();return true;}
  if(action==='sign-out'){button.disabled=true;try{await sync?.flush();const previous=account.user?.id;account.busy=true;await signOut();if(previous)clearWorkspaceCache(previous);clearAccount('You have signed out.');}catch{ctx.openModal('Before you sign out',`<div class="modal-body"><p>Cloud saving or sign-out could not finish. Download a backup before continuing. Signing out anyway discards changes that have not synced, once sign-out completes.</p></div>`,{footer:ctx.btn('Download backup','export-workspace','download')+ctx.btn('Stay signed in','close-modal')+ctx.btn('Sign out anyway','force-sign-out','external','danger')});}finally{account.busy=false;if(button.isConnected)button.disabled=false;}return true;}
  if(action==='force-sign-out'){button.disabled=true;const previous=account.user?.id;try{await signOut();sync?.dispose();if(previous)clearWorkspaceCache(previous);clearAccount('You have signed out.');}catch{ctx.toast('Sign-out could not finish. Reconnect and try again; you are still signed in.',true);}finally{if(button.isConnected)button.disabled=false;}return true;}
  if(action==='sync-now'){button.disabled=true;try{await sync?.retry();ctx.render(true);ctx.toast('Your cloud workspace is up to date.');}finally{if(button.isConnected)button.disabled=false;}return true;}
  if(action==='reload-cloud'){ctx.openModal('Reload the cloud copy',`<div class="modal-body"><p>This replaces the open workspace with the latest saved cloud copy. Download a backup first if you have changes waiting to sync.</p></div>`,{footer:ctx.btn('Download backup','export-workspace','download')+ctx.btn('Cancel','close-modal')+ctx.btn('Reload cloud copy','reload-cloud-confirm','refresh','primary')});return true;}
  if(action==='reload-cloud-confirm'){ctx.closeModal();await openCloud(account.user);return true;}
  if(action==='install-app'){if(account.installPrompt){await account.installPrompt.prompt();await account.installPrompt.userChoice;account.installPrompt=null;ctx.render(true);}return true;}
  if(action==='gochar-kind'){updateGochar({kind:id});return true;}
  if(action==='gochar-now'){updateGochar(gocharAtNow(gocharOptions()));return true;}
  if(action==='gochar-step'){const options=gocharOptions(),next=new Date(Date.parse(options.wall+'Z')+Number(button.dataset.step)*DAY);updateGochar({wall:next.toISOString().slice(0,19),clock:'manual',liveUTC:null});return true;}
  if(['gochar-pdf','gochar-html','gochar-json'].includes(action)){refreshClock({render:false});const options=gocharOptions(),model=ctx.model(),g=calculateGochar(model,options),cache=ctx.getGocharCache(),sections=gocharReportSections(model,options,cache?.key===JSON.stringify(options)?cache.rows:null),cfg=ctx.config(),exportModel={...model,profile:{...model.profile,name:ctx.current().name+' · Gochar '+options.wall.slice(0,10)}};
   if(action==='gochar-json')downloadJSON({schemaVersion:2,profile:ctx.current(),gochar:g,sections},fileName(ctx.current().name,'gochar.json'));
   if(action==='gochar-html')downloadHTML(exportModel,sections,cfg,g.instant);
   if(action==='gochar-pdf'){button.disabled=true;const label=button.innerHTML;button.textContent='Preparing gochar PDF…';try{await downloadPDF(exportModel,sections,cfg,g.instant);}finally{if(button.isConnected){button.disabled=false;button.innerHTML=label;}}}return true;
  }
  return false;
 }
 async function submit(event){
  const form=event.target,id=form.getAttribute('id');if(!['gochar-form','gochar-compare-form','gochar-ingress-form'].includes(id))return;event.preventDefault();const data=new FormData(form),button=form.querySelector('button[type="submit"]');
  try{
   if(id==='gochar-form'){const previous=gocharOptions(),next={...previous,...Object.fromEntries(data),selected:data.getAll('selected')},changed=['wall','tz','offset'].some(k=>String(next[k])!==String(previous[k]));updateGochar(changed?{...next,clock:'manual',liveUTC:null}:refreshGochar(next));}
   if(id==='gochar-compare-form'){const options={...gocharOptions(),compareWall:data.get('compareWall')};compareGochar(ctx.model(),options);updateGochar(options);}
   if(id==='gochar-ingress-form'){button.disabled=true;button.textContent='Calculating…';await new Promise(resolve=>setTimeout(resolve,30));const options={...gocharOptions(),months:+data.get('months')},rows=findGocharIngresses(ctx.model(),options);updateGochar(options,{cache:{key:JSON.stringify(options),rows}});}
  }catch(error){account.busy=false;const target=form.querySelector('#gochar-error');if(target){target.hidden=false;target.textContent=error.message;}else ctx.toast(error.message,true);}
  finally{account.busy=false;if(button?.isConnected){button.disabled=false;if(id==='gochar-ingress-form')button.textContent='Calculate ingresses';}}
 }
 async function bootstrap(){
  document.addEventListener('submit',submit);
  document.addEventListener('input',event=>{if(event.target.closest('#gochar-form,#gochar-compare-form,#gochar-ingress-form'))gocharEditing=true;});
  document.addEventListener('change',event=>{if(event.target.id==='gochar-group'){const section=document.querySelector('#gochar-custom-planets');if(section)section.hidden=event.target.value!=='custom';}});
  window.addEventListener('beforeunload',event=>{if(sync?.pending){event.preventDefault();event.returnValue='';}});
  window.addEventListener('online',()=>sync?.retry().catch(()=>{}));
  window.addEventListener('focus',()=>refreshClock());
  window.addEventListener('pageshow',()=>refreshClock());
  document.addEventListener('visibilitychange',()=>refreshClock());
  window.addEventListener('ascreports-native-resume',()=>{refreshClock();void sync?.retry().catch(()=>{});});
  window.addEventListener('ascreports-native-pause',()=>{void sync?.flush().catch(()=>{});});
  window.setInterval(()=>refreshClock(),30000);
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();account.installPrompt=event;});
  if(!isNativeAndroid()&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
  account.phase='auth';account.busy=false;ctx.render();
  if(!authConfigured)return;
  const ticket=epoch;
  try{account.busy=true;await initializeAuth();watchAuth();const user=await verifiedUser();if(ticket!==epoch)return;account.busy=false;if(user)await openCloud(user);else ctx.render();}catch(error){if(ticket!==epoch)return;account.busy=false;account.error=error.message;ctx.render();}
 }
 return {bootstrap,action,openCloud,openLocal,refreshClock};
}
