// Advanced Caching System
// Features: Intelligent caching, cache invalidation, offline support

import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface CacheEntry {
  data: any;
  timestamp: number;
  ttl: number; // Time to live in milliseconds
  version: number;
  tags: string[];
  size: number; // Approximate size in bytes
}

interface CacheState {
  entries: Record<string, CacheEntry>;
  metadata: {
    totalSize: number;
    maxSize: number; // 50MB default
    hitCount: number;
    missCount: number;
    lastCleanup: number;
  };
  settings: {
    defaultTTL: number; // 5 minutes default
    maxEntries: number; // 1000 entries max
    enableCompression: boolean;
    enablePersistence: boolean;
  };
  tags: Record<string, string[]>; // Tag to cache keys mapping
}

const initialState: CacheState = {
  entries: {},
  metadata: {
    totalSize: 0,
    maxSize: 50 * 1024 * 1024, // 50MB
    hitCount: 0,
    missCount: 0,
    lastCleanup: Date.now(),
  },
  settings: {
    defaultTTL: 5 * 60 * 1000, // 5 minutes
    maxEntries: 1000,
    enableCompression: false,
    enablePersistence: true,
  },
  tags: {},
};

// Helper function to calculate approximate size
const calculateSize = (data: any): number => {
  return JSON.stringify(data).length * 2; // Rough estimate (UTF-16)
};

// Helper function to check if cache entry is valid
const isValidEntry = (entry: CacheEntry): boolean => {
  return Date.now() - entry.timestamp < entry.ttl;
};

export const cacheSlice = createSlice({
  name: 'cache',
  initialState,
  reducers: {
    // Set cache entry
    setCache: (state, action: PayloadAction<{
      key: string;
      data: any;
      ttl?: number;
      tags?: string[];
      version?: number;
    }>) => {
      const { key, data, ttl, tags = [], version = 1 } = action.payload;
      const size = calculateSize(data);

      // Remove old entry if exists
      if (state.entries[key]) {
        state.metadata.totalSize -= state.entries[key].size;
        // Remove from tag mappings
        state.entries[key].tags.forEach(tag => {
          if (state.tags[tag]) {
            state.tags[tag] = state.tags[tag].filter(k => k !== key);
            if (state.tags[tag].length === 0) {
              delete state.tags[tag];
            }
          }
        });
      }

      // Create new entry
      const entry: CacheEntry = {
        data,
        timestamp: Date.now(),
        ttl: ttl || state.settings.defaultTTL,
        version,
        tags,
        size,
      };

      state.entries[key] = entry;
      state.metadata.totalSize += size;

      // Update tag mappings
      tags.forEach(tag => {
        if (!state.tags[tag]) {
          state.tags[tag] = [];
        }
        if (!state.tags[tag].includes(key)) {
          state.tags[tag].push(key);
        }
      });

      // Trigger cleanup if needed
      if (state.metadata.totalSize > state.metadata.maxSize ||
          Object.keys(state.entries).length > state.settings.maxEntries) {
        // This would trigger cleanup in middleware
      }
    },

    // Get cache entry (for tracking hits/misses)
    getCacheHit: (state, action: PayloadAction<string>) => {
      const entry = state.entries[action.payload];
      if (entry && isValidEntry(entry)) {
        state.metadata.hitCount += 1;
      } else {
        state.metadata.missCount += 1;
      }
    },

    // Remove cache entry
    removeCache: (state, action: PayloadAction<string>) => {
      const key = action.payload;
      const entry = state.entries[key];

      if (entry) {
        state.metadata.totalSize -= entry.size;

        // Remove from tag mappings
        entry.tags.forEach(tag => {
          if (state.tags[tag]) {
            state.tags[tag] = state.tags[tag].filter(k => k !== key);
            if (state.tags[tag].length === 0) {
              delete state.tags[tag];
            }
          }
        });

        delete state.entries[key];
      }
    },

    // Invalidate by tag
    invalidateByTag: (state, action: PayloadAction<string>) => {
      const tag = action.payload;
      const keysToRemove = state.tags[tag] || [];

      keysToRemove.forEach(key => {
        const entry = state.entries[key];
        if (entry) {
          state.metadata.totalSize -= entry.size;
          delete state.entries[key];
        }
      });

      delete state.tags[tag];

      // Clean up other tag mappings
      Object.keys(state.tags).forEach(otherTag => {
        state.tags[otherTag] = state.tags[otherTag].filter(key => !keysToRemove.includes(key));
        if (state.tags[otherTag].length === 0) {
          delete state.tags[otherTag];
        }
      });
    },

    // Invalidate by pattern
    invalidateByPattern: (state, action: PayloadAction<string>) => {
      const pattern = new RegExp(action.payload);
      const keysToRemove = Object.keys(state.entries).filter(key => pattern.test(key));

      keysToRemove.forEach(key => {
        const entry = state.entries[key];
        if (entry) {
          state.metadata.totalSize -= entry.size;

          // Remove from tag mappings
          entry.tags.forEach(tag => {
            if (state.tags[tag]) {
              state.tags[tag] = state.tags[tag].filter(k => k !== key);
              if (state.tags[tag].length === 0) {
                delete state.tags[tag];
              }
            }
          });

          delete state.entries[key];
        }
      });
    },

    // Clear expired entries
    clearExpired: (state) => {
      const now = Date.now();
      const expiredKeys: string[] = [];

      Object.entries(state.entries).forEach(([key, entry]) => {
        if (!isValidEntry(entry)) {
          expiredKeys.push(key);
        }
      });

      expiredKeys.forEach(key => {
        const entry = state.entries[key];
        state.metadata.totalSize -= entry.size;

        // Remove from tag mappings
        entry.tags.forEach(tag => {
          if (state.tags[tag]) {
            state.tags[tag] = state.tags[tag].filter(k => k !== key);
            if (state.tags[tag].length === 0) {
              delete state.tags[tag];
            }
          }
        });

        delete state.entries[key];
      });

      state.metadata.lastCleanup = now;
    },

    // Clear all cache
    clearAll: (state) => {
      state.entries = {};
      state.tags = {};
      state.metadata.totalSize = 0;
      state.metadata.lastCleanup = Date.now();
    },

    // LRU cleanup (remove least recently used)
    lruCleanup: (state, action: PayloadAction<number>) => {
      const targetCount = action.payload;
      const entries = Object.entries(state.entries);

      // Sort by timestamp (oldest first)
      entries.sort(([, a], [, b]) => a.timestamp - b.timestamp);

      // Remove oldest entries
      const toRemove = entries.slice(0, entries.length - targetCount);

      toRemove.forEach(([key, entry]) => {
        state.metadata.totalSize -= entry.size;

        // Remove from tag mappings
        entry.tags.forEach(tag => {
          if (state.tags[tag]) {
            state.tags[tag] = state.tags[tag].filter(k => k !== key);
            if (state.tags[tag].length === 0) {
              delete state.tags[tag];
            }
          }
        });

        delete state.entries[key];
      });
    },

    // Update cache settings
    updateSettings: (state, action: PayloadAction<Partial<CacheState['settings']>>) => {
      state.settings = { ...state.settings, ...action.payload };
      localStorage.setItem('cacheSettings', JSON.stringify(state.settings));
    },

    // Preload cache from localStorage
    loadFromStorage: (state) => {
      try {
        const stored = localStorage.getItem('appCache');
        if (stored && state.settings.enablePersistence) {
          const parsed = JSON.parse(stored);

          // Validate and load entries
          Object.entries(parsed.entries || {}).forEach(([key, entry]: [string, any]) => {
            if (isValidEntry(entry)) {
              state.entries[key] = entry;
              state.metadata.totalSize += entry.size;

              // Rebuild tag mappings
              entry.tags?.forEach((tag: string) => {
                if (!state.tags[tag]) {
                  state.tags[tag] = [];
                }
                if (!state.tags[tag].includes(key)) {
                  state.tags[tag].push(key);
                }
              });
            }
          });
        }

        // Load settings
        const settings = localStorage.getItem('cacheSettings');
        if (settings) {
          state.settings = { ...state.settings, ...JSON.parse(settings) };
        }
      } catch (error) {
        console.warn('Failed to load cache from storage:', error);
      }
    },

    // Save cache to localStorage
    saveToStorage: (state) => {
      if (state.settings.enablePersistence) {
        try {
          const toSave = {
            entries: state.entries,
            metadata: state.metadata,
          };
          localStorage.setItem('appCache', JSON.stringify(toSave));
        } catch (error) {
          console.warn('Failed to save cache to storage:', error);
        }
      }
    },

    // Update cache entry timestamp (for LRU)
    touchEntry: (state, action: PayloadAction<string>) => {
      const entry = state.entries[action.payload];
      if (entry) {
        entry.timestamp = Date.now();
      }
    },
  },
});

export const {
  setCache,
  getCacheHit,
  removeCache,
  invalidateByTag,
  invalidateByPattern,
  clearExpired,
  clearAll,
  lruCleanup,
  updateSettings,
  loadFromStorage,
  saveToStorage,
  touchEntry,
} = cacheSlice.actions;

// Advanced selectors
export const selectCacheEntry = (key: string) => (state: { cache: CacheState }) => {
  const entry = state.cache.entries[key];
  return entry && isValidEntry(entry) ? entry.data : null;
};

export const selectCacheStats = (state: { cache: CacheState }) => ({
  totalEntries: Object.keys(state.cache.entries).length,
  hitRate: state.cache.metadata.hitCount /
    (state.cache.metadata.hitCount + state.cache.metadata.missCount) * 100,
  ...state.cache.metadata,
});

export const selectCacheByTag = (tag: string) => (state: { cache: CacheState }) => {
  const keys = state.cache.tags[tag] || [];
  return keys.map(key => ({
    key,
    data: state.cache.entries[key]?.data,
    valid: isValidEntry(state.cache.entries[key]),
  })).filter(item => item.valid);
};

export default cacheSlice.reducer;
