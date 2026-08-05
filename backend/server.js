const dotenv = require('dotenv');
dotenv.config();

const cors = require('cors');
const express = require('express');
const path = require('path');
const pool = require('./db/connection');
const dashboardRoutes = require('./routes/dashboardRoutes');

const app = express();
const port = Number(process.env.PORT || 5000);

app.use(cors());
app.use(express.json());

app.get('/api/health', async (req, res, next) => {
  try {
    await pool.query('SELECT 1 AS ok');
    res.json({
      status: 'ok',
      database: process.env.DB_NAME || 'call_dashboard'
    });
  } catch (error) {
    next(error);
  }
});

app.use('/api/dashboard', dashboardRoutes);

/* Serve React build */
app.use(express.static(path.join(__dirname, '../frontend/dist')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/dist/index.html'));
});

app.use((error, req, res, next) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const isUploadTooLarge = error.code === 'LIMIT_FILE_SIZE';

  console.error(error);
  res.status(isUploadTooLarge ? 400 : error.status || 500).json({
    message: isUploadTooLarge ? 'CSV files must be 10 MB or smaller.' : 'Dashboard API request failed',
    detail: isProduction ? undefined : error.message
  });
});

app.listen(port, () => {
  console.log(`Dashboard API running on http://localhost:${port}`);
});
