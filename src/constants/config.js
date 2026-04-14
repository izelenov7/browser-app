/**
 * Application configuration constants
 */

export const STORAGE_CONFIG = {
  KEY: 'phrases',
  MAX_TITLE_LENGTH: 100,
  MAX_CONTENT_LENGTH: 1000,
  NOTIFICATION_DURATION: {
    ERROR: 3000,
    SUCCESS: 2000,
    INFO: 2000
  },
  COPY_FEEDBACK_DURATION: 2000,
  FOCUS_DELAY: 100,
  CLEAR_CLIPBOARD_DELAY: 10
};

export const UI_CONFIG = {
  POPUP_WIDTH: 320,
  POPUP_MIN_HEIGHT: 480,
  POPUP_MAX_HEIGHT: 600,
  MODAL_WIDTH: 280,
  ANIMATION_DURATION: {
    FAST: 120,
    BASE: 150,
    HOVER: 180,
    SLOW: 200
  }
};

export const LOG_LEVELS = {
  ERROR: 'error',
  WARN: 'warn',
  INFO: 'info',
  DEBUG: 'debug'
};

export const EVENT_TYPES = {
  PHRASE_ADDED: 'phrase:added',
  PHRASE_UPDATED: 'phrase:updated',
  PHRASE_DELETED: 'phrase:deleted',
  PHRASE_MOVED: 'phrase:moved',
  PHRASE_COPIED: 'phrase:copied',
  ERROR_OCCURRED: 'error:occurred'
};
