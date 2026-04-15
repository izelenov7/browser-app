/**
 * Main application module
 * Coordinates all functionality and handles user interactions
 * Uses global functions defined in other modules for browser extension compatibility
 */

class PhraseApp {
  constructor() {
    this.phrases = [];
    this.activeItem = null;
    this.isModalOpen = false;

    // DOM elements
    this.phraseListContainer = document.getElementById('phraseList');
    this.addFormContainer = document.getElementById('addFormContainer');
    this.modal = document.getElementById('modal');
    this.notification = document.getElementById('notification');
    this.addBtn = document.getElementById('addBtn');

    this.init();
  }

  async init() {
    try {
      console.log('Initializing PhraseApp...');
      console.log('Chrome API available:', !!window.chrome);
      console.log('Chrome storage available:', !!(window.chrome && window.chrome.storage));

      // Show loading state
      showLoadingState(this.phraseListContainer);

      // Load initial data
      await this.loadPhrases();

      // Set up event listeners
      this.setupEventListeners();

      // Initial render
      this.render();

      console.log('PhraseApp initialized successfully');
    } catch (error) {
      console.error('Error initializing app:', error);
      console.error('Error details:', error.stack);
      showErrorState(this.phraseListContainer, 'Ошибка инициализации приложения', () =>
        this.init()
      );
    }
  }

  async loadPhrases() {
    try {
      this.phrases = await loadPhrases();
    } catch (error) {
      console.error('Error loading phrases:', error);
      this.showError('Ошибка загрузки фраз');
      this.phrases = [];
    }
  }

  setupEventListeners() {
    // Add button click
    if (this.addBtn) {
      this.addBtn.addEventListener('click', () => this.toggleAddForm());
    }

    // Keyboard shortcuts
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && this.isModalOpen) {
        this.closeModal();
      }
    });
  }

  render() {
    // Render phrase list
    renderPhraseList(this.phraseListContainer, this.phrases, {
      onCopy: (id, element) => this.handleCopy(id, element),
      onMoveUp: id => this.handleMoveUp(id),
      onMoveDown: id => this.handleMoveDown(id),
      onEdit: id => this.handleEdit(id),
      onDelete: id => this.handleDelete(id)
    });

    // Render add form only if it doesn't exist yet
    if (!document.getElementById('addForm')) {
      renderAddForm(this.addFormContainer, {
        onAdd: (title, content) => this.handleAdd(title, content)
      });
    }
  }

  async handleCopy(id, element) {
    try {
      const phrase = this.phrases.find(p => p.id === id);
      if (!phrase) {
        this.showError('Фраза не найдена');
        return;
      }

      // Remove copied class from all other items
      document.querySelectorAll('.phrase-item--copied').forEach(item => {
        item.classList.remove('phrase-item--copied');
      });

      const success = await copyToClipboard(phrase.content);

      if (success) {
        // Show visual feedback only for current item
        element.classList.add('phrase-item--copied');
        showNotification(this.notification, 'Скопировано!', 'success');

        // Remove feedback after delay
        setTimeout(() => {
          element.classList.remove('phrase-item--copied');
        }, 2000);
      } else {
        showNotification(this.notification, 'Ошибка копирования', 'error');
      }
    } catch (error) {
      console.error('Error copying phrase:', error);
      showNotification(this.notification, 'Ошибка копирования', 'error');
    }
  }

  async handleEdit(id) {
    try {
      const phrase = this.phrases.find(p => p.id === id);
      if (!phrase) {
        this.showError('Фраза не найдена');
        return;
      }

      this.showEditModal(phrase);
    } catch (error) {
      console.error('Error editing phrase:', error);
      this.showError('Ошибка редактирования');
    }
  }

  async handleMoveUp(id) {
    try {
      const phrase = this.phrases.find(p => p.id === id);
      if (!phrase) {
        showNotification(this.notification, 'Фраза не найдена', 'error');
        return;
      }

      const success = await movePhraseUp(id);
      if (success) {
        await this.loadPhrases();
        this.render();
        showNotification(this.notification, 'Фраза перемещена вверх', 'success');
      }
    } catch (error) {
      console.error('Error moving phrase up:', error);
      showNotification(this.notification, `Ошибка перемещения: ${error.message}`, 'error');
    }
  }

  async handleMoveDown(id) {
    try {
      const phrase = this.phrases.find(p => p.id === id);
      if (!phrase) {
        showNotification(this.notification, 'Фраза не найдена', 'error');
        return;
      }

      const success = await movePhraseDown(id);
      if (success) {
        await this.loadPhrases();
        this.render();
        showNotification(this.notification, 'Фраза перемещена вниз', 'success');
      }
    } catch (error) {
      console.error('Error moving phrase down:', error);
      showNotification(this.notification, `Ошибка перемещения: ${error.message}`, 'error');
    }
  }

  async handleDelete(id) {
    try {
      const phrase = this.phrases.find(p => p.id === id);
      if (!phrase) {
        showNotification(this.notification, 'Фраза не найдена', 'error');
        return;
      }

      // Ask for confirmation before deleting
      const confirmed = confirm(`Вы уверены, что хотите удалить фразу "${phrase.title}"?`);
      if (!confirmed) {
        return;
      }

      console.log('Deleting phrase:', phrase);
      await deletePhrase(id);
      console.log('Phrase deleted successfully');

      await this.loadPhrases();
      console.log('Phrases reloaded:', this.phrases.length);

      this.render();
      showNotification(this.notification, 'Фраза удалена', 'success');
    } catch (error) {
      console.error('Error deleting phrase:', error);
      showNotification(this.notification, `Ошибка удаления: ${error.message}`, 'error');
    }
  }

  async handleAdd(title, content) {
    try {
      // Validate form data
      const errors = validateForm(title, content);
      if (errors.length > 0) {
        const form = document.getElementById('addForm');
        showFormErrors(form, errors);
        return;
      }

      await addPhrase(title, content);
      await this.loadPhrases();
      this.render();
      showNotification(this.notification, 'Фраза добавлена', 'success');

      // Hide form after successful addition
      const form = document.getElementById('addForm');
      if (form) {
        form.classList.add('hidden');
      }

      this.addBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        Добавить
      `;
      this.addBtn.style.background = '';
      this.addBtn.style.color = '';
      this.addBtn.style.borderColor = '';
    } catch (error) {
      console.error('Error adding phrase:', error);
      showNotification(this.notification, error.message || 'Ошибка добавления', 'error');
    }
  }

  async handleUpdate(id, title, content) {
    try {
      // Validate form data
      const errors = validateForm(title, content);
      if (errors.length > 0) {
        const form = this.modal.querySelector('form');
        showFormErrors(form, errors);
        return;
      }

      await updatePhrase(id, title, content);
      await this.loadPhrases();
      this.render();
      this.closeModal();
      showNotification(this.notification, 'Фраза обновлена', 'success');
    } catch (error) {
      console.error('Error updating phrase:', error);
      showNotification(this.notification, error.message || 'Ошибка обновления', 'error');
    }
  }

  toggleAddForm() {
    const form = document.getElementById('addForm');
    if (!form) {
      return;
    }

    const isHidden = form.classList.contains('hidden');

    if (isHidden) {
      form.classList.remove('hidden');
      this.addBtn.textContent = 'Отмена';
      this.addBtn.style.background =
        'linear-gradient(135deg, var(--color-danger) 0%, var(--color-danger-hover) 100%)';
      this.addBtn.style.color = 'var(--color-bg-primary)';
      this.addBtn.style.borderColor = 'var(--color-danger)';

      // Scroll to add form
      form.scrollIntoView({ behavior: 'smooth' });

      // Focus on title input
      setTimeout(() => {
        const titleInput = form.querySelector('input[name="title"]');
        if (titleInput) {
          titleInput.focus();
        }
      }, 100);
    } else {
      form.classList.add('hidden');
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

  showAddForm() {
    // Scroll to add form
    this.addFormContainer.scrollIntoView({ behavior: 'smooth' });

    // Focus on title input
    setTimeout(() => {
      const titleInput = this.addFormContainer.querySelector('input[name="title"]');
      if (titleInput) {
        titleInput.focus();
      }
    }, 100);
  }

  showEditModal(phrase) {
    this.isModalOpen = true;

    renderEditModal(this.modal, phrase, {
      onSave: (id, title, content) => this.handleUpdate(id, title, content),
      onCancel: () => this.closeModal()
    });

    // Focus on title input
    setTimeout(() => {
      const titleInput = this.modal.querySelector('input[name="title"]');
      if (titleInput) {
        titleInput.focus();
        titleInput.select();
      }
    }, 100);
  }

  closeModal() {
    this.isModalOpen = false;
    if (this.modal) {
      this.modal.innerHTML = '';
    }
  }

  showError(message) {
    showNotification(this.notification, message, 'error');
  }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  try {
    window.phraseApp = new PhraseApp();
  } catch (error) {
    console.error('Error starting app:', error);

    // Show fallback error message
    const notification = document.getElementById('notification');
    if (notification) {
      notification.textContent = 'Ошибка запуска приложения';
      notification.classList.add('notification--visible');
    }
  }
});

// Export for testing (global for browser extension)
window.PhraseApp = PhraseApp;
