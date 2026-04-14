/**
 * Enhanced clipboard service with better error handling and logging
 */

import { STORAGE_CONFIG } from '../constants/config.js';
import { logger } from '../core/Logger.js';
import { eventBus } from '../core/EventBus.js';

class ClipboardService {
  /**
   * Copy text to clipboard with fallback methods
   * @param {string} text - Text to copy
   * @returns {Promise<boolean>} True if successful
   */
  async copyToClipboard(text) {
    const startTime = performance.now();

    try {
      // Validate input
      if (!text || typeof text !== 'string') {
        throw new Error('Invalid text for copying: text must be a non-empty string');
      }

      logger.debug('Attempting to copy text to clipboard', {
        textLength: text.length,
        preview: text.substring(0, 50) + (text.length > 50 ? '...' : '')
      });

      // Try modern clipboard API first
      const success = await this._tryModernClipboard(text);

      if (success) {
        logger.logPerformance('copyToClipboard', startTime);
        logger.info('Text copied successfully using clipboard API');

        // Emit success event
        eventBus.emit('phrase:copied', { text, method: 'modern' });

        return true;
      } else {
        // Fallback to legacy method
        return await this._tryLegacyClipboard(text);
      }
    } catch (error) {
      logger.error('Failed to copy text to clipboard', error);

      // Emit error event
      eventBus.emit('clipboard:error', { text, error: error.message });

      return false;
    }
  }

  /**
   * Try modern clipboard API
   * @private
   * @param {string} text - Text to copy
   * @returns {Promise<boolean>} True if successful
   */
  async _tryModernClipboard(text) {
    try {
      // Check if clipboard API is available
      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        logger.warn('Modern clipboard API not available');
        return false;
      }

      // Clear clipboard first (if possible)
      try {
        await navigator.clipboard.writeText('');
        // Small delay to ensure clearing
        await new Promise(resolve => setTimeout(resolve, STORAGE_CONFIG.CLEAR_CLIPBOARD_DELAY));
      } catch (clearError) {
        logger.warn('Could not clear clipboard before writing', clearError.message);
      }

      // Write the actual text
      await navigator.clipboard.writeText(text);
      return true;
    } catch (error) {
      logger.warn('Modern clipboard API failed, trying fallback', error.message);
      return false;
    }
  }

  /**
   * Try legacy clipboard method
   * @private
   * @param {string} text - Text to copy
   * @returns {Promise<boolean>} True if successful
   */
  async _tryLegacyClipboard(text) {
    try {
      // Remove any existing temporary textareas
      document.querySelectorAll('textarea[data-temp-copy]').forEach(el => el.remove());

      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-9999px';
      textArea.style.top = '-9999px';
      textArea.setAttribute('data-temp-copy', 'true');

      // Ensure the element is not visible and won't affect layout
      textArea.style.opacity = '0';
      textArea.style.pointerEvents = 'none';
      textArea.style.tabIndex = '-1';

      document.body.appendChild(textArea);

      try {
        // Clear selection first
        const selection = window.getSelection();
        if (selection) {
          selection.removeAllRanges();
        }

        textArea.focus();
        textArea.select();

        // Try to copy
        const result = document.execCommand('copy');

        if (result) {
          logger.info('Text copied successfully using fallback method');

          // Emit success event
          eventBus.emit('phrase:copied', { text, method: 'legacy' });

          return true;
        } else {
          logger.warn('Fallback copy method returned false');
          return false;
        }
      } finally {
        // Clean up selection
        const selection = window.getSelection();
        if (selection) {
          selection.removeAllRanges();
        }

        // Remove the temporary element
        if (textArea.parentNode) {
          textArea.parentNode.removeChild(textArea);
        }
      }
    } catch (error) {
      logger.error('Fallback copy method error', error);

      // Clean up on error
      document.querySelectorAll('textarea[data-temp-copy]').forEach(el => el.remove());

      return false;
    }
  }

  /**
   * Check if clipboard API is available
   * @returns {boolean} True if modern clipboard API is available
   */
  isClipboardAPIAvailable() {
    return !!(navigator.clipboard && navigator.clipboard.writeText);
  }

  /**
   * Request clipboard permissions (for contexts that require it)
   * @returns {Promise<boolean>} True if permissions granted
   */
  async requestClipboardPermission() {
    try {
      if (!navigator.permissions) {
        logger.warn('Permissions API not available');
        return this.isClipboardAPIAvailable();
      }

      const permission = await navigator.permissions.query({
        name: 'clipboard-write'
      });

      return permission.state === 'granted';
    } catch (error) {
      logger.warn('Could not check clipboard permissions', error);
      return this.isClipboardAPIAvailable();
    }
  }
}

// Create singleton instance
const clipboardService = new ClipboardService();

// Export function for backward compatibility
export const copyToClipboard = text => clipboardService.copyToClipboard(text);

// Export class and instance for advanced usage
export { ClipboardService };
export default clipboardService;
