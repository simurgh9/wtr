const ANIMATED = 'https://cdn.jsdelivr.net/npm/@meteocons/svg@0.1.0/line/';
const STATIC = 'https://cdn.jsdelivr.net/npm/@meteocons/svg-static@0.1.0/line/';
const STILL = [
  'clear-day',
  'clear-night',
  'partly-cloudy-day',
  'partly-cloudy-night',
];

const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

const CONDITIONS = {
  0: { icon: 'clear-day', text: 'Clear' },
  1: { icon: 'clear-day', text: 'Mostly clear' },
  2: { icon: 'partly-cloudy-day', text: 'Partly cloudy' },
  3: { icon: 'overcast', text: 'Overcast' },
  45: { icon: 'fog', text: 'Fog' },
  48: { icon: 'fog', text: 'Freezing fog' },
  51: { icon: 'drizzle', text: 'Light drizzle' },
  53: { icon: 'drizzle', text: 'Drizzle' },
  55: { icon: 'drizzle', text: 'Heavy drizzle' },
  56: { icon: 'sleet', text: 'Light freezing drizzle' },
  57: { icon: 'sleet', text: 'Freezing drizzle' },
  61: { icon: 'rain', text: 'Light rain' },
  63: { icon: 'rain', text: 'Rain' },
  65: { icon: 'extreme-rain', text: 'Heavy rain' },
  66: { icon: 'sleet', text: 'Light freezing rain' },
  67: { icon: 'sleet', text: 'Freezing rain' },
  71: { icon: 'snow', text: 'Light snow' },
  73: { icon: 'snow', text: 'Snow' },
  75: { icon: 'extreme-snow', text: 'Heavy snow' },
  77: { icon: 'snow', text: 'Snow grains' },
  80: { icon: 'rain', text: 'Light showers' },
  81: { icon: 'rain', text: 'Showers' },
  82: { icon: 'extreme-rain', text: 'Heavy showers' },
  85: { icon: 'snow', text: 'Light snow showers' },
  86: { icon: 'extreme-snow', text: 'Snow showers' },
  95: { icon: 'thunderstorms', text: 'Thunderstorm' },
  96: { icon: 'hail', text: 'Thunderstorm, hail' },
  99: { icon: 'hail', text: 'Thunderstorm, heavy hail' },
};

export function formatCondition(code) {
  let condition = CONDITIONS[code];
  if (condition === undefined) return '—';
  return condition.text;
}

export function formatIcon(code, night) {
  let condition = CONDITIONS[code];
  if (condition === undefined) return '';
  let icon = condition.icon;
  if (night) icon = icon.replace('-day', '-night');
  if (STILL.includes(icon)) return STATIC + icon + '.svg';
  return ANIMATED + icon + '.svg';
}

export function formatTemp(value, units) {
  let converted = value;
  if (units === 'imperial') converted = (value * 9) / 5 + 32;
  let rounded = Math.round(converted);
  if (rounded < 0) return '−' + Math.abs(rounded) + '°';
  return rounded + '°';
}

export function formatPercent(value) {
  return Math.round(value) + '%';
}

export function formatPrecip(millimeters, units) {
  if (units !== 'metric')
    return Math.round((millimeters / 25.4) * 100) / 100 + '\u00a0in';
  let rounded = Math.round(millimeters * 10) / 10;
  return rounded + '\u00a0mm';
}

export function formatWind(speed, degrees, units) {
  let index = Math.round(degrees / 45) % 8;
  let compass = COMPASS[index];
  let converted = speed;
  let label = 'km/h';
  if (units !== 'metric') {
    converted = speed * 0.621371;
    label = 'mph';
  }
  return Math.round(converted) + '\u00a0' + label + ' ' + compass;
}

export function formatPlace(location) {
  if (location.city) return location.city;
  let north = 'N';
  if (location.latitude < 0) north = 'S';
  let east = 'E';
  if (location.longitude < 0) east = 'W';
  let latitude = Math.abs(location.latitude).toFixed(2);
  let longitude = Math.abs(location.longitude).toFixed(2);
  return latitude + '°\u00a0' + north + ', ' + longitude + '°\u00a0' + east;
}

export function formatTime(date, timezone) {
  let options = { timeZone: timezone, hour: 'numeric', minute: '2-digit' };
  let formatter = new Intl.DateTimeFormat(undefined, options);
  return formatter.format(date);
}

export function formatHour(date, timezone) {
  let options = { timeZone: timezone, hour: 'numeric' };
  let formatter = new Intl.DateTimeFormat(undefined, options);
  return formatter.format(date);
}

export function formatDay(date, timezone) {
  let options = { timeZone: timezone, weekday: 'short' };
  let formatter = new Intl.DateTimeFormat(undefined, options);
  return formatter.format(date);
}

export function formatDate(date, timezone) {
  let options = { timeZone: timezone, month: 'short', day: 'numeric' };
  let formatter = new Intl.DateTimeFormat(undefined, options);
  return formatter.format(date);
}
