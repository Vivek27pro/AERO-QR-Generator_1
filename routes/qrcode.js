const express = require('express');
const router = express.Router();
const qrHelper = require('../utils/qrHelper');
const historyHelper = require('../utils/historyHelper');

// Rate limiting on API endpoint
const rateLimit = require('express-rate-limit');
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    success: false,
    error: 'Too many requests from this IP, please try again after 15 minutes.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

/**
 * GET /
 * Renders the dashboard page
 */
router.get('/', (req, res) => {
  const history = historyHelper.readHistory();
  res.render('index', { history });
});

// Validation helper
function validateParams({ format, width, margin, ecc, texts }) {
  if (format && !['png', 'jpeg', 'jpg', 'svg'].includes(format.toLowerCase())) {
    return 'Invalid format. Supported formats are: png, jpeg, svg';
  }
  
  if (width !== undefined && width !== '') {
    const w = parseInt(width);
    if (isNaN(w) || w <= 0 || w > 2000) {
      return 'Width must be a positive integer between 10 and 2000';
    }
  }

  if (margin !== undefined && margin !== '') {
    const m = parseInt(margin);
    if (isNaN(m) || m < 0 || m > 100) {
      return 'Margin must be a non-negative integer between 0 and 100';
    }
  }

  if (ecc && !['L', 'M', 'Q', 'H'].includes(ecc.toUpperCase())) {
    return 'Invalid error correction level (ecc). Supported values are: L, M, Q, H';
  }

  if (texts !== undefined) {
    if (!Array.isArray(texts)) {
      return 'Texts must be an array';
    }
    if (texts.length > 100) {
      return 'Batch request limit exceeded. Maximum batch size is 100 entries.';
    }
  }

  return null;
}

/**
 * POST /generate
 * API endpoint to generate QR Code (returns JSON with data URL)
 */
router.post('/generate', async (req, res, next) => {
  try {
    const {
      text,
      format = 'png',
      width = 300,
      margin = 4,
      ecc = 'M',
      colorDark = '#000000',
      colorLight = '#ffffff',
      logoDataUrl = ''
    } = req.body;

    if (!text || text.trim() === '') {
      return res.status(400).json({ success: false, error: 'Text or URL input is required' });
    }

    const validationError = validateParams({ format, width, margin, ecc });
    if (validationError) {
      return res.status(400).json({ success: false, error: validationError });
    }

    const qrOptions = {
      format,
      width: parseInt(width),
      margin: parseInt(margin),
      ecc,
      colorDark,
      colorLight,
      logoDataUrl
    };

    const output = await qrHelper.generateQRCode(text, qrOptions);
    let qrDataUrl = '';

    if (format === 'svg') {
      // For SVG, create a base64 Data URL to return
      const base64Svg = Buffer.from(output).toString('base64');
      qrDataUrl = `data:image/svg+xml;base64,${base64Svg}`;
    } else {
      // For PNG/JPEG, format as base64 Data URL
      const mimeType = format === 'jpeg' || format === 'jpg' ? 'image/jpeg' : 'image/png';
      qrDataUrl = `data:${mimeType};base64,${output.toString('base64')}`;
    }

    // Add to history
    const history = historyHelper.addHistoryEntry(text, qrOptions);

    res.json({
      success: true,
      qr: qrDataUrl,
      format,
      text,
      history
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/qrcode
 * REST endpoint returning raw image direct binary stream
 */
router.get('/api/qrcode', apiLimiter, async (req, res, next) => {
  try {
    const {
      text,
      format = 'png',
      width = 300,
      margin = 4,
      ecc = 'M',
      colorDark = '#000000',
      colorLight = '#ffffff'
    } = req.query;

    if (!text || text.trim() === '') {
      return res.status(400).send('Bad Request: "text" query parameter is required.');
    }

    const validationError = validateParams({ format, width, margin, ecc });
    if (validationError) {
      return res.status(400).send(`Bad Request: ${validationError}`);
    }

    // Format colors correctly (adding hex prefix if not present)
    const formatHex = (color) => {
      if (!color) return undefined;
      return color.startsWith('#') ? color : `#${color}`;
    };

    const qrOptions = {
      format,
      width: parseInt(width),
      margin: parseInt(margin),
      ecc,
      colorDark: formatHex(colorDark) || '#000000',
      colorLight: formatHex(colorLight) || '#ffffff'
    };

    const output = await qrHelper.generateQRCode(text, qrOptions);

    // Save to history silently
    historyHelper.addHistoryEntry(text, qrOptions);

    if (format === 'svg') {
      res.setHeader('Content-Type', 'image/svg+xml');
      res.send(output);
    } else if (format === 'jpeg' || format === 'jpg') {
      res.setHeader('Content-Type', 'image/jpeg');
      res.send(output);
    } else {
      res.setHeader('Content-Type', 'image/png');
      res.send(output);
    }
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/history
 * Fetch current history log
 */
router.get('/api/history', (req, res) => {
  res.json({ success: true, history: historyHelper.readHistory() });
});

/**
 * POST /api/history/clear
 * Clear the history log
 */
router.post('/api/history/clear', (req, res) => {
  const cleared = historyHelper.clearHistory();
  res.json({ success: true, history: cleared });
});

/**
 * POST /api/batch
 * Batch QR generation endpoint
 */
router.post('/api/batch', async (req, res, next) => {
  try {
    const {
      texts, // array of strings
      format = 'png',
      width = 300,
      margin = 4,
      ecc = 'M',
      colorDark = '#000000',
      colorLight = '#ffffff'
    } = req.body;

    if (!texts || !Array.isArray(texts) || texts.length === 0) {
      return res.status(400).json({ success: false, error: 'Texts array is required' });
    }

    const validationError = validateParams({ format, width, margin, ecc, texts });
    if (validationError) {
      return res.status(400).json({ success: false, error: validationError });
    }

    const qrOptions = {
      format,
      width: parseInt(width),
      margin: parseInt(margin),
      ecc,
      colorDark,
      colorLight
    };
    const results = [];

    for (const text of texts) {
      if (!text || text.trim() === '') continue;
      const output = await qrHelper.generateQRCode(text, qrOptions);
      
      let qrDataUrl = '';
      if (format === 'svg') {
        const base64Svg = Buffer.from(output).toString('base64');
        qrDataUrl = `data:image/svg+xml;base64,${base64Svg}`;
      } else {
        const mimeType = format === 'jpeg' || format === 'jpg' ? 'image/jpeg' : 'image/png';
        qrDataUrl = `data:${mimeType};base64,${output.toString('base64')}`;
      }

      // Add to history
      historyHelper.addHistoryEntry(text, qrOptions);

      results.push({ text, qr: qrDataUrl });
    }

    res.json({ success: true, format, results, history: historyHelper.readHistory() });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
