/**
 * @file events.js
 * @description Application-wide custom event bus. Provides decoupled
 *              communication between modules without direct references.
 * @module ComputerFirst/Events
 * @version 1.0.0
 */

/**
 * @namespace EVENTS
 * @description Named event constants. Always use these instead of raw strings.
 */
export const EVENTS = Object.freeze({
  // Navigation
  NAVIGATE:           'cf:navigate',
  ROUTE_CHANGE:       'cf:route:change',

  // Learning Engine
  TASK_START:         'cf:task:start',
  TASK_COMPLETE:      'cf:task:complete',
  TASK_ERROR:         'cf:task:error',
  TASK_HINT:          'cf:task:hint',
  MODULE_COMPLETE:    'cf:module:complete',
  MODULE_UNLOCKED:    'cf:module:unlocked',

  // User
  ACHIEVEMENT_UNLOCKED: 'cf:achievement:unlocked',
  XP_GAINED:          'cf:xp:gained',
  LEVEL_UP:           'cf:level:up',

  // UI
  TOAST_SHOW:         'cf:toast:show',
  MODAL_OPEN:         'cf:modal:open',
  MODAL_CLOSE:        'cf:modal:close',
  HINT_SHOW:          'cf:hint:show',
  HINT_HIDE:          'cf:hint:hide',
  CELEBRATION_START:  'cf:celebration:start',

  // Simulator-specific
  SIM_ACTION:         'cf:sim:action',
  SIM_RESET:          'cf:sim:reset',
});

/**
 * @class EventBus
 * @description Lightweight pub/sub event bus. Handlers can be
 *              one-time (once) or persistent (on).
 */
class EventBus {
  constructor() {
    /** @private @type {Map<string, Set<{ handler: Function, once: boolean }>>} */
    this._listeners = new Map();
  }

  /**
   * Subscribes a handler to an event.
   * @param {string} event - Event name (use EVENTS constants)
   * @param {Function} handler - Callback receiving (payload)
   * @returns {Function} Unsubscribe function
   */
  on(event, handler) {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, new Set());
    }
    const entry = { handler, once: false };
    this._listeners.get(event).add(entry);
    return () => this._listeners.get(event)?.delete(entry);
  }

  /**
   * Subscribes a handler that fires exactly once, then auto-removes.
   * @param {string} event
   * @param {Function} handler
   * @returns {Function} Unsubscribe function
   */
  once(event, handler) {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, new Set());
    }
    const entry = { handler, once: true };
    this._listeners.get(event).add(entry);
    return () => this._listeners.get(event)?.delete(entry);
  }

  /**
   * Removes a handler from an event.
   * @param {string} event
   * @param {Function} handler
   */
  off(event, handler) {
    const listeners = this._listeners.get(event);
    if (!listeners) return;
    for (const entry of listeners) {
      if (entry.handler === handler) {
        listeners.delete(entry);
        break;
      }
    }
  }

  /**
   * Emits an event with an optional payload.
   * @param {string} event
   * @param {*} [payload]
   */
  emit(event, payload) {
    const listeners = this._listeners.get(event);
    if (!listeners || listeners.size === 0) return;

    const toRemove = [];
    listeners.forEach(entry => {
      try {
        entry.handler(payload);
      } catch (err) {
        console.error(`[EventBus] Error in handler for "${event}":`, err);
      }
      if (entry.once) toRemove.push(entry);
    });
    toRemove.forEach(entry => listeners.delete(entry));
  }

  /**
   * Removes all listeners for an event (or all events if no arg).
   * @param {string} [event]
   */
  clear(event) {
    if (event) {
      this._listeners.delete(event);
    } else {
      this._listeners.clear();
    }
  }

  /**
   * Returns the count of listeners for an event.
   * @param {string} event
   * @returns {number}
   */
  listenerCount(event) {
    return this._listeners.get(event)?.size ?? 0;
  }
}

export const events = new EventBus();
