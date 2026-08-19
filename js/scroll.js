const scrollHandler = {
  layers: [],
  currentLayer: 'ground',

  init() {
    const container = document.getElementById('atmosphere');
    this.layers = Array.from(document.querySelectorAll('.layer'));

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const layer = entry.target.dataset.layer;
            this.activateLayer(layer);
          }
        });
      },
      {
        root: container,
        threshold: 0.6
      }
    );

    this.layers.forEach(layer => observer.observe(layer));
  },

  activateLayer(layerName) {
    if (this.currentLayer === layerName) return;
    this.currentLayer = layerName;

    this.layers.forEach(layer => {
      layer.classList.toggle('is-active', layer.dataset.layer === layerName);
    });

    const weatherCondition = (window.appState && window.appState.weather && window.appState.weather.current)
      ? window.appState.weather.current.condition
      : '';
    particles.setLayer(layerName, weatherCondition);

    const titles = {
      ground: 'AEROLITH — Now',
      cloud: 'AEROLITH — Today',
      jet: 'AEROLITH — Week',
      exo: 'AEROLITH — Sky'
    };
    document.title = titles[layerName] || 'AEROLITH';
  }
};