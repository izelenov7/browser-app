/**
 * Main application controller with improved architecture
 * Coordinates all components and handles application state
 */

import { logger } from './Logger.js';
import { eventBus } from './EventBus.js';
import { copyToClipboard } from '../services/ClipboardService.js';
import {
  loadPhrases,
  addPhrase,
  updatePhrase,
  deletePhrase,
  movePhraseUp,
  movePhraseDown
} from '../services/StorageService.js';
import PhraseList from '../components/PhraseList.js';
import PhraseForm from '../components/PhraseForm.js';
import Modal from '../components/Modal.js';
import Notification from '../components/Notification.js';

class PhraseApp {
  constructor() {
    this.phrases = [];
    this.components = {};
    this.isInitialized = false;

    // DOM elements
    this.container = null;
    this.phraseListContainer = null;
    this.addFormContainer = null;
    this.modalContainer = null;
    this.notificationContainer = null;
    this.addBtn = null;

    this.init();
  }

  /**
   * Initialize the application
   */
  async init() {
    try {
      logger.info('Initializing PhraseApp');
      const startTime = performance.now();

      // Cache DOM elements
      this.cacheElements();

      // Setup global error handling
      this.setupErrorHandling();

      // Initialize components
      this.initializeComponents();

      // Load initial data
      await this.loadData();

      // Setup event listeners
      this.setupEventListeners();

      // Initial render
      this.render();

      this.isInitialized = true;
      logger.logPerformance('PhraseApp.init', startTime);
      logger.info('PhraseApp initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize PhraseApp', error);
      this.handleInitializationError(error);
    }
  }

  /**
   * Cache DOM elements for better performance
   */
  cacheElements() {
    this.phraseListContainer = document.getElementById('phraseList');
    this.addFormContainer = document.getElementById('addFormContainer');
    this.modalContainer = document.getElementById('modal');
    this.notificationContainer = document.getElementById('notification');
    this.addBtn = document.getElementById('addBtn');

    if (!this.container || !this.phraseListContainer || !this.addBtn) {
      throw new Error('Required DOM elements not found');
    }
  }

  /**
   * Setup global error handling
   */
  setupErrorHandling() {
    // Handle unhandled promise rejections
    window.addEventListener('unhandledrejection', event => {
      logger.error('Unhandled promise rejection', event.reason);
      this.showNotification('Произошла непредвиденная ошибка', 'error');
      event.preventDefault();
    });

    // Handle uncaught errors
    window.addEventListener('error', event => {
      logger.error('Uncaught error', {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno
      });
      this.showNotification('Произошла непредвиденная ошибка', 'error');
    });
  }

  /**
   * Initialize UI components
   */
  initializeComponents() {
    // Initialize notification component
    this.components.notification = new Notification(this.notificationContainer);

    // Initialize phrase list
    this.components.phraseList = new PhraseList(this.phraseListContainer, {
      onCopy: this.handleCopy.bind(this),
      onMoveUp: this.handleMoveUp.bind(this),
      onMoveDown: this.handleMoveDown.bind(this),
      onEdit: this.handleEdit.bind(this),
      onDelete: this.handleDelete.bind(this)
    });

    // Initialize add form
    this.components.addForm = new PhraseForm(this.addFormContainer, {
      mode: 'add',
      onSubmit: this.handleAdd.bind(this)
    });

    logger.debug('Components initialized');
  }

  /**
   * Load initial data
   */
  async loadData() {
    try {
      this.phrases = await loadPhrases();
      logger.info(`Loaded ${this.phrases.length} phrases`);
    } catch (error) {
      logger.error('Failed to load phrases', error);
      this.showNotification('Не удалось загрузить фразы', 'error');
      this.phrases = [];
    }
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Add button click
    if (this.addBtn) {
      this.addBtn.addEventListener('click', this.toggleAddForm.bind(this));
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', this.handleKeydown.bind(this));

    // Listen to storage events for cross-tab sync
    chrome.storage.onChanged.addListener(this.handleStorageChange.bind(this));

    // Listen to component events
    eventBus.on('phrase:added', this.handlePhraseAdded.bind(this));
    eventBus.on('phrase:updated', this.handlePhraseUpdated.bind(this));
    eventBus.on('phrase:deleted', this.handlePhraseDeleted.bind(this));
    eventBus.on('phrase:moved', this.handlePhraseMoved.bind(this));
    eventBus.on('phrase:copied', this.handlePhraseCopied.bind(this));

    logger.debug('Event listeners setup completed');
  }

  /**
   * Handle keyboard shortcuts
   * @param {KeyboardEvent} event - Keyboard event
   */
  handleKeydown(event) {
    // Escape key - close modal or hide form
    if (event.key === 'Escape') {
      if (this.components.modal) {
        this.components.modal.close();
      } else if (this.components.addForm.isVisible) {
        this.toggleAddForm();
      }
    }

    // Ctrl/Cmd + N - add new phrase
    if ((event.ctrlKey || event.metaKey) && event.key === 'n') {
      event.preventDefault();
      if (!this.components.addForm.isVisible) {
        this.toggleAddForm();
      }
    }
  }

  /**
   * Handle storage changes from other tabs
   * @param {Object} changes - Storage changes
   */
  async handleStorageChange(changes) {
    if (changes.phrases) {
      logger.info('Storage changed, reloading phrases');
      await this.loadData();
      this.render();
    }
  }

  /**
   * Handle phrase added event
   * @param {Object} data - Event data
   */
  handlePhraseAdded(data) {
    this.phrases = data.allPhrases;
    this.render();
    this.showNotification('Фраза добавлена', 'success');
  }

  /**
   * Handle phrase updated event
   * @param {Object} data - Event data
   */
  handlePhraseUpdated(data) {
    this.phrases = data.allPhrases;
    this.render();
    this.showNotification('Фраза обновлена', 'success');
  }

  /**
   * Handle phrase deleted event
   * @param {Object} data - Event data
   */
  handlePhraseDeleted(data) {
    this.phrases = data.allPhrases;
    this.render();
    this.showNotification('Фраза удалена', 'success');
  }

  /**
   * Handle phrase moved event
   * @param {Object} data - Event data
   */
  handlePhraseMoved(data) {
    this.phrases = data.allPhrases;
    this.render();
    const direction = data.direction === 'up' ? 'вверх' : 'вниз';
    this.showNotification(`Фраза перемещена ${direction}`, 'success');
  }

  /**
   * Handle phrase copied event
   * @param {Object} _data - Event data
   */
  handlePhraseCopied(_data) {
    this.showNotification('Скопировано!', 'success');
  }

  /**
   * Handle copy action
   * @param {string} id - Phrase ID
   * @param {HTMLElement} _element - DOM element
   */
  async handleCopy(id, _element) {
    try {
      const phrase = this.phrases.find(p => p.id === id);
      if (!phrase) {
        this.showNotification('Фраза не найдена', 'error');
        return;
      }

      const success = await copyToClipboard(phrase.content);

      if (!success) {
        this.showNotification('Ошибка копирования', 'error');
      }
    } catch (error) {
      logger.error('Error copying phrase', error);
      this.showNotification('Ошибка копирования', 'error');
    }
  }

  /**
   * Handle move up action
   * @param {string} id - Phrase ID
   */
  async handleMoveUp(id) {
    try {
      await movePhraseUp(id);
    } catch (error) {
      logger.error('Error moving phrase up', error);
      this.showNotification(error.message || 'Ошибка перемещения', 'error');
    }
  }

  /**
   * Handle move down action
   * @param {string} id - Phrase ID
   */
  async handleMoveDown(id) {
    try {
      await movePhraseDown(id);
    } catch (error) {
      logger.error('Error moving phrase down', error);
      this.showNotification(error.message || 'Ошибка перемещения', 'error');
    }
  }

  /**
   * Handle edit action
   * @param {string} id - Phrase ID
   */
  handleEdit(id) {
    const phrase = this.phrases.find(p => p.id === id);
    if (!phrase) {
      this.showNotification('Фраза не найдена', 'error');
      return;
    }

    this.showEditModal(phrase);
  }

  /**
   * Handle delete action
   * @param {string} id - Phrase ID
   */
  async handleDelete(id) {
    const phrase = this.phrases.find(p => p.id === id);
    if (!phrase) {
      this.showNotification('Фраза не найдена', 'error');
      return;
    }

    // Show confirmation modal
    this.showDeleteConfirmation(phrase);
  }

  /**
   * Handle add form submission
   * @param {string} title - Phrase title
   * @param {string} content - Phrase content
   */
  async handleAdd(title, content) {
    try {
      await addPhrase(title, content);
      this.components.addForm.setVisible(false);
      this.updateAddButton();
    } catch (error) {
      logger.error('Error adding phrase', error);
      this.showNotification(error.message || 'Ошибка добавления', 'error');
    }
  }

  /**
   * Handle edit form submission
   * @param {string} id - Phrase ID
   * @param {string} title - New title
   * @param {string} content - New content
   */
  async handleEditSubmit(id, title, content) {
    try {
      await updatePhrase(id, title, content);
      this.closeModal();
    } catch (error) {
      logger.error('Error updating phrase', error);
      this.showNotification(error.message || 'Ошибка обновления', 'error');
    }
  }

  /**
   * Toggle add form visibility
   */
  toggleAddForm() {
    const isVisible = this.components.addForm.isVisible;

    this.components.addForm.setVisible(!isVisible);
    this.updateAddButton();
  }

  /**
   * Update add button state
   */
  updateAddButton() {
    if (!this.addBtn) {
      return;
    }

    const isVisible = this.components.addForm.isVisible;

    if (isVisible) {
      this.addBtn.textContent = 'Отмена';
      this.addBtn.style.background =
        'linear-gradient(135deg, var(--color-danger) 0%, var(--color-danger-hover) 100%)';
      this.addBtn.style.color = 'var(--color-bg-primary)';
      this.addBtn.style.borderColor = 'var(--color-danger)';
    } else {
      this.addBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Добавить
      `;
      this.addBtn.style.background = '';
      this.addBtn.style.color = '';
      this.addBtn.style.borderColor = '';
    }
  }

  /**
   * Show edit modal
   * @param {Object} phrase - Phrase to edit
   */
  showEditModal(phrase) {
    // Create form content
    const formContainer = document.createElement('div');
    new PhraseForm(formContainer, {
      mode: 'edit',
      phrase,
      onSubmit: (title, content) => this.handleEditSubmit(phrase.id, title, content),
      onCancel: () => this.closeModal()
    });

    // Create modal
    this.components.modal = new Modal({
      title: 'Редактировать фразу',
      content: formContainer,
      closeOnOverlay: true,
      showCloseButton: true,
      onClose: () => {
        this.closeModal();
      }
    });

    this.components.modal.show();
  }

  /**
   * Show delete confirmation modal
   * @param {Object} phrase - Phrase to delete
   */
  showDeleteConfirmation(phrase) {
    const content = document.createElement('div');
    content.className = 'delete-confirmation';
    content.innerHTML = `
      <p class="delete-confirmation__text">
        Вы уверены, что хотите удалить фразу "<strong>${this.escapeHtml(phrase.title)}</strong>"?
      </p>
      <p class="delete-confirmation__preview">
        ${this.escapeHtml(phrase.content.substring(0, 100))}${phrase.content.length > 100 ? '...' : ''}
      </p>
    `;

    this.components.modal = new Modal({
      title: 'Подтверждение удаления',
      content,
      closeOnOverlay: true,
      showCloseButton: true,
      confirmText: 'Удалить',
      cancelText: 'Отмена',
      onConfirm: async () => {
        try {
          await deletePhrase(phrase.id);
          this.closeModal();
        } catch (error) {
          logger.error('Error deleting phrase', error);
          this.showNotification(error.message || 'Ошибка удаления', 'error');
        }
      },
      onClose: () => {
        this.closeModal();
      }
    });

    this.components.modal.show();
  }

  /**
   * Close current modal
   */
  closeModal() {
    if (this.components.modal) {
      this.components.modal.destroy();
      this.components.modal = null;
    }
  }

  /**
   * Show notification
   * @param {string} message - Message text
   * @param {string} type - Notification type
   */
  showNotification(message, type = 'info') {
    if (this.components.notification) {
      this.components.notification.show(message, type);
    }
  }

  /**
   * Render application
   */
  render() {
    if (this.components.phraseList) {
      this.components.phraseList.render(this.phrases);
    }
  }

  /**
   * Handle initialization error
   * @param {Error} error - Initialization error
   */
  handleInitializationError(error) {
    logger.error('PhraseApp initialization failed', error);

    // Show error message in UI
    if (this.phraseListContainer) {
      this.phraseListContainer.innerHTML = `
        <div class="error-state">
          <div class="error-icon">⚠️</div>
          <div class="error-message">Ошибка инициализации приложения</div>
          <button class="error-retry-btn" onclick="location.reload()">
            Перезагрузить
          </button>
        </div>
      `;
    }

    // Show notification if possible
    this.showNotification('Ошибка инициализации приложения', 'error');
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
   * Destroy application and clean up
   */
  destroy() {
    // Destroy components
    Object.values(this.components).forEach(component => {
      if (component && typeof component.destroy === 'function') {
        component.destroy();
      }
    });

    // Clear event listeners
    document.removeEventListener('keydown', this.handleKeydown);

    // Clear references
    this.components = {};
    this.phrases = [];
    this.isInitialized = false;

    logger.info('PhraseApp destroyed');
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  try {
    window.phraseApp = new PhraseApp();
  } catch (error) {
    logger.error('Error starting PhraseApp', error);

    // Show fallback error message
    const notification = document.getElementById('notification');
    if (notification) {
      notification.textContent = 'Ошибка запуска приложения';
      notification.classList.add('notification--visible');
    }
  }
});

// Export for testing
export { PhraseApp };
