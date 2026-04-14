/**
 * PhraseList component - handles rendering and interactions for phrase list
 * @typedef {Object} Phrase
 * @property {string} id - Unique identifier
 * @property {string} title - Phrase title
 * @property {string} content - Phrase content
 */

import { UI_CONFIG } from '../constants/config.js';
import { logger } from '../core/Logger.js';
import { eventBus } from '../core/EventBus.js';

// SVG icons as constants
const CHECK_SVG = `<svg width="14" height="14" viewBox="0 0 16 16" fill="none">
  <path d="M13.3334 4L6.00002 11.3333L2.66669 8" stroke="currentColor"
    stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const MOVE_UP_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none">
  <path d="M7 14l5-5 5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const MOVE_DOWN_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none">
  <path d="M7 10l5 5 5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const EDIT_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none">
  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"
    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"
    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const DELETE_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none">
  <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z"
    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

class PhraseList {
  constructor(container, handlers = {}) {
    this.container = container;
    this.handlers = {
      onCopy: handlers.onCopy || (() => {}),
      onMoveUp: handlers.onMoveUp || (() => {}),
      onMoveDown: handlers.onDown || (() => {}),
      onEdit: handlers.onEdit || (() => {}),
      onDelete: handlers.onDelete || (() => {})
    };

    this.currentPhrases = [];
    this.copiedPhraseId = null;
    this.listElement = null;

    this.setupEventListeners();
  }

  /**
   * Setup event listeners for component
   */
  setupEventListeners() {
    // Listen for phrase copied events to update UI
    eventBus.on('phrase:copied', data => {
      this.setCopiedState(data.phraseId || null);
    });
  }

  /**
   * Render phrase list with optimized updates
   * @param {Phrase[]} phrases - Array of phrases to render
   */
  render(phrases) {
    const startTime = performance.now();

    this.currentPhrases = [...phrases];

    if (phrases.length === 0) {
      this.renderEmptyState();
      return;
    }

    this.renderList(phrases);

    logger.logPerformance('PhraseList.render', startTime);
    logger.debug(`Rendered ${phrases.length} phrases`);
  }

  /**
   * Render empty state
   */
  renderEmptyState() {
    this.container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon">📝</div>
        <div class="empty-state__text">Нет фраз. Добавьте первую!</div>
        <div class="empty-state__hint">Нажмите "Добавить" чтобы создать новую фразу</div>
      </div>
    `;
  }

  /**
   * Render the actual list
   * @param {Phrase[]} phrases - Array of phrases
   */
  renderList(phrases) {
    // Create list element if it doesn't exist
    if (!this.listElement) {
      this.listElement = document.createElement('ul');
      this.listElement.className = 'phrase-list';
      this.container.appendChild(this.listElement);
    }

    // Use document fragment for better performance
    const fragment = document.createDocumentFragment();

    phrases.forEach((phrase, index) => {
      const li = this.createPhraseItem(phrase, index);
      fragment.appendChild(li);
    });

    // Clear and append new content
    this.listElement.innerHTML = '';
    this.listElement.appendChild(fragment);

    // Setup event delegation
    this.setupEventDelegation();
  }

  /**
   * Create a single phrase item element
   * @param {Phrase} phrase - Phrase object
   * @param {number} index - Index in the list
   * @returns {HTMLElement} List item element
   */
  createPhraseItem(phrase, index) {
    const li = document.createElement('li');
    li.className = 'phrase-item';
    li.dataset.id = phrase.id;

    // Add copied state if needed
    if (this.copiedPhraseId === phrase.id) {
      li.classList.add('phrase-item--copied');
    }

    const isFirst = index === 0;
    const isLast = index === this.currentPhrases.length - 1;

    li.innerHTML = `
      <button class="phrase-item__copy" type="button" title="Копировать">
        <span class="phrase-item__title">${this.escapeHtml(phrase.title)}</span>
        <span class="phrase-item__preview">${this.escapeHtml(
          phrase.content.substring(0, 55) + (phrase.content.length > 55 ? '…' : '')
        )}</span>
      </button>
      <div class="phrase-item__actions">
        <button class="phrase-item__move-up" type="button" title="Переместить вверх" 
                ${isFirst ? 'disabled' : ''} data-action="move-up">
          ${MOVE_UP_SVG}
        </button>
        <button class="phrase-item__move-down" type="button" title="Переместить вниз" 
                ${isLast ? 'disabled' : ''} data-action="move-down">
          ${MOVE_DOWN_SVG}
        </button>
        <button class="phrase-item__edit" type="button" title="Редактировать" data-action="edit">
          ${EDIT_SVG}
        </button>
        <button class="phrase-item__delete" type="button" title="Удалить" data-action="delete">
          ${DELETE_SVG}
        </button>
      </div>
      <div class="phrase-item__feedback">${CHECK_SVG}</div>
    `;

    return li;
  }

  /**
   * Setup event delegation for the list
   */
  setupEventDelegation() {
    if (this.listElement) {
      this.listElement.addEventListener('click', this.handleListClick.bind(this));
    }
  }

  /**
   * Handle click events on the list
   * @param {Event} event - Click event
   */
  handleListClick(event) {
    const phraseItem = event.target.closest('.phrase-item');
    if (!phraseItem) {
      return;
    }

    const phraseId = phraseItem.dataset.id;
    const action = event.target.dataset.action;
    const copyBtn = event.target.closest('.phrase-item__copy');

    if (copyBtn) {
      this.handleCopy(phraseId, phraseItem);
      return;
    }

    switch (action) {
      case 'move-up':
        this.handleMoveUp(phraseId);
        break;
      case 'move-down':
        this.handleMoveDown(phraseId);
        break;
      case 'edit':
        this.handleEdit(phraseId);
        break;
      case 'delete':
        this.handleDelete(phraseId);
        break;
    }
  }

  /**
   * Handle copy action
   * @param {string} id - Phrase ID
   * @param {HTMLElement} element - Phrase item element
   */
  handleCopy(id, element) {
    // Remove copied class from all items
    this.container.querySelectorAll('.phrase-item--copied').forEach(item => {
      item.classList.remove('phrase-item--copied');
    });

    // Add copied class to current item
    element.classList.add('phrase-item--copied');
    this.copiedPhraseId = id;

    // Call handler
    this.handlers.onCopy(id, element);

    // Remove copied state after delay
    setTimeout(() => {
      if (this.copiedPhraseId === id) {
        element.classList.remove('phrase-item--copied');
        this.copiedPhraseId = null;
      }
    }, UI_CONFIG.ANIMATION_DURATION.SLOW * 10);
  }

  /**
   * Handle move up action
   * @param {string} id - Phrase ID
   */
  handleMoveUp(id) {
    this.handlers.onMoveUp(id);
  }

  /**
   * Handle move down action
   * @param {string} id - Phrase ID
   */
  handleMoveDown(id) {
    this.handlers.onMoveDown(id);
  }

  /**
   * Handle edit action
   * @param {string} id - Phrase ID
   */
  handleEdit(id) {
    this.handlers.onEdit(id);
  }

  /**
   * Handle delete action
   * @param {string} id - Phrase ID
   */
  handleDelete(id) {
    this.handlers.onDelete(id);
  }

  /**
   * Set copied state for a phrase
   * @param {string|null} phraseId - Phrase ID or null to clear
   */
  setCopiedState(phraseId) {
    // Remove copied class from all items
    this.container.querySelectorAll('.phrase-item--copied').forEach(item => {
      item.classList.remove('phrase-item--copied');
    });

    // Add copied class to specific item
    if (phraseId) {
      const item = this.container.querySelector(`[data-id="${phraseId}"]`);
      if (item) {
        item.classList.add('phrase-item--copied');
      }
    }

    this.copiedPhraseId = phraseId;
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
    if (this.listElement) {
      this.listElement.removeEventListener('click', this.handleListClick);
    }
    this.container.innerHTML = '';
    this.currentPhrases = [];
    this.copiedPhraseId = null;
  }
}

export default PhraseList;
