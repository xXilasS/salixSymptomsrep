// Use native fetch in Node.js 18+ or fallback to undici
const fetch = global.fetch || require('undici').fetch;

module.exports = fetch;
