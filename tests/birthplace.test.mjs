import assert from 'node:assert/strict';
import test from 'node:test';
import {searchBirthplaces} from '../web/birthplace.js';

function location(name, admin1, country, country_code, latitude, longitude, timezone, feature_code = 'PPL') {
  return {
    name, admin1, country, country_code, latitude, longitude, timezone, feature_code,
  };
}

test('birthplace search preserves the selected map coordinates and formats named locations', async t => {
  const results = [
    location('Pollachi', 'Tamil Nadu', 'India', 'IN', 10.65825, 77.0085, 'Asia/Kolkata'),
    location('Sydney', 'New South Wales', 'Australia', 'AU', -33.86785, 151.20732, 'Australia/Sydney'),
    location('Springfield', 'Illinois', 'United States', 'US', 39.80172, -89.64371, 'America/Chicago'),
    location('Springfield', 'Massachusetts', 'United States', 'US', 42.10148, -72.58981, 'America/New_York'),
    location('Region', 'Tamil Nadu', 'India', 'IN', 10, 77, 'Asia/Kolkata', 'ADM2'),
    location('Invalid', 'Tamil Nadu', 'India', 'IN', null, 77, 'Asia/Kolkata'),
  ];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.searchParams.get('name'), 'Pollachi');
    assert.equal(url.searchParams.get('countryCode'), 'IN');
    assert.equal(options.credentials, 'omit');
    return Response.json({results: [...results, results[0]]});
  });

  const places = await searchBirthplaces('Pollachi, India');
  assert.deepEqual(places.map(place => place.name), [
    'Pollachi, Tamil Nadu, India', 'Sydney, Australia',
    'Springfield, Illinois, United States', 'Springfield, Massachusetts, United States',
  ]);
  assert.deepEqual([places[0].lat, places[0].lon, places[0].tz], [10.65825, 77.0085, 'Asia/Kolkata']);
  assert.deepEqual([places[1].lat, places[1].lon, places[1].tz], [-33.86785, 151.20732, 'Australia/Sydney']);
  assert.equal(places[2].tz, 'America/Chicago');
});

test('an explicitly requested overseas state is retained even when there is only one match', async t => {
  const paris = location('Paris', 'Texas', 'United States', 'US', 33.66094, -95.55551, 'America/Chicago');
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.searchParams.get('name'), 'Paris, Texas');
    assert.equal(url.searchParams.get('countryCode'), 'US');
    return Response.json({results: [paris]});
  });
  assert.equal((await searchBirthplaces('Paris,Texas, United States'))[0].name, 'Paris, Texas, United States');
});

test('the United Kingdom uses its GeoNames country code and allows empty responses', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.searchParams.get('name'), 'London');
    assert.equal(url.searchParams.get('countryCode'), 'GB');
    return Response.json({generationtime_ms: 0.01});
  });
  assert.deepEqual(await searchBirthplaces('London, United Kingdom'), []);
  assert.deepEqual(await searchBirthplaces('London, UK'), []);
});

test('city search falls back to the city name while preserving the requested region and GeoNames ID', async t => {
  t.mock.method(globalThis, 'fetch', async url => Response.json({results:
    url.searchParams.get('name') === 'Springfield' ? [
      {...location('Springfield','Illinois','United States','US',39.8,-89.6,'America/Chicago'),id:4250542},
      {...location('Springfield','Massachusetts','United States','US',42.1,-72.6,'America/New_York'),id:4951788},
    ] : [],
  }));
  const matches = await searchBirthplaces('Springfield, Massachusetts, United States');
  assert.equal(matches.length,1);
  assert.equal(matches[0].geonameId,4951788);
  assert.equal(matches[0].tz,'America/New_York');
});
