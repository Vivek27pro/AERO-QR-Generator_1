# AeroQR — Premium Node.js QR Code Generator Suite

AeroQR is a complete, production-ready, and high-performance QR code generator application built with Node.js and Express. It provides a terminal command-line interface (CLI), a developer-friendly REST API, and a stunning dark-themed glassmorphic web dashboard with live preview, custom styling, logo embedding, and batch generation.

---

## Features

- **Multi-Format Support**: Generate QR codes in SVG (scalable vectors), PNG (lossless images), or JPEG formats.
- **Custom QR Styling**: Full control over QR width, quiet zone margins, error correction level (L/M/Q/H), and color configurations (HEX color inputs).
- **Interactive Web Dashboard**: Real-time canvas rendering, live previews, and instantaneous generation.
- **Embedded Logo Overlays**: Centered logo insertion with adjustable scale sizing (SVG natively on the backend, PNG/JPEG processed client-side).
- **Batch Generation**: Enter multiple URLs or texts (one per line) to process a series of QR codes simultaneously.
- **Persistent Log History**: Auto-saves past generation configurations in a local `output/history.json` database. Re-load historical logs with a single click.
- **Rate-Limited REST API**: Built-in protection mechanism with built-in API integration helper builder.
- **CLI Utility**: Generate and save QR codes directly from your terminal.

---

## Directory Structure

```
TASK 1/
├── server.js            # Express server entry point
├── cli.js               # CLI executable script
├── package.json         # Node project configuration
├── .gitignore           # Git ignore patterns
├── routes/
│   └── qrcode.js        # Express controller routes
├── utils/
│   ├── qrHelper.js      # Core QR generation and SVG injection logic
│   └── historyHelper.js # JSON history database file manager
├── views/
│   └── index.ejs        # Dashboard UI view template
├── public/
│   └── style.css        # Premium dark glassmorphic CSS styles
└── output/              # Saved CLI output and history.json
```

---

## Installation & Setup

1. **Clone or navigate** to the project workspace directory:
   ```bash
   cd "TASK 1"
   ```

2. **Install Node modules**:
   ```bash
   npm install
   ```

3. **Start the Web Dashboard**:
   - **Production Mode**:
     ```bash
     npm start
     ```
   - **Development Mode (Auto-restart via nodemon)**:
     ```bash
     npm run dev
     ```
   - Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Command Line Interface (CLI)

Generate QR codes directly from your terminal using `cli.js`:

```bash
# Basic Usage (generates PNG in output/ directory)
node cli.js "https://wikipedia.org"

# Save with custom filename (inferred SVG format)
node cli.js "https://github.com" --output output/github-qr.svg

# Customized style properties
node cli.js "Hello World" -f png --width 400 --margin 2 --dark "4F46E5" --light "F3F4F6" -o output/hello.png

# SVG with central logo icon overlay
node cli.js "Secret Vault" -f svg --ecc H --logo path/to/logo.png -o output/secure.svg
```

### CLI Command Options
- `-o`, `--output <path>`: Filename and output location path (e.g. `output/test.png`).
- `-f`, `--format <format>`: Output image formats: `png`, `jpeg`, `svg` (default: `png`).
- `-w`, `--width <pixels>`: Width size in pixels (default: `300`).
- `-m`, `--margin <size>`: Quiet zone padding size (default: `4`).
- `-e`, `--ecc <level>`: Error correction density: `L`, `M`, `Q`, `H` (default: `M`).
- `--dark <hex>`: Hexadecimal color representing dark modules (default: `#000000`).
- `--light <hex>`: Hexadecimal color representing background (default: `#ffffff`).
- `-l`, `--logo <path>`: Path to a local logo file to embed in center (SVG only).
- `-h`, `--help`: Prints the CLI help utility guide screen.

---

## REST API Integration

The application exposes a lightweight, rate-limited REST API endpoint that allows direct integration with external platforms or inline embeds (e.g. inside `<img>` tags).

### `GET /api/qrcode`
Returns raw image binary streams directly.

#### Query Parameters:
- `text` (Required): Text message or URL web link to encode.
- `format`: Output format: `png`, `jpeg`, `svg` (default: `png`).
- `width`: Image dimensions in pixels (default: `300`).
- `margin`: Margin spacing around the QR code (default: `4`).
- `ecc`: Error correction levels: `L`, `M`, `Q`, `H` (default: `M`).
- `colorDark`: Hexadecimal color of dark blocks (e.g. `4f46e5` or `#4f46e5`).
- `colorLight`: Hexadecimal color of light background (e.g. `ffffff` or `#ffffff`).

#### Examples:
```html
<!-- Embedding a dynamic PNG QR Code directly in HTML -->
<img src="http://localhost:3000/api/qrcode?text=https://google.com&width=400&colorDark=101224" alt="QR Code">

<!-- Fetching an SVG representation -->
<img src="http://localhost:3000/api/qrcode?text=hello&format=svg&colorDark=8b5cf6" alt="QR SVG">
```

### `POST /generate`
Generate base64 data URLs.
- Payload Body: JSON object containing text, format, width, margin, ecc, colorDark, colorLight, logoDataUrl, and logoWidthPercent.

---

## Embedded Logo Support

- **SVG Mode**: Logos are injected natively at the backend using high-performance vector overlays, ensuring crisp resolution scaling.
- **Raster Mode (PNG/JPEG)**: Logos are composited client-side using Canvas rendering before triggering downloads. Set Error Correction Level to **H (High)** when using logos to guarantee readability.

---

## Clean Code Principles
This application is written with modularized code structures adhering to modern ES6 syntax:
- `routes/qrcode.js` manages HTTP and API routing with input validations and route protection.
- `utils/qrHelper.js` encapsulates the generation parameters, wrapping `qrcode` package callbacks safely.
- `utils/historyHelper.js` handles file I/O operations cleanly with bounds limitation (maximum 50 entries) to prevent memory issues.
