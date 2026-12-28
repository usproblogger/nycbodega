/* NYC Bodega: site configuration.
 *
 * GOOGLE_PLACES_KEY powers the "Cheese Meter" (Google price level + rating).
 * Leave it empty ('') to hide the meter everywhere.
 * If you add a key, it is visible to anyone who views the page source, so in
 * Google Cloud Console restrict it to:
 *   - Application restriction: HTTP referrers -> https://www.nycbodega.com/*  and  https://nycbodega.com/*
 *   - API restriction: Places API (New) + Street View Static API only
 *   - A daily quota cap
 */
const GOOGLE_PLACES_KEY = 'AIzaSyCT4L4YGAZB5OnppZ1gE4M1r5c0lwYTVmU'; // referrer-locked, Places API (New) only, 30 Text Search/day cap
const GOOGLE_STREETVIEW_PHOTO = false; // turn on only after enabling Street View Static API on the key

const SITE_CONFIG = {
  // NY Open Data (Socrata) endpoints, no key needed
  STORES_URL: 'https://data.ny.gov/resource/9a8c-vfzj.json',
  INSPECTIONS_URL: 'https://data.ny.gov/resource/d6dy-3h7r.json',
  WEATHER_URL: 'https://api.open-meteo.com/v1/forecast?latitude=40.7128&longitude=-74.006&current=temperature_2m,weather_code,precipitation&temperature_unit=fahrenheit&timezone=America%2FNew_York',
  // Overpass mirrors, tried in order
  OVERPASS_URLS: [
    'https://overpass-api.de/api/interpreter',
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter'
  ],
  // Free Cheese Meter votes (Google Apps Script web app on the NYC Bodega Cheese Votes sheet)
  CHEESE_API_URL: 'https://script.google.com/macros/s/AKfycbz3P3-eLkoimVzadqTv_tSo4ufa0dM4Dje60sdcMyTgpgC1qaa5p0wZlz82kOWTV0Z8Ng/exec',
  // Owner claims: the PayPal email now lives in the sheet's Settings tab (paypal_email); this is only a fallback
  PAYPAL_EMAIL: 'usproblogger1@gmail.com',
  CLAIM_PRICE: 5,
  PLACES_URL: 'https://places.googleapis.com/v1/places:searchText',
  // County spellings differ between the two datasets
  STORE_COUNTIES: ['KINGS', 'NEW YORK', 'QUEENS', 'BRONX', 'RICHMOND'],
  INSPECTION_COUNTIES: ['Kings', 'New York', 'Queens', 'Bronx', 'Richmond'],
  BODEGA_MAX_SQFT: 3000,
  BODEGA_NAME_WORDS: ['DELI', 'GROCERY', 'GROCERIES', 'MINI MARKET', 'MINI MART', 'BODEGA', 'CANDY', 'CONVENIENCE', 'MARKET', 'FOOD CORP', 'SMOKE', 'NEWS'],
  TIMEZONE: 'America/New_York',
  NYC_CENTER: [40.7128, -74.006]
};
