import {readFile} from 'node:fs/promises';
import {initializeSwiss} from '../web/swiss-ephemeris.js';
await initializeSwiss({readData:name=>readFile(new URL('../vendor/ephemeris/'+name,import.meta.url))});
