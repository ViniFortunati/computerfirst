/**
 * @file state.js
 * @description Centralized observable state manager.
 *              Single source of truth for all application state.
 *              Mutations are synchronous; persistence is automatic.
 * @module ComputerFirst/State
 * @version 1.0.0
 */

import { storage } from './storage.js';
import { events, EVENTS } from './events.js';

/** @type {AppState} Initial application state shape */
const INITIAL_STATE = {
  user: {
    name: '',
    avatar: '🐱',
    totalXP: 0,
    streakDays: 0,
    createdAt: null,
    achievements: []
  },
  progress: {
    windows: {
      status: 'available',   // first module always unlocked
      completedTasks: [],
      xpEarned: 0,
      lastActivity: null,
      attempts: 0
    },
    word: {
      status: 'locked',
      completedTasks: [],
      xpEarned: 0,
      lastActivity: null,
      attempts: 0
    },
    excel: {
      status: 'locked',
      completedTasks: [],
      xpEarned: 0,
      lastActivity: null,
      attempts: 0
    },
    browser: {
      status: 'locked',
      completedTasks: [],
      xpEarned: 0,
      lastActivity: null,
      attempts: 0
    }
  },
  session: {
    currentModule: null,
    currentTask: null,
    startedAt: null,
    errorCount: 0
  },
  settings: {
    soundEnabled: false,
    voiceEnabled: true,
    fontSize: 'normal',
    animationsEnabled: true,
    language: 'pt-BR'
  },
  onboardingComplete: false
};

/** Module unlock order */
const MODULE_UNLOCK_ORDER = ['windows', 'word', 'excel', 'browser'];

/**
 * @class StateManager
 * @description Observable state container. All state reads and writes
 *              go through this class. Subscribers are notified after
 *              every mutation.
 */
class StateManager {
  constructor() {
    /** @private */
    this._state = structuredClone(INITIAL_STATE);
    /** @private @type {Map<string, Set<Function>>} */
    this._subscribers = new Map();
  }

  /**
   * Returns a deep copy of the current state (or a slice).
   * @param {string} [path] - Optional dot-notation path, e.g. 'user.totalXP'
   * @returns {*} State value
   */
  get(path) {
    if (!path) return structuredClone(this._state);
    return path.split('.').reduce((obj, key) => obj?.[key], this._state);
  }

  /**
   * Merges a partial state update and notifies subscribers.
   * @param {object} partial - Object to deep-merge into state
   * @param {boolean} [persist=true] - Whether to save to localStorage
   */
  setState(partial, persist = true) {
    const prev = structuredClone(this._state);
    this._state = this._deepMerge(this._state, partial);
    if (persist) storage.save(this._state);
    this._notify(prev, this._state);
  }

  /**
   * Subscribes a callback to state changes.
   * @param {string} key - Namespace for the subscription
   * @param {Function} callback - Called with (newState, prevState)
   * @returns {Function} Unsubscribe function
   */
  subscribe(key, callback) {
    if (!this._subscribers.has(key)) {
      this._subscribers.set(key, new Set());
    }
    this._subscribers.get(key).add(callback);
    return () => this._subscribers.get(key)?.delete(callback);
  }

  /**
   * Loads persisted state from storage, merging over defaults.
   */
  hydrate() {
    const saved = storage.load();
    if (saved) {
      this._state = this._deepMerge(INITIAL_STATE, saved);
    }
  }

  /**
   * Resets all state to initial values (clears saved data too).
   */
  reset() {
    this._state = structuredClone(INITIAL_STATE);
    storage.clear();
    this._notifyAll();
  }

  // ─── Progress helpers ──────────────────────────────────────────────

  /**
   * Marks a task as completed, awards XP, unlocks next module if needed.
   * @param {string} moduleId
   * @param {string} taskId
   * @param {number} xpReward
   */
  completeTask(moduleId, taskId, xpReward) {
    const progress = this.get(`progress.${moduleId}`);
    if (progress.completedTasks.includes(taskId)) return;

    const updatedTasks = [...progress.completedTasks, taskId];
    const updatedXP = progress.xpEarned + xpReward;
    const totalXP = this.get('user.totalXP') + xpReward;

    this.setState({
      progress: {
        [moduleId]: {
          completedTasks: updatedTasks,
          xpEarned: updatedXP,
          lastActivity: new Date().toISOString(),
          status: 'in-progress'
        }
      },
      user: { totalXP }
    });

    events.emit(EVENTS.TASK_COMPLETE, { moduleId, taskId, xpReward, totalXP });
  }

  /**
   * Marks a full module as completed and unlocks the next one.
   * @param {string} moduleId
   */
  completeModule(moduleId) {
    this.setState({
      progress: {
        [moduleId]: {
          status: 'completed',
          lastActivity: new Date().toISOString()
        }
      }
    });

    // Unlock next module in sequence
    const idx = MODULE_UNLOCK_ORDER.indexOf(moduleId);
    if (idx !== -1 && idx < MODULE_UNLOCK_ORDER.length - 1) {
      const nextModule = MODULE_UNLOCK_ORDER[idx + 1];
      this.setState({
        progress: {
          [nextModule]: { status: 'available' }
        }
      });
      events.emit(EVENTS.MODULE_UNLOCKED, { moduleId: nextModule });
    }

    events.emit(EVENTS.MODULE_COMPLETE, { moduleId });
  }

  /**
   * Unlocks an achievement if not already earned.
   * @param {string} achievementId
   */
  unlockAchievement(achievementId) {
    const achievements = this.get('user.achievements') || [];
    if (achievements.includes(achievementId)) return;

    this.setState({
      user: { achievements: [...achievements, achievementId] }
    });

    events.emit(EVENTS.ACHIEVEMENT_UNLOCKED, { achievementId });
  }

  /**
   * Increments error count for the current session.
   */
  recordError() {
    const count = (this.get('session.errorCount') || 0) + 1;
    this.setState({ session: { errorCount: count } }, false);
  }

  /**
   * Resets session error count.
   */
  resetErrorCount() {
    this.setState({ session: { errorCount: 0 } }, false);
  }

  /**
   * Returns the computed user level based on total XP.
   * @returns {{ level: number, title: string, nextLevelXP: number, progress: number }}
   */
  getUserLevel() {
    const xp = this.get('user.totalXP') || 0;
    const levels = [
      { level: 1, title: 'Explorador',   min: 0,   max: 99  },
      { level: 2, title: 'Aprendiz',     min: 100, max: 249 },
      { level: 3, title: 'Navegador',    min: 250, max: 499 },
      { level: 4, title: 'Operador',     min: 500, max: 799 },
      { level: 5, title: 'Expert',       min: 800, max: Infinity }
    ];

    const current = levels.findLast(l => xp >= l.min) || levels[0];
    const next = levels[current.level] || current;
    const progress = current.max === Infinity
      ? 100
      : Math.round(((xp - current.min) / (current.max - current.min)) * 100);

    return {
      level: current.level,
      title: current.title,
      nextLevelXP: next.min,
      progress: Math.min(progress, 100)
    };
  }

  // ─── Private ──────────────────────────────────────────────────────

  /** @private */
  _notify(prev, next) {
    this._subscribers.forEach((callbacks) => {
      callbacks.forEach(cb => {
        try { cb(next, prev); }
        catch (err) { console.error('[State] Subscriber error:', err); }
      });
    });
  }

  /** @private */
  _notifyAll() {
    this._notify(null, this._state);
  }

  /**
   * Deep merges source into target (non-destructive).
   * Arrays from source replace arrays in target.
   * @private
   */
  _deepMerge(target, source) {
    const result = { ...target };
    for (const key of Object.keys(source)) {
      if (source[key] === null || source[key] === undefined) {
        result[key] = source[key];
      } else if (Array.isArray(source[key])) {
        result[key] = [...source[key]];
      } else if (typeof source[key] === 'object' && typeof target[key] === 'object' && !Array.isArray(target[key])) {
        result[key] = this._deepMerge(target[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }
    return result;
  }
}

export const state = new StateManager();
