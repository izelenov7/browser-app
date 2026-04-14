/**
 * Modal component - handles modal dialogs
 * @typedef {Object} ModalOptions
 * @property {string} title - Modal title
 * @property {HTMLElement} content - Modal content
 * @property {Function} onClose - Close handler
 * @property {Function} onConfirm - Confirm handler
 * @property {boolean} closeOnOverlay - Whether clicking overlay closes modal
 * @property {boolean} showCloseButton - Whether to show close button
 */

import { UI_CONFIG } from '../constants/config.js';
import { logger } from '../core/Logger.js';

class Modal {
  constructor(options = {}) {
    this.options = {
      title: '',
      content: null,
      onClose: () => {},
      onConfirm: null,
      closeOnOverlay: true,
      showCloseButton: true,
      confirmText: 'OK',
      cancelText: 'Отмена',
      ...options
    };

    this.isOpen = false;
    this.modalElement = null;
    this.overlayElement = null;
    this.contentElement = null;
    this.focusableElements = [];
    this.previousFocus = null;

    this.createModal();
    this.setupEventListeners();
  }

  /**
   * Create modal DOM structure
   */
  createModal() {
    // Create modal container
    this.modalElement = document.createElement('div');
    this.modalElement.className = 'modal';
    this.modalElement.setAttribute('role', 'dialog');
    this.modalElement.setAttribute('aria-modal', 'true');
    this.modalElement.setAttribute('aria-labelledby', 'modal-title');

    // Create overlay
    this.overlayElement = document.createElement('div');
    this.overlayElement.className = 'modal__overlay';

    // Create content container
    this.contentElement = document.createElement('div');
    this.contentElement.className = 'modal__content';
    this.contentElement.style.width = `${UI_CONFIG.MODAL_WIDTH}px`;

    this.renderContent();

    // Assemble modal
    this.overlayElement.appendChild(this.contentElement);
    this.modalElement.appendChild(this.overlayElement);

    // Add to body
    document.body.appendChild(this.modalElement);
  }

  /**
   * Render modal content
   */
  renderContent() {
    const hasTitle = this.options.title;
    const hasActions = this.options.onConfirm;

    this.contentElement.innerHTML = `
      ${
        hasTitle
          ? `
        <header class="modal__header">
          <h2 class="modal__title" id="modal-title">${this.escapeHtml(this.options.title)}</h2>
          ${
            this.options.showCloseButton
              ? `
            <button class="modal__close" type="button" aria-label="Закрыть">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
          `
              : ''
          }
        </header>
      `
          : ''
      }
      
      <main class="modal__body">
        ${this.options.content ? this.options.content.outerHTML : ''}
      </main>
      
      ${
        hasActions
          ? `
        <footer class="modal__actions">
          <button class="modal__btn modal__btn--cancel" type="button">
            ${this.escapeHtml(this.options.cancelText)}
          </button>
          <button class="modal__btn modal__btn--confirm" type="button">
            ${this.escapeHtml(this.options.confirmText)}
          </button>
        </footer>
      `
          : ''
      }
    `;

    // Store reference to inserted content
    if (this.options.content) {
      const insertedContent = this.contentElement.querySelector('.modal__body > *');
      if (insertedContent) {
        this.options.content = insertedContent;
      }
    }
  }

  /**
   * Setup event listeners
   */
  setupEventListeners() {
    // Overlay click
    if (this.options.closeOnOverlay) {
      this.overlayElement.addEventListener('click', e => {
        if (e.target === this.overlayElement) {
          this.close();
        }
      });
    }

    // Close button
    const closeBtn = this.contentElement.querySelector('.modal__close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.close());
    }

    // Action buttons
    const cancelBtn = this.contentElement.querySelector('.modal__btn--cancel');
    const confirmBtn = this.contentElement.querySelector('.modal__btn--confirm');

    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => this.close());
    }

    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => {
        if (this.options.onConfirm) {
          this.options.onConfirm();
        } else {
          this.close();
        }
      });
    }

    // Escape key
    this.handleKeydown = this.handleKeydown.bind(this);
    document.addEventListener('keydown', this.handleKeydown);
  }

  /**
   * Handle keyboard events
   * @param {KeyboardEvent} event - Keyboard event
   */
  handleKeydown(event) {
    if (!this.isOpen) {
      return;
    }

    switch (event.key) {
      case 'Escape':
        event.preventDefault();
        this.close();
        break;

      case 'Tab':
        event.preventDefault();
        this.trapFocus(event);
        break;
    }
  }

  /**
   * Trap focus within modal
   * @param {KeyboardEvent} event - Keyboard event
   */
  trapFocus(event) {
    this.updateFocusableElements();

    if (this.focusableElements.length === 0) {
      return;
    }

    const firstElement = this.focusableElements[0];
    const lastElement = this.focusableElements[this.focusableElements.length - 1];

    if (document.activeElement === lastElement) {
      firstElement.focus();
    } else {
      const currentIndex = this.focusableElements.indexOf(document.activeElement);
      const nextIndex = event.shiftKey
        ? (currentIndex - 1 + this.focusableElements.length) % this.focusableElements.length
        : (currentIndex + 1) % this.focusableElements.length;
      this.focusableElements[nextIndex].focus();
    }
  }

  /**
   * Update list of focusable elements
   */
  updateFocusableElements() {
    const focusableSelectors = [
      'button:not([disabled])',
      'input:not([disabled])',
      'select:not([disabled])',
      'textarea:not([disabled])',
      'a[href]',
      '[tabindex]:not([tabindex="-1"])'
    ];

    this.focusableElements = Array.from(
      this.contentElement.querySelectorAll(focusableSelectors.join(', '))
    ).filter(el => {
      // Filter out hidden elements
      const style = window.getComputedStyle(el);
      return style.display !== 'none' && style.visibility !== 'hidden';
    });
  }

  /**
   * Show modal
   */
  show() {
    if (this.isOpen) {
      return;
    }

    // Store current focus
    this.previousFocus = document.activeElement;

    // Add to DOM if not already there
    if (!this.modalElement.parentNode) {
      document.body.appendChild(this.modalElement);
    }

    // Show modal
    this.isOpen = true;
    document.body.style.overflow = 'hidden';

    requestAnimationFrame(() => {
      this.modalElement.classList.add('modal--visible');
    });

    // Focus first focusable element
    setTimeout(() => {
      this.updateFocusableElements();
      if (this.focusableElements.length > 0) {
        this.focusableElements[0].focus();
      }
    }, UI_CONFIG.ANIMATION_DURATION.BASE);

    logger.debug('Modal shown', { title: this.options.title });
  }

  /**
   * Hide modal
   */
  close() {
    if (!this.isOpen) {
      return;
    }

    this.isOpen = false;
    this.modalElement.classList.remove('modal--visible');
    document.body.style.overflow = '';

    // Restore focus
    if (this.previousFocus && this.previousFocus.focus) {
      this.previousFocus.focus();
    }

    // Call close handler
    this.options.onClose();

    // Remove from DOM after animation
    setTimeout(() => {
      if (this.modalElement.parentNode) {
        this.modalElement.parentNode.removeChild(this.modalElement);
      }
    }, UI_CONFIG.ANIMATION_DURATION.BASE);

    logger.debug('Modal closed', { title: this.options.title });
  }

  /**
   * Update modal content
   * @param {HTMLElement} content - New content
   */
  updateContent(content) {
    this.options.content = content;
    this.renderContent();
  }

  /**
   * Update modal title
   * @param {string} title - New title
   */
  updateTitle(title) {
    this.options.title = title;
    const titleElement = this.contentElement.querySelector('.modal__title');
    if (titleElement) {
      titleElement.textContent = title;
    }
  }

  /**
   * Check if modal is open
   * @returns {boolean} Whether modal is open
   */
  isOpenModal() {
    return this.isOpen;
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
   * Destroy modal and clean up
   */
  destroy() {
    this.close();

    // Remove event listeners
    document.removeEventListener('keydown', this.handleKeydown);

    // Remove from DOM
    if (this.modalElement.parentNode) {
      this.modalElement.parentNode.removeChild(this.modalElement);
    }

    // Clear references
    this.modalElement = null;
    this.overlayElement = null;
    this.contentElement = null;
    this.focusableElements = [];
    this.previousFocus = null;
  }
}

export default Modal;
