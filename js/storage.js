// Storage module for managing phrases data
// Follows best practices with proper error handling and validation
class StorageManager {
  constructor() {
    this.STORAGE_KEY = 'phrases';
    this.DEFAULT_PHRASES = [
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
   * Validate phrase data
   * @param {string} title - Phrase title
   * @param {string} content - Phrase content
   * @returns {boolean} True if valid
   */
  validatePhrase(title, content) {
    const titleStr = String(title || '').trim();
    const contentStr = String(content || '').trim();

    if (!titleStr || titleStr.length > 100) {
      throw new Error('Название должно быть от 1 до 100 символов');
    }

    if (!contentStr || contentStr.length > 1000) {
      throw new Error('Текст фразы должен быть от 1 до 1000 символов');
    }

    return true;
  }

  /**
   * Load phrases from localStorage as fallback
   * @returns {Promise<Array>} Array of phrases
   */
  loadFromLocalStorage() {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      const phrases = stored ? JSON.parse(stored) : null;
      
      if (!phrases || !Array.isArray(phrases) || phrases.length === 0) {
        console.info('No phrases in localStorage, using defaults');
        // Save defaults to localStorage
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.DEFAULT_PHRASES));
        return this.DEFAULT_PHRASES;
      }
      
      return phrases;
    } catch (error) {
      console.error('Error loading from localStorage:', error);
      return this.DEFAULT_PHRASES;
    }
  }

  /**
   * Load phrases from storage with error handling
   * @returns {Promise<Array>} Array of phrases
   */
  async loadPhrases() {
    try {
      // Check if Chrome API is available
      if (!window.chrome || !window.chrome.storage || !window.chrome.storage.sync) {
        console.warn('Chrome storage API not available, using localStorage fallback');
        return this.loadFromLocalStorage();
      }

      const result = await new Promise((resolve, reject) => {
        chrome.storage.sync.get([this.STORAGE_KEY], result => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve(result);
          }
        });
      });

      const phrases = result[this.STORAGE_KEY];

      if (!phrases || !Array.isArray(phrases) || phrases.length === 0) {
        await this.savePhrases(this.DEFAULT_PHRASES);
        return this.DEFAULT_PHRASES;
      }

      // Validate loaded phrases
      const validPhrases = phrases.filter(
        phrase =>
          phrase &&
          typeof phrase.id === 'string' &&
          typeof phrase.title === 'string' &&
          typeof phrase.content === 'string'
      );

      if (validPhrases.length !== phrases.length) {
        await this.savePhrases(validPhrases);
      }

      return validPhrases;
    } catch (error) {
      console.error('Error loading phrases:', error);
      return this.DEFAULT_PHRASES;
    }
  }

  /**
   * Save phrases to localStorage as fallback
   * @param {Array} phrases - Array of phrases to save
   * @returns {Promise<boolean>} True if successful
   */
  saveToLocalStorage(phrases) {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(phrases));
      console.log('Phrases saved to localStorage');
      return true;
    } catch (error) {
      console.error('Error saving to localStorage:', error);
      throw error;
    }
  }

  /**
   * Save phrases to storage with error handling
   * @param {Array} phrases - Array of phrases to save
   * @returns {Promise<boolean>} True if successful
   */
  async savePhrases(phrases) {
    try {
      if (!Array.isArray(phrases)) {
        throw new Error('Phrases must be an array');
      }

      // Check if Chrome API is available
      if (!window.chrome || !window.chrome.storage || !window.chrome.storage.sync) {
        console.warn('Chrome storage API not available, using localStorage fallback');
        return this.saveToLocalStorage(phrases);
      }

      await new Promise((resolve, reject) => {
        chrome.storage.sync.set({ [this.STORAGE_KEY]: phrases }, () => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve();
          }
        });
      });

      return true;
    } catch (error) {
      console.error('Error saving phrases:', error);
      throw error;
    }
  }

  /**
   * Add a new phrase with validation
   * @param {string} title - Phrase title
   * @param {string} content - Phrase content
   * @returns {Promise<Object>} Added phrase
   */
  async addPhrase(title, content) {
    try {
      this.validatePhrase(title, content);

      const phrases = await this.loadPhrases();
      const newPhrase = {
        id: this.generateId(),
        title: String(title).trim(),
        content: String(content).trim()
      };

      const updated = [...phrases, newPhrase];
      await this.savePhrases(updated);

      return newPhrase;
    } catch (error) {
      console.error('Error adding phrase:', error);
      throw error;
    }
  }

  /**
   * Update an existing phrase
   * @param {string} id - Phrase ID
   * @param {string} title - New title
   * @param {string} content - New content
   * @returns {Promise<Object>} Updated phrase
   */
  async updatePhrase(id, title, content) {
    try {
      if (!id || typeof id !== 'string') {
        throw new Error('ID фразы обязателен');
      }

      this.validatePhrase(title, content);

      const phrases = await this.loadPhrases();
      const phraseIndex = phrases.findIndex(p => p.id === id);

      if (phraseIndex === -1) {
        throw new Error('Фраза не найдена');
      }

      phrases[phraseIndex] = {
        ...phrases[phraseIndex],
        title: String(title).trim(),
        content: String(content).trim()
      };

      await this.savePhrases(phrases);
      return phrases[phraseIndex];
    } catch (error) {
      console.error('Error updating phrase:', error);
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
      if (!id || typeof id !== 'string') {
        throw new Error('ID фразы обязателен');
      }

      const phrases = await this.loadPhrases();
      const initialLength = phrases.length;
      const updated = phrases.filter(p => p.id !== id);

      if (updated.length === initialLength) {
        throw new Error('Фраза не найдена');
      }

      await this.savePhrases(updated);
      return true;
    } catch (error) {
      console.error('Error deleting phrase:', error);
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
      if (!id || typeof id !== 'string') {
        throw new Error('ID фразы обязателен');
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
      return true;
    } catch (error) {
      console.error('Error moving phrase up:', error);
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
      if (!id || typeof id !== 'string') {
        throw new Error('ID фразы обязателен');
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
      return true;
    } catch (error) {
      console.error('Error moving phrase down:', error);
      throw error;
    }
  }

  /**
   * Reset to default phrases
   * @returns {Promise<Array>} Default phrases
   */
  async resetToDefault() {
    try {
      await this.savePhrases([...this.DEFAULT_PHRASES]);
      return this.DEFAULT_PHRASES;
    } catch (error) {
      console.error('Error resetting to default:', error);
      throw error;
    }
  }
}

// Create singleton instance
const storageManager = new StorageManager();

// Make functions globally available for browser extension
window.loadPhrases = () => storageManager.loadPhrases();
window.savePhrases = phrases => storageManager.savePhrases(phrases);
window.addPhrase = (title, content) => storageManager.addPhrase(title, content);
window.updatePhrase = (id, title, content) => storageManager.updatePhrase(id, title, content);
window.deletePhrase = id => storageManager.deletePhrase(id);
window.movePhraseUp = id => storageManager.movePhraseUp(id);
window.movePhraseDown = id => storageManager.movePhraseDown(id);
window.resetToDefault = () => storageManager.resetToDefault();

// Export the class for advanced usage
window.StorageManager = StorageManager;
