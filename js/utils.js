const Utils = {
  distance(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  },
  angle(x1, y1, x2, y2) {
    return Math.atan2(y2 - y1, x2 - x1);
  },
  clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  },
  lerp(a, b, t) {
    return a + (b - a) * t;
  },
  randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  },
  randomFloat(min, max) {
    return Math.random() * (max - min) + min;
  },
  randomFromArray(arr) {
    if (!arr || arr.length === 0) return null;
    return arr[Math.floor(Math.random() * arr.length)];
  },
  hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null;
  },
  formatNumber(num) {
    return new Intl.NumberFormat().format(num);
  },
  async generateDeviceId() {
    let cached = localStorage.getItem('bubble_device_id');
    if (cached) return cached;
    
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.textBaseline = 'top';
      ctx.font = '14px Arial';
      ctx.fillText('bubble-shooter-fingerprint', 2, 2);
    }
    const canvasData = canvas.toDataURL();
    
    const raw = [
      screen.width, screen.height, screen.colorDepth,
      navigator.userAgent, navigator.language,
      navigator.hardwareConcurrency || 'unknown',
      new Date().getTimezoneOffset(),
      canvasData
    ].join('|');
    
    const encoder = new TextEncoder();
    const data = encoder.encode(raw);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    
    localStorage.setItem('bubble_device_id', hashHex);
    return hashHex;
  },
  debounce(fn, delay) {
    let timeoutId;
    return function (...args) {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => fn.apply(this, args), delay);
    };
  },
  isMobile() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || ('ontouchstart' in window);
  }
};

const BUBBLE_COLORS = [
  { name: 'red',    fill: '#ff4757', light: '#ff6b81', stroke: '#c0392b' },
  { name: 'blue',   fill: '#3742fa', light: '#5352ed', stroke: '#2c3e99' },
  { name: 'green',  fill: '#2ed573', light: '#7bed9f', stroke: '#1e8449' },
  { name: 'yellow', fill: '#ffa502', light: '#eccc68', stroke: '#cc8400' },
  { name: 'purple', fill: '#a55eea', light: '#8854d0', stroke: '#7d3cbb' },
  { name: 'orange', fill: '#ff6348', light: '#ff7979', stroke: '#cc4f3a' },
  { name: 'cyan',   fill: '#18dcff', light: '#7efff5', stroke: '#12b0cc' },
  { name: 'pink',   fill: '#fd79a8', light: '#fab1a0', stroke: '#ca6185' }
];

const BLOCKER_COLOR = { name: 'gray', fill: '#636e72', light: '#b2bec3', stroke: '#4a5459' };
const BOMB_COLOR = { name: 'bomb', fill: '#111111', light: '#333333', stroke: '#000000' };
