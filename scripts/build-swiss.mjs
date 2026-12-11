// Requires Emscripten 3.1.74 on PATH. The generated files are committed so
// normal app builds and Vercel deployments do not need a C toolchain.
import {spawnSync} from 'node:child_process';
const files=['swecl','sweph','swephlib','swedate','swehouse','swejpl','swemmoon','swemplan'].map(n=>'vendor/swiss/src/'+n+'.c');
const exports=['swe_calc_ut','swe_calc','swe_set_ephe_path','swe_fixstar_ut','swe_get_ayanamsa_ex_ut','swe_set_sid_mode','swe_houses_ex','swe_houses_armc','swe_sidtime','swe_deltat_ex','swe_rise_trans','swe_version','swe_set_tid_acc','malloc','free'];
const args=[...files,'-O2','-Wno-deprecated-non-prototype','-Wno-implicit-function-declaration','-sMODULARIZE=1','-sEXPORT_ES6=1','-sENVIRONMENT=web,node','-sALLOW_MEMORY_GROWTH=1','-sFILESYSTEM=1','-sEXPORTED_FUNCTIONS='+JSON.stringify(exports.map(n=>'_'+n)),'-sEXPORTED_RUNTIME_METHODS='+JSON.stringify(['cwrap','FS','UTF8ToString','stringToUTF8','lengthBytesUTF8']),'-o','vendor/swiss/wasm/swiss.mjs'];
const compiler=process.env.EMCC||'emcc',r=spawnSync(compiler,args,{stdio:'inherit',shell:process.platform==='win32'});if(r.status)process.exit(r.status);
