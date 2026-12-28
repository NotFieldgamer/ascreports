import {eqtime, moonposition, nutation, planetposition, rise, solar} from 'astronomia';
import earthData from 'astronomia/data/vsop87Dearth';

const DAY = 86400000, degrees = 180 / Math.PI;
const earth = new planetposition.Planet(earthData);
const models = new WeakMap(), formatters = new Map();

// Publication compatibility for the 2027 annual Vivah calendar only. These
// inferred conventions are documented in MUHURAT-2027-VALIDATION.md. In
// particular 138.368 seconds is a publication time argument, not physical
// TT-UTC. The installed ephemeris and natal/daily Panchang remain unchanged.
export function vivahAstronomy2027(provider) {
  if (models.has(provider)) return models.get(provider);
  const origin = 24.241876 - provider.ayanamsa(Date.UTC(2027,0,24),'Lahiri');
  const positions = new Map(), events = new Map();
  const model = {
    id:'vivah-2027-meeus-vsop87', transitionMs:1000,
    longitude(name, instant) {
      const key = `${name}/${instant}`;
      if (positions.has(key)) return positions.get(key);
      const jde = instant / DAY + 2440587.5 + 138.368 / 86400;
      const tropical = (name === 'Moon'
        ? moonposition.position(jde).lon + nutation.nutation(jde)[0]
        : solar.apparentVSOP87(earth,jde).lon) * degrees;
      const longitude = (tropical - provider.ayanamsa(instant,'Lahiri') - origin + 360) % 360;
      if (positions.size >= 20000) positions.clear();
      positions.set(key,longitude);
      return longitude;
    },
    riseSet(instant, place, direction, atmosphere) {
      const {lat,lon,tz} = place;
      const seed = provider.riseSet(instant,lat,lon,direction,'upper-limb','apparent',atmosphere);
      if (seed == null) return null;
      const key = `${Math.round(seed/60000)}/${lat}/${lon}/${direction}/${tz}`;
      if (events.has(key)) return events.get(key);
      const midnight = Math.floor(seed/DAY)*DAY;
      let result = seed;
      for (let iteration=0;iteration<5;iteration++) {
        // Use the installed engine's dynamical-time convention consistently.
        // Omitting this conversion changes the search bracket at minute edges.
        const jd = result/DAY + 2440587.5 + provider.deltaTSeconds(result)/86400;
        let angle;
        try {
          angle = rise.hourAngle(lat/degrees,-50/60/degrees,solar.apparentEquatorial(jd).dec)*degrees;
        } catch (error) {
          if (error === rise.errorAboveHorizon || error === rise.errorBelowHorizon) return null;
          throw error;
        }
        // The annual publication's solar convention evaluates equation of
        // time on the local clock. Derive its offset for the event, including
        // DST and fractional-hour zones; never assume India's offset globally.
        const equation = eqtime.eSmart(jd + timezoneOffsetDays(result,tz))*degrees*4;
        result = midnight + (720 - 4*lon - equation - direction*4*angle)*60000;
        result += Math.round((seed-result)/DAY)*DAY;
      }
      if (events.size >= 2048) events.clear();
      events.set(key,result);
      return result;
    },
  };
  models.set(provider,model);
  return model;
}

function timezoneOffsetDays(instant, tz) {
  if (!formatters.has(tz)) {
    if (formatters.size >= 64) formatters.clear();
    formatters.set(tz,new Intl.DateTimeFormat('en-GB',{
      timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',
      hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',
    }));
  }
  const fields = Object.fromEntries(formatters.get(tz).formatToParts(instant)
    .filter(part=>part.type!=='literal').map(part=>[part.type,Number(part.value)]));
  const local = Date.UTC(fields.year,fields.month-1,fields.day,fields.hour,fields.minute,fields.second);
  return (local - Math.floor(instant/1000)*1000)/DAY;
}
