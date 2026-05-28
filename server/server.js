const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const apiRoutes = require('./routes/api');
const seedDatabase = require('./services/seeder');
const { Course } = require('./models/schemas');

// Load environment configurations
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auralearn';

// Enable CORS and parsing systems
app.use(cors({ origin: '*' })); // Enable global CORS for testing
app.use(express.json());

// Bind API router endpoints
app.use('/api', apiRoutes);

// Base Health probe route
app.get('/health', (req, res) => {
  res.json({
    status: 'ONLINE',
    uptime: process.uptime(),
    dbState: mongoose.connection.readyState === 1 ? 'CONNECTED' : 'DISCONNECTED',
    timestamp: new Date()
  });
});

// Global central error handler middleware
app.use((err, req, res, next) => {
  console.error('Unhandled System Error Exception:', err.stack);
  res.status(500).json({
    message: 'An internal unhandled error has occurred in the AuraLearn Engine.',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// Establish MongoDB connection
console.log('Connecting to AuraLearn Core Database at:', MONGO_URI);
mongoose.connect(MONGO_URI)
  .then(async () => {
    console.log('Successfully connected to MongoDB Cluster.');

    // Auto-bootstrap check: Seed database if Course collection is empty
    const courseCount = await Course.countDocuments();
    if (courseCount === 0) {
      console.log('Course catalog empty. Triggering auto-bootstrap seed sequence...');
      await seedDatabase();
    } else {
      console.log(`Active course catalog loaded: ${courseCount} courses online.`);
    }

    // Launch server listener
    app.listen(PORT, () => {
      console.log(`=======================================================`);
      console.log(` AuraLearn AI Backend Server is live on Port: ${PORT}`);
      console.log(` API Endpoint Map: http://127.0.0.1:${PORT}/api`);
      console.log(` Uptime Probe: http://127.0.0.1:${PORT}/health`);
      console.log(`=======================================================`);
    });
  })
  .catch((err) => {
    console.error('CRITICAL DATABASE CONNECTION FAILURE:', err);
    process.exit(1);
  });
