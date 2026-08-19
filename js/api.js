const API_KEY = 'YOUR_API_KEY_HERE';

const MOCK_DATA = {
  location: "Las Vegas",
  current: {
    temp: 28,
    condition: "Rain",
    humidity: 82,
    wind: 14,
    feelsLike: 31,
    uvi: 6.2,
    sunrise: Math.floor(Date.now() / 1000) - 20000,
    sunset: Math.floor(Date.now() / 1000) + 20000
  },
  hourly: [
    { time: Math.floor(Date.now() / 1000), temp: 28, condition: "Rain", icon: "10d", pop: 0.8 },
    { time: Math.floor(Date.now() / 1000) + 3600, temp: 27, condition: "Clouds", icon: "04d", pop: 0.3 },
    { time: Math.floor(Date.now() / 1000) + 7200, temp: 26, condition: "Clouds", icon: "04n", pop: 0.1 },
    { time: Math.floor(Date.now() / 1000) + 10800, temp: 25, condition: "Clear", icon: "01n", pop: 0 },
    { time: Math.floor(Date.now() / 1000) + 14400, temp: 24, condition: "Clear", icon: "01n", pop: 0 },
    { time: Math.floor(Date.now() / 1000) + 18000, temp: 24, condition: "Clear", icon: "01n", pop: 0 },
    { time: Math.floor(Date.now() / 1000) + 21600, temp: 25, condition: "Clouds", icon: "02d", pop: 0.2 },
    { time: Math.floor(Date.now() / 1000) + 25200, temp: 27, condition: "Clouds", icon: "03d", pop: 0.4 }
  ],
  daily: [
    { date: Math.floor(Date.now() / 1000), tempMin: 23, tempMax: 29, condition: "Rain", icon: "10d" },
    { date: Math.floor(Date.now() / 1000) + 86400, tempMin: 22, tempMax: 30, condition: "Clouds", icon: "04d" },
    { date: Math.floor(Date.now() / 1000) + 172800, tempMin: 23, tempMax: 31, condition: "Clear", icon: "01d" },
    { date: Math.floor(Date.now() / 1000) + 259200, tempMin: 22, tempMax: 29, condition: "Rain", icon: "10d" },
    { date: Math.floor(Date.now() / 1000) + 345600, tempMin: 21, tempMax: 28, condition: "Clouds", icon: "04d" },
    { date: Math.floor(Date.now() / 1000) + 432000, tempMin: 22, tempMax: 30, condition: "Clear", icon: "01d" },
    { date: Math.floor(Date.now() / 1000) + 518400, tempMin: 23, tempMax: 31, condition: "Clear", icon: "01d" }
  ],
  celestial: {
    sunrise: Math.floor(Date.now() / 1000) - 20000,
    sunset: Math.floor(Date.now() / 1000) + 20000,
    moonPhase: 3
  },
  airQuality: null,
  advice: "Bring an umbrella",
  fetchedAt: Date.now()
};

const weatherAPI = {
  async fetchWeather(lat, lon) {
    const cached = this.getCache(lat, lon);
    if (cached) return cached;

    if (API_KEY === 'YOUR_API_KEY_HERE' || !navigator.onLine) {
      console.log('Using mock data (offline mode)');
      return MOCK_DATA;
    }

    try {
      const url = `https://api.openweathermap.org/data/3.0/onecall?lat=${lat}&lon=${lon}&exclude=minutely,alerts&units=metric&appid=${API_KEY}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('API error');
      const data = await res.json();
      const transformed = this.transformOneCall(data);
      this.setCache(lat, lon, transformed);
      return transformed;
    } catch (err) {
      console.warn('API failed, falling back to mock', err);
      return MOCK_DATA;
    }
  },

  transformOneCall(data) {
    const current = data.current;

    const hourly = (data.hourly || []).slice(0, 8).map(h => ({
      time: h.dt,
      temp: Math.round(h.temp),
      condition: h.weather[0].main,
      icon: h.weather[0].icon,
      pop: h.pop || 0
    }));

    const daily = (data.daily || []).slice(0, 7).map(d => ({
      date: d.dt,
      tempMin: Math.round(d.temp.min),
      tempMax: Math.round(d.temp.max),
      condition: d.weather[0].main,
      icon: d.weather[0].icon
    }));

    return {
      location: data.timezone.split('/').pop().replace(/_/g, ' '),
      current: {
        temp: Math.round(current.temp),
        condition: current.weather[0].main,
        humidity: current.humidity,
        wind: Math.round(current.wind_speed * 3.6),
        feelsLike: Math.round(current.feels_like),
        uvi: current.uvi || 0,
        sunrise: current.sunrise,
        sunset: current.sunset
      },
      hourly,
      daily,
      celestial: {
        sunrise: current.sunrise,
        sunset: current.sunset,
        moonPhase: (data.daily[0] && data.daily[0].moon_phase) || 0
      },
      airQuality: null,
      advice: this.generateAdvice(current, hourly[0]),
      fetchedAt: Date.now()
    };
  },

  generateAdvice(current, nextHour) {
    const temp = current.temp;
    const condition = (current.weather[0].main || '').toLowerCase();
    const wind = current.wind_speed || 0;

    if (condition.includes('rain') || condition.includes('drizzle')) return 'Bring an umbrella';
    if (condition.includes('snow')) return 'Wear warm layers';
    if (temp < 5) return 'It\'s freezing — bundle up';
    if (temp < 15) return 'Bring a jacket';
    if (temp > 30) return 'Stay hydrated — it\'s hot';
    if (wind > 10) return 'It\'s windy — hold onto your hat';
    if (condition.includes('clear')) return 'Perfect day — enjoy it';
    return 'Have a great day';
  },

  getCache(lat, lon) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const cache = JSON.parse(raw);
      if (cache.lat !== lat || cache.lon !== lon) return null;
      if (Date.now() - cache.timestamp > CACHE_DURATION) return null;
      return cache.data;
    } catch {
      return null;
    }
  },

  setCache(lat, lon, data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      lat, lon, data, timestamp: Date.now()
    }));
  }
};