/**
 * Chrome API mocks for testing
 */

// Mock chrome.storage.sync
const mockStorage = {
  data: {},
  
  get: jest.fn((keys, callback) => {
    const result = {};
    
    if (Array.isArray(keys)) {
      keys.forEach(key => {
        if (key in mockStorage.data) {
          result[key] = mockStorage.data[key];
        }
      });
    } else if (typeof keys === 'object') {
      Object.keys(keys).forEach(key => {
        if (key in mockStorage.data) {
          result[key] = mockStorage.data[key];
        } else {
          result[key] = keys[key];
        }
      });
    } else if (typeof keys === 'string') {
      if (keys in mockStorage.data) {
        result[keys] = mockStorage.data[keys];
      }
    }
    
    if (callback) {
      setTimeout(() => callback(result), 0);
    }
    
    return Promise.resolve(result);
  }),
  
  set: jest.fn((items, callback) => {
    Object.assign(mockStorage.data, items);
    
    if (callback) {
      setTimeout(() => callback(), 0);
    }
    
    return Promise.resolve();
  }),
  
  remove: jest.fn((keys, callback) => {
    if (Array.isArray(keys)) {
      keys.forEach(key => delete mockStorage.data[key]);
    } else {
      delete mockStorage.data[keys];
    }
    
    if (callback) {
      setTimeout(() => callback(), 0);
    }
    
    return Promise.resolve();
  }),
  
  clear: jest.fn((callback) => {
    mockStorage.data = {};
    
    if (callback) {
      setTimeout(() => callback(), 0);
    }
    
    return Promise.resolve();
  })
};

// Mock chrome.runtime
const mockRuntime = {
  lastError: null,
  
  getURL: jest.fn(path => `chrome-extension://test-id/${path}`),
  
  id: 'test-extension-id',
  
  onMessage: {
    addListener: jest.fn(),
    removeListener: jest.fn()
  },
  
  sendMessage: jest.fn()
};

// Mock chrome.clipboard
const mockClipboard = {
  writeText: jest.fn((text, callback) => {
    if (callback) {
      setTimeout(() => callback(), 0);
    }
    return Promise.resolve();
  })
};

// Mock chrome.tabs
const mockTabs = {
  query: jest.fn((queryInfo, callback) => {
    const tabs = [
      {
        id: 1,
        url: 'https://example.com',
        title: 'Test Page',
        active: true,
        windowId: 1
      }
    ];
    
    if (callback) {
      setTimeout(() => callback(tabs), 0);
    }
    
    return Promise.resolve(tabs);
  }),
  
  sendMessage: jest.fn()
};

// Mock chrome.action
const mockAction = {
  setBadgeText: jest.fn(),
  setBadgeBackgroundColor: jest.fn(),
  setIcon: jest.fn(),
  setTitle: jest.fn()
};

// Mock chrome.permissions
const mockPermissions = {
  request: jest.fn((permissions, callback) => {
    if (callback) {
      setTimeout(() => callback(true), 0);
    }
    return Promise.resolve(true);
  }),
  
  contains: jest.fn((permissions, callback) => {
    if (callback) {
      setTimeout(() => callback(true), 0);
    }
    return Promise.resolve(true);
  })
};

// Main chrome object
global.chrome = {
  storage: {
    sync: mockStorage,
    local: mockStorage,
    onChanged: {
      addListener: jest.fn(),
      removeListener: jest.fn()
    }
  },
  runtime: mockRuntime,
  clipboard: mockClipboard,
  tabs: mockTabs,
  action: mockAction,
  permissions: mockPermissions,
  i18n: {
    getMessage: jest.fn((messageName, substitutions) => messageName),
    getUILanguage: jest.fn(() => 'ru')
  }
};

// Export mocks for test access
export {
  mockStorage,
  mockRuntime,
  mockClipboard,
  mockTabs,
  mockAction,
  mockPermissions
};

// Helper functions for tests
export const clearMockStorage = () => {
  mockStorage.data = {};
};

export const setMockStorageData = (data) => {
  mockStorage.data = { ...data };
};

export const getMockStorageData = () => {
  return { ...mockStorage.data };
};

export const resetChromeMocks = () => {
  Object.values(mockStorage).forEach(method => {
    if (jest.isMockFunction(method)) {
      method.mockClear();
    }
  });
  
  Object.values(mockRuntime).forEach(method => {
    if (jest.isMockFunction(method)) {
      method.mockClear();
    }
  });
  
  Object.values(mockClipboard).forEach(method => {
    if (jest.isMockFunction(method)) {
      method.mockClear();
    }
  });
  
  Object.values(mockTabs).forEach(method => {
    if (jest.isMockFunction(method)) {
      method.mockClear();
    }
  });
  
  Object.values(mockAction).forEach(method => {
    if (jest.isMockFunction(method)) {
      method.mockClear();
    }
  });
  
  Object.values(mockPermissions).forEach(method => {
    if (jest.isMockFunction(method)) {
      method.mockClear();
    }
  });
  
  mockRuntime.lastError = null;
};
