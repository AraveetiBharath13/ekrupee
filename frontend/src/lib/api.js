import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const BACKEND_ROOT = BACKEND_URL;
export const CAMPAIGN_SLUG = "ek_aaravi_2026";
export const RAZORPAY_KEY_ID = process.env.REACT_APP_RAZORPAY_KEY_ID;

const client = axios.create({
  baseURL: API,
  withCredentials: true,
});

// Turn a stored relative URL like "/api/uploads/abc.jpg" into a fully-qualified URL.
// Full URLs are returned unchanged.
export function absUrl(u) {
  if (!u) return u;
  if (u.startsWith("http://") || u.startsWith("https://")) return u;
  if (u.startsWith("/api/")) return `${BACKEND_URL}${u}`;
  return u;
}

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

  // Auth (admin only) — Google OAuth 2.0 (backend-driven)
  authMe: () => client.get(`/auth/me`).then((r) => r.data),
  authLogout: () => client.post(`/auth/logout`).then((r) => r.data),

  // Admin
  adminCreateCampaign: (payload) => client.post(`/admin/campaigns`, payload).then((r) => r.data),
  adminAllCampaigns: () => client.get(`/admin/campaigns`).then((r) => r.data),
  adminPendingCampaigns: () => client.get(`/admin/campaigns/pending`).then((r) => r.data),
  adminReview: (id, payload) =>
    client.post(`/admin/campaigns/${id}/review`, payload).then((r) => r.data),
  adminDonations: (id) => client.get(`/admin/donations/${id}`).then((r) => r.data),

  // Lifecycle: pause / resume / end
  adminPauseCampaign: (id, reason) =>
    client.post(`/admin/campaigns/${id}/pause`, { reason }).then((r) => r.data),
  adminResumeCampaign: (id) =>
    client.post(`/admin/campaigns/${id}/resume`).then((r) => r.data),
  adminEndCampaign: (id, reason) =>
    client.post(`/admin/campaigns/${id}/end`, { reason }).then((r) => r.data),

  // Image upload — multipart form
  adminUploadImage: (file) => {
    const form = new FormData();
    form.append("file", file);
    return client
      .post(`/admin/uploads/image`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  // Report — returns URL to open in new tab (browser handles Content-Disposition)
  adminReportUrl: (id) => `${API}/admin/campaigns/${id}/report.pdf`,
};
