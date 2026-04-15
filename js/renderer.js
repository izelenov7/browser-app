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

window.renderPhraseList = function(container, phrases, handlers) {
  container.innerHTML = '';

  if (phrases.length === 0) {
    container.innerHTML = '<div class="empty-state">Нет фраз. Добавьте первую!</div>';
    return;
  }

  const ul = document.createElement('ul');
  ul.className = 'phrase-list';

  phrases.forEach(phrase => {
    const li = document.createElement('li');
    li.className = 'phrase-item';
    li.dataset.id = phrase.id;

    const isFirst = phrases.indexOf(phrase) === 0;
    const isLast = phrases.indexOf(phrase) === phrases.length - 1;

    li.innerHTML = `
      <button class="phrase-item__copy" type="button" title="Копировать">
        <span class="phrase-item__title">${escapeHtml(phrase.title)}</span>
        <span class="phrase-item__preview">${escapeHtml(
          phrase.content.substring(0, 55) + (phrase.content.length > 55 ? '…' : '')
        )}</span>
      </button>
      <div class="phrase-item__actions">
        <button class="phrase-item__move-up" type="button" title="Переместить вверх" ${isFirst ? 'disabled' : ''}>
          ${MOVE_UP_SVG}
        </button>
        <button class="phrase-item__move-down" type="button" title="Переместить вниз" ${isLast ? 'disabled' : ''}>
          ${MOVE_DOWN_SVG}
        </button>
        <button class="phrase-item__edit" type="button" title="Редактировать">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"
              stroke="currentColor" stroke-width="2" stroke-linecap="round"
              stroke-linejoin="round"/>
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"
              stroke="currentColor" stroke-width="2" stroke-linecap="round"
              stroke-linejoin="round"/>
          </svg>
        </button>
        <button class="phrase-item__delete" type="button" title="Удалить">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z"
              stroke="currentColor" stroke-width="2" stroke-linecap="round"
              stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
      <div class="phrase-item__feedback">${CHECK_SVG}</div>
    `;

    ul.appendChild(li);
  });

  // Делегирование событий
  ul.addEventListener('click', e => {
    const copyBtn = e.target.closest('.phrase-item__copy');
    const editBtn = e.target.closest('.phrase-item__edit');
    const deleteBtn = e.target.closest('.phrase-item__delete');
    const moveUpBtn = e.target.closest('.phrase-item__move-up');
    const moveDownBtn = e.target.closest('.phrase-item__move-down');

    if (copyBtn) {
      const item = copyBtn.closest('.phrase-item');
      handlers.onCopy(item.dataset.id, item);
      return;
    }
    if (moveUpBtn) {
      const item = moveUpBtn.closest('.phrase-item');
      handlers.onMoveUp(item.dataset.id);
      return;
    }
    if (moveDownBtn) {
      const item = moveDownBtn.closest('.phrase-item');
      handlers.onMoveDown(item.dataset.id);
      return;
    }
    if (editBtn) {
      const item = editBtn.closest('.phrase-item');
      handlers.onEdit(item.dataset.id);
      return;
    }
    if (deleteBtn) {
      const item = deleteBtn.closest('.phrase-item');
      handlers.onDelete(item.dataset.id);
    }
  });

  container.appendChild(ul);
}

window.renderAddForm = function(container, handlers) {
  container.innerHTML = `
    <form class="add-form hidden" id="addForm">
      <input class="add-form__input" type="text" name="title"
        placeholder="Название фразы" required autocomplete="off" />
      <textarea class="add-form__textarea" name="content"
        placeholder="Текст фразы для копирования" required autocomplete="off"></textarea>
      <button class="add-form__btn" type="submit">Добавить</button>
    </form>
  `;

  const form = document.getElementById('addForm');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const title = form.title.value.trim();
    const content = form.content.value.trim();
    if (!title || !content) {
      return;
    }
    handlers.onAdd(title, content);
    form.reset();
  });
}

window.renderEditModal = function(modal, phrase, handlers) {
  modal.innerHTML = `
    <div class="modal__overlay" id="modalOverlay">
      <form class="modal__content" id="editForm">
        <h3 class="modal__title">Редактировать фразу</h3>
        <input class="modal__input" type="text" name="title"
          value="${escapeHtml(phrase.title)}" required autocomplete="off" />
        <textarea class="modal__textarea" name="content"
          required autocomplete="off">${escapeHtml(phrase.content)}</textarea>
        <div class="modal__actions">
          <button class="modal__btn modal__btn--cancel" type="button" id="editCancel">Отмена</button>
          <button class="modal__btn modal__btn--save" type="submit" id="editSave">Сохранить</button>
        </div>
      </form>
    </div>
  `;
  
  // Add the visible class to make the modal appear
  modal.classList.add('modal--visible');

  const form = document.getElementById('editForm');
  const overlay = document.getElementById('modalOverlay');
  const cancelBtn = document.getElementById('editCancel');

  form.addEventListener('submit', e => {
    e.preventDefault();
    const title = form.title.value.trim();
    const content = form.content.value.trim();
    if (!title || !content) {
      return;
    }
    handlers.onSave(phrase.id, title, content);
  });

  cancelBtn.addEventListener('click', () => handlers.onCancel());
  overlay.addEventListener('click', e => {
    if (e.target === overlay) {
      handlers.onCancel();
    }
  });
}

window.showNotification = function(el, message, type = 'info') {
  if (!el) {
    return;
  }

  // Set message content
  el.textContent = message;

  // Remove existing type classes
  el.classList.remove('notification--error', 'notification--success', 'notification--info');

  // Add type class
  el.classList.add(`notification--${type}`);

  // Show notification
  el.classList.add('notification--visible');

  // Auto-hide after delay (longer for errors)
  const delay = type === 'error' ? 3000 : 2000;
  setTimeout(() => el.classList.remove('notification--visible'), delay);
}

window.showLoadingState = function(container) {
  if (!container) {
    return;
  }

  container.innerHTML = `
    <div class="loading-state">
      <div class="loading-spinner"></div>
      <div class="loading-text">Загрузка...</div>
    </div>
  `;
}

window.showErrorState = function(container, message, onRetry = null) {
  if (!container) {
    return;
  }

  const retryButton = onRetry
    ? `
    <button class="error-retry-btn" onclick="this.closest('.error-state').querySelector('.retry-action').click()">
      Попробовать снова
    </button>
    <button class="retry-action" style="display: none;" onclick="(${onRetry})()"></button>
  `
    : '';

  container.innerHTML = `
    <div class="error-state">
      <div class="error-icon">⚠️</div>
      <div class="error-message">${escapeHtml(message)}</div>
      ${retryButton}
    </div>
  `;
}

window.validateForm = function(title, content) {
  const errors = [];

  if (!title || typeof title !== 'string') {
    errors.push('Название обязательно');
  } else if (title.trim().length === 0) {
    errors.push('Название не может быть пустым');
  } else if (title.trim().length > 100) {
    errors.push('Название не должно превышать 100 символов');
  }

  if (!content || typeof content !== 'string') {
    errors.push('Текст фразы обязателен');
  } else if (content.trim().length === 0) {
    errors.push('Текст фразы не может быть пустым');
  } else if (content.trim().length > 1000) {
    errors.push('Текст фразы не должен превышать 1000 символов');
  }

  return errors;
}

window.showFormErrors = function(form, errors) {
  // Remove existing error messages
  const existingErrors = form.querySelectorAll('.form-error');
  existingErrors.forEach(error => error.remove());

  if (errors.length === 0) {
    return true;
  }

  // Show error messages
  errors.forEach(error => {
    const errorElement = document.createElement('div');
    errorElement.className = 'form-error';
    errorElement.textContent = error;
    form.appendChild(errorElement);
  });

  return false;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
