import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const CAMPAIGN_ID = "ek_aaravi_2026";

export const api = {
  getCampaign: () => axios.get(`${API}/campaigns/${CAMPAIGN_ID}`).then((r) => r.data),
  getSupporters: (limit = 1000) =>
    axios
      .get(`${API}/campaigns/${CAMPAIGN_ID}/supporters`, { params: { limit } })
      .then((r) => r.data),
  getActivity: (limit = 12) =>
    axios
      .get(`${API}/campaigns/${CAMPAIGN_ID}/activity`, { params: { limit } })
      .then((r) => r.data),
  getReferrals: (supporterId) =>
    axios
      .get(`${API}/campaigns/${CAMPAIGN_ID}/supporters/${supporterId}/referrals`)
      .then((r) => r.data),
  donate: (payload) =>
    axios.post(`${API}/donate`, { campaign_id: CAMPAIGN_ID, ...payload }).then((r) => r.data),
};
