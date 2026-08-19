window.appState = {
  weather: null,
  location: null,
  isLoading: true
};

const app = {
  async init() {
    const loading = document.getElementById('loading');

    try {
      let location;
      try {
        location = await geolocation.getPosition();
      } catch {
        location = { lat: 51.5074, lon: -0.1278 };
      }

      window.appState.location = location;
      const weather = await weatherAPI.fetchWeather(location.lat, location.lon);
      window.appState.weather = weather;

      this.render(weather);
      scrollHandler.init();
      particles.init();
      particles.setLayer('ground', weather.current.condition);

      document.getElementById('layer-ground').classList.add('is-active');

      this.setupInteractions();

      loading.classList.add('is-hidden');
      window.appState.isLoading = false;

    } catch (err) {
      console.error('Init failed:', err);
      loading.innerHTML = '<p>Failed to load weather. Tap to retry.</p>';
      loading.style.cursor = 'pointer';
      loading.onclick = () => location.reload();
    }
  },

  render(data) {
    document.getElementById('current-temp').textContent = data.current.temp + '°';
    document.getElementById('current-temp').setAttribute('data-temp', data.current.temp + '°');
    document.getElementById('current-condition').textContent = data.current.condition;
    document.getElementById('current-advice').textContent = data.advice;
    document.getElementById('current-humidity').textContent = data.current.humidity + '% humidity';
    document.getElementById('current-wind').textContent = data.current.wind + ' km/h wind';
    document.getElementById('location-name').textContent = data.location;

    const uvLevel = this.getUVLevel(data.current.uvi);
    document.getElementById('current-temp').setAttribute('data-uv', uvLevel);

    this.renderSunArc(data.current.sunrise, data.current.sunset);
    this.renderHourly(data.hourly);
    this.renderWeekly(data.daily);
    this.renderExo(data.celestial);
  },

  getUVLevel(uvi) {
    if (uvi <= 2) return 'low';
    if (uvi <= 5) return 'moderate';
    if (uvi <= 7) return 'high';
    return 'extreme';
  },

  renderSunArc(sunrise, sunset) {
    const now = Date.now() / 1000;
    const dayLength = sunset - sunrise;
    const elapsed = now - sunrise;
    const progress = Math.max(0, Math.min(1, elapsed / dayLength));

    const angle = progress * Math.PI;
    const dotX = 100 - Math.cos(angle) * 90 + 10;
    const dotY = 40 - Math.sin(angle) * 36;

    const dot = document.querySelector('.sun-glow');
    if (dot) {
      dot.setAttribute('cx', dotX);
      dot.setAttribute('cy', dotY);
    }

    const label = document.getElementById('sun-label');
    if (!label) return;

    if (now < sunrise) {
      label.textContent = 'Sunrise in ' + this.formatDuration(sunrise - now);
    } else if (now > sunset) {
      label.textContent = 'Sunset was ' + this.formatDuration(now - sunset) + ' ago';
    } else {
      label.textContent = 'Sunset in ' + this.formatDuration(sunset - now);
    }
  },

  formatDuration(seconds) {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hrs > 0) return hrs + 'h ' + mins + 'm';
    return mins + 'm';
  },

  renderHourly(hourlyData) {
    const ribbon = document.getElementById('hourly-ribbon');
    ribbon.innerHTML = '';

    const temps = [];
    const cardWidth = 72;
    const gap = 12;

    hourlyData.forEach((h, i) => {
      temps.push(h.temp);
      const popPercent = Math.round((h.pop || 0) * 100);

      const card = document.createElement('div');
      card.className = 'hour-card' + (i === 0 ? ' is-now' : '');
      card.innerHTML = `
        <div class="hour-time">${i === 0 ? 'Now' : formatTime(h.time)}</div>
        <div class="hour-temp">${h.temp}°</div>
        <div class="hour-condition">${this.getWeatherEmoji(h.condition)}</div>
        <div class="droplet">
          <svg viewBox="0 0 16 20" fill="none">
            <path d="M8 2C8 2 2 10 2 13.5C2 16.5 4.5 19 8 19C11.5 19 14 16.5 14 13.5C14 10 8 2 8 2Z" 
                  stroke="rgba(34,211,238,0.3)" stroke-width="1.5" fill="none"/>
          </svg>
          <div class="droplet-fill" style="height: ${popPercent}%; ${popPercent === 0 ? 'opacity:0' : ''}"></div>
        </div>
      `;
      ribbon.appendChild(card);
    });

    this.drawTempCurve(temps, cardWidth, gap, ribbon);
  },

  drawTempCurve(temps, cardWidth, gap, ribbon) {
    if (temps.length < 2) return;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'ribbon-curve');
    svg.style.position = 'absolute';
    svg.style.top = '0';
    svg.style.left = '0';
    svg.style.height = '50px';
    svg.style.pointerEvents = 'none';
    svg.style.zIndex = '0';

    const min = Math.min(...temps) - 2;
    const max = Math.max(...temps) + 2;
    const range = max - min || 1;
    const height = 50;
    const step = cardWidth + gap;
    const totalWidth = temps.length * step;

    svg.setAttribute('width', totalWidth);
    svg.setAttribute('viewBox', `0 0 ${totalWidth} ${height}`);

    const points = temps.map((t, i) => ({
      x: i * step + (cardWidth / 2),
      y: height - ((t - min) / range) * (height - 10) - 5
    }));

    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[Math.min(points.length - 1, i + 2)];

      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;

      d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
    }

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
    ribbon.appendChild(svg);
  },

  renderWeekly(dailyData) {
    const weekly = document.getElementById('weekly-flow');
    weekly.innerHTML = '';

    const maxTemp = Math.max(...dailyData.map(d => d.tempMax));
    const minTemp = Math.min(...dailyData.map(d => d.tempMin));
    const range = maxTemp - minTemp || 1;

    dailyData.forEach((d, i) => {
      const barLeft = ((d.tempMin - minTemp) / range) * 100;
      const barWidth = ((d.tempMax - d.tempMin) / range) * 100;

      const card = document.createElement('div');
      card.className = 'day-card';
      card.innerHTML = `
        <span class="day-name">${i === 0 ? 'Today' : getDayName(d.date)}</span>
        <span class="day-condition">${this.getWeatherEmoji(d.condition)}</span>
        <div class="day-range">
          <span>${d.tempMin}°</span>
          <div class="day-bar">
            <div class="day-bar-fill" style="left:${barLeft}%;width:${barWidth}%"></div>
          </div>
          <span>${d.tempMax}°</span>
        </div>
      `;
      weekly.appendChild(card);
    });
  },

  renderExo(celestial) {
    document.getElementById('sunrise-time').textContent = formatTime(celestial.sunrise);
    document.getElementById('sunset-time').textContent = formatTime(celestial.sunset);
    this.renderMoon(celestial.moonPhase);
  },

  renderMoon(phase) {
    const moonEl = document.getElementById('moon-phase');
    const phases = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous',
                    'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'];
    const phaseIndex = Math.round((phase || 0) * 8) % 8;

    const shadowX = 40 * Math.cos(phase * Math.PI * 2);
    const svg = `
      <svg width="80" height="80" viewBox="0 0 80 80">
        <defs>
          <mask id="moonMask">
            <rect x="0" y="0" width="80" height="80" fill="white"/>
            <ellipse cx="${40 + shadowX}" cy="40" rx="38" ry="38" fill="black"/>
          </mask>
        </defs>
        <circle cx="40" cy="40" r="38" fill="#e2e8f0" opacity="0.9"/>
        <circle cx="40" cy="40" r="38" fill="#1a1a24" mask="url(#moonMask)" opacity="0.85"/>
      </svg>
      <div style="margin-top:0.5rem;color:var(--text-secondary);font-size:0.875rem;">${phases[phaseIndex]}</div>
    `;
    moonEl.innerHTML = svg;
  },

  getWeatherEmoji(condition) {
    const map = {
      'Clear': '☀️',
      'Clouds': '☁️',
      'Rain': '🌧️',
      'Drizzle': '🌦️',
      'Thunderstorm': '⛈️',
      'Snow': '❄️',
      'Mist': '🌫️',
      'Fog': '🌫️',
      'Haze': '🌫️'
    };
    return map[condition] || '🌡️';
  },

  setupInteractions() {
    const sunTrack = document.getElementById('sun-track');
    if (sunTrack) {
      sunTrack.addEventListener('click', () => {
        sunTrack.classList.toggle('is-expanded');
      });
    }

    const trigger = document.getElementById('location-trigger');
    const panel = document.getElementById('location-panel');
    if (trigger && panel) {
      trigger.addEventListener('click', () => {
        panel.classList.toggle('is-open');
      });
    }

    const search = document.getElementById('city-search');
    const results = document.getElementById('location-results');
    if (search && results) {
      search.addEventListener('input', debounce(async (e) => {
        const query = e.target.value.trim();
        if (query.length < 2) {
          results.innerHTML = '';
          return;
        }
        const cities = await geolocation.searchCity(query);
        results.innerHTML = cities.map(c => `
          <li data-lat="${c.lat}" data-lon="${c.lon}">${c.name}, ${c.country}</li>
        `).join('');

        results.querySelectorAll('li').forEach(li => {
          li.addEventListener('click', async () => {
            const lat = parseFloat(li.dataset.lat);
            const lon = parseFloat(li.dataset.lon);
            const weather = await weatherAPI.fetchWeather(lat, lon);
            window.appState.weather = weather;
            window.appState.location = { lat, lon };
            this.render(weather);
            panel.classList.remove('is-open');
            search.value = '';
            results.innerHTML = '';
          });
        });
      }, 400));
    }
  }
};

document.addEventListener('DOMContentLoaded', () => app.init());