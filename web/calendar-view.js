import {mountPlaceSearch, placeSearchField} from './birthplace-field.js';
import {DELHI_GAZETTE, festivalSource, findFestivals} from './festival-calendar.js';
import {dailyMuhuratWindows, isDailyMuhurat, MUHURAT_OPTIONS} from './muhurat-daily.js';
import {DEFAULT_MUHURAT_PLACE, MIN_MUHURAT_MINUTES, MUHURATS, muhuratWindows} from './muhurat.js';
import {hasPublishedMuhurats, MUHURAT_YEAR, publishedMuhurats} from './muhurat-reference.js';
import {vivahSchedule2027} from './vivah-schedule-2027.js';
import {esc, icon} from './ui.js';

const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const weekdays = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const displayDate = new Intl.DateTimeFormat('en-IN', {weekday:'short', timeZone:'UTC'});
const longDate = new Intl.DateTimeFormat('en-IN',{dateStyle:'full',timeZone:'UTC'});
const dateOptions = {year:'numeric', month:'short', day:'numeric'};
const utcDateLabel = new Intl.DateTimeFormat('en-GB', {...dateOptions, timeZone:'UTC'});
const electionTypes = ['vivah','griha','property','vehicle'];
const muhuratNames = new Map(MUHURAT_OPTIONS);

export function initialCalendar(now = new Date()) {
  const india = new Date(+now + 330 * 60000), month = india.getUTCMonth();
  return {tab:'festivals', year:india.getUTCFullYear() + (month === 11 ? 1 : 0), festivalMonth:0,
    muhuratMonth:0, query:'', holidaysOnly:false, type:'vivah', muhuratPlace:DEFAULT_MUHURAT_PLACE};
}

const sourceLink = (url, name) => `<a class="calendar-source" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)} ${icon('external',14)}</a>`;

function dateLabel(iso) {
  return `<time datetime="${iso}" class="calendar-day"><strong>${Number(iso.slice(8))}</strong><span>${displayDate.format(new Date(iso))}</span></time>`;
}

function festivalResults(calendar) {
  const {year, festivalMonth:month, query, holidaysOnly} = calendar;
  if (!DELHI_GAZETTE[year]) return {
    status:'', markup:`<div class="card card-pad calendar-empty"><h2>${year} festival calendar</h2><p>Ascreports has an in-app list for 2026 and 2027. Search the full New Delhi Panchang for this year.</p>${sourceLink(festivalSource(year), `Open ${year} festival calendar`)}</div>`,
  };
  const events = findFestivals(year, {month,query,holidaysOnly});
  const sections = months.map((name,index) => {
    const rows = events.filter(event => Number(event.date.slice(5,7)) === index + 1);
    if (!rows.length) return '';
    return `<section class="card calendar-month" aria-label="${name}"><h2>${name}</h2><ul>${rows.map(event => `<li>
      ${dateLabel(event.date)}<div><strong>${esc(event.name)}</strong>${event.aliases ? `<span>${esc(event.aliases)}</span>` : ''}</div>
      ${event.holiday ? `<span class="calendar-tag">${event.closureOnly ? 'Delhi office closure' : 'Delhi government holiday'}</span>` : ''}</li>`).join('')}</ul></section>`;
  }).join('');
  const links = `<div class="calendar-sources">${sourceLink(festivalSource(year), 'Full festival calendar')}${sourceLink(DELHI_GAZETTE[year], 'Delhi Gazette')}</div>`;
  return {
    status:`${events.length} ${events.length === 1 ? 'date' : 'dates'} in ${year}`,
    markup:sections || `<div class="card card-pad calendar-empty"><h2>No matching dates</h2><p>Try a different spelling or look through the full calendar for additional regional observances.</p></div>`, links,
  };
}

function muhuratMonthCard(year, month, rowsByDate, published, schedule) {
  const start = new Date(Date.UTC(year,month-1,1)).getUTCDay();
  const length = new Date(Date.UTC(year,month,0)).getUTCDate();
  const monthName = `${months[month-1]} ${year}`, prefix = `${year}-${String(month).padStart(2,'0')}-`;
  const detailsId = `muhurat-details-${month}`;
  const count = Array.from(rowsByDate.keys()).filter(date => date.startsWith(prefix)).length;
  const weeks = Array.from({length:Math.ceil((start+length)/7)}, (_, row) => `<tr>${weekdays.map((_, col) => {
    const day = row*7+col-start+1;
    if(day<1 || day>length) return '<td></td>';
    const date = prefix + String(day).padStart(2,'0'), rows = rowsByDate.get(date) || [];
    const windows = rows.length;
    if(!windows) return `<td><span class="muhurat-day">${day}</span></td>`;
    const night = rows.some(row => row.period !== 'day');
    const name = `${longDate.format(new Date(date))}, ${windows} ${windows === 1 ? 'window' : 'windows'}${night ? ', includes night timings' : ''}`;
    return `<td><button type="button" class="muhurat-day ${schedule?'muhurat-scheduled':'muhurat-available'}" data-muhurat-date="${date}" aria-label="${esc(name)}" aria-controls="${detailsId}" aria-pressed="false">${day}</button></td>`;
  }).join('')}</tr>`).join('');
  return `<section class="card muhurat-month-card" aria-label="${monthName}"><h2>${monthName}</h2>
    <table class="muhurat-month-grid" aria-label="${monthName} calendar"><thead><tr>${weekdays.map(day=>`<th scope="col">${day}</th>`).join('')}</tr></thead><tbody>${weeks}</tbody></table>
    <p class="muhurat-month-count">${count ? `${count} ${count === 1 ? 'date' : 'dates'} with ${schedule?'timings':'windows'}` : schedule ? 'No timings available' : 'No matching windows'}</p>
    ${published ? '<p class="muhurat-source-label">Published by Drik Panchang</p>' : ''}
    <div class="muhurat-details" id="${detailsId}" aria-live="polite">${count ? '<p>Select a highlighted date to see its times.</p>' : ''}</div></section>`;
}

function muhuratDateDetails(date, windows, place) {
  const localDate = new Intl.DateTimeFormat('en-GB', {...dateOptions, timeZone:place.tz});
  const published = windows.every(window => window.published);
  const shortWindow = !published && windows.some(window=>window.tithi && window.until-window.from<300000);
  const localTime = new Intl.DateTimeFormat('en-IN', {timeZone:place.tz, hour:'2-digit', minute:'2-digit', ...(shortWindow && {second:'2-digit'}), hourCycle:'h23', timeZoneName:'short'});
  const dayLabel = utcDateLabel.format(new Date(date));
  const endpoint = instant => {
    const unit = shortWindow ? 1000 : 60000;
    const rounded = Math.round(instant/unit)*unit;
    const parts = localTime.formatToParts(rounded);
    const time = parts.filter(part => part.type !== 'timeZoneName').map(part => part.value).join('').trim();
    const zone = parts.find(part => part.type === 'timeZoneName').value;
    const label = localDate.format(rounded);
    return {time, zone, date:label === dayLabel ? '' : ` (${label})`};
  };
  return `<h3><time datetime="${date}">${esc(longDate.format(new Date(date)))}</time></h3><ul>${windows.map(window => {
    const start = endpoint(window.from), end = endpoint(window.until);
    const seconds = Math.round((window.until - window.from) / 1000);
    const duration = !window.title && seconds < 300 ? `<span class="muhurat-duration">${Math.floor(seconds / 60)} min${seconds % 60 ? ` ${seconds % 60} sec` : ''}</span>` : '';
    const startZone = start.zone === end.zone ? '' : ` ${start.zone}`;
    let period = '';
    if (window.period !== 'day') period = start.date ? 'After midnight' : end.date ? 'Overnight' : window.period === 'night' ? 'Night' : 'Day into night';
    return `<li>
    ${window.title ? `<h4>${esc(window.title)}</h4>` : ''}
    ${period ? `<span class="muhurat-period">${period}</span>` : ''}
    <strong>${esc(`${start.time}${startZone}${start.date} – ${end.time} ${end.zone}${end.date}`)}</strong>${duration}
    ${window.openingReference ? `<p class="muhurat-opening-reference" data-vivah-opening-reference>${esc(window.openingReference.label)}</p>` : ''}
    ${window.note ? `<p>${esc(window.note)}</p>` : ''}
    ${window.tithi ? `<dl><div><dt>Tithi</dt><dd>${esc(window.tithi)}</dd></div><div><dt>Nakshatra</dt><dd>${esc(window.nakshatra)}</dd></div></dl>` : ''}
    ${window.points?.length ? `<dl>${window.points.map(([name,instant]) => {
      const point = endpoint(instant);
      return `<div><dt>${esc(name)}</dt><dd>${esc(point.time+point.date)}</dd></div>`;
    }).join('')}</dl>` : ''}</li>`;
  }).join('')}</ul>`;
}

async function muhuratResults(calendar, current) {
  const {muhuratMonth:month, type, muhuratPlace:place} = calendar;
  const year = MUHURAT_YEAR;
  const schedule = isDailyMuhurat(type) && type !== 'auspicious-yoga';
  const elections = type === 'shubha-dates' ? electionTypes : [type];
  const selected = month ? [month] : months.map((_,index) => index+1);
  const rowsByDate = new Map(), cards = [];
  let count = 0;
  try {
    for (const displayedMonth of selected) {
      // Yield between months so a new filter can cancel a full-year search.
      await new Promise(resolve => setTimeout(resolve,0));
      if (!current()) return null;
      const published = elections.every(id=>id !== 'vivah' && hasPublishedMuhurats(year,displayedMonth,id,place));
      const rows = isDailyMuhurat(type) ? dailyMuhuratWindows(year,displayedMonth,type,place) : elections.flatMap(id => {
        const windows = id === 'vivah' ? vivahSchedule2027(year,displayedMonth,place)
          : publishedMuhurats(year,displayedMonth,id,place) ?? muhuratWindows(year,displayedMonth,id,place);
        return type === 'shubha-dates' ? windows.map(window=>({...window,title:muhuratNames.get(id)})) : windows;
      }).sort((a,b)=>a.from-b.from);
      for(const row of rows) {
        if(!rowsByDate.has(row.date)) rowsByDate.set(row.date,[]);
        rowsByDate.get(row.date).push(row);
      }
      count += rows.length;
      cards.push(muhuratMonthCard(year,displayedMonth,rowsByDate,published,schedule));
    }
  } catch { return {status:'', markup:'<div class="card card-pad calendar-empty"><h2>Timings are unavailable</h2><p>Try another city or month.</p></div>'}; }
  const dates = rowsByDate.size;
  return {status:`${dates} ${dates === 1 ? 'date' : 'dates'} with ${count} ${count === 1 ? 'window' : 'windows'} in ${month ? months[month-1] : year}`,
    markup:`<div class="muhurat-calendar-grid ${month?'muhurat-one-month':''}">${cards.join('')}</div>`,rowsByDate};
}

export function calendarView({state,heading}) {
  const calendar = state.calendar, isMuhurat = calendar.tab === 'muhurat';
  const month = isMuhurat ? calendar.muhuratMonth : calendar.festivalMonth;
  return heading('Hindu calendar',isMuhurat ? 'Muhurat times for your selected city.' : 'Hindu festivals and holidays for New Delhi.') + `
    <div class="calendar-view" data-calendar>
      <div class="tabs calendar-tabs" role="tablist" aria-label="Calendar type">
        ${[['festivals','Festivals & holidays'],['muhurat','Muhurat']].map(([id,label]) => `<button id="calendar-tab-${id}" class="tab ${calendar.tab === id ? 'active' : ''}" role="tab" aria-selected="${calendar.tab === id}" aria-controls="calendar-panel" data-action="calendar-tab" data-id="${id}">${label}</button>`).join('')}
      </div>
      <div id="calendar-panel" role="tabpanel" aria-labelledby="calendar-tab-${calendar.tab}">
        <form id="calendar-filter" class="card calendar-filter${isMuhurat ? ' calendar-muhurat-filter' : ''}">
          ${isMuhurat ? `<div class="muhurat-place">${placeSearchField({id:'muhurat-place', label:'City', value:calendar.muhuratPlace.name, searchLabel:'Search city', help:'Choose a city or town to find its local Muhurat times.'})}</div>` : ''}
          ${isMuhurat ? `<fieldset class="muhurat-options"><legend>Choose a Muhurat</legend>${MUHURAT_OPTIONS.map(([id,name])=>`<label>
            <input type="radio" name="type" value="${id}" ${calendar.type===id?'checked':''}><span>${name}</span>
          </label>`).join('')}</fieldset>`
          : `<label class="calendar-purpose"><span>Search festivals</span><input class="input" name="query" type="search" value="${esc(calendar.query)}" placeholder="e.g. Holi or Deepavali"></label>`}
          ${isMuhurat ? `<label><span>Year</span><input class="input" value="${MUHURAT_YEAR}" readonly></label>`
            : `<label><span>Year</span><input class="input" name="year" type="number" min="1900" max="2100" required value="${calendar.year}" inputmode="numeric"></label>`}
          <label><span>Month</span><select name="month"><option value="0" ${month === 0 ? 'selected' : ''}>All months</option>${months.map((name,i) => `<option value="${i+1}" ${month === i+1 ? 'selected' : ''}>${name}</option>`).join('')}</select></label>
          <button class="btn primary" type="submit">${icon('search',15)}${isMuhurat ? 'Find windows' : 'Find dates'}</button>
          ${isMuhurat ? '' : `<label class="calendar-holidays"><input type="checkbox" name="holidaysOnly" ${calendar.holidaysOnly ? 'checked' : ''}> Delhi government holidays only</label>`}
        </form>
        <div class="calendar-info">${isMuhurat ? `<p class="muhurat-locality" data-muhurat-locality></p><p data-muhurat-hours></p>` : '<p>Festival dates and government holidays for New Delhi.</p>'}<span data-calendar-count role="status"></span></div>
        <div class="calendar-results" data-calendar-results></div>
      </div>
    </div>`;
}

export function mountCalendar(container, calendar) {
  if (!container) return;
  const form = container.querySelector('form'), count = container.querySelector('[data-calendar-count]');
  const results = container.querySelector('[data-calendar-results]');
  const locality = container.querySelector('[data-muhurat-locality]');
  const hours = container.querySelector('[data-muhurat-hours]');
  let generation = 0, availableDates;
  const renderResults = async () => {
    const currentGeneration = ++generation, snapshot = {...calendar};
    const current = () => currentGeneration === generation && container.isConnected;
    if (snapshot.tab === 'muhurat') {
      locality.textContent = `Local times for ${snapshot.muhuratPlace.name} · ${snapshot.muhuratPlace.tz}`;
      const elections = snapshot.type === 'shubha-dates' ? electionTypes : [snapshot.type];
      const published = elections.every(id=>id !== 'vivah' && hasPublishedMuhurats(MUHURAT_YEAR,snapshot.muhuratMonth || 1,id,snapshot.muhuratPlace));
      const daily = isDailyMuhurat(snapshot.type);
      const minimum = MUHURATS.find(rule=>rule.id===snapshot.type)?.minimumMinutes ?? MIN_MUHURAT_MINUTES;
      hours.textContent = published
        ? 'Published local timings. Overnight windows show the next date.'
        : daily ? 'Local day and night timings.'
          : snapshot.type === 'vivah' ? '2027 local times, including night and overnight windows.'
          : `Local windows of ${minimum} minutes or longer.`;
      count.textContent = 'Finding timings…';
      results.setAttribute('aria-busy','true');
      results.replaceChildren();
    }
    const result = snapshot.tab === 'muhurat' ? await muhuratResults(snapshot,current) : festivalResults(snapshot);
    if (!current() || !result) return;
    availableDates = result.rowsByDate;
    count.textContent = result.status;
    results.innerHTML = result.markup + (result.links || '');
    results.removeAttribute('aria-busy');
  };
  const apply = (event) => {
    if (event?.target === form.elements.place || !form.checkValidity()) return;
    const fields = form.elements;
    if (calendar.tab === 'muhurat') {
      calendar.type = fields.type.value;
      calendar.muhuratMonth = Number(fields.month.value);
    } else {
      calendar.year = fields.year.valueAsNumber;
      calendar.query = fields.query.value;
      calendar.festivalMonth = Number(fields.month.value);
      calendar.holidaysOnly = fields.holidaysOnly.checked;
    }
    void renderResults();
  };
  if (locality) mountPlaceSearch(form,{
    found:'Choose a city to update the calendar.',
    absent:'No matches with a timezone. Try adding the state or country.',
    unavailable:'City search is unavailable. Try again in a moment.',
    compatible:place => Boolean(place.tz),
    onSelect(place) {
      calendar.muhuratPlace = place;
      if (form.checkValidity()) apply();
      else void renderResults();
    },
  });
  results.addEventListener('click',event => {
    const button = event.target.closest('[data-muhurat-date]');
    if (!button) return;
    const date = button.dataset.muhuratDate, windows = availableDates?.get(date);
    if (!windows) return;
    const month = button.closest('.muhurat-month-card'), details = month.querySelector('.muhurat-details');
    month.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
    button.setAttribute('aria-pressed','true');
    details.innerHTML = muhuratDateDetails(date,windows,calendar.muhuratPlace);
    if (details.getBoundingClientRect().bottom > window.innerHeight - 72) details.scrollIntoView({block:'nearest'});
  });
  form.addEventListener('submit', event => {event.preventDefault(); apply();});
  form.addEventListener('change',apply);
  form.elements.query?.addEventListener('input',apply);
  void renderResults();
}
