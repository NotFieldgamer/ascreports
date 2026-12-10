export class WorkspaceConflict extends Error {constructor(){super('This workspace changed on another device. Download a backup of your changes, then reload the cloud copy.');this.code='WORKSPACE_CONFLICT';}}
export class WorkspaceSetupRequired extends Error {constructor(){super('Your Clerk sign-in is ready. Private chart storage is still awaiting app setup.');this.code='WORKSPACE_SETUP_REQUIRED';}}
export class WorkspaceSync {
  constructor(repository,{onStatus=()=>{},delay=600}={}){this.repository=repository;this.onStatus=onStatus;this.delay=delay;this.revision=0;this.queued=null;this.running=null;this.timer=null;this.error=null;this.disposed=false;}
  async load(){const row=await this.repository.load();this.revision=Number(row?.revision||0);return row?.payload||null;}
  enqueue(payload){if(this.disposed)return;this.queued=structuredClone(payload);this.onStatus({state:this.error?.code==='WORKSPACE_CONFLICT'?'conflict':this.error?'error':'saving',message:this.error?.message});clearTimeout(this.timer);if(!this.error)this.timer=setTimeout(()=>this.flush().catch(()=>{}),this.delay);}
  get pending(){return !!(this.queued||this.running);}
  async flush(){
    clearTimeout(this.timer);if(this.disposed)return;if(this.error)throw this.error;
    if(this.running){await this.running;if(this.queued)return this.flush();return;}
    this.running=(async()=>{
      while(this.queued&&!this.disposed){const payload=this.queued;this.queued=null;
        try{const revision=await this.repository.save(payload,this.revision);if(this.disposed)return;this.revision=Number(revision);this.onStatus({state:this.queued?'saving':'saved'});}
        catch(error){if(!this.queued)this.queued=payload;this.error=error;this.onStatus({state:error.code==='WORKSPACE_CONFLICT'?'conflict':'error',message:error.message});throw error;}
      }
    })();
    try{await this.running;}finally{this.running=null;}
  }
  async retry(){if(this.error?.code==='WORKSPACE_CONFLICT')throw this.error;this.error=null;await this.flush();}
  dispose(){this.disposed=true;clearTimeout(this.timer);this.queued=null;}
}
export function supabaseWorkspaceRepository(client,userId){return {
  async load(){const {data,error}=await client.from('ascreports_workspaces').select('payload,revision').eq('user_id',userId).maybeSingle();if(error?.code==='PGRST205')throw new WorkspaceSetupRequired();if(error)throw new Error('Your charts could not be loaded. Check your connection and the database setup.');return data;},
  async save(payload,expectedRevision){const {data,error}=await client.rpc('save_ascreports_workspace',{workspace_payload:{...payload,version:1},expected_revision:expectedRevision});if(error){if(['PGRST202','PGRST205'].includes(error.code))throw new WorkspaceSetupRequired();if(error.message?.includes('workspace_conflict'))throw new WorkspaceConflict();throw new Error('Your changes are saved on this device, but cloud sync failed. Reconnect and retry before signing out.');}if(data==null||!Number.isSafeInteger(Number(data))||Number(data)<=expectedRevision)throw new Error('The database returned an invalid workspace revision.');return Number(data);}
};}
