/**
 * Enhanced storage service with better error handling and logging
 * @typedef {Object} Phrase
 * @property {string} id - Unique identifier
 * @property {string} title - Phrase title
 * @property {string} content - Phrase content
 */

import { STORAGE_CONFIG } from '../constants/config.js';
import { logger } from '../core/Logger.js';
import { eventBus } from '../core/EventBus.js';
import ValidationService from './ValidationService.js';

class StorageService {
  constructor() {
    this.storageKey = STORAGE_CONFIG.KEY;
    this.defaultPhrases = [
      {
        id: this.generateId(),
        title: 'Спасибо',
        content: 'Обращайтесь, если потребуется дополнительная помощь.'
      },
      {
        id: this.generateId(),
        title: 'Выставлен счет',
        content:
          'Счет на указанный перечень услуг выставлен по вашему запросу: https://www.reg.ru/user/account/balance/bills'
      },
      {
        id: this.generateId(),
        title: 'Персональные данные',
        content:
          'Мы не раскрываем персональные данные клиентов по соблюдениям закона № 152-ФЗ «О персональных данных».'
      },
      {
        id: this.generateId(),
        title: 'Скриншот',
        content: 'Прикрепил скриншот для наглядности (см. вложение).'
      },
      {
        id: this.generateId(),
        title: 'Ошибка',
        content:
          'Уточните, пожалуйста, с какой именно ошибкой вы столкнулись?\n\nЕсли вас не затруднит, пришлите нам скриншот данной ошибки в рамках текущего обращения, чтобы мы смогли более точно определить суть проблемы.'
      }
    ];
  }

  /**
   * Generate unique ID using timestamp and random string
   * @returns {string} Unique identifier
   */
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  /**
   * Wrap Chrome storage API in Promise
   * @private
   * @param {Function} operation - Chrome storage operation
   * @returns {Promise<any>} Operation result
   */
  _wrapChromeOperation(operation) {
    return new Promise((resolve, reject) => {
      try {
        operation(result => {
          if (chrome.runtime.lastError) {
            const error = new Error(chrome.runtime.lastError.message);
            logger.logChromeError('storage operation', chrome.runtime.lastError);
            reject(error);
          } else {
            resolve(result);
          }
        });
      } catch (error) {
        logger.error('Chrome storage operation failed', error);
        reject(error);
      }
    });
  }

  /**
   * Load phrases from storage with enhanced error handling
   * @returns {Promise<Phrase[]>} Array of phrases
   */
  async loadPhrases() {
    const startTime = performance.now();

    try {
      logger.debug('Loading phrases from storage');

      const result = await this._wrapChromeOperation(callback => {
        chrome.storage.sync.get([this.storageKey], callback);
      });

      const phrases = result[this.storageKey];

      if (!phrases || !Array.isArray(phrases) || phrases.length === 0) {
        logger.info('No phrases found, initializing with defaults');
        await this.savePhrases(this.defaultPhrases);
        return this.defaultPhrases;
      }

      // Validate loaded phrases
      const validation = ValidationService.validatePhraseArray(phrases);
      if (!validation.isValid) {
        logger.warn('Loaded phrases validation failed, using defaults', validation.errors);
        await this.savePhrases(this.defaultPhrases);
        return this.defaultPhrases;
      }

      logger.logPerformance('loadPhrases', startTime);
      logger.info(`Loaded ${phrases.length} phrases`);

      return phrases;
    } catch (error) {
      logger.error('Failed to load phrases, using defaults', error);
      return this.defaultPhrases;
    }
  }

  /**
   * Save phrases to storage with validation
   * @param {Phrase[]} phrases - Array of phrases to save
   * @returns {Promise<boolean>} True if successful
   */
  async savePhrases(phrases) {
    const startTime = performance.now();

    try {
      // Validate before saving
      const validation = ValidationService.validatePhraseArray(phrases);
      if (!validation.isValid) {
        throw new Error(`Validation failed: ${validation.errors.join(', ')}`);
      }

      await this._wrapChromeOperation(callback => {
        chrome.storage.sync.set({ [this.storageKey]: phrases }, callback);
      });

      logger.logPerformance('savePhrases', startTime);
      logger.info(`Saved ${phrases.length} phrases`);

      return true;
    } catch (error) {
      logger.error('Failed to save phrases', error);
      throw error;
    }
  }

  /**
   * Add a new phrase with validation and events
   * @param {string} title - Phrase title
   * @param {string} content - Phrase content
   * @returns {Promise<Phrase>} Added phrase
   */
  async addPhrase(title, content) {
    try {
      // Validate input
      const validation = ValidationService.validatePhrase(title, content);
      if (!validation.isValid) {
        throw new Error(validation.errors.join(', '));
      }

      const phrases = await this.loadPhrases();
      const newPhrase = {
        id: this.generateId(),
        title: String(title).trim(),
        content: String(content).trim()
      };

      const updated = [...phrases, newPhrase];
      await this.savePhrases(updated);

      // Emit event
      eventBus.emit('phrase:added', { phrase: newPhrase, allPhrases: updated });

      logger.info('Phrase added successfully', { id: newPhrase.id, title: newPhrase.title });
      return newPhrase;
    } catch (error) {
      logger.error('Failed to add phrase', error);
      throw error;
    }
  }

  /**
   * Update an existing phrase
   * @param {string} id - Phrase ID
   * @param {string} title - New title
   * @param {string} content - New content
   * @returns {Promise<Phrase>} Updated phrase
   */
  async updatePhrase(id, title, content) {
    try {
      // Validate ID
      const idValidation = ValidationService.validateId(id);
      if (!idValidation.isValid) {
        throw new Error(idValidation.errors.join(', '));
      }

      // Validate phrase data
      const validation = ValidationService.validatePhrase(title, content);
      if (!validation.isValid) {
        throw new Error(validation.errors.join(', '));
      }

      const phrases = await this.loadPhrases();
      const phraseIndex = phrases.findIndex(p => p.id === id);

      if (phraseIndex === -1) {
        throw new Error('Фраза не найдена');
      }

      const oldPhrase = phrases[phraseIndex];
      const updatedPhrase = {
        ...oldPhrase,
        title: String(title).trim(),
        content: String(content).trim()
      };

      phrases[phraseIndex] = updatedPhrase;
      await this.savePhrases(phrases);

      // Emit event
      eventBus.emit('phrase:updated', {
        phrase: updatedPhrase,
        oldPhrase,
        allPhrases: phrases
      });

      logger.info('Phrase updated successfully', { id, title: updatedPhrase.title });
      return updatedPhrase;
    } catch (error) {
      logger.error('Failed to update phrase', error);
      throw error;
    }
  }

  /**
   * Delete a phrase
   * @param {string} id - Phrase ID
   * @returns {Promise<boolean>} True if successful
   */
  async deletePhrase(id) {
    try {
      const idValidation = ValidationService.validateId(id);
      if (!idValidation.isValid) {
        throw new Error(idValidation.errors.join(', '));
      }

      const phrases = await this.loadPhrases();
      const phraseToDelete = phrases.find(p => p.id === id);

      if (!phraseToDelete) {
        throw new Error('Фраза не найдена');
      }

      const updated = phrases.filter(p => p.id !== id);
      await this.savePhrases(updated);

      // Emit event
      eventBus.emit('phrase:deleted', {
        phrase: phraseToDelete,
        allPhrases: updated
      });

      logger.info('Phrase deleted successfully', { id });
      return true;
    } catch (error) {
      logger.error('Failed to delete phrase', error);
      throw error;
    }
  }

  /**
   * Move phrase up in order
   * @param {string} id - Phrase ID
   * @returns {Promise<boolean>} True if successful
   */
  async movePhraseUp(id) {
    try {
      const idValidation = ValidationService.validateId(id);
      if (!idValidation.isValid) {
        throw new Error(idValidation.errors.join(', '));
      }

      const phrases = await this.loadPhrases();
      const currentIndex = phrases.findIndex(p => p.id === id);

      if (currentIndex === -1) {
        throw new Error('Фраза не найдена');
      }

      if (currentIndex === 0) {
        return false; // Already at top
      }

      // Swap with previous phrase
      const newPhrases = [...phrases];
      [newPhrases[currentIndex], newPhrases[currentIndex - 1]] = [
        newPhrases[currentIndex - 1],
        newPhrases[currentIndex]
      ];

      await this.savePhrases(newPhrases);

      // Emit event
      eventBus.emit('phrase:moved', {
        phraseId: id,
        direction: 'up',
        allPhrases: newPhrases
      });

      return true;
    } catch (error) {
      logger.error('Failed to move phrase up', error);
      throw error;
    }
  }

  /**
   * Move phrase down in order
   * @param {string} id - Phrase ID
   * @returns {Promise<boolean>} True if successful
   */
  async movePhraseDown(id) {
    try {
      const idValidation = ValidationService.validateId(id);
      if (!idValidation.isValid) {
        throw new Error(idValidation.errors.join(', '));
      }

      const phrases = await this.loadPhrases();
      const currentIndex = phrases.findIndex(p => p.id === id);

      if (currentIndex === -1) {
        throw new Error('Фраза не найдена');
      }

      if (currentIndex === phrases.length - 1) {
        return false; // Already at bottom
      }

      // Swap with next phrase
      const newPhrases = [...phrases];
      [newPhrases[currentIndex], newPhrases[currentIndex + 1]] = [
        newPhrases[currentIndex + 1],
        newPhrases[currentIndex]
      ];

      await this.savePhrases(newPhrases);

      // Emit event
      eventBus.emit('phrase:moved', {
        phraseId: id,
        direction: 'down',
        allPhrases: newPhrases
      });

      return true;
    } catch (error) {
      logger.error('Failed to move phrase down', error);
      throw error;
    }
  }

  /**
   * Reset to default phrases
   * @returns {Promise<Phrase[]>} Default phrases
   */
  async resetToDefault() {
    try {
      await this.savePhrases([...this.defaultPhrases]);

      // Emit event
      eventBus.emit('phrases:reset', { allPhrases: this.defaultPhrases });

      logger.info('Reset to default phrases');
      return this.defaultPhrases;
    } catch (error) {
      logger.error('Failed to reset to default', error);
      throw error;
    }
  }
}

// Create singleton instance
const storageService = new StorageService();

// Export functions for backward compatibility
export const loadPhrases = () => storageService.loadPhrases();
export const savePhrases = phrases => storageService.savePhrases(phrases);
export const addPhrase = (title, content) => storageService.addPhrase(title, content);
export const updatePhrase = (id, title, content) => storageService.updatePhrase(id, title, content);
export const deletePhrase = id => storageService.deletePhrase(id);
export const movePhraseUp = id => storageService.movePhraseUp(id);
export const movePhraseDown = id => storageService.movePhraseDown(id);
export const resetToDefault = () => storageService.resetToDefault();

// Export the class and instance for advanced usage
export { StorageService };
export default storageService;
