/**
 * @file router.js
 * @description Hash-based SPA router. Manages client-side navigation,
 *              view transitions, and route parameter extraction.
 * @module ComputerFirst/Router
 * @version 1.0.0
 */

import { events, EVENTS } from './events.js';

/**
 * @typedef {Object} Route
 * @property {string} path - Hash path pattern (e.g. '/module/:id')
 * @property {Function} render - Called with (params) => void
 * @property {Function} [onEnter] - Lifecycle: called before render
 * @property {Function} [onLeave] - Lifecycle: called before navigation away
 */

/**
 * @class Router
 * @description Handles hash-based navigation. Routes are matched in
 *              registration order. Supports :param segments.
 */
class Router {
  constructor() {
    /** @private @type {Route[]} */
    this._routes = [];
    /** @private @type {Route|null} */
    this._currentRoute = null;
    /** @private @type {object} */
    this._currentParams = {};
    /** @private */
    this._viewContainer = null;
  }

  /**
   * Registers a route.
   * @param {string} path - Hash path (e.g. '/', '/module/:id')
   * @param {Function} render - Render function (params) => void
   * @param {{ onEnter?: Function, onLeave?: Function }} [hooks]
   * @returns {Router} For chaining
   */
  register(path, render, hooks = {}) {
    this._routes.push({ path, render, ...hooks });
    return this;
  }

  /**
   * Initializes the router by attaching hashchange listener and
   * rendering the current hash.
   * @param {HTMLElement} container - The element where views are rendered
   */
  init(container) {
    this._viewContainer = container;
    window.addEventListener('hashchange', () => this._handleChange());
    this._handleChange();
  }

  /**
   * Navigates to a new hash path.
   * @param {string} path - e.g. '/module/windows'
   */
  navigate(path) {
    window.location.hash = path;
  }

  /**
   * Returns current route path.
   * @returns {string}
   */
  currentPath() {
    return window.location.hash.slice(1) || '/';
  }

  /**
   * Returns current route params.
   * @returns {object}
   */
  currentParams() {
    return { ...this._currentParams };
  }

  // ─── Private ──────────────────────────────────────────────────────

  /** @private */
  _handleChange() {
    const path = this.currentPath();
    const match = this._matchRoute(path);

    if (!match) {
      console.warn(`[Router] No route found for: ${path}`);
      this.navigate('/');
      return;
    }

    // Run onLeave for the previous route
    if (this._currentRoute?.onLeave) {
      try { this._currentRoute.onLeave(this._currentParams); }
      catch (err) { console.error('[Router] onLeave error:', err); }
    }

    this._currentRoute = match.route;
    this._currentParams = match.params;

    // Run onEnter
    if (match.route.onEnter) {
      try { match.route.onEnter(match.params); }
      catch (err) { console.error('[Router] onEnter error:', err); }
    }

    // Render with transition
    this._transitionTo(() => {
      match.route.render(match.params);
    });

    events.emit(EVENTS.ROUTE_CHANGE, { path, params: match.params });
  }

  /**
   * Matches a path against registered routes.
   * @private
   * @param {string} path
   * @returns {{ route: Route, params: object }|null}
   */
  _matchRoute(path) {
    for (const route of this._routes) {
      const params = this._matchPath(route.path, path);
      if (params !== null) {
        return { route, params };
      }
    }
    return null;
  }

  /**
   * Attempts to match a path pattern against a concrete path.
   * Returns params object on match, null on no match.
   * @private
   * @param {string} pattern - e.g. '/module/:id'
   * @param {string} path    - e.g. '/module/windows'
   * @returns {object|null}
   */
  _matchPath(pattern, path) {
    const patternParts = pattern.split('/').filter(Boolean);
    const pathParts    = path.split('/').filter(Boolean);

    if (patternParts.length !== pathParts.length && !pattern.endsWith('*')) {
      // Also handle root '/'
      if (pattern === '/' && path === '/') return {};
      if (pattern === '/' && pathParts.length === 0) return {};
      return null;
    }

    const params = {};
    for (let i = 0; i < patternParts.length; i++) {
      if (patternParts[i].startsWith(':')) {
        params[patternParts[i].slice(1)] = decodeURIComponent(pathParts[i] || '');
      } else if (patternParts[i] !== pathParts[i]) {
        return null;
      }
    }
    return params;
  }

  /**
   * Applies a fade-out / render / fade-in transition on the view container.
   * @private
   * @param {Function} renderFn
   */
  _transitionTo(renderFn) {
    const container = this._viewContainer;
    if (!container) {
      renderFn();
      return;
    }

    // If there's existing content, fade it out first
    const existing = container.firstElementChild;
    if (existing) {
      existing.classList.add('view--exit');
      setTimeout(() => {
        renderFn();
      }, 150);
    } else {
      renderFn();
    }
  }
}

export const router = new Router();
