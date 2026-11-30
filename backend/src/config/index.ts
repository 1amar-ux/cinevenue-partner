import dotenv from 'dotenv';
dotenv.config();

export const BACKEND_CONFIG = {
  port: parseInt(process.env.PARTNER_BACKEND_PORT || '3002', 10),
  coreApiBase: process.env.VITE_API_URL || 'http://localhost:3000/api/v1',
  jwtSecret: process.env.JWT_ACCESS_SECRET || 'staging_access_secret_for_jwt_auth_min_32_chars',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3001'
};
