const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const apiRoutes = require('./routes');

const app = express();

// CLIENT_URL dapat berisi satu atau beberapa origin yang dipisahkan koma.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin: allowedOrigins,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'UP', name: 'MediQ Clinic Management API', version: '1.0.0', timestamp: new Date() });
});

app.use('/api', apiRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: `Rute '${req.originalUrl}' tidak ditemukan di server MediQ.` });
});

app.use((err, req, res, next) => {
  console.error('[Error]:', err);

  let statusCode = err.statusCode || 500;
  let message = err.message || 'Terjadi kesalahan internal server.';

  if (err.code === 'P1001' || err.code === 'P1002' || /Can't reach database server/i.test(message)) {
    statusCode = 503;
    message = 'Tidak dapat terhubung ke database PostgreSQL/Supabase. Pastikan proyek Supabase tidak paused atau cek DATABASE_URL di server/.env.';
  } else if (err.code === 'P2021') {
    statusCode = 500;
    message = 'Tabel database belum tersedia. Jalankan "npm run db:push" dan "npm run db:seed".';
  }

  res.status(statusCode).json({
    success: false,
    message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
});

module.exports = app;
