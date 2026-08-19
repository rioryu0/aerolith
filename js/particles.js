const particles = {
  canvas: null,
  ctx: null,
  width: 0,
  height: 0,
  planes: {
    foreground: [],
    midground: [],
    background: []
  },
  layer: 'ground',
  animationId: null,
  scrollY: 0,
  config: {
    ground: {
      foreground: { count: 40, type: 'fog', speed: 0.8, size: [4, 12], blur: 4, opacity: [0.05, 0.15] },
      midground: { count: 80, type: 'rain', speed: 6, size: [1, 2], blur: 0, opacity: [0.2, 0.5] },
      background: { count: 30, type: 'dust', speed: 0.2, size: [1, 3], blur: 1, opacity: [0.1, 0.2] }
    },
    cloud: {
      foreground: { count: 15, type: 'cloud_wisp', speed: 0.4, size: [20, 60], blur: 3, opacity: [0.05, 0.1] },
      midground: { count: 25, type: 'cloud_wisp', speed: 0.2, size: [40, 100], blur: 2, opacity: [0.08, 0.15] },
      background: { count: 50, type: 'dust', speed: 0.1, size: [1, 2], blur: 0, opacity: [0.1, 0.2] }
    },
    jet: {
      foreground: { count: 20, type: 'stream', speed: 3, size: [2, 4], blur: 1, opacity: [0.1, 0.3] },
      midground: { count: 30, type: 'stream', speed: 1.5, size: [1, 3], blur: 0, opacity: [0.15, 0.4] },
      background: { count: 40, type: 'star_distant', speed: 0.05, size: [0.5, 1.5], blur: 0, opacity: [0.2, 0.5] }
    },
    exo: {
      foreground: { count: 10, type: 'nebula', speed: 0.1, size: [50, 150], blur: 8, opacity: [0.02, 0.06] },
      midground: { count: 60, type: 'star', speed: 0.02, size: [1, 3], blur: 0, opacity: [0.3, 0.8] },
      background: { count: 100, type: 'star_faint', speed: 0.005, size: [0.5, 1], blur: 0, opacity: [0.1, 0.3] }
    }
  },

  init() {
    this.canvas = document.getElementById('particle-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', throttle(() => this.resize(), 200));

    const container = document.getElementById('atmosphere');
    if (container) {
      container.addEventListener('scroll', throttle(() => {
        this.scrollY = container.scrollTop;
      }, 16));
    }

    this.loop();
  },

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.canvas.style.width = this.width + 'px';
    this.canvas.style.height = this.height + 'px';
  },

  setLayer(layerName) {
    this.layer = layerName;
    this.planes = { foreground: [], midground: [], background: [] };
    const layerConfig = this.config[layerName];
    if (!layerConfig) return;

    Object.entries(layerConfig).forEach(([plane, config]) => {
      for (let i = 0; i < config.count; i++) {
        this.planes[plane].push(this.createParticle(config));
      }
    });
  },

  createParticle(config) {
    return {
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      size: config.size[0] + Math.random() * (config.size[1] - config.size[0]),
      speedX: (Math.random() - 0.5) * config.speed * 0.3,
      speedY: config.type === 'rain' || config.type === 'stream'
        ? Math.random() * config.speed + config.speed * 0.5
        : (Math.random() - 0.5) * config.speed,
      opacity: config.opacity[0] + Math.random() * (config.opacity[1] - config.opacity[0]),
      baseOpacity: config.opacity[0] + Math.random() * (config.opacity[1] - config.opacity[0]),
      blur: config.blur,
      type: config.type,
      phase: Math.random() * Math.PI * 2
    };
  },

  loop() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    ['background', 'midground', 'foreground'].forEach(plane => {
      const parallaxFactor = plane === 'background' ? 0.1 : plane === 'midground' ? 0.3 : 0.6;
      const scrollOffset = this.scrollY * parallaxFactor;

      this.planes[plane].forEach(p => {
        p.x += p.speedX;
        p.y += p.speedY;

        let drawY = p.y - scrollOffset;

        if (drawY > this.height + 100) {
          p.y = -100;
          drawY = p.y - scrollOffset;
          p.x = Math.random() * this.width;
        }
        if (drawY < -100) {
          p.y = this.height + 100;
          drawY = p.y - scrollOffset;
        }
        if (p.x > this.width + 100) p.x = -100;
        if (p.x < -100) p.x = this.width + 100;

        if (p.type.includes('star')) {
          p.opacity = p.baseOpacity + Math.sin(Date.now() * 0.002 + p.phase) * 0.2;
          p.opacity = Math.max(0.1, Math.min(0.9, p.opacity));
        }

        this.drawParticle(p, drawY);
      });
    });

    this.animationId = requestAnimationFrame(() => this.loop());
  },

  drawParticle(p, drawY) {
    this.ctx.save();
    if (p.blur > 0) {
      this.ctx.filter = `blur(${p.blur}px)`;
    }
    this.ctx.globalAlpha = p.opacity;

    if (p.type === 'rain') {
      this.ctx.strokeStyle = 'rgba(34, 211, 238, 0.6)';
      this.ctx.lineWidth = 1;
      this.ctx.beginPath();
      this.ctx.moveTo(p.x, drawY);
      this.ctx.lineTo(p.x, drawY + 12);
      this.ctx.stroke();
    } else if (p.type === 'stream') {
      this.ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      this.ctx.lineWidth = p.size;
      this.ctx.beginPath();
      this.ctx.moveTo(p.x, drawY);
      this.ctx.lineTo(p.x - p.speedX * 3, drawY + p.speedY * 2);
      this.ctx.stroke();
    } else if (p.type.includes('star')) {
      this.ctx.fillStyle = p.type === 'star_faint' ? 'rgba(148, 163, 184, 0.8)' : 'rgba(226, 232, 240, 0.9)';
      this.ctx.beginPath();
      this.ctx.arc(p.x, drawY, p.size, 0, Math.PI * 2);
      this.ctx.fill();

      if (p.type === 'star' && p.size > 1.5) {
        this.ctx.shadowColor = 'rgba(226, 232, 240, 0.5)';
        this.ctx.shadowBlur = 8;
        this.ctx.fill();
        this.ctx.shadowBlur = 0;
      }
    } else if (p.type === 'nebula') {
      const gradient = this.ctx.createRadialGradient(p.x, drawY, 0, p.x, drawY, p.size);
      gradient.addColorStop(0, 'rgba(34, 211, 238, 0.08)');
      gradient.addColorStop(0.5, 'rgba(168, 85, 247, 0.04)');
      gradient.addColorStop(1, 'rgba(5, 5, 8, 0)');
      this.ctx.fillStyle = gradient;
      this.ctx.beginPath();
      this.ctx.arc(p.x, drawY, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    } else {
      this.ctx.fillStyle = p.type === 'fog' ? 'rgba(148, 163, 184, 0.3)' :
                          p.type === 'cloud_wisp' ? 'rgba(148, 163, 184, 0.15)' :
                          'rgba(100, 116, 139, 0.2)';
      this.ctx.beginPath();
      this.ctx.arc(p.x, drawY, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    }

    this.ctx.restore();
  },

  destroy() {
    if (this.animationId) cancelAnimationFrame(this.animationId);
  }
};