const GEOCODER = 'https://geocoding-api.open-meteo.com/v1/search';
const countryAliases = {uk: 'GB', usa: 'US', uae: 'AE', 'united states of america': 'US'};
let countriesByName;

export function placeKey(value) {
  return value.trim().replace(/\s*,\s*/g, ',').toLowerCase();
}

export function placeLabel(city, state, country) {
  const parts = new Map();
  for (const part of [city, state, country]) {
    if (part && !parts.has(placeKey(part))) parts.set(placeKey(part), part);
  }
  return [...parts.values()].join(', ');
}

function countryCodeFor(name) {
  if (!countriesByName) {
    countriesByName = new Map(Object.entries(countryAliases));
    const names = new Intl.DisplayNames('en', {type: 'region', fallback: 'none'});
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (const first of alphabet) for (const second of alphabet) {
      const code = first + second;
      if (new Intl.Locale(`en-${code}`).region !== code) continue;
      const displayName = names.of(code);
      if (displayName) {
        countriesByName.set(placeKey(displayName), code);
        countriesByName.set(code.toLowerCase(), code);
      }
    }
  }
  return countriesByName.get(placeKey(name));
}

function locality(result) {
  const {id, name, admin1, admin2, admin3, country, country_code, latitude: lat, longitude: lon, timezone, feature_code} = result;
  if (!name || !country || !feature_code?.startsWith('PPL')) return null;
  if (!Number.isFinite(lat) || Math.abs(lat) > 89 || !Number.isFinite(lon) || Math.abs(lon) > 180) return null;
  return {
    city: name, state: admin1 || '', country, countryCode: country_code,
    context: [admin3, admin2], lat, lon, timezone, geonameId:Number.isSafeInteger(id) && id > 0 ? id : null,
  };
}

export async function searchBirthplaces(query, signal) {
  const [city, ...qualifiers] = query.split(',').map(part => part.trim()).filter(Boolean);
  if (!city) return [];
  const countryCode = qualifiers.length ? countryCodeFor(qualifiers.at(-1)) : undefined;
  if (countryCode) qualifiers.pop();
  const stateQuery = qualifiers[0];
  const url = new URL(GEOCODER);
  const nameQuery = [city, stateQuery].filter(Boolean).join(', ');
  url.search = new URLSearchParams({name: nameQuery, language: 'en', count: '20'});
  if (countryCode) url.searchParams.set('countryCode', countryCode);
  const fetchLocations = async () => {
    const response = await fetch(url, {signal, credentials: 'omit'});
    if (!response.ok) throw new Error('Place search failed.');
    const {results = []} = await response.json();
    if (!Array.isArray(results)) throw new Error('Invalid place search response.');
    return results.map(locality).filter(Boolean);
  };
  let locations = await fetchLocations();
  if (stateQuery && !locations.length) {
    url.searchParams.set('name', city);
    const area = placeKey(stateQuery);
    locations = (await fetchLocations()).filter(place =>
      [place.state, ...place.context].some(part => part && placeKey(part) === area));
  }

  const unique = new Map();
  const regions = new Map();
  for (const place of locations) {
    const cityKey = placeKey(placeLabel(place.city, '', place.country));
    const fullKey = JSON.stringify([cityKey, placeKey(place.state), place.lat, place.lon]);
    if (unique.has(fullKey)) continue;
    unique.set(fullKey, place);
    if (!regions.has(cityKey)) regions.set(cityKey, new Set());
    if (place.state) regions.get(cityKey).add(placeKey(place.state));
  }

  return [...unique.values()].map(({city, state, country, countryCode, context, lat, lon, timezone, geonameId}) => {
    const hasNamesakes = regions.get(placeKey(placeLabel(city, '', country))).size > 1;
    const showState = countryCode === 'IN' || hasNamesakes || stateQuery;
    const name = placeLabel(city, showState ? state : '', country);
    const labelParts = placeKey(name).split(',');
    const details = [...context, state].filter(part => part && !labelParts.includes(placeKey(part)));
    return {name, details: [...new Set(details)].join(', '), lat, lon, tz: supportedTimezone(timezone), geonameId};
  });
}

function supportedTimezone(timeZone) {
  if (!timeZone) return '';
  try {
    new Intl.DateTimeFormat('en', {timeZone});
    return timeZone;
  } catch {
    return '';
  }
}
