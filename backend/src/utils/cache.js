const NodeCache = require('node-cache');
const { logger } = require('./logger');

// Initialize cache with a standard TTL (Time-To-Live) of 5 minutes (300 seconds)
const cache = new NodeCache({ stdTTL: 300, checkperiod: 60 });

cache.on('set', (key, value) => {
  logger.info(`Cache: Key '${key}' set`);
});

cache.on('del', (key) => {
  logger.info(`Cache: Key '${key}' deleted`);
});

cache.on('expired', (key, value) => {
  logger.info(`Cache: Key '${key}' expired`);
});

cache.on('flush', () => {
  logger.info('Cache: All keys flushed');
});

const getCache = (key) => {
  const value = cache.get(key);
  if (value) {
    logger.info(`Cache: Hit for key '${key}'`);
  } else {
    logger.info(`Cache: Miss for key '${key}'`);
  }
  return value;
};

const setCache = (key, value, ttl = 0) => {
  if (ttl > 0) {
    cache.set(key, value, ttl);
  } else {
    cache.set(key, value);
  }
  logger.info(`Cache: Set key '${key}' with TTL ${ttl > 0 ? ttl : 'default'}`);
};

const deleteCache = (key) => {
  cache.del(key);
  logger.info(`Cache: Deleted key '${key}'`);
};

const flushAllCache = () => {
  cache.flushAll();
  logger.info('Cache: Flushed all keys');
};

module.exports = {
  getCache,
  setCache,
  deleteCache,
  flushAllCache,
  cacheInstance: cache // Export for direct access if needed (e.g., for testing)
};
