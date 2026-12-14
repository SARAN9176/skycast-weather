
import { useEffect, useState } from "react";
import {
  Search, MapPin, Wind, Droplets, Sunrise, Sunset,
  Thermometer, Eye, CloudSun, LoaderCircle, LocateFixed
} from "lucide-react";
import "./App.css";

const weatherInfo = (code) => {
  if (code === 0) return ["Clear sky", "☀️"];
  if ([1, 2].includes(code)) return ["Partly cloudy", "🌤️"];
  if (code === 3) return ["Overcast", "☁️"];
  if ([45, 48].includes(code)) return ["Foggy", "🌫️"];
  if ([51, 53, 55, 56, 57].includes(code)) return ["Drizzle", "🌦️"];
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return ["Rainy", "🌧️"];
  if ([71, 73, 75, 77, 85, 86].includes(code)) return ["Snowy", "❄️"];
  if ([95, 96, 99].includes(code)) return ["Thunderstorm", "⛈️"];
  return ["Cloudy", "☁️"];
};

const dayName = (date) => new Date(date + "T00:00:00").toLocaleDateString("en-US", {
  weekday: "short"
});

const timeFormat = (date) => date
  ? new Date(date).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })
  : "--:--";

export default function App() {
  const [city, setCity] = useState("Chennai");
  const [input, setInput] = useState("");
  const [weather, setWeather] = useState(null);
  const [place, setPlace] = useState("Chennai, India");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadWeather(name) {
    if (!name.trim()) return;
    setLoading(true);
    setError("");

    try {
      const geoResponse = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=en&format=json`
      );
      if (!geoResponse.ok) throw new Error("Location search failed.");
      const geoData = await geoResponse.json();
      const location = geoData.results?.[0];

      if (!location) throw new Error("City not found. Try another city.");

      const params = new URLSearchParams({
        latitude: location.latitude,
        longitude: location.longitude,
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m",
        daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max",
        timezone: "auto",
        forecast_days: "7"
      });

      const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
      if (!response.ok) throw new Error("Weather data unavailable.");
      const data = await response.json();

      setWeather(data);
      setPlace(`${location.name}, ${location.country}`);
      setCity(location.name);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadWeather("Chennai");
  }, []);

  const current = weather?.current;
  const daily = weather?.daily;
  const condition = current ? weatherInfo(current.weather_code) : ["Loading", "🌤️"];

  function searchCity(e) {
    e.preventDefault();
    loadWeather(input);
    setInput("");
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError("Location is not supported by this browser.");
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(async (position) => {
      try {
        const { latitude, longitude } = position.coords;
        const params = new URLSearchParams({
          latitude, longitude,
          current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m",
          daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max",
          timezone: "auto",
          forecast_days: "7"
        });
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
        if (!response.ok) throw new Error("Could not load local weather.");
        const data = await response.json();
        setWeather(data);
        setPlace("Your current location");
        setError("");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }, () => {
      setError("Location permission denied. Search for a city instead.");
      setLoading(false);
    });
  }

  return (
    <div className="weather-app">
      <header className="weather-header">
       <a className="weather-brand" href="#">
        <img src={`${import.meta.env.BASE_URL}4bfd1e94-0029-4ab5-9356-77c44a3d6055 (1).png`}
        alt="SkyCast"className="logo"/></a>
        <div className="header-right">
          <span className="live-status"><i/> LIVE WEATHER</span>
          <button className="location-button" onClick={useMyLocation}>
            <LocateFixed size={16}/> My location
          </button>
        </div>
      </header>

      <main className="weather-main">
        <section className="welcome-row">
          <div>
            <span className="eyebrow">WEATHER DASHBOARD</span>
            <h1>Feel the weather.</h1>
            <p>Know what's happening outside, wherever you are.</p>
          </div>
          <form className="city-search" onSubmit={searchCity}>
            <Search size={18}/>
            <input value={input} onChange={e => setInput(e.target.value)} placeholder="Search a city..." />
            <button type="submit" disabled={loading}><Search size={17}/></button>
          </form>
        </section>

        {error && <div className="error-message">{error}</div>}

        {loading && !weather ? (
          <div className="loading-screen"><LoaderCircle className="spin" size={30}/> Loading weather...</div>
        ) : current && daily ? (
          <>
            <section className="hero-weather">
              <div className="hero-top">
                <div className="place-label"><MapPin size={16}/> {place}</div>
                <span className="today-label">TODAY'S WEATHER</span>
              </div>
              <div className="hero-center">
                <div>
                  <div className="hero-temp">{Math.round(current.temperature_2m)}<sup>°C</sup></div>
                  <h2>{condition[0]}</h2>
                  <p>Feels like {Math.round(current.apparent_temperature)}°C</p>
                </div>
                <div className="hero-emoji">{condition[1]}</div>
              </div>
              <div className="hero-bottom">
                <span>Local time: {current.time?.replace("T", " ")}</span>
                <span>High {Math.round(daily.temperature_2m_max[0])}° / Low {Math.round(daily.temperature_2m_min[0])}°</span>
              </div>
            </section>

            <section className="details-grid">
              <div className="detail-card"><div className="detail-icon humidity"><Droplets/></div><span>Humidity</span><strong>{current.relative_humidity_2m}%</strong><small>Relative humidity</small></div>
              <div className="detail-card"><div className="detail-icon wind"><Wind/></div><span>Wind speed</span><strong>{Math.round(current.wind_speed_10m)} <small>km/h</small></strong><small>At 10 metres</small></div>
              <div className="detail-card"><div className="detail-icon feels"><Thermometer/></div><span>Feels like</span><strong>{Math.round(current.apparent_temperature)}°C</strong><small>Apparent temperature</small></div>
              <div className="detail-card"><div className="detail-icon rain"><Droplets/></div><span>Precipitation</span><strong>{current.precipitation} mm</strong><small>Current precipitation</small></div>
            </section>

            <section className="forecast-section">
              <div className="section-heading"><div><span className="eyebrow">PLAN AHEAD</span><h2>7-day forecast</h2></div><span className="forecast-caption">Next 7 days</span></div>
              <div className="forecast-grid">
                {daily.time.map((date, index) => {
                  const info = weatherInfo(daily.weather_code[index]);
                  return (
                    <div className={`forecast-card ${index === 0 ? "forecast-today" : ""}`} key={date}>
                      <span className="forecast-day">{index === 0 ? "Today" : dayName(date)}</span>
                      <span className="forecast-icon">{info[1]}</span>
                      <span className="forecast-condition">{info[0]}</span>
                      <strong>{Math.round(daily.temperature_2m_max[index])}°</strong>
                      <span className="forecast-low">{Math.round(daily.temperature_2m_min[index])}°</span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="sun-grid">
              <div className="sun-card"><div className="sun-icon sunrise"><Sunrise/></div><div><span>Sunrise</span><strong>{timeFormat(daily.sunrise[0])}</strong></div></div>
              <div className="sun-card"><div className="sun-icon sunset"><Sunset/></div><div><span>Sunset</span><strong>{timeFormat(daily.sunset[0])}</strong></div></div>
              <div className="sun-card"><div className="sun-icon uv"><Eye/></div><div><span>UV Index</span><strong>{daily.uv_index_max[0]}</strong></div></div>
            </section>
          </>
        ) : (
          !loading && <div className="loading-screen">Search for a city to see its weather.</div>
        )}
      </main>

      <footer className="weather-footer">
        <span>© 2026 SkyCast. Weather at a glance.</span>
        <span>Weather data by Open-Meteo</span>
      </footer>
    </div>
  );
}
