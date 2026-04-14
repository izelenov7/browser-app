/**
 * Simple logging utility for the extension
 * @typedef {'error' | 'warn' | 'info' | 'debug'} LogLevel
 */

import { LOG_LEVELS } from '../constants/config.js';

class Logger {
  constructor() {
    this.isDevelopment =
      (typeof window !== 'undefined' &&
        window.process &&
        window.process.env &&
        window.process.env.NODE_ENV === 'development') ||
      location.hostname === 'localhost' ||
      location.protocol === 'file:';
  }

  /**
   * Log error message
   * @param {string} message - Error message
   * @param {any} data - Additional data to log
   */
  error(message, data = null) {
    this._log(LOG_LEVELS.ERROR, message, data);
  }

  /**
   * Log warning message
   * @param {string} message - Warning message
   * @param {any} data - Additional data to log
   */
  warn(message, data = null) {
    this._log(LOG_LEVELS.WARN, message, data);
  }

  /**
   * Log info message
   * @param {string} message - Info message
   * @param {any} data - Additional data to log
   */
  info(message, data = null) {
    this._log(LOG_LEVELS.INFO, message, data);
  }

  /**
   * Log debug message (only in development)
   * @param {string} message - Debug message
   * @param {any} data - Additional data to log
   */
  debug(message, data = null) {
    if (this.isDevelopment) {
      this._log(LOG_LEVELS.DEBUG, message, data);
    }
  }

  /**
   * Internal logging method
   * @private
   * @param {LogLevel} level - Log level
   * @param {string} message - Message to log
   * @param {any} data - Additional data
   */
  _log(level, message, data) {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level.toUpperCase()}] [PhraseApp]`;

    switch (level) {
      case LOG_LEVELS.ERROR:
        console.error(prefix, message, data);
        break;
      case LOG_LEVELS.WARN:
        console.warn(prefix, message, data);
        break;
      case LOG_LEVELS.INFO:
        console.info(prefix, message, data);
        break;
      case LOG_LEVELS.DEBUG:
        console.log(prefix, message, data);
        break;
      default:
        console.log(prefix, message, data);
    }
  }

  /**
   * Log Chrome API errors with context
   * @param {string} operation - Operation being performed
   * @param {chrome.runtime.LastError} error - Chrome runtime error
   */
  logChromeError(operation, error) {
    if (error) {
      this.error(`Chrome API error in ${operation}: ${error.message}`, {
        operation,
        chromeError: error
      });
    }
  }

  /**
   * Log performance timing
   * @param {string} operation - Operation name
   * @param {number} startTime - Start timestamp
   */
  logPerformance(operation, startTime) {
    const duration = performance.now() - startTime;
    this.debug(`Performance: ${operation} took ${duration.toFixed(2)}ms`);
  }
}

// Create singleton instance
export const logger = new Logger();
export default logger;
