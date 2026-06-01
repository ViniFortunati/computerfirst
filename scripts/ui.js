/**
 * @file ui.js
 * @description DOM utility helpers, Toast system, Modal system,
 *              Confetti engine, and ripple effect.
 * @module ComputerFirst/UI
 * @version 1.0.0
 */

import { events, EVENTS } from './events.js';
import { state } from './state.js';

// ─── Voice / Text-to-Speech ──────────────────────────────────────────────────

/** Cached pt-BR voice (resolved once after voices load). */
let _ptVoice = null;

if (window.speechSynthesis) {
  const resolveVoice = () => {
    const voices = speechSynthesis.getVoices();
    _ptVoice = voices.find(v => v.lang === 'pt-BR')
            || voices.find(v => v.lang.startsWith('pt'))
            || null;
  };
  speechSynthesis.addEventListener('voiceschanged', resolveVoice);
  resolveVoice(); // try immediately (Chromium exposes voices synchronously)
}

/**
 * Speaks the given text using the device TTS engine (pt-BR).
 * No-op if voice is disabled in settings or the API is unavailable.
 * @param {string} text
 */
export function speak(text) {
  if (!text || !window.speechSynthesis) return;
  if (!state.get('settings.voiceEnabled')) return;

  speechSynthesis.cancel(); // stop any ongoing utterance

  // Strip emojis (including variation selectors) and clean up extra whitespace
  const clean = text.replace(/\p{Emoji_Presentation}|\p{Extended_Pictographic}|[\uFE0E\uFE0F]/gu, '').replace(/\s+/g, ' ').trim();
  if (!clean) return;

  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang  = 'pt-BR';
  utter.rate  = 0.92;  // natural pace, easy for children
  utter.pitch = 1.0;   // neutral — neural voices already sound natural
  if (_ptVoice) utter.voice = _ptVoice;

  speechSynthesis.speak(utter);
}

// ─── DOM Helpers ────────────────────────────────────────────────────────────

/**
 * Shorthand for querySelector.
 * @param {string} selector
 * @param {Element} [ctx=document]
 * @returns {Element|null}
 */
export function $(selector, ctx = document) {
  return ctx.querySelector(selector);
}

/**
 * Shorthand for querySelectorAll (returns Array).
 * @param {string} selector
 * @param {Element} [ctx=document]
 * @returns {Element[]}
 */
export function $$(selector, ctx = document) {
  return Array.from(ctx.querySelectorAll(selector));
}

/**
 * Creates an HTML element with optional attributes and children.
 * @param {string} tag
 * @param {object} [attrs={}]
 * @param {(string|Element)[]} [children=[]]
 * @returns {Element}
 */
export function createElement(tag, attrs = {}, children = []) {
  const el = document.createElement(tag);
  for (const [key, val] of Object.entries(attrs)) {
    if (key === 'class') {
      el.className = val;
    } else if (key === 'data') {
      Object.entries(val).forEach(([dk, dv]) => el.dataset[dk] = dv);
    } else if (key.startsWith('on') && typeof val === 'function') {
      el.addEventListener(key.slice(2).toLowerCase(), val);
    } else {
      el.setAttribute(key, val);
    }
  }
  children.forEach(child => {
    if (typeof child === 'string') {
      el.insertAdjacentHTML('beforeend', child);
    } else if (child instanceof Element) {
      el.appendChild(child);
    }
  });
  return el;
}

/**
 * Renders an HTML string into a container element (replacing contents).
 * @param {Element} container
 * @param {string} html
 */
export function render(container, html) {
  container.innerHTML = html;
}

/**
 * Adds a ripple animation on click to any element.
 * @param {Element} el
 */
export function addRipple(el) {
  el.classList.add('ripple-container');
  el.addEventListener('click', (e) => {
    const rect = el.getBoundingClientRect();
    const wave = document.createElement('span');
    wave.className = 'ripple-wave';
    wave.style.left = `${e.clientX - rect.left}px`;
    wave.style.top  = `${e.clientY - rect.top}px`;
    el.appendChild(wave);
    wave.addEventListener('animationend', () => wave.remove());
  });
}

/**
 * Focuses the first focusable element inside a container.
 * @param {Element} container
 */
export function focusFirst(container) {
  const focusable = container.querySelector(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  if (focusable) focusable.focus();
}

// ─── Toast System ────────────────────────────────────────────────────────────

const TOAST_DURATION = 3000;

/**
 * @class ToastManager
 * @description Manages the toast notification queue and DOM.
 */
class ToastManager {
  constructor() {
    /** @private @type {HTMLElement|null} */
    this._layer = null;
    /** @private @type {number} */
    this._queue = 0;
  }

  /**
   * Initializes the toast layer reference.
   */
  init() {
    this._layer = document.getElementById('toast-layer');
    events.on(EVENTS.TOAST_SHOW, ({ message, type, duration }) => {
      this.show(message, type, duration);
    });
  }

  /**
   * Shows a toast notification.
   * @param {string} message
   * @param {'default'|'success'|'warning'|'xp'} [type='default']
   * @param {number} [duration=3000]
   */
  show(message, type = 'default', duration = TOAST_DURATION) {
    if (!this._layer) return;

    const toast = createElement('div', {
      class: `toast${type !== 'default' ? ` toast--${type}` : ''}`,
      role: 'status',
      'aria-live': 'polite'
    });

    const icon = this._getIcon(type);
    toast.innerHTML = `
      <span class="toast__icon" aria-hidden="true">${icon}</span>
      <span>${message}</span>
    `;

    this._layer.appendChild(toast);
    this._queue++;

    setTimeout(() => this._dismiss(toast), duration);
  }

  /**
   * Shows an XP gain toast with animated value.
   * @param {number} amount
   */
  showXP(amount) {
    this.show(`+${amount} ⭐`, 'xp', 2200);
  }

  /** @private */
  _dismiss(toast) {
    toast.classList.add('removing');
    toast.addEventListener('animationend', () => {
      toast.remove();
      this._queue--;
    }, { once: true });
  }

  /** @private */
  _getIcon(type) {
    const icons = {
      default: 'ℹ️',
      success: '✅',
      warning: '⚠️',
      xp:      '⭐'
    };
    return icons[type] || icons.default;
  }
}

export const toast = new ToastManager();

// ─── Modal System ────────────────────────────────────────────────────────────

/**
 * @class ModalManager
 * @description Manages the single modal overlay.
 */
class ModalManager {
  constructor() {
    /** @private */
    this._layer = null;
    /** @private */
    this._content = null;
    /** @private */
    this._previousFocus = null;
  }

  /**
   * Initializes modal DOM references.
   */
  init() {
    this._layer   = document.getElementById('modal-layer');
    this._content = document.getElementById('modal-content');

    // Close on backdrop click
    this._layer?.querySelector('.modal-backdrop')
      ?.addEventListener('click', () => this.close());

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this._layer?.hidden) this.close();
    });

    events.on(EVENTS.MODAL_CLOSE, () => this.close());
  }

  /**
   * Opens the modal with given content.
   * @param {string} html - Inner HTML for modal content
   * @param {{ onClose?: Function }} [opts]
   */
  open(html, opts = {}) {
    if (!this._layer) return;
    this._previousFocus = document.activeElement;
    this._content.innerHTML = html;
    this._layer.hidden = false;
    this._onClose = opts.onClose || null;

    // Trap focus
    requestAnimationFrame(() => {
      const box = this._layer.querySelector('.modal-box');
      focusFirst(box);
    });
  }

  /**
   * Closes the modal.
   */
  close() {
    if (!this._layer || this._layer.hidden) return;
    this._layer.hidden = true;
    this._content.innerHTML = '';
    this._previousFocus?.focus();
    this._onClose?.();
    this._onClose = null;
  }

  /**
   * Returns true if modal is currently open.
   * @returns {boolean}
   */
  isOpen() {
    return !this._layer?.hidden;
  }
}

export const modal = new ModalManager();

// ─── Hint Bubble ─────────────────────────────────────────────────────────────

/**
 * @class HintManager
 * @description Manages the hint bubble shown after repeated errors.
 */
class HintManager {
  constructor() {
    /** @private */
    this._bubble = null;
    /** @private */
    this._textEl = null;
  }

  init() {
    this._bubble = document.getElementById('hint-bubble');
    this._textEl = document.getElementById('hint-bubble-text');

    document.getElementById('hint-close')
      ?.addEventListener('click', () => this.hide());

    events.on(EVENTS.HINT_SHOW, ({ text }) => this.show(text));
    events.on(EVENTS.HINT_HIDE, () => this.hide());
  }

  /**
   * Shows the hint bubble with given text.
   * @param {string} text
   */
  show(text) {
    if (!this._bubble) return;
    this._textEl.textContent = text;
    this._bubble.hidden = false;
    speak(text);
  }

  /**
   * Hides the hint bubble.
   */
  hide() {
    if (!this._bubble) return;
    this._bubble.hidden = true;
  }
}

export const hint = new HintManager();

// ─── Confetti Engine ─────────────────────────────────────────────────────────

/**
 * @class ConfettiEngine
 * @description Canvas-based confetti particle system.
 *              Used for module completions and major celebrations.
 */
class ConfettiEngine {
  constructor() {
    /** @private */
    this._canvas = null;
    /** @private */
    this._ctx = null;
    /** @private @type {Particle[]} */
    this._particles = [];
    /** @private */
    this._animId = null;
    /** @private */
    this._running = false;
  }

  init() {
    this._canvas = document.getElementById('confetti-canvas');
    if (!this._canvas) return;
    this._ctx = this._canvas.getContext('2d');
    this._resize();
    window.addEventListener('resize', () => this._resize());
  }

  /**
   * Triggers a full-screen confetti burst.
   * @param {number} [count=120] - Number of particles
   */
  fullscreen(count = 120) {
    if (!this._canvas) return;
    // Respect reduced motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    this._spawnParticles(count, { x: this._canvas.width / 2, y: -10, spread: this._canvas.width });
    this._start();
    setTimeout(() => this._stop(), 4500);
  }

  /**
   * Triggers a small burst from a specific point.
   * @param {number} x
   * @param {number} y
   */
  burst(x, y) {
    if (!this._canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this._spawnParticles(28, { x, y, spread: 80 });
    this._start();
    setTimeout(() => this._stop(), 2500);
  }

  /** @private */
  _spawnParticles(count, { x, y, spread }) {
    const colors = ['#4F6EF7', '#22C55E', '#F59E0B', '#EF4444', '#8B5CF6', '#F97316', '#FFFFFF'];
    for (let i = 0; i < count; i++) {
      this._particles.push({
        x: x + (Math.random() - 0.5) * spread,
        y: y,
        w: Math.random() * 10 + 5,
        h: Math.random() * 6 + 3,
        color: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 8,
        vy: Math.random() * -12 - 4,
        gravity: 0.4,
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 8,
        opacity: 1,
        decay: Math.random() * 0.005 + 0.003
      });
    }
  }

  /** @private */
  _start() {
    if (this._running) return;
    this._running = true;
    this._loop();
  }

  /** @private */
  _stop() {
    this._running = false;
    if (this._animId) cancelAnimationFrame(this._animId);
    // Fade out remaining
    const fadeOut = () => {
      this._particles.forEach(p => p.opacity -= 0.04);
      this._particles = this._particles.filter(p => p.opacity > 0);
      this._draw();
      if (this._particles.length > 0) requestAnimationFrame(fadeOut);
      else this._ctx.clearRect(0, 0, this._canvas.width, this._canvas.height);
    };
    fadeOut();
  }

  /** @private */
  _loop() {
    if (!this._running) return;
    this._update();
    this._draw();
    this._animId = requestAnimationFrame(() => this._loop());
  }

  /** @private */
  _update() {
    this._particles = this._particles.filter(p => p.opacity > 0 && p.y < this._canvas.height + 20);
    this._particles.forEach(p => {
      p.x  += p.vx;
      p.y  += p.vy;
      p.vy += p.gravity;
      p.rotation += p.rotationSpeed;
      p.opacity  -= p.decay;
    });
  }

  /** @private */
  _draw() {
    this._ctx.clearRect(0, 0, this._canvas.width, this._canvas.height);
    this._particles.forEach(p => {
      this._ctx.save();
      this._ctx.globalAlpha = Math.max(0, p.opacity);
      this._ctx.translate(p.x, p.y);
      this._ctx.rotate((p.rotation * Math.PI) / 180);
      this._ctx.fillStyle = p.color;
      this._ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      this._ctx.restore();
    });
  }

  /** @private */
  _resize() {
    if (!this._canvas) return;
    this._canvas.width  = window.innerWidth;
    this._canvas.height = window.innerHeight;
  }
}

export const confetti = new ConfettiEngine();

// ─── Context Bar ─────────────────────────────────────────────────────────────

/**
 * @class ContextBar
 * @description Manages the persistent top navigation bar shown during modules.
 */
class ContextBar {
  constructor() {
    this._bar         = null;
    this._moduleName  = null;
    this._taskLabel   = null;
    this._progressEl  = null;
    this._xpEl        = null;
  }

  init() {
    this._bar        = document.getElementById('context-bar');
    this._moduleName = document.getElementById('ctx-module-name');
    this._taskLabel  = document.getElementById('ctx-task-label');
    this._progressEl = document.getElementById('ctx-progress');
    this._xpEl       = document.getElementById('ctx-xp');
  }

  /**
   * Shows the context bar with module info.
   * @param {{ moduleName: string, taskLabel: string, xp: number }} opts
   */
  show({ moduleName, taskLabel, xp }) {
    if (!this._bar) return;
    this._moduleName.textContent = moduleName;
    this._taskLabel.textContent  = taskLabel;
    if (this._xpEl) this._xpEl.textContent = xp;
    this._bar.hidden = false;
    document.body.classList.add('has-context-bar');
  }

  /**
   * Hides the context bar.
   */
  hide() {
    if (!this._bar) return;
    this._bar.hidden = true;
    document.body.classList.remove('has-context-bar');
  }

  /**
   * Updates the task progress dots.
   * @param {number} total
   * @param {number} completed
   * @param {number} current
   */
  setProgress(total, completed, current) {
    if (!this._progressEl) return;
    const dots = Array.from({ length: total }, (_, i) => {
      let cls = 'task-dot';
      if (i < completed) cls += ' task-dot--completed';
      else if (i === current) cls += ' task-dot--current';
      return `<span class="${cls}" aria-hidden="true"></span>`;
    });
    this._progressEl.innerHTML = `<div class="task-dots">${dots.join('')}</div>`;
  }

  /**
   * Updates the XP display.
   * @param {number} xp
   */
  setXP(xp) {
    if (this._xpEl) this._xpEl.textContent = xp;
  }
}

export const contextBar = new ContextBar();
