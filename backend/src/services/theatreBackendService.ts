import { callCoreApi } from '../integrations/coreClient';

export const theatreBackendService = {
  async getTheatre(theatreId: string, token: string) {
    return callCoreApi(`/theatres/${theatreId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getScreens(theatreId: string, token: string) {
    return callCoreApi(`/theatres/${theatreId}/screens`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  },

  async getShows(theatreId: string, token: string) {
    return callCoreApi(`/theatres/${theatreId}/shows`, {
      headers: { Authorization: `Bearer ${token}` }
    });
  }
};
