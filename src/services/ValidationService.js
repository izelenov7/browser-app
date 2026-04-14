/**
 * Validation service for phrase data
 * @typedef {Object} ValidationResult
 * @property {boolean} isValid - Whether validation passed
 * @property {string[]} errors - Array of error messages
 */

import { STORAGE_CONFIG } from '../constants/config.js';
import { logger } from '../core/Logger.js';

class ValidationService {
  /**
   * Validate phrase title and content
   * @param {string} title - Phrase title
   * @param {string} content - Phrase content
   * @returns {ValidationResult} Validation result
   */
  static validatePhrase(title, content) {
    const errors = [];

    // Title validation
    if (!title || typeof title !== 'string') {
      errors.push('Название обязательно');
    } else {
      const trimmedTitle = title.trim();
      if (trimmedTitle.length === 0) {
        errors.push('Название не может быть пустым');
      } else if (trimmedTitle.length > STORAGE_CONFIG.MAX_TITLE_LENGTH) {
        errors.push(`Название не должно превышать ${STORAGE_CONFIG.MAX_TITLE_LENGTH} символов`);
      }
    }

    // Content validation
    if (!content || typeof content !== 'string') {
      errors.push('Текст фразы обязателен');
    } else {
      const trimmedContent = content.trim();
      if (trimmedContent.length === 0) {
        errors.push('Текст фразы не может быть пустым');
      } else if (trimmedContent.length > STORAGE_CONFIG.MAX_CONTENT_LENGTH) {
        errors.push(
          `Текст фразы не должен превышать ${STORAGE_CONFIG.MAX_CONTENT_LENGTH} символов`
        );
      }
    }

    const isValid = errors.length === 0;

    if (!isValid) {
      logger.debug('Validation failed', { title, content, errors });
    }

    return { isValid, errors };
  }

  /**
   * Validate phrase ID
   * @param {string} id - Phrase ID
   * @returns {ValidationResult} Validation result
   */
  static validateId(id) {
    const errors = [];

    if (!id || typeof id !== 'string') {
      errors.push('ID фразы обязателен');
    } else if (id.trim().length === 0) {
      errors.push('ID фразы не может быть пустым');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate phrase object structure
   * @param {Object} phrase - Phrase object
   * @returns {ValidationResult} Validation result
   */
  static validatePhraseObject(phrase) {
    const errors = [];

    if (!phrase || typeof phrase !== 'object') {
      errors.push('Фраза должна быть объектом');
      return { isValid: false, errors };
    }

    // Check required fields
    const requiredFields = ['id', 'title', 'content'];
    for (const field of requiredFields) {
      if (!(field in phrase)) {
        errors.push(`Отсутствует обязательное поле: ${field}`);
      }
    }

    // Validate field types
    if (phrase.id && typeof phrase.id !== 'string') {
      errors.push('ID должен быть строкой');
    }

    if (phrase.title && typeof phrase.title !== 'string') {
      errors.push('Название должно быть строкой');
    }

    if (phrase.content && typeof phrase.content !== 'string') {
      errors.push('Содержимое должно быть строкой');
    }

    // Validate title and content using existing validation
    if (phrase.title && phrase.content) {
      const phraseValidation = this.validatePhrase(phrase.title, phrase.content);
      if (!phraseValidation.isValid) {
        errors.push(...phraseValidation.errors);
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate array of phrases
   * @param {Array} phrases - Array of phrases
   * @returns {ValidationResult} Validation result
   */
  static validatePhraseArray(phrases) {
    const errors = [];

    if (!Array.isArray(phrases)) {
      errors.push('Фразы должны быть массивом');
      return { isValid: false, errors };
    }

    // Check for duplicate IDs
    const ids = new Set();
    const duplicates = new Set();

    phrases.forEach((phrase, index) => {
      const validation = this.validatePhraseObject(phrase);

      if (!validation.isValid) {
        errors.push(`Фраза ${index}: ${validation.errors.join(', ')}`);
      }

      if (phrase.id) {
        if (ids.has(phrase.id)) {
          duplicates.add(phrase.id);
        } else {
          ids.add(phrase.id);
        }
      }
    });

    if (duplicates.size > 0) {
      errors.push(`Обнаружены дубликаты ID: ${Array.from(duplicates).join(', ')}`);
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }
}

export default ValidationService;
