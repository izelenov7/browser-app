/**
 * Notification component - handles user notifications with different types
 * @typedef {'success' | 'error' | 'info' | 'warning'} NotificationType
 */

import { STORAGE_CONFIG } from '../constants/config.js';
import { logger } from '../core/Logger.js';

class Notification {
  constructor(container) {
    this.container = container;
    this.currentNotification = null;
    this.timeoutId = null;

    // Initialize container if needed
    if (!this.container) {
      this.container = this.createDefaultContainer();
    }
  }

  /**
   * Create default notification container if none provided
   * @returns {HTMLElement} Notification container
   */
  createDefaultContainer() {
    const container = document.createElement('div');
    container.className = 'notification';
    container.id = 'notification';
    document.body.appendChild(container);
    return container;
  }

  /**
   * Show notification message
   * @param {string} message - Message to display
   * @param {NotificationType} type - Notification type
   * @param {Object} options - Additional options
   */
  show(message, type = 'info', options = {}) {
    const { duration = this.getDefaultDuration(type), persistent = false, action = null } = options;

    // Clear any existing notification
    this.clear();

    // Validate inputs
    if (!message || typeof message !== 'string') {
      logger.warn('Invalid notification message', { message, type });
      return;
    }

    // Create notification element
    const notification = this.createNotificationElement(message, type, action);

    // Add to container
    this.container.appendChild(notification);
    this.currentNotification = notification;

    // Trigger animation
    requestAnimationFrame(() => {
      notification.classList.add('notification--visible');
    });

    // Log notification
    logger.debug(`Notification shown: ${type}`, { message, duration });

    // Auto-hide if not persistent
    if (!persistent && duration > 0) {
      this.timeoutId = setTimeout(() => {
        this.hide();
      }, duration);
    }

    return notification;
  }

  /**
   * Create notification element
   * @param {string} message - Message text
   * @param {NotificationType} type - Notification type
   * @param {Object|null} action - Action button config
   * @returns {HTMLElement} Notification element
   */
  createNotificationElement(message, type, action) {
    const notification = document.createElement('div');
    notification.className = `notification notification--${type}`;
    notification.setAttribute('role', 'alert');
    notification.setAttribute('aria-live', 'polite');

    // Create icon based on type
    const icon = this.createIcon(type);

    // Create content
    const content = document.createElement('div');
    content.className = 'notification__content';
    content.innerHTML = `
      <span class="notification__icon">${icon}</span>
      <span class="notification__text">${this.escapeHtml(message)}</span>
    `;

    notification.appendChild(content);

    // Add action button if provided
    if (action && action.text && action.handler) {
      const actionBtn = document.createElement('button');
      actionBtn.className = 'notification__action';
      actionBtn.textContent = action.text;
      actionBtn.addEventListener('click', () => {
        action.handler();
        this.hide();
      });
      content.appendChild(actionBtn);
    }

    // Add close button
    const closeBtn = document.createElement('button');
    closeBtn.className = 'notification__close';
    closeBtn.setAttribute('aria-label', 'Закрыть уведомление');
    closeBtn.innerHTML = '&times;';
    closeBtn.addEventListener('click', () => this.hide());
    content.appendChild(closeBtn);

    return notification;
  }

  /**
   * Create icon for notification type
   * @param {NotificationType} type - Notification type
   * @returns {string} Icon HTML
   */
  createIcon(type) {
    const icons = {
      success: '✓',
      error: '✕',
      warning: '⚠️',
      info: 'ℹ️'
    };

    return icons[type] || icons.info;
  }

  /**
   * Get default duration for notification type
   * @param {NotificationType} type - Notification type
   * @returns {number} Duration in milliseconds
   */
  getDefaultDuration(type) {
    switch (type) {
      case 'error':
        return STORAGE_CONFIG.NOTIFICATION_DURATION.ERROR;
      case 'success':
        return STORAGE_CONFIG.NOTIFICATION_DURATION.SUCCESS;
      case 'info':
      case 'warning':
      default:
        return STORAGE_CONFIG.NOTIFICATION_DURATION.INFO;
    }
  }

  /**
   * Hide current notification
   */
  hide() {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }

    if (this.currentNotification) {
      this.currentNotification.classList.remove('notification--visible');

      // Remove after animation
      setTimeout(() => {
        if (this.currentNotification && this.currentNotification.parentNode) {
          this.currentNotification.parentNode.removeChild(this.currentNotification);
        }
        this.currentNotification = null;
      }, 200);
    }
  }

  /**
   * Clear current notification immediately
   */
  clear() {
    if (this.timeoutId) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }

    if (this.currentNotification && this.currentNotification.parentNode) {
      this.currentNotification.parentNode.removeChild(this.currentNotification);
    }
    this.currentNotification = null;
  }

  /**
   * Show success notification
   * @param {string} message - Success message
   * @param {Object} options - Additional options
   */
  success(message, options = {}) {
    return this.show(message, 'success', options);
  }

  /**
   * Show error notification
   * @param {string} message - Error message
   * @param {Object} options - Additional options
   */
  error(message, options = {}) {
    return this.show(message, 'error', { ...options, persistent: options.persistent !== false });
  }

  /**
   * Show info notification
   * @param {string} message - Info message
   * @param {Object} options - Additional options
   */
  info(message, options = {}) {
    return this.show(message, 'info', options);
  }

  /**
   * Show warning notification
   * @param {string} message - Warning message
   * @param {Object} options - Additional options
   */
  warning(message, options = {}) {
    return this.show(message, 'warning', options);
  }

  /**
   * Show notification with action button
   * @param {string} message - Message text
   * @param {string} actionText - Action button text
   * @param {Function} actionHandler - Action button handler
   * @param {NotificationType} type - Notification type
   * @param {Object} options - Additional options
   */
  withAction(message, actionText, actionHandler, type = 'info', options = {}) {
    return this.show(message, type, {
      ...options,
      action: { text: actionText, handler: actionHandler }
    });
  }

  /**
   * Escape HTML to prevent XSS
   * @param {string} str - String to escape
   * @returns {string} Escaped string
   */
  escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  /**
   * Destroy component and clean up
   */
  destroy() {
    this.clear();

    // Remove default container if we created it
    if (this.container.id === 'notification' && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }
  }
}

export default Notification;
