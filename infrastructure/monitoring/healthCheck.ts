/**
 * CineVenue Partner — Infrastructure Health Check Probe
 */

export interface HealthCheckResult {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptimeSeconds: number;
  services: {
    partnerWeb: 'up' | 'down';
    coreApi: 'up' | 'down';
  };
}

export async function runHealthCheck(coreApiUrl: string = 'http://localhost:3000/health'): Promise<HealthCheckResult> {
  let coreStatus: 'up' | 'down' = 'down';
  try {
    const res = await fetch(coreApiUrl, { signal: AbortSignal.timeout(3000) });
    if (res.ok) coreStatus = 'up';
  } catch {
    coreStatus = 'down';
  }

  return {
    status: coreStatus === 'up' ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptimeSeconds: process.uptime(),
    services: {
      partnerWeb: 'up',
      coreApi: coreStatus
    }
  };
}
