#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const qrHelper = require('./utils/qrHelper');

function parseArgs() {
  const args = process.argv.slice(2);
  const options = {
    text: '',
    output: '',
    format: '',
    width: 300,
    margin: 4,
    ecc: 'M',
    colorDark: '#000000',
    colorLight: '#ffffff',
    logo: ''
  };

  const positionalArgs = [];

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];

    if (arg.startsWith('--') || arg.startsWith('-')) {
      const parts = arg.replace(/^-+/, '').split('=');
      const key = parts[0];
      let val = parts[1];

      // If no '=' was found, get next arg as value
      if (val === undefined) {
        val = args[i + 1];
        if (val && !val.startsWith('-')) {
          i++; // skip next arg
        } else {
          val = 'true'; // boolean flag fallback
        }
      }

      switch (key) {
        case 'output':
        case 'o':
          options.output = val;
          break;
        case 'format':
        case 'f':
          options.format = val.toLowerCase();
          break;
        case 'width':
        case 'w':
          options.width = parseInt(val) || 300;
          break;
        case 'margin':
        case 'm':
          options.margin = parseInt(val) !== undefined ? parseInt(val) : 4;
          break;
        case 'ecc':
        case 'e':
          options.ecc = ['L', 'M', 'Q', 'H'].includes(val.toUpperCase()) ? val.toUpperCase() : 'M';
          break;
        case 'dark':
          options.colorDark = val.startsWith('#') ? val : `#${val}`;
          break;
        case 'light':
          options.colorLight = val.startsWith('#') ? val : `#${val}`;
          break;
        case 'logo':
        case 'l':
          options.logo = val;
          break;
        case 'help':
        case 'h':
          printHelpAndExit();
          break;
      }
    } else {
      positionalArgs.push(arg);
    }
  }

  // First non-flag argument is the text to encode
  if (positionalArgs.length > 0) {
    options.text = positionalArgs[0];
  }

  return options;
}

function printHelpAndExit() {
  console.log(`
🤖 QR Code Generator CLI Usage:
  node cli.js "<text_or_url>" [options]

Options:
  -o, --output <path>    Output filename (default: output/qr_<timestamp>.<format>)
  -f, --format <format>  Format: png, jpeg, svg (default: png)
  -w, --width <pixels>   QR code width in pixels (default: 300)
  -m, --margin <size>    Quiet zone margin size (default: 4)
  -e, --ecc <level>      Error Correction: L, M, Q, H (default: M)
  --dark <hex>           Hex color of QR modules (default: #000000)
  --light <hex>          Hex color of QR background (default: #ffffff)
  -l, --logo <path>      Path to local image to embed in center (SVG output only)
  -h, --help             Show this help screen

Examples:
  node cli.js "https://google.com" -o google-qr.png
  node cli.js "Hello World" -f svg --dark "4F46E5" --light "F3F4F6" -o hello.svg
  node cli.js "Secret Key" -e H --logo ./assets/logo.png -f svg -o secret.svg
  `);
  process.exit(0);
}

async function main() {
  const options = parseArgs();

  if (!options.text) {
    console.error('Error: Text/URL argument is required.');
    printHelpAndExit();
  }

  // Infer format from output file path if provided
  let format = options.format;
  if (!format && options.output) {
    const ext = path.extname(options.output).toLowerCase().replace('.', '');
    if (['png', 'jpeg', 'jpg', 'svg'].includes(ext)) {
      format = ext === 'jpg' ? 'jpeg' : ext;
    }
  }
  if (!format) {
    format = 'png';
  }
  options.format = format;

  // Determine output path
  let outputPath = options.output;
  if (!outputPath) {
    const outputDir = path.join(__dirname, 'output');
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    const timestamp = Date.now();
    outputPath = path.join(outputDir, `qr_${timestamp}.${format}`);
  } else {
    // Ensure parent directory of output path exists
    const outputDir = path.dirname(outputPath);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
  }

  // Handle logo parsing
  let logoDataUrl = '';
  if (options.logo) {
    if (format !== 'svg') {
      console.warn('⚠️ Warning: Logo overlay is only supported on SVG format in the CLI. Skipping logo embedding.');
    } else {
      try {
        if (!fs.existsSync(options.logo)) {
          console.error(`Error: Logo file not found at path "${options.logo}"`);
          process.exit(1);
        }
        const ext = path.extname(options.logo).toLowerCase().replace('.', '');
        const mime = ext === 'svg' ? 'image/svg+xml' : `image/${ext}`;
        const base64 = fs.readFileSync(options.logo).toString('base64');
        logoDataUrl = `data:${mime};base64,${base64}`;
      } catch (err) {
        console.error('Error reading logo file:', err.message);
        process.exit(1);
      }
    }
  }

  try {
    const qrOptions = {
      format: options.format,
      width: options.width,
      margin: options.margin,
      ecc: options.ecc,
      colorDark: options.colorDark,
      colorLight: options.colorLight,
      logoDataUrl
    };

    console.log(`Generating QR code...`);
    const output = await qrHelper.generateQRCode(options.text, qrOptions);

    if (options.format === 'svg') {
      fs.writeFileSync(outputPath, output, 'utf8');
    } else {
      fs.writeFileSync(outputPath, output);
    }

    console.log(`✅ Success! QR Code saved to: ${outputPath}`);
  } catch (error) {
    console.error('Error generating QR code:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
