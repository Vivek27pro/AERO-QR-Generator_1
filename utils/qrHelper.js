const QRCode = require('qrcode');

/**
 * Generates a QR Code in PNG, JPEG, or SVG format with custom options.
 * @param {string} text - The input text or URL.
 * @param {Object} options - Configuration options.
 * @param {string} [options.format='png'] - 'png', 'jpeg', or 'svg'.
 * @param {number} [options.width=300] - Width of the output image.
 * @param {number} [options.margin=4] - Margin of the QR code.
 * @param {string} [options.ecc='M'] - Error correction level ('L', 'M', 'Q', 'H').
 * @param {string} [options.colorDark='#000000'] - Dark modules hex color.
 * @param {string} [options.colorLight='#ffffff'] - Light modules hex color.
 * @param {string} [options.logoDataUrl] - Base64 Data URL of the logo to embed (SVG only).
 * @param {number} [options.logoWidthPercent=0.2] - Percentage size of the logo in the center (0.1 to 0.3).
 * @returns {Promise<Buffer|string>} - Returns buffer (for PNG/JPEG) or string (for SVG/DataURL).
 */
async function generateQRCode(text, options = {}) {
  const format = (options.format || 'png').toLowerCase();
  const width = parseInt(options.width) || 300;
  const margin = options.margin !== undefined ? parseInt(options.margin) : 4;
  const ecc = ['L', 'M', 'Q', 'H'].includes(options.ecc) ? options.ecc : 'M';
  const colorDark = options.colorDark || '#000000';
  const colorLight = options.colorLight || '#ffffff';

  const qrOptions = {
    errorCorrectionLevel: ecc,
    margin: margin,
    width: width,
    color: {
      dark: colorDark,
      light: colorLight
    }
  };

  if (format === 'svg') {
    let svgString = await QRCode.toString(text, { ...qrOptions, type: 'svg' });

    // If there's an embedded logo, inject it into the SVG XML
    if (options.logoDataUrl) {
      svgString = injectLogoToSVG(svgString, options.logoDataUrl, options.logoWidthPercent || 0.2, colorLight);
    }
    return svgString;
  } else if (format === 'jpeg' || format === 'jpg') {
    // Generate a JPEG data URL and convert to Buffer
    const dataUrl = await QRCode.toDataURL(text, { ...qrOptions, type: 'image/jpeg' });
    const base64Data = dataUrl.replace(/^data:image\/jpeg;base64,/, '');
    return Buffer.from(base64Data, 'base64');
  } else {
    // Default to PNG buffer
    return await QRCode.toBuffer(text, { ...qrOptions, type: 'png' });
  }
}

/**
 * Injects a logo image at the center of an SVG QR Code.
 * @param {string} svgString - The original SVG string from QRCode.toString()
 * @param {string} logoDataUrl - The base64 data URL of the logo image
 * @param {number} logoWidthPercent - Size of the logo relative to the SVG viewbox (0.1 to 0.3)
 * @param {string} bgColor - Background color for the logo card
 * @returns {string} - Modified SVG string
 */
function injectLogoToSVG(svgString, logoDataUrl, logoWidthPercent = 0.2, bgColor = '#ffffff') {
  // Extract viewBox width/height
  const viewBoxRegex = /viewBox="0 0 (\d+) (\d+)"/;
  const match = svgString.match(viewBoxRegex);
  if (!match) return svgString;

  const width = parseInt(match[1]);
  const height = parseInt(match[2]);

  // Calculate logo dimensions
  const logoSize = Math.floor(width * logoWidthPercent);
  const x = Math.floor((width - logoSize) / 2);
  const y = Math.floor((height - logoSize) / 2);

  // Pad/inset for the logo inside the card
  const padding = Math.floor(logoSize * 0.1);
  const imgSize = logoSize - (padding * 2);
  const imgX = x + padding;
  const imgY = y + padding;
  const borderRadius = Math.floor(logoSize * 0.15);

  // Construct background card and logo image tags
  const logoElements = `
  <rect x="${x}" y="${y}" width="${logoSize}" height="${logoSize}" fill="${bgColor}" rx="${borderRadius}" ry="${borderRadius}" />
  <image href="${logoDataUrl}" x="${imgX}" y="${imgY}" width="${imgSize}" height="${imgSize}" />
</svg>`;

  // Replace closing </svg> with the new logo elements and then close svg
  return svgString.replace('</svg>', logoElements);
}

module.exports = {
  generateQRCode,
  injectLogoToSVG
};
