import { fetchWeatherApi } from 'openmeteo';

const USE_IPAPI = true;
const LOCATION = 'https://ipapi.co/json/';
const WEATHER = 'https://api.open-meteo.com/v1/forecast';
const NWS_COUNTRIES = ['US', 'PR', 'VI', 'GU', 'AS', 'MP'];
const ALERTS = 'https://api.weather.gov/alerts/active';
const NEXT_UNITS = {
  metric: 'tashfeen',
  tashfeen: 'imperial',
  imperial: 'metric',
};
const DEFAULT_LOCATION = {
  city: 'Santa Ana',
  country_code: 'US',
  latitude: 33.7455,
  longitude: -117.8677,
  elevation: 33,
  timezone: 'America/Los_Angeles',
  timezoneAbbreviation: 'PST',
};


class Control {
  constructor(model) {
    this.model = model;
  }

  setView(view) {
    this.view = view;
    this.model.forceUpdateView = this.view.forceUpdate.bind(this.view);
    return this;
  }

  toggleUnits() {
    let units = NEXT_UNITS[this.model.getReactState().units];
    this.model.setReactState({ units: units });
  }

  update() {
    let message = 'Access to https://ipapi.co is disabled in the code.';
    let lookup = null;
    if (USE_IPAPI)
      lookup = this.model.bring(LOCATION);
    else
      lookup = Promise.reject(new Error(message))
    let checked = lookup.then(this.checkLocation.bind(this));
    let device = checked.catch(this.useDeviceLocation.bind(this));
    let located = device.catch(this.useDefaultLocation.bind(this));
    located.then(this.updateWeather.bind(this));
    located.then(this.updateAlerts.bind(this));
  }

  checkLocation(location) {
    let message = 'No coordinate(s) in response';
    if (typeof location.latitude !== 'number') throw new Error(message);
    if (typeof location.longitude !== 'number') throw new Error(message);
    return location;
  }

  useDefaultLocation(error) {
    let reason = error.message;
    if (error.code !== undefined) reason += ` (code ${error.code})`;
    let prefix = 'Device lookup failed, using default location:';
    console.warn(prefix, reason, error);
    return DEFAULT_LOCATION;
  }

  useDeviceLocation(error) {
    console.warn(`${error} Trying device location...`);
    let formatter = new Intl.DateTimeFormat();
    let timezone = formatter.resolvedOptions().timeZone;
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            timezone: timezone,
          });
        },
        reject,
        {
          enableHighAccuracy: true,
          timeout: 60 * 1000, // 60 seconds
          maximumAge: 1000,
        }
      );
    });
  }

  updateWeather(location) {
    // return new Promise((resolve) => LOADING) // pour déboguer
    this.model.setReactState({
      location: {
        city: location.city,
        latitude: location.latitude,
        longitude: location.longitude,
        elevation: DEFAULT_LOCATION.elevation,
        timezone: location.timezone,
        timezoneAbbreviation: DEFAULT_LOCATION.timezoneAbbreviation,
      },
    });
    const params = {
      latitude: location.latitude,
      longitude: location.longitude,
      current: [
        'temperature_2m',
        'apparent_temperature',
        'relative_humidity_2m',
        'precipitation',
        'weather_code',
        'cloud_cover',
        'wind_speed_10m',
        'wind_direction_10m',
      ],
      hourly: ['temperature_2m', 'weather_code', 'precipitation_probability'],
      daily: [
        'weather_code',
        'temperature_2m_max',
        'temperature_2m_min',
        'sunrise',
        'sunset',
        'precipitation_probability_max',
      ],
      timezone: 'auto',
      forecast_days: 15,
    };
    return fetchWeatherApi(WEATHER, params).then(
      this.parseWeatherApiResponse.bind(this)
    );
  }

  parseWeatherApiResponse(response) {
    response = response[0];
    let current = response.current();
    let hourly = response.hourly();
    let daily = response.daily();
    let currentSeconds = Number(current.time());
    let currentTime = this.toDate(currentSeconds);

    // the index passed to variables(i) below is the position of that
    // name in the matching params array in updateWeather (current,
    // hourly, daily).  If a name is added, removed or reordered there,
    // update the indices here.  A mismatch throws no error; the values
    // just land in the wrong fields.
    return this.model.setReactState({
      location: {
        latitude: response.latitude(),
        longitude: response.longitude(),
        elevation: response.elevation(),
        timezone: response.timezone(),
        timezoneAbbreviation: response.timezoneAbbreviation(),
      },
      current: {
        time: currentTime,
        temperature_2m: current.variables(0).value(),
        apparent_temperature: current.variables(1).value(),
        relative_humidity_2m: current.variables(2).value(),
        precipitation: current.variables(3).value(),
        weather_code: current.variables(4).value(),
        cloud_cover: current.variables(5).value(),
        wind_speed_10m: current.variables(6).value(),
        wind_direction_10m: current.variables(7).value(),
      },
      hourly: {
        time: this.readTimes(hourly),
        temperature_2m: this.readValues(hourly, 0),
        weather_code: this.readValues(hourly, 1),
        precipitation_probability: this.readValues(hourly, 2),
      },
      daily: {
        time: this.readTimes(daily),
        weather_code: this.readValues(daily, 0),
        temperature_2m_max: this.readValues(daily, 1),
        temperature_2m_min: this.readValues(daily, 2),
        sunrise: this.readDates(daily, 3),
        sunset: this.readDates(daily, 4),
        precipitation_probability_max: this.readValues(daily, 5),
      },
    });
  }

  toDate(seconds) {
    let milliseconds = seconds * 1000;
    return new Date(milliseconds);
  }

  readTimes(block) {
    let start = Number(block.time());
    let end = Number(block.timeEnd());
    let interval = block.interval();
    let times = [];
    for (let seconds = start; seconds < end; seconds += interval) {
      times.push(this.toDate(seconds));
    }
    return times;
  }

  readValues(block, index) {
    let variable = block.variables(index);
    let array = variable.valuesArray();
    let values = [];
    for (let i = 0; i < array.length; i++) {
      values.push(array[i]);
    }
    return values;
  }

  readDates(block, index) {
    let variable = block.variables(index);
    let length = variable.valuesInt64Length();
    let dates = [];
    for (let i = 0; i < length; i++) {
      let seconds = Number(variable.valuesInt64(i));
      dates.push(this.toDate(seconds));
    }
    return dates;
  }

  updateAlerts(location) {
    let country = location.country_code;
    if (country !== undefined && !NWS_COUNTRIES.includes(country)) return;
    let latitude = location.latitude.toFixed(4);
    let longitude = location.longitude.toFixed(4);
    let url = ALERTS + '?point=' + latitude + ',' + longitude;
    let request = this.model.bring(url);
    let parsed = request.then(this.parseAlerts.bind(this));
    parsed.catch((error) => console.warn('Alerts lookup failed:', error));
  }

  parseAlerts(response) {
    let alerts = [];
    for (let i = 0; i < response.features.length; i++) {
      let properties = response.features[i].properties;
      alerts.push({
        event: properties.event,
        severity: properties.severity,
        expires: new Date(properties.expires),
      });
    }
    return this.model.setReactState({ alerts: alerts });
  }
}

export default Control;
