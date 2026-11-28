import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Polyfill CanvasRenderingContext2D.roundRect for Android 7/8/9 WebViews (< Chrome 99)
if (
  typeof CanvasRenderingContext2D !== 'undefined' &&
  typeof CanvasRenderingContext2D.prototype.roundRect !== 'function'
) {
  CanvasRenderingContext2D.prototype.roundRect = function (
    x: number,
    y: number,
    w: number,
    h: number,
    radii: number | DOMPointInit | (number | DOMPointInit)[] = 0
  ) {
    let r = typeof radii === 'number' ? radii : Array.isArray(radii) ? (typeof radii[0] === 'number' ? radii[0] : 0) : 0;
    const width = w < 0 ? -w : w;
    const height = h < 0 ? -h : h;
    const sx = w < 0 ? x + w : x;
    const sy = h < 0 ? y + h : y;
    r = Math.max(0, Math.min(r, width / 2, height / 2));
    this.moveTo(sx + r, sy);
    this.lineTo(sx + width - r, sy);
    this.quadraticCurveTo(sx + width, sy, sx + width, sy + r);
    this.lineTo(sx + width, sy + height - r);
    this.quadraticCurveTo(sx + width, sy + height, sx + width - r, sy + height);
    this.lineTo(sx + r, sy + height);
    this.quadraticCurveTo(sx, sy + height, sx, sy + height - r);
    this.lineTo(sx, sy + r);
    this.quadraticCurveTo(sx, sy, sx + r, sy);
    this.closePath();
  };
}

if (typeof window !== 'undefined' && window.location.protocol.startsWith('http') && 'serviceWorker' in navigator) {
  registerSW({immediate: true});
}

createRoot(document.getElementById('root')!).render(<App />);
