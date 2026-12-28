const PANCHANG = 'https://www.drikpanchang.com/calendars/hindu/hinducalendar.html';
export const DELHI_GAZETTE = {
  2026: 'https://egazette.gov.in/WriteReadData/2025/268239.pdf',
  2027: 'https://egazette.gov.in/WriteReadData/2026/278817.pdf',
};

// Gregorian observance dates for New Delhi. Year-specific government office
// holidays are added below because an observed festival and closure may differ.
const observances = [
  ['Lohri', '01-13', '01-14'],
  ['Makar Sankranti', '01-14', '01-15', 'Uttarayan · Makara Sankranti'],
  ['Pongal', '01-14', '01-15', 'Thai Pongal'],
  ['Magha Bihu', '01-14', '01-14'],
  ['Vasant Panchami', '01-23', '02-11', 'Basant Panchami · Saraswati Puja'],
  ['Mauni Amavasya', '', '02-06'],
  ['Ratha Saptami', '', '02-13'],
  ['Maha Shivaratri', '02-15', '03-06', 'Mahashivratri · Shivratri'],
  ['Holika Dahan', '03-03', '03-21', 'Chhoti Holi'],
  ['Holi', '03-04', '03-22', 'Rangwali Holi · Dhulandi'],
  ['Sheetala Ashtami', '03-11', '03-30', 'Basoda'],
  ['Ugadi', '03-19', '04-07', 'Yugadi · Telugu and Kannada New Year'],
  ['Gudi Padwa', '03-19', '04-07', 'Gudhi Padwa · Marathi New Year'],
  ['Cheti Chand', '03-20', '04-08', 'Sindhi New Year'],
  ['Chaitra Navratri begins', '03-19', '04-07', 'Vasant Navratri'],
  ['Gangaur', '', '04-09'],
  ['Rama Navami', '03-26', '04-15', 'Ram Navami'],
  ['Hanuman Jayanti', '04-02', '04-20', 'Hanuman Janmotsav'],
  ['Vaisakhi', '04-14', '04-14', 'Baisakhi · Mesha Sankranti'],
  ['Vishu', '04-14', '04-14'],
  ['Puthandu', '04-14', '04-14', 'Tamil New Year'],
  ['Bohag Bihu', '04-15', '04-15', 'Rongali Bihu'],
  ['Akshaya Tritiya', '04-19', '05-09', 'Akha Teej'],
  ['Narasimha Jayanti', '', '05-18'],
  ['Vat Savitri Vrat', '05-16', '06-04'],
  ['Ganga Dussehra', '05-25', '06-13'],
  ['Nirjala Ekadashi', '06-25', '06-14'],
  ['Vat Purnima', '06-29', '06-18'],
  ['Jagannath Rath Yatra', '07-16', '07-05', 'Ratha Yatra'],
  ['Devshayani Ekadashi', '07-25', '07-14', 'Ashadhi Ekadashi · Chaturmas begins'],
  ['Guru Purnima', '07-29', '07-18', 'Vyasa Purnima'],
  ['Hariyali Teej', '08-15', '08-04'],
  ['Nag Panchami', '08-17', '08-06', 'Naga Panchami'],
  ['Varalakshmi Vrat', '08-28', '08-13', 'Varalakshmi Puja'],
  ['Raksha Bandhan', '08-28', '08-17', 'Rakhi'],
  ['Krishna Janmashtami', '09-04', '08-25', 'Gokulashtami'],
  ['Hartalika Teej', '09-14', '09-03'],
  ['Ganesh Chaturthi', '09-14', '09-04', 'Vinayaka Chaturthi'],
  ['Radha Ashtami', '09-19', '09-08', 'Radhashtami'],
  ['Onam', '08-26', '09-12', 'Thiruvonam'],
  ['Anant Chaturdashi', '09-25', '09-14', 'Ganesh Visarjan'],
  ['Pitru Paksha begins', '09-27', '09-16', 'Shraddha'],
  ['Vishwakarma Puja', '09-17', '09-17'],
  ['Sarva Pitru Amavasya', '10-10', '09-29', 'Mahalaya Amavasya'],
  ['Sharad Navratri begins', '10-11', '09-30', 'Durga Puja · Ghatasthapana'],
  ['Durga Saptami', '10-18', '10-06', 'Maha Saptami'],
  ['Durga Ashtami', '10-19', '10-07', 'Maha Ashtami'],
  ['Maha Navami', '10-19', '10-08', 'Durga Navami'],
  ['Vijayadashami', '10-20', '10-09', 'Dussehra · Dasara'],
  ['Sharad Purnima', '10-25', '10-14', 'Kojagari Purnima'],
  ['Karwa Chauth', '10-29', '10-18', 'Karva Chauth'],
  ['Dhanteras', '11-06', '10-27', 'Dhantrayodashi'],
  ['Naraka Chaturdashi', '11-08', '10-28', 'Choti Diwali'],
  ['Diwali', '11-08', '10-29', 'Deepavali · Lakshmi Puja'],
  ['Govardhan Puja', '11-10', '10-30', 'Annakut'],
  ['Bhai Dooj', '11-11', '10-31', 'Bhaiya Dooj · Bhai Tika'],
  ['Chhath Puja', '11-15', '11-04', 'Surya Shashthi'],
  ['Devutthana Ekadashi', '11-20', '11-10', 'Dev Uthani · Prabodhini · Chaturmas ends'],
  ['Tulsi Vivah', '11-21', '11-11', 'Tulasi Vivah'],
  ['Kartika Purnima', '11-24', '11-14', 'Kartik Purnima · Dev Deepavali'],
  ['Kalabhairav Jayanti', '12-01', '11-20', 'Kala Bhairava Ashtami'],
  ['Vivah Panchami', '12-14', '12-03'],
  ['Gita Jayanti', '12-20', '12-09', 'Mokshada Ekadashi'],
  ['Dattatreya Jayanti', '12-23', '12-13', 'Datta Jayanti'],
];

const officeHolidays = {
  2026: [['03-04', 'Holi'], ['03-26', 'Rama Navami'], ['09-04', 'Krishna Janmashtami'], ['10-20', 'Vijayadashami'], ['10-26', 'Valmiki Jayanti'], ['11-08', 'Diwali']],
  2027: [['03-23', 'Holi'], ['04-15', 'Rama Navami'], ['08-25', 'Krishna Janmashtami'], ['10-09', 'Vijayadashami'], ['10-15', 'Valmiki Jayanti'], ['10-29', 'Diwali']],
};

export function festivalSource(year) {
  return `${PANCHANG}?year=${year}&geoname-id=1261481&lang=en`;
}

export function festivalsForYear(year) {
  const column = year === 2026 ? 1 : year === 2027 ? 2 : 0;
  if (!column) return [];
  const events = observances.filter(row => row[column]).map(row => ({name: row[0], date: `${year}-${row[column]}`, aliases: row[3] || '', holiday: false}));
  for (const [day, name] of officeHolidays[year]) {
    const date = `${year}-${day}`, event = events.find(row => row.date === date && row.name === name);
    if (event) event.holiday = true;
    else events.push({name, date, aliases: '', holiday: true, closureOnly: true});
  }
  return events.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

export function findFestivals(year, {month = 0, query = '', holidaysOnly = false} = {}) {
  const normalize = text => text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  const tokens = normalize(query).trim().split(/\s+/).filter(Boolean);
  return festivalsForYear(year).filter(event => (!month || Number(event.date.slice(5,7)) === month)
    && (!holidaysOnly || event.holiday) && tokens.every(token => normalize(`${event.name} ${event.aliases}`).includes(token)));
}
