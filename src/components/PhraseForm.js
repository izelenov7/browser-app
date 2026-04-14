/**
 * PhraseForm component - handles add/edit forms for phrases
 * @typedef {Object} Phrase
 * @property {string} id - Unique identifier
 * @property {string} title - Phrase title
 * @property {string} content - Phrase content
 */

import { UI_CONFIG, STORAGE_CONFIG } from '../constants/config.js';
import { logger } from '../core/Logger.js';
import ValidationService from '../services/ValidationService.js';

class PhraseForm {
  constructor(container, options = {}) {
    this.container = container;
    this.options = {
      mode: 'add', // 'add' or 'edit'
      onSubmit: options.onSubmit || (() => {}),
      onCancel: options.onCancel || (() => {}),
      phrase: options.phrase || null
    };

    this.formElement = null;
    this.isVisible = false;
    this.isSubmitting = false;

    this.render();
  }

  /**
   * Render the form
   */
  render() {
    const isEdit = this.options.mode === 'edit';
    const phrase = this.options.phrase;

    this.container.innerHTML = `
      <form class="${isEdit ? 'modal__form' : 'add-form'} ${!this.isVisible ? 'hidden' : ''}" 
            id="${isEdit ? 'editForm' : 'addForm'}">
        <div class="form-group">
          <label for="${isEdit ? 'editTitle' : 'addTitle'}" class="form-label">
            Название фразы
          </label>
          <input 
            class="${isEdit ? 'modal__input' : 'add-form__input'}" 
            type="text" 
            name="title"
            id="${isEdit ? 'editTitle' : 'addTitle'}"
            placeholder="Введите название фразы" 
            required 
            autocomplete="off"
            maxlength="${STORAGE_CONFIG.MAX_TITLE_LENGTH}"
            value="${isEdit && phrase ? this.escapeHtml(phrase.title) : ''}"
          />
          <div class="form-hint">
            <span class="char-counter" data-field="title">0</span>/${STORAGE_CONFIG.MAX_TITLE_LENGTH}
          </div>
        </div>
        
        <div class="form-group">
          <label for="${isEdit ? 'editContent' : 'addContent'}" class="form-label">
            Текст фразы
          </label>
          <textarea 
            class="${isEdit ? 'modal__textarea' : 'add-form__textarea'}" 
            name="content"
            id="${isEdit ? 'editContent' : 'addContent'}"
            placeholder="Введите текст фразы для копирования" 
            required 
            autocomplete="off"
            maxlength="${STORAGE_CONFIG.MAX_CONTENT_LENGTH}"
            rows="4"
          >${isEdit && phrase ? this.escapeHtml(phrase.content) : ''}</textarea>
          <div class="form-hint">
            <span class="char-counter" data-field="content">0</span>/${STORAGE_CONFIG.MAX_CONTENT_LENGTH}
          </div>
        </div>
        
        ${
          isEdit
            ? `
          <div class="modal__actions">
            <button class="modal__btn modal__btn--cancel" type="button" id="editCancel">
              Отмена
            </button>
            <button class="modal__btn modal__btn--save" type="submit" id="editSave">
              Сохранить
            </button>
          </div>
        `
            : `
          <button class="add-form__btn" type="submit">
            Добавить фразу
          </button>
        `
        }
        
        <div class="form-errors" id="${isEdit ? 'editErrors' : 'addErrors'}"></div>
      </form>
    `;

    this.formElement = this.container.querySelector('form');
    this.setupEventListeners();
    this.updateCharCounters();
  }

  /**
   * Setup event listeners for the form
   */
  setupEventListeners() {
    if (!this.formElement) {
      return;
    }

    // Form submission
    this.formElement.addEventListener('submit', this.handleSubmit.bind(this));

    // Character counters
    const inputs = this.formElement.querySelectorAll(
      'input[name="title"], textarea[name="content"]'
    );
    inputs.forEach(input => {
      input.addEventListener('input', this.updateCharCounters.bind(this));
    });

    // Cancel button (for edit mode)
    const cancelBtn = this.formElement.querySelector('#editCancel');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', this.handleCancel.bind(this));
    }

    // Focus on title input
    setTimeout(() => {
      const titleInput = this.formElement.querySelector('input[name="title"]');
      if (titleInput) {
        titleInput.focus();
        if (this.options.mode === 'edit') {
          titleInput.select();
        }
      }
    }, UI_CONFIG.ANIMATION_DURATION.BASE);
  }

  /**
   * Handle form submission
   * @param {Event} event - Submit event
   */
  async handleSubmit(event) {
    event.preventDefault();

    if (this.isSubmitting) {
      return;
    }

    const formData = new FormData(this.formElement);
    const title = formData.get('title')?.trim() || '';
    const content = formData.get('content')?.trim() || '';

    // Validate
    const validation = ValidationService.validatePhrase(title, content);
    if (!validation.isValid) {
      this.showErrors(validation.errors);
      return;
    }

    this.isSubmitting = true;
    this.setLoadingState(true);
    this.clearErrors();

    try {
      await this.options.onSubmit(title, content);

      // Reset form on success (for add mode)
      if (this.options.mode === 'add') {
        this.formElement.reset();
        this.updateCharCounters();
      }
    } catch (error) {
      logger.error('Form submission failed', error);
      this.showErrors([error.message || 'Произошла ошибка при сохранении']);
    } finally {
      this.isSubmitting = false;
      this.setLoadingState(false);
    }
  }

  /**
   * Handle cancel action
   */
  handleCancel() {
    this.options.onCancel();
  }

  /**
   * Show validation errors
   * @param {string[]} errors - Array of error messages
   */
  showErrors(errors) {
    const errorsContainer = this.formElement.querySelector('.form-errors');
    if (!errorsContainer) {
      return;
    }

    errorsContainer.innerHTML = errors
      .map(
        error => `
      <div class="form-error">
        <span class="form-error__icon">⚠️</span>
        <span class="form-error__text">${this.escapeHtml(error)}</span>
      </div>
    `
      )
      .join('');

    // Auto-hide errors after delay
    setTimeout(() => {
      this.clearErrors();
    }, STORAGE_CONFIG.NOTIFICATION_DURATION.ERROR);
  }

  /**
   * Clear validation errors
   */
  clearErrors() {
    const errorsContainer = this.formElement.querySelector('.form-errors');
    if (errorsContainer) {
      errorsContainer.innerHTML = '';
    }
  }

  /**
   * Update character counters
   */
  updateCharCounters() {
    const titleInput = this.formElement.querySelector('input[name="title"]');
    const contentInput = this.formElement.querySelector('textarea[name="content"]');

    if (titleInput) {
      const counter = this.formElement.querySelector('[data-field="title"]');
      if (counter) {
        counter.textContent = titleInput.value.length;

        // Add warning class if near limit
        const warningThreshold = STORAGE_CONFIG.MAX_TITLE_LENGTH * 0.9;
        if (titleInput.value.length > warningThreshold) {
          counter.classList.add('char-counter--warning');
        } else {
          counter.classList.remove('char-counter--warning');
        }
      }
    }

    if (contentInput) {
      const counter = this.formElement.querySelector('[data-field="content"]');
      if (counter) {
        counter.textContent = contentInput.value.length;

        // Add warning class if near limit
        const warningThreshold = STORAGE_CONFIG.MAX_CONTENT_LENGTH * 0.9;
        if (contentInput.value.length > warningThreshold) {
          counter.classList.add('char-counter--warning');
        } else {
          counter.classList.remove('char-counter--warning');
        }
      }
    }
  }

  /**
   * Set loading state for the form
   * @param {boolean} loading - Whether form is in loading state
   */
  setLoadingState(loading) {
    const submitBtn = this.formElement.querySelector('button[type="submit"]');
    if (!submitBtn) {
      return;
    }

    if (loading) {
      submitBtn.disabled = true;
      submitBtn.classList.add('loading');
      submitBtn.innerHTML = `
        <span class="loading-spinner"></span>
        ${this.options.mode === 'edit' ? 'Сохранение...' : 'Добавление...'}
      `;
    } else {
      submitBtn.disabled = false;
      submitBtn.classList.remove('loading');
      submitBtn.innerHTML = this.options.mode === 'edit' ? 'Сохранить' : 'Добавить фразу';
    }
  }

  /**
   * Show/hide the form
   * @param {boolean} visible - Whether form should be visible
   */
  setVisible(visible) {
    this.isVisible = visible;

    if (this.formElement) {
      if (visible) {
        this.formElement.classList.remove('hidden');
        // Focus on title input when showing
        setTimeout(() => {
          const titleInput = this.formElement.querySelector('input[name="title"]');
          if (titleInput) {
            titleInput.focus();
          }
        }, UI_CONFIG.ANIMATION_DURATION.BASE);
      } else {
        this.formElement.classList.add('hidden');
        this.clearErrors();
      }
    }
  }

  /**
   * Toggle form visibility
   */
  toggle() {
    this.setVisible(!this.isVisible);
  }

  /**
   * Reset form to initial state
   */
  reset() {
    if (this.formElement) {
      this.formElement.reset();
      this.clearErrors();
      this.updateCharCounters();
      this.setLoadingState(false);
      this.isSubmitting = false;
    }
  }

  /**
   * Update form with new phrase data (for edit mode)
   * @param {Phrase} phrase - Phrase data
   */
  updatePhrase(phrase) {
    this.options.phrase = phrase;

    if (this.formElement) {
      const titleInput = this.formElement.querySelector('input[name="title"]');
      const contentInput = this.formElement.querySelector('textarea[name="content"]');

      if (titleInput) {
        titleInput.value = phrase.title || '';
      }
      if (contentInput) {
        contentInput.value = phrase.content || '';
      }

      this.updateCharCounters();
    }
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
    if (this.formElement) {
      this.formElement.removeEventListener('submit', this.handleSubmit);
    }
    this.container.innerHTML = '';
  }
}

export default PhraseForm;
