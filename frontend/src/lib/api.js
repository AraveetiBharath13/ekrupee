import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const CAMPAIGN_SLUG = "ek_aaravi_2026";
export const RAZORPAY_KEY_ID = process.env.REACT_APP_RAZORPAY_KEY_ID;

const client = axios.create({
  baseURL: API,
  withCredentials: true,
});

export const api = {
  getCampaign: (id = CAMPAIGN_SLUG) => client.get(`/campaigns/${id}`).then((r) => r.data),
  listCampaigns: () => client.get(`/campaigns`).then((r) => r.data),
  getSupporters: (id = CAMPAIGN_SLUG, limit = 3000) =>
    client.get(`/campaigns/${id}/supporters`, { params: { limit } }).then((r) => r.data),
  getActivity: (id = CAMPAIGN_SLUG, limit = 15) =>
    client.get(`/campaigns/${id}/activity`, { params: { limit } }).then((r) => r.data),
  getReferrals: (id, supporterId) =>
    client.get(`/campaigns/${id}/supporters/${supporterId}/referrals`).then((r) => r.data),

  // Razorpay donation flow (no donor auth)
  createOrder: (payload) => client.post(`/donate/order`, payload).then((r) => r.data),
  verifyPayment: (payload) => client.post(`/donate/verify`, payload).then((r) => r.data),

  // Auth (admin only)
  authSession: (session_id) => client.post(`/auth/session`, { session_id }).then((r) => r.data),
  authMe: () => client.get(`/auth/me`).then((r) => r.data),
  authLogout: () => client.post(`/auth/logout`).then((r) => r.data),

  // Admin
  adminCreateCampaign: (payload) => client.post(`/admin/campaigns`, payload).then((r) => r.data),
  adminAllCampaigns: () => client.get(`/admin/campaigns`).then((r) => r.data),
  adminPendingCampaigns: () => client.get(`/admin/campaigns/pending`).then((r) => r.data),
  adminReview: (id, payload) =>
    client.post(`/admin/campaigns/${id}/review`, payload).then((r) => r.data),
  adminDonations: (id) => client.get(`/admin/donations/${id}`).then((r) => r.data),
};
