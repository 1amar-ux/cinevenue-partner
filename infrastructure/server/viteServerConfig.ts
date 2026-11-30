/**
 * CineVenue Partner — Infrastructure Server Configuration
 */

export const SERVER_CONFIG = {
  port: parseInt(process.env.VITE_PARTNER_PORT || '3001', 10),
  host: '0.0.0.0',
  coreApiTarget: process.env.VITE_API_URL || 'http://localhost:3000',
  proxyRules: {
    '/api': {
      target: process.env.VITE_API_URL || 'http://localhost:3000',
      changeOrigin: true,
      secure: false
    }
  }
};
