import {PLACES} from './engine.js';
import {placeKey, placeLabel, searchBirthplaces} from './birthplace.js';
import {esc} from './ui.js';

const countryNames = {USA: 'United States', UAE: 'United Arab Emirates'};
const presets = PLACES.map(place => {
  const [city, country] = place.name.split(', ');
  return {...place, name: placeLabel(city, place.state, countryNames[country] || country)};
});
const presetsByName = new Map(presets.map(place => [placeKey(place.name), place]));
export const geoAttribution = 'Location data by <a href="https://www.geonames.org/about.html" target="_blank" rel="noopener noreferrer">GeoNames</a> via <a href="https://open-meteo.com/en/docs/geocoding-api" target="_blank" rel="noopener noreferrer">Open-Meteo</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>).';

export function placeSearchField({id, label, value, help, list = '', required = false, searchLabel = 'Search'}) {
  return `<label class="field-label" for="${id}">${label}</label>
    <div class="birthplace-search">
      <input class="input" id="${id}" name="place" value="${esc(value)}" placeholder="City, country" autocomplete="off" aria-describedby="${id}-help" ${list ? `list="${list}"` : ''} ${required ? 'required' : ''}>
      <button class="btn" type="button" data-birthplace-search>${searchLabel}</button>
    </div>
    <p class="field-help" id="${id}-help">${help}</p>
    <details class="field-help birthplace-attribution"><summary>Location data</summary><p>${geoAttribution}</p></details>
    <p class="field-help birthplace-status" data-birthplace-status role="status"></p>
    <ul class="birthplace-matches" data-birthplace-matches aria-label="${label} matches"></ul>`;
}

export function birthplaceFields(profile, modal) {
  const id = modal ? 'modal-birth' : 'birth';
  const zones = Intl.supportedValuesOf?.('timeZone') || [...new Set(PLACES.map(place => place.tz))];
  return `<div class="form-section"><h3>Birth place</h3><div class="form-grid">
    <div class="full">
      ${placeSearchField({id:`${id}-place`, label:'Birthplace', value:profile.place, list:`${id}-places`, required:true, help:'Search by city and country.'})}
      <datalist id="${id}-places">${presets.map(place => `<option value="${esc(place.name)}"></option>`).join('')}</datalist>
    </div>
    <div><label class="field-label" for="${id}-lat">Latitude · north positive</label><input class="input" id="${id}-lat" name="lat" type="number" min="-89" max="89" step="any" value="${esc(profile.lat)}" required></div>
    <div><label class="field-label" for="${id}-lon">Longitude · east positive</label><input class="input" id="${id}-lon" name="lon" type="number" min="-180" max="180" step="any" value="${esc(profile.lon)}" required></div>
    <div class="full"><label class="field-label" for="${id}-tz">Time zone</label><input class="input" id="${id}-tz" name="tz" list="${id}-timezones" value="${esc(profile.tz)}" placeholder="Asia/Kolkata" required><datalist id="${id}-timezones">${zones.map(zone => `<option value="${esc(zone)}"></option>`).join('')}</datalist></div>
  </div></div>`;
}

export function mountBirthplace(form) {
  if (!form) return;
  const {place: input, lat, lon, tz, utcOffset} = form.elements;
  const fields = [lat, lon, tz, utcOffset];
  let currentName = placeKey(input.value);
  let previousPlace;

  function applyPlace(place, timeZone) {
    if (Number(lat.value) !== place.lat || Number(lon.value) !== place.lon || tz.value !== timeZone) utcOffset.value = '';
    input.value = place.name;
    lat.value = place.lat;
    lon.value = place.lon;
    tz.value = timeZone;
    currentName = placeKey(place.name);
  }

  mountPlaceSearch(form,{
    found:'Choose the matching birthplace to fill its coordinates.',
    absent:'No matches. Try adding the state or country, or enter the coordinates below.',
    unavailable:'Place search is unavailable. Try again or enter the coordinates and timezone below.',
    onSelect(place) {
      applyPlace(place, place.tz);
      return place.tz ? 'Coordinates and timezone filled.' : 'Coordinates filled. Enter the timezone below.';
    },
    onInput() {
      const name = placeKey(input.value);
      if (name === currentName) return;
      if (currentName) previousPlace = {name: currentName, values: fields.map(field => field.value)};
      if (name && name === previousPlace?.name) {
        fields.forEach((field, index) => { field.value = previousPlace.values[index]; });
        currentName = name;
        return;
      }
      const preset = presetsByName.get(name);
      if (preset) {
        applyPlace(preset, preset.tz);
        return 'Preset coordinates and timezone filled.';
      }
      if (currentName) {
        for (const field of fields) field.value = '';
        currentName = '';
      }
    },
  });
}

export function mountPlaceSearch(form, {found, absent, unavailable, compatible = () => true, onInput, onSelect}) {
  const input = form.elements.place;
  const searchButton = form.querySelector('[data-birthplace-search]');
  const status = form.querySelector('[data-birthplace-status]');
  const results = form.querySelector('[data-birthplace-matches]');
  let pending, matches = [];

  input.addEventListener('input', () => {
    pending?.abort();
    pending = null;
    searchButton.removeAttribute('aria-disabled');
    matches = [];
    results.replaceChildren();
    status.textContent = onInput?.() || '';
  });

  async function search() {
    if (pending) return;
    const query = input.value.trim();
    if (!query) {
      status.textContent = 'Enter a city, town or village to search.';
      input.focus();
      return;
    }

    matches = [];
    results.replaceChildren();
    const request = new AbortController();
    pending = request;
    const timeout = setTimeout(() => request.abort(), 10000);
    searchButton.setAttribute('aria-disabled', 'true');
    status.textContent = 'Searching for places…';
    try {
      const places = await searchBirthplaces(query, request.signal);
      if (pending !== request || !form.isConnected) return;
      matches = places.filter(compatible);
      status.textContent = matches.length ? found : absent;
      results.innerHTML = matches.map((place, index) => `<li><button class="btn birthplace-match" type="button" data-match="${index}"><strong>${esc(place.name)}</strong><span>${esc(place.details ? `${place.details} · ` : '')}${place.lat.toFixed(5)}, ${place.lon.toFixed(5)}</span></button></li>`).join('');
    } catch {
      if (pending === request && form.isConnected) status.textContent = unavailable;
    } finally {
      clearTimeout(timeout);
      if (pending === request) {
        pending = null;
        searchButton.removeAttribute('aria-disabled');
      }
    }
  }

  searchButton.addEventListener('click', search);
  input.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    void search();
  });
  results.addEventListener('click', event => {
    const button = event.target.closest('[data-match]');
    const place = button && matches[button.dataset.match];
    if (!place) return;
    input.value = place.name;
    matches = [];
    results.replaceChildren();
    status.textContent = onSelect(place) || '';
    input.focus();
  });
}
