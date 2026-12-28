import createSwiss from '../vendor/swiss/wasm/swiss.mjs';
import {installEphemeris} from './ephemeris.js';
const DAY=86400000,JD0=2440587.5,BODIES={Sun:0,Moon:1,Mercury:2,Venus:3,Mars:4,Jupiter:5,Saturn:6,Uranus:7,Neptune:8,Pluto:9,Rahu:11,Ketu:11};
const norm=x=>((x%360)+360)%360,epoch=date=>typeof date==='number'?date:+new Date(date),jd=date=>epoch(date)/DAY+JD0;
export async function initializeSwiss({readData,onProgress=()=>{}}={}){
  const load=readData||async function(name,refresh=false){
    const url=new URL('./ephemeris/'+name,import.meta.url).href;
    const cache=globalThis.caches?await caches.open('ascreports-data-de431-v1').catch(()=>null):null;
    const cached=await cache?.match(url);if(cached&&!refresh&&name!=='manifest.json')return new Uint8Array(await cached.arrayBuffer());
    let response;try{response=await fetch(url,{cache:'no-cache'});}catch(error){if(cached)return new Uint8Array(await cached.arrayBuffer());throw error;}if(!response.ok)throw Error('Calculation data could not load. Reconnect and reload.');
    const bytes=new Uint8Array(await response.arrayBuffer());try{await cache?.put(url,new Response(bytes));}catch{}return bytes;
  };
  const manifest=JSON.parse(new TextDecoder().decode(await load('manifest.json'))),wasm=await createSwiss();
  wasm.FS.mkdir('/ephe');let index=0,completed=0;
  await Promise.all(Array.from({length:6},async()=>{while(index<manifest.files.length){const f=manifest.files[index++];let bytes=await load(f.name);
    const digest=await crypto.subtle.digest('SHA-256',bytes);let hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
    if(hash!==f.sha256&&!readData){bytes=await load(f.name,true);hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');}
    if(hash!==f.sha256)throw Error('Calculation data failed its integrity check. Reconnect and reload.');
    wasm.FS.writeFile('/ephe/'+f.name,bytes);onProgress(++completed,manifest.files.length);
  }}));
  const call=(name,result,args)=>wasm.cwrap(name,result,args),setPath=call('swe_set_ephe_path',null,['string']);setPath('/ephe');
  const versionPtr=wasm._malloc(256);wasm._swe_version(versionPtr);const version=wasm.UTF8ToString(versionPtr);wasm._free(versionPtr);
  const out=wasm._malloc(48),err=wasm._malloc(256),star=wasm._malloc(256),ayaPtr=wasm._malloc(8),cusps=wasm._malloc(13*8),axes=wasm._malloc(10*8),geo=wasm._malloc(24),event=wasm._malloc(80);
  const read=(ptr,n)=>Array.from(wasm.HEAPF64.subarray(ptr/8,ptr/8+n)),clear=()=>{wasm.HEAPU8[err]=0;},sid=call('swe_set_sid_mode',null,['number','number','number']);
  const memo=new Map(),cached=(key,fn)=>{if(memo.has(key))return memo.get(key);const value=fn();if(memo.size>20000)memo.clear();memo.set(key,value);return value;};
  function calc(body,date,flags=0){return cached(['p',body,epoch(date),flags].join('/'),()=>{clear();const result=wasm._swe_calc_ut(jd(date),body,2|256|flags,out,err);
    if(result<0)throw Error(wasm.UTF8ToString(err)||'Ephemeris calculation failed.');
    if((result&7)!==2)throw Error('Precise ephemeris data is unavailable for this date; an approximate fallback was refused.');
    return read(out,6);
  });}
  function ayanamsa(date,mode='Spica'){return cached(['a',epoch(date),mode].join('/'),()=>{clear();if(mode==='Spica'){
    wasm.stringToUTF8('Spica',star,256);const result=wasm._swe_fixstar_ut(star,jd(date),2|16|64,out,err);if(result<0)throw Error(wasm.UTF8ToString(err));return norm(read(out,1)[0]-180);
  }sid(mode==='KP'?5:1,0,0);const result=wasm._swe_get_ayanamsa_ex_ut(jd(date),2|64,ayaPtr,err);if(result<0)throw Error(wasm.UTF8ToString(err));return read(ayaPtr,1)[0];});}
  function houses(date,lat,lon,mode='Spica',system='E'){return cached(['h',epoch(date),lat,lon,mode,system].join('/'),()=>{
    const result=wasm._swe_houses_ex(jd(date),0,lat,lon,system.charCodeAt(0),cusps,axes);if(result<0)return null;
    const a=ayanamsa(date,mode),x=read(axes,10);return {ascendant:norm(x[0]-a),midheaven:norm(x[1]-a),armc:x[2],cusps:read(cusps,13).slice(1).map(l=>norm(l-a))};
  });}
  function riseSet(date,lat,lon,direction,definition='centre',positionMode='true',atmosphere={}){
    for(let i=0;i<3;i++)wasm.HEAPF64[geo/8+i]=[lon,lat,0][i];clear();
    const flags=(direction===1?1:2)|(definition==='centre'?256|512:0),result=wasm._swe_rise_trans(jd(date),0,0,2|(positionMode==='true'?16:0),flags,geo,atmosphere.pressure??0,atmosphere.temperature??0,event,err);
    if(result===-2)return null;if(result<0)throw Error(wasm.UTF8ToString(err));return (read(event,1)[0]-JD0)*DAY;
  }
  const provider={id:'swiss-2015-de431',version,description:'Swiss Ephemeris '+version+' · JPL DE431 · no Moshier fallback',ayanamsa,houses,riseSet,
    deltaTSeconds:date=>wasm._swe_deltat_ex(jd(date),2,err)*86400,
    tropicalLongitude(name,date,nodes='true',positionMode='true'){const body=(name==='Rahu'||name==='Ketu')?(nodes==='mean'?10:11):BODIES[name];return norm(calc(body,date,positionMode==='true'?16:0)[0]+(name==='Ketu'?180:0));},
    position(name,date,mode='Spica',nodes='true',positionMode='true'){const body=(name==='Rahu'||name==='Ketu')?(nodes==='mean'?10:11):BODIES[name],v=calc(body,date,64|(positionMode==='true'?16:0));return {longitude:norm(v[0]-ayanamsa(date,mode)+(name==='Ketu'?180:0)),latitude:v[1],distance:v[2],speed:v[3]};},
    declination(name,date,positionMode='true'){return calc(BODIES[name],date,2048|(positionMode==='true'?16:0))[1];}
  };
  installEphemeris(provider);return provider;
}
