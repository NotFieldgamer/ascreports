import {mkdir,unlink,writeFile} from 'node:fs/promises';

export async function writeAndroidAssetLinks(fingerprint) {
  const path='dist/.well-known/assetlinks.json';
  const value=(fingerprint||'').trim().toUpperCase();
  if(!value){
    await unlink(path).catch(error=>{if(error.code!=='ENOENT')throw error;});
    return;
  }
  if(!/^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(value)){
    throw new Error('ASCREPORTS_ANDROID_CERT_SHA256 must be the public, colon-separated SHA-256 signing certificate fingerprint.');
  }
  const statements=[{
    relation:['delegate_permission/common.handle_all_urls'],
    target:{namespace:'android_app',package_name:'app.ascreports.mobile',sha256_cert_fingerprints:[value]}
  }];
  await mkdir('dist/.well-known',{recursive:true});
  await writeFile(path,JSON.stringify(statements,null,2)+'\n');
}
