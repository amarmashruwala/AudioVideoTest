import express from 'express';
import cors from 'cors';
import { config } from './config';
import { initializeDatabase } from './db';

// Import Route Handlers
import authRouter from './routes/auth';
import adminRouter from './routes/admin';
import dashboardRouter from './routes/dashboard';
import radioRouter from './routes/radio';
import videoRouter from './routes/video';
import publicRouter from './routes/public';

const app = express();

// Enable Cross-Origin Resource Sharing
app.use(cors({
  origin: '*', // In production, replace with specific domain controls
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-filename', 'x-artist', 'x-title']
}));

// Express Standard Parsers (Raw uploader uses specific raw middleware in its route definition)
app.use((req, res, next) => {
  // If the request path is uploader bypass standard JSON parser
  if (req.path === '/api/radio/media/upload') {
    next();
  } else {
    express.json()(req, res, next);
  }
});

// Mount Routes
app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/radio', radioRouter);
app.use('/api/video', videoRouter);
app.use('/api/public', publicRouter);

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString(), mockMode: config.mockMode });
});

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('❌ Express Global Error Handler caught:', err);
  res.status(500).json({ error: 'Internal gateway error. Something went wrong.' });
});

// Self-Bootstrapping DB and Server Startup
async function startServer() {
  try {
    // 1. Core database bootstrapping
    await initializeDatabase();

    // 2. Launch Express
    app.listen(config.port, () => {
      console.log(`====================================================`);
      console.log(`🌐 Media SaaS API Gateway running on port ${config.port}`);
      console.log(`🛠️ Mode: ${config.nodeEnv}`);
      console.log(`🔌 Mock Streaming Node: ${config.mockMode ? 'ACTIVE (Enabled)' : 'OFFLINE (Real Nodes)'}`);
      console.log(`====================================================`);
    });
  } catch (error) {
    console.error('❌ Failed to launch API Gateway due to system errors:', error);
    process.exit(1);
  }
}

startServer();
