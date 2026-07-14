require('dotenv').config();
const express = require('express');
const path = require('path');
const qrRoutes = require('./routes/qrcode');

const app = express();
const PORT = process.env.PORT || 3000;

// Setup view engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Mount routes
app.use('/', qrRoutes);

// 404 Route handler
app.use((req, res, next) => {
  res.redirect('/');
});

// Centralized error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  const statusCode = err.status || 500;
  const message = err.message || 'An unexpected error occurred';
  
  if (req.xhr || req.headers.accept?.includes('json')) {
    res.status(statusCode).json({ success: false, error: message });
  } else {
    res.status(statusCode).send(`<h1>Error ${statusCode}</h1><p>${message}</p>`);
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`=================================================`);
  console.log(`🚀 QR Code Generator Server is running!`);
  console.log(`🔗 Local Dashboard: http://localhost:${PORT}`);
  console.log(`🔗 API Base: http://localhost:${PORT}/api/qrcode`);
  console.log(`=================================================`);
});
