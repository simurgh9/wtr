class Model {
  constructor() {
    this.forceUpdateView = null;
    this.state = {
      units: 'tashfeen',
      location: null,
      current: {
        time: [],
        temperature_2m: null,
        apparent_temperature: null,
        relative_humidity_2m: null,
        precipitation: null,
        weather_code: null,
        cloud_cover: null,
        wind_speed_10m: null,
        wind_direction_10m: null,
      },
      hourly: {
        time: [],
        temperature_2m: [],
        weather_code: [],
        precipitation_probability: [],
      },
      daily: {
        time: [],
        weather_code: [],
        temperature_2m_max: [],
        temperature_2m_min: [],
        sunrise: [],
        sunset: [],
        precipitation_probability_max: [],
      },
      alerts: [],
    };
  }

  bring(url) {
    const options = { method: 'GET' };
    return fetch(url, options).then((r) => {
      if (!r.ok)
        throw new Error(`HTTP ${r.status} ${r.statusText} from ${url}`);
      return r.json();
    });
  }

  hasForecast() {
    return this.state.daily.time.length > 0;
  }

  getReactState() {
    return this.state;
  }

  setReactState(changes) {
    this.merge(this.state, changes);
    this.forceUpdateView();
  }

  merge(target, changes) {
    if (changes?.constructor !== Object || target?.constructor !== Object)
      return changes;
    for (const key of Object.keys(changes))
      if (key in target) target[key] = this.merge(target[key], changes[key]);
    return target;
  }
}

export default Model;
