/**
 * Unit tests for ValidationService
 */

import ValidationService from '../../src/services/ValidationService.js';

// Mock console for testing
const originalConsole = global.console;
global.console = {
  ...originalConsole,
  debug: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
};

describe('ValidationService', () => {
  describe('validatePhrase', () => {
    test('should pass validation for valid phrase', () => {
      const result = ValidationService.validatePhrase('Test Title', 'Test Content');
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should fail validation for empty title', () => {
      const result = ValidationService.validatePhrase('', 'Test Content');
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Название обязательно');
    });

    test('should fail validation for empty content', () => {
      const result = ValidationService.validatePhrase('Test Title', '');
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Текст фразы обязателен');
    });

    test('should fail validation for title too long', () => {
      const longTitle = 'a'.repeat(101);
      const result = ValidationService.validatePhrase(longTitle, 'Test Content');
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Название не должно превышать 100 символов');
    });

    test('should fail validation for content too long', () => {
      const longContent = 'a'.repeat(1001);
      const result = ValidationService.validatePhrase('Test Title', longContent);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Текст фразы не должен превышать 1000 символов');
    });

    test('should handle non-string inputs', () => {
      const result = ValidationService.validatePhrase(null, 123);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Название обязательно');
      expect(result.errors).toContain('Текст фразы обязателен');
    });

    test('should trim whitespace', () => {
      const result = ValidationService.validatePhrase('  Test Title  ', '  Test Content  ');
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('validateId', () => {
    test('should pass validation for valid ID', () => {
      const result = ValidationService.validateId('test-id-123');
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should fail validation for empty ID', () => {
      const result = ValidationService.validateId('');
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('ID фразы не может быть пустым');
    });

    test('should fail validation for null ID', () => {
      const result = ValidationService.validateId(null);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('ID фразы обязателен');
    });

    test('should fail validation for non-string ID', () => {
      const result = ValidationService.validateId(123);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('ID фразы обязателен');
    });
  });

  describe('validatePhraseObject', () => {
    test('should pass validation for valid phrase object', () => {
      const phrase = {
        id: 'test-id',
        title: 'Test Title',
        content: 'Test Content'
      };
      
      const result = ValidationService.validatePhraseObject(phrase);
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should fail validation for non-object', () => {
      const result = ValidationService.validatePhraseObject('not an object');
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Фраза должна быть объектом');
    });

    test('should fail validation for missing required fields', () => {
      const phrase = {
        title: 'Test Title'
      };
      
      const result = ValidationService.validatePhraseObject(phrase);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Отсутствует обязательное поле: id');
      expect(result.errors).toContain('Отсутствует обязательное поле: content');
    });

    test('should fail validation for wrong field types', () => {
      const phrase = {
        id: 123,
        title: ['Test Title'],
        content: 'Test Content'
      };
      
      const result = ValidationService.validatePhraseObject(phrase);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('ID должен быть строкой');
      expect(result.errors).toContain('Название должно быть строкой');
    });
  });

  describe('validatePhraseArray', () => {
    test('should pass validation for valid array', () => {
      const phrases = [
        {
          id: 'test-id-1',
          title: 'Test Title 1',
          content: 'Test Content 1'
        },
        {
          id: 'test-id-2',
          title: 'Test Title 2',
          content: 'Test Content 2'
        }
      ];
      
      const result = ValidationService.validatePhraseArray(phrases);
      
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('should fail validation for non-array', () => {
      const result = ValidationService.validatePhraseArray('not an array');
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Фразы должны быть массивом');
    });

    test('should fail validation for duplicate IDs', () => {
      const phrases = [
        {
          id: 'duplicate-id',
          title: 'Test Title 1',
          content: 'Test Content 1'
        },
        {
          id: 'duplicate-id',
          title: 'Test Title 2',
          content: 'Test Content 2'
        }
      ];
      
      const result = ValidationService.validatePhraseArray(phrases);
      
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Обнаружены дубликаты ID: duplicate-id');
    });

    test('should fail validation for invalid phrase in array', () => {
      const phrases = [
        {
          id: 'test-id-1',
          title: 'Test Title 1',
          content: 'Test Content 1'
        },
        {
          id: 'test-id-2',
          title: '', // Invalid title
          content: 'Test Content 2'
        }
      ];
      
      const result = ValidationService.validatePhraseArray(phrases);
      
      expect(result.isValid).toBe(false);
      expect(result.errors.some(error => error.includes('Фраза 1'))).toBe(true);
    });
  });
});

// Restore console
global.console = originalConsole;
