require('dotenv').config();
const express = require('express');
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const { countRoute, countUnmatched, getStatsSnapshot } = require('./middleware/requestStats');

const app = express();

app.use(express.json());

app.get('/stats', (req, res) => {
  res.json({ routes: getStatsSnapshot() });
});

app.get('/api/health', countRoute('GET /api/health'), (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api', authRoutes);
app.use('/api', userRoutes);

// 404 handler for /api
app.use('/api', countUnmatched, (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

app.use(countUnmatched);

// centralized error handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

const port = process.env.PORT || 3001;
if (require.main === module) {
  app.listen(port, () => {
    console.log(`API listening on http://localhost:${port}`);
  });
}

module.exports = app; // export for testing
