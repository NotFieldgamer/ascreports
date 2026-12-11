// One synchronous provider, installed before the workspace opens. Tests can
// install the same provider without any browser or remote calculation service.
let provider=null;
export function installEphemeris(value){provider=value;}
export function ephemeris(){return provider;}
