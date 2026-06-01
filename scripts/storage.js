/**
 * @file storage.js
 * @description localStorage abstraction layer with JSON serialization,
 *              error handling, and versioned key management.
 * @module ComputerFirst/Storage
 * @version 1.0.0
 */

/** Storage key prefix */
const STORAGE_KEY = 'computerfirst_v1';

/**
 * @class Storage
 * @description Wraps localStorage with safe read/write operations.
 *              All failures are handled gracefully (private browsing, quota exceeded, etc.)
 */
class Storage {
  constructor(key) {
    /** @private */
    this._key = key;
    /** @private */
    this._available = this._checkAvailability();
  }

  /**
   * Saves data to localStorage as a JSON string.
   * @param {object} data - Any serializable object
   * @returns {boolean} Whether the save succeeded
   */
  save(data) {
    if (!this._available) return false;
    try {
      const serialized = JSON.stringify({
        _version: 1,
        _savedAt: new Date().toISOString(),
        data
      });
      localStorage.setItem(this._key, serialized);
      return true;
    } catch (err) {
      console.warn('[Storage] Save failed:', err.message);
      return false;
    }
  }

  /**
   * Loads and deserializes data from localStorage.
   * @returns {object|null} The stored data, or null if not found/invalid
   */
  load() {
    if (!this._available) return null;
    try {
      const raw = localStorage.getItem(this._key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed?.data ?? null;
    } catch (err) {
      console.warn('[Storage] Load failed:', err.message);
      return null;
    }
  }

  /**
   * Removes all stored data for this key.
   */
  clear() {
    if (!this._available) return;
    try {
      localStorage.removeItem(this._key);
    } catch (err) {
      console.warn('[Storage] Clear failed:', err.message);
    }
  }

  /**
   * Returns true if localStorage is available and writable.
   * @private
   * @returns {boolean}
   */
  _checkAvailability() {
    try {
      const testKey = '__cf_test__';
      localStorage.setItem(testKey, '1');
      localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }
}

export const storage = new Storage(STORAGE_KEY);
