import { Component, Fragment } from 'react';
import {
  formatCondition,
  formatIcon,
  formatDate,
  formatDay,
  formatHour,
  formatPercent,
  formatPlace,
  formatPrecip,
  formatTemp,
  formatTime,
  formatWind,
} from './format.js';

class Root extends Component {
  constructor(props) {
    super(props);
    this.control = props.control;
  }

  componentDidMount() {
    this.control.setView(this);
    this.control.update();
  }

  render() {
    let state = this.control.model.getReactState();
    let place = '\u00a0';
    let body = <p className="muted">Loading…</p>;
    if (this.control.model.hasForecast()) {
      place = formatPlace(state.location);
      body = this.renderForecast(state, state.location.timezone);
    }
    return (
      <main className="page">
        <header className="bar">
          <h1 className="place">{place}</h1>
          <button
            type="button"
            className="units"
            aria-label="Change units"
            title="Tashfeen: °C with mph and inches"
            onClick={this.control.toggleUnits.bind(this.control)}
          >
            <span className={state.units === 'metric' ? '' : 'muted'}>°C</span>
            {' / '}
            <span className={state.units === 'tashfeen' ? '' : 'muted'}>T</span>
            {' / '}
            <span className={state.units === 'imperial' ? '' : 'muted'}>
              °F
            </span>
          </button>
        </header>
        {body}
      </main>
    );
  }

  renderForecast(state, timezone) {
    return (
      <Fragment>
        {this.renderCurrent(state, timezone)}
        {this.renderHourly(state, timezone)}
        {this.renderDaily(state, timezone)}
        <footer className="foot">
          <p>
            Updated {formatTime(state.current.time, timezone)}. Weather data by{' '}
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
              Open-Meteo
            </a>
            .
          </p>
          <p>
            Creator: {' '}
            <a href="https://tashfeen.org/" target="_blank" rel="noreferrer">
              https://tashfeen.org/
            </a>
            .
          </p>
          <p style={{ maxWidth: '70ch' }}>
            "There's an east wind coming all the same, such a wind as never blew on
England yet. It will be cold and bitter, Watson, and a good many of us
may wither before its blast."
          </p>
        </footer>
      </Fragment>
    );
  }

  renderCurrent(state, timezone) {
    let current = state.current;
    let daily = state.daily;
    let night =
      current.time.getTime() < daily.sunrise[0].getTime() ||
      current.time.getTime() > daily.sunset[0].getTime();
    let alerts = [];
    for (let i = 0; i < state.alerts.length; i++) {
      let alert = state.alerts[i];
      let until = '';
      if (!isNaN(alert.expires)) {
        until = ' until ' + formatDay(alert.expires, timezone);
        until += ' ' + formatTime(alert.expires, timezone);
      }
      alerts.push(
        <dd key={i} className={'alert-' + alert.severity.toLowerCase()}>
          {alert.event}
          <span className="muted">{until}</span>
        </dd>
      );
    }
    return (
      <section className="current" aria-label="Current conditions">
        <div className="hero">
          <p className="temperature">
            {formatTemp(current.temperature_2m, state.units)}
          </p>
          <img
            className="glyph"
            src={formatIcon(current.weather_code, night)}
            alt=""
          />
        </div>
        <p className="condition">{formatCondition(current.weather_code)}</p>
        <p className="muted">
          Feels like {formatTemp(current.apparent_temperature, state.units)}
          {' · '}High {formatTemp(daily.temperature_2m_max[0], state.units)}
          {' · '}Low {formatTemp(daily.temperature_2m_min[0], state.units)}
        </p>
        <dl className="facts">
          <div>
            <dt>Humidity</dt>
            <dd>{formatPercent(current.relative_humidity_2m)}</dd>
          </div>
          <div>
            <dt>Wind</dt>
            <dd>
              {formatWind(
                current.wind_speed_10m,
                current.wind_direction_10m,
                state.units
              )}
            </dd>
          </div>
          <div>
            <dt>Cloud cover</dt>
            <dd>{formatPercent(current.cloud_cover)}</dd>
          </div>
          <div>
            <dt>Precipitation</dt>
            <dd>{formatPrecip(current.precipitation, state.units)}</dd>
          </div>
          <div>
            <dt>Sunrise</dt>
            <dd>{formatTime(daily.sunrise[0], timezone)}</dd>
          </div>
          <div>
            <dt>Sunset</dt>
            <dd>{formatTime(daily.sunset[0], timezone)}</dd>
          </div>
          {alerts.length > 0 && (
            <div className="wide">
              <dt>Alerts</dt>
              {alerts}
            </div>
          )}
        </dl>
      </section>
    );
  }

  renderHourly(state, timezone) {
    let hourly = state.hourly;
    let hour = 60 * 60 * 1000;
    let start = 0;
    for (let i = 0; i < hourly.time.length; i++) {
      if (hourly.time[i].getTime() > state.current.time.getTime() - hour) {
        start = i;
        break;
      }
    }
    let cells = [];
    for (let i = start; i < start + 24 && i < hourly.time.length; i++) {
      let chance = hourly.precipitation_probability[i];
      let label = 'Now';
      if (i > start) label = formatHour(hourly.time[i], timezone);
      let rain = '\u00a0';
      if (chance > 0) rain = formatPercent(chance);
      cells.push(
        <li
          key={i}
          className="hour"
          title={formatCondition(hourly.weather_code[i])}
        >
          <span className="muted">{label}</span>
          <span className="value">
            {formatTemp(hourly.temperature_2m[i], state.units)}
          </span>
          <span className="rain">{rain}</span>
        </li>
      );
    }
    return (
      <section className="section">
        <h2 className="label">Next 24 hours</h2>
        <ol className="hours">{cells}</ol>
      </section>
    );
  }

  renderDaily(state, timezone) {
    let daily = state.daily;
    let lowest = Infinity;
    let highest = -Infinity;
    for (let i = 0; i < daily.time.length; i++) {
      if (daily.temperature_2m_min[i] < lowest)
        lowest = daily.temperature_2m_min[i];
      if (daily.temperature_2m_max[i] > highest)
        highest = daily.temperature_2m_max[i];
    }
    let span = highest - lowest;
    if (span === 0) span = 1;

    let rows = [];
    for (let i = 0; i < daily.time.length; i++) {
      let min = daily.temperature_2m_min[i];
      let max = daily.temperature_2m_max[i];
      let chance = daily.precipitation_probability_max[i];
      let left = ((min - lowest) / span) * 100;
      let width = ((max - min) / span) * 100;
      let barStyle = { left: left + '%', width: width + '%' };
      let day = 'Today';
      if (i > 0) day = formatDay(daily.time[i], timezone);
      let rain = '';
      if (chance > 0) rain = formatPercent(chance);
      rows.push(
        <li key={i} className="day">
          <div className="what">
            <p className="name">
              {day}{' '}
              <span className="muted">
                {formatDate(daily.time[i], timezone)}
              </span>
            </p>
            <p className="muted small clip">
              {formatCondition(daily.weather_code[i])}
            </p>
          </div>
          <img
            className="glyph"
            src={formatIcon(daily.weather_code[i], false)}
            alt=""
          />
          <span className="rain num">{rain}</span>
          <span className="muted num">{formatTemp(min, state.units)}</span>
          <span className="track" aria-hidden="true">
            <span className="fill" style={barStyle} />
          </span>
          <span className="num">{formatTemp(max, state.units)}</span>
        </li>
      );
    }
    return (
      <section className="section">
        <h2 className="label">16-day forecast</h2>
        <ol className="days">{rows}</ol>
      </section>
    );
  }
}

export default Root;
