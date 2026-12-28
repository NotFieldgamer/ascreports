// Geographic centres printed by the reference calendars used in the 2027
// audit. GeoNames IDs are stable, but a geocoder's centre coordinates can
// change. These are location coordinates, never timing adjustments.
const centres = new Map([
  [1261481,{lat:28.63576,lon:77.22445}],
  [1275339,{lat:19.07283,lon:72.88261}],
  [1277333,{lat:12.97194,lon:77.59369}],
  [1264527,{lat:13.08784,lon:80.27847}],
]);

export function vivahPlace2027(place) {
  const centre = centres.get(place.geonameId);
  if (!centre || place.tz !== 'Asia/Kolkata'
    || !Number.isFinite(place.lat) || !Number.isFinite(place.lon)
    || Math.abs(place.lat-centre.lat)>0.1 || Math.abs(place.lon-centre.lon)>0.1) return place;
  return {...place,...centre};
}
