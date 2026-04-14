/**
 * Simple event bus for decoupled communication between components
 * @typedef {Object} EventData
 * @typedef {function(EventData): void} EventHandler
 */

class EventBus {
  constructor() {
    this.events = new Map();
  }

  /**
   * Subscribe to an event
   * @param {string} eventName - Event name
   * @param {EventHandler} handler - Event handler function
   * @returns {function()} Unsubscribe function
   */
  on(eventName, handler) {
    if (!this.events.has(eventName)) {
      this.events.set(eventName, new Set());
    }

    this.events.get(eventName).add(handler);

    // Return unsubscribe function
    return () => {
      const handlers = this.events.get(eventName);
      if (handlers) {
        handlers.delete(handler);
        if (handlers.size === 0) {
          this.events.delete(eventName);
        }
      }
    };
  }

  /**
   * Subscribe to an event only once
   * @param {string} eventName - Event name
   * @param {EventHandler} handler - Event handler function
   * @returns {function()} Unsubscribe function
   */
  once(eventName, handler) {
    const onceHandler = data => {
      handler(data);
      this.off(eventName, onceHandler);
    };

    return this.on(eventName, onceHandler);
  }

  /**
   * Unsubscribe from an event
   * @param {string} eventName - Event name
   * @param {EventHandler} handler - Event handler function
   */
  off(eventName, handler) {
    const handlers = this.events.get(eventName);
    if (handlers) {
      handlers.delete(handler);
      if (handlers.size === 0) {
        this.events.delete(eventName);
      }
    }
  }

  /**
   * Emit an event
   * @param {string} eventName - Event name
   * @param {EventData} data - Event data
   */
  emit(eventName, data = null) {
    const handlers = this.events.get(eventName);
    if (handlers) {
      handlers.forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          console.error(`Error in event handler for ${eventName}:`, error);
        }
      });
    }
  }

  /**
   * Remove all event listeners
   */
  clear() {
    this.events.clear();
  }

  /**
   * Get the number of listeners for an event
   * @param {string} eventName - Event name
   * @returns {number} Number of listeners
   */
  listenerCount(eventName) {
    const handlers = this.events.get(eventName);
    return handlers ? handlers.size : 0;
  }

  /**
   * Get all event names
   * @returns {string[]} Array of event names
   */
  eventNames() {
    return Array.from(this.events.keys());
  }
}

// Create singleton instance
export const eventBus = new EventBus();
export default eventBus;
