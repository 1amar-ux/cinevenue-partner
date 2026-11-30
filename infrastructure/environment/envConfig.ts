/**
 * CineVenue Partner — Environment Configuration Loader
 */

export interface PartnerEnvironment {
  apiUrl: string;
  appEnv: 'development' | 'staging' | 'production';
  partnerPort: number;
  corsOrigin: string;
}

export function loadPartnerEnvironment(): PartnerEnvironment {
  return {
    apiUrl: import.meta.env?.VITE_API_URL || 'http://localhost:3000',
    appEnv: (import.meta.env?.VITE_APP_ENV as any) || 'staging',
    partnerPort: parseInt(import.meta.env?.VITE_PARTNER_PORT || '3001', 10),
    corsOrigin: import.meta.env?.VITE_CORS_ORIGIN || 'http://localhost:3001'
  };
}
