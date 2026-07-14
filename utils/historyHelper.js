const fs = require('fs');
const path = require('path');

const HISTORY_FILE_PATH = path.join(__dirname, '../output/history.json');
const MAX_HISTORY_LIMIT = 50;

// Ensure output directory exists
function ensureOutputDirectory() {
  const dir = path.dirname(HISTORY_FILE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

/**
 * Reads history from local JSON file.
 * @returns {Array} - List of history entries.
 */
function readHistory() {
  try {
    ensureOutputDirectory();
    if (!fs.existsSync(HISTORY_FILE_PATH)) {
      return [];
    }
    const data = fs.readFileSync(HISTORY_FILE_PATH, 'utf8');
    return JSON.parse(data || '[]');
  } catch (error) {
    console.error('Error reading history file:', error);
    return [];
  }
}

/**
 * Saves a new entry to generation history.
 * @param {string} text - The input text/URL.
 * @param {Object} options - QR code options.
 * @returns {Array} - The updated history list.
 */
function addHistoryEntry(text, options = {}) {
  try {
    ensureOutputDirectory();
    const history = readHistory();

    const newEntry = {
      id: Date.now().toString(36) + Math.random().toString(36).substring(2, 7),
      text: text,
      format: options.format || 'png',
      width: options.width || 300,
      margin: options.margin !== undefined ? options.margin : 4,
      ecc: options.ecc || 'M',
      colorDark: options.colorDark || '#000000',
      colorLight: options.colorLight || '#ffffff',
      hasLogo: !!options.logoDataUrl,
      timestamp: new Date().toISOString()
    };

    // Add to the front
    history.unshift(newEntry);

    // Limit size
    if (history.length > MAX_HISTORY_LIMIT) {
      history.splice(MAX_HISTORY_LIMIT);
    }

    fs.writeFileSync(HISTORY_FILE_PATH, JSON.stringify(history, null, 2), 'utf8');
    return history;
  } catch (error) {
    console.error('Error writing history file:', error);
    return [];
  }
}

/**
 * Clears the history entries.
 */
function clearHistory() {
  try {
    ensureOutputDirectory();
    fs.writeFileSync(HISTORY_FILE_PATH, JSON.stringify([], null, 2), 'utf8');
    return [];
  } catch (error) {
    console.error('Error clearing history:', error);
    return [];
  }
}

module.exports = {
  readHistory,
  addHistoryEntry,
  clearHistory
};
