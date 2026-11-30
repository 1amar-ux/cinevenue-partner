import express from 'express';
import apiRoutes from './routes';
import { errorHandler } from './middleware/errorHandler';

export function createPartnerApp() {
  const app = express();

  app.use(express.json());
  app.use('/api/v1', apiRoutes);
  app.use(errorHandler);

  return app;
}

export default createPartnerApp;
