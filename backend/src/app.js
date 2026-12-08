import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import env, { integrationsStatus } from './config/env.js';
import openApiSpec from './docs/openapi.js';
import authRoutes from './routes/authRoutes.js';
import publicRoutes from './routes/publicRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import webhookRoutes from './routes/webhookRoutes.js';
import { apiLimiter } from './middleware/rateLimitMiddleware.js';
import { sanitizeRequest } from './middleware/sanitizeMiddleware.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);

const allowedOrigins = env.CLIENT_URL.split(',').map((o) => o.trim());
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return cb(null, true);
      }
      return cb(new Error('Not allowed by CORS'));
    },
    credentials: true
  })
);

if (env.NODE_ENV !== 'test') {
  app.use(morgan('combined'));
}

// Raw body middleware MUST precede express.json() for HMAC webhook signature verification
app.use('/api/v1/webhooks', express.raw({ type: 'application/json', limit: '1mb' }), webhookRoutes);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
app.use(sanitizeRequest);

if (env.NODE_ENV !== 'test') {
  app.use('/api/v1', apiLimiter);
}

app.get('/api/v1/health', (_req, res) => {
  res.json({
    success: true,
    service: 'Aadhi Aanandha Palace API',
    developer: 'CODEVAP TECHNOLOGIES',
    timestamp: new Date().toISOString(),
    integrations: integrationsStatus()
  });
});

app.use('/api/v1/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/public', publicRoutes);
// Alias groups per REST specification
app.use('/api/v1', publicRoutes);
app.use('/api/v1/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
