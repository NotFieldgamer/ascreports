let owner='local',evidenceAdapter=null,database;
const PREFIX='ascreports-workspace-v2:';
export const workspaceKey=id=>PREFIX+String(id);
export function setStorageOwner(id='local',adapter=null){owner=id;evidenceAdapter=adapter;}
export function readWorkspace(){try{let raw=localStorage.getItem(workspaceKey(owner));if(!raw&&owner==='local')raw=localStorage.getItem('jyotish-atlas-workspace-v1');if(!raw)return null;const data=JSON.parse(raw);if(data.version!==1||!Array.isArray(data.profiles))return null;return data;}catch{return null;}}
export function writeWorkspace(value){try{localStorage.setItem(workspaceKey(owner),JSON.stringify({...value,version:1}));return true;}catch{return false;}}
export function clearWorkspaceCache(id){try{localStorage.removeItem(workspaceKey(id));}catch{}}
async function db(){if(database)return database;database=await new Promise((resolve,reject)=>{const r=indexedDB.open('ascreports-evidence',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});return database;}
export async function putEvidence(id,file){if(evidenceAdapter)return evidenceAdapter.put(id,file);const d=await db(),key=owner+':'+id;return new Promise((resolve,reject)=>{const t=d.transaction('files','readwrite');t.objectStore('files').put(file,key);t.oncomplete=()=>resolve();t.onerror=()=>reject(t.error);});}
export async function getEvidence(id){if(evidenceAdapter)return evidenceAdapter.get(id);const d=await db(),key=owner+':'+id;return new Promise((resolve,reject)=>{const r=d.transaction('files').objectStore('files').get(key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
export async function deleteEvidence(id){if(evidenceAdapter)return evidenceAdapter.remove(id);const d=await db(),key=owner+':'+id;return new Promise((resolve,reject)=>{const t=d.transaction('files','readwrite');t.objectStore('files').delete(key);t.oncomplete=()=>resolve();t.onerror=()=>reject(t.error);});}
