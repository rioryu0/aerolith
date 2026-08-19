const geolocation = {
  async getPosition() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({
          lat: pos.coords.latitude,
          lon: pos.coords.longitude
        }),
        (err) => reject(err),
        { timeout: 10000, enableHighAccuracy: false }
      );
    });
  },

  async searchCity(query) {
    const API_KEY = window.__API_KEY__ || 'YOUR_API_KEY_HERE';
    const url = `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=5&appid=${API_KEY}`;
    const res = await fetch(url);
    return res.json();
  }
};