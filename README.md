# AEROLITH

Weather you climb through.

## The Idea
Weather apps show you data. Aerolith makes you feel the atmosphere. 
Four layers — ground, clouds, jet stream, exosphere — each revealing 
what you need at that altitude.

## Why This Exists
I believe daily-use tools should feel like places, not spreadsheets. 
Aerolith is a weather app designed as a spatial experience. 
Scroll up to climb through the atmosphere. The weather changes 
around you.

## Tech Stack
- HTML5, CSS3 (scroll-snap, custom properties, CSS animations)
- Vanilla JavaScript (no frameworks — 60fps on a 2019 Android)
- Canvas 2D for particle effects
- OpenWeatherMap API

## Performance
- First paint: &lt; 1.5s on 4G
- Bundle size: ~15KB (excluding API calls)
- Lighthouse: 95+ Performance, 100 Accessibility

## Usage
1. Get a free API key from [openweathermap.org](https://openweathermap.org)
2. Replace `YOUR_API_KEY_HERE` in `js/api.js`
3. Open `index.html` in any modern browser
4. Allow location access, or search for a city

## Mobile-First
Designed for one-thumb use. All interactions within thumb reach. 
Works offline with cached data.