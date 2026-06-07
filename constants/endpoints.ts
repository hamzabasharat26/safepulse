// constants/endpoints.ts
const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

export const Endpoints = {
  auth: {
    signup: `${API_URL}/auth/signup`,
    login: `${API_URL}/auth/login`,
    me: `${API_URL}/auth/me`,
    changePassword: `${API_URL}/auth/change-password`,
  },
  card: (id: string) => `${API_URL}/card/${id}`,
  actions: {
    sendMessage: `${API_URL}/actions/send-message`,
    requestCallback: `${API_URL}/actions/request-callback`,
    sendLocation: `${API_URL}/actions/send-location`,
  },
  dashboard: {
    stats: `${API_URL}/dashboard/stats`,
    alerts: `${API_URL}/dashboard/alerts`,
    markRead: `${API_URL}/dashboard/alerts/mark-read`,
  },
  contacts: {
    base: `${API_URL}/contacts`,
    reveal: (id: string) => `${API_URL}/contacts/${id}/reveal`,
    detail: (id: string) => `${API_URL}/contacts/${id}`,
    reorder: `${API_URL}/contacts/reorder/bulk`,
  },
  profile: {
    base: `${API_URL}/profile`,
    photo: `${API_URL}/profile/photo`,
    account: `${API_URL}/profile/account`,
  },
  qr: {
    base: `${API_URL}/qr`,
    regenerate: `${API_URL}/qr/regenerate`,
  },
  notifications: {
    register: `${API_URL}/notifications/register-token`,
  }
};
