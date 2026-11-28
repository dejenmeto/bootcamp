import { api, getAccessToken } from "./api.js";

const toQuery = (params = {}) => {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") qs.set(k, v);
  }
  const s = qs.toString();
  return s ? `?${s}` : "";
};

export const certificateService = {
  list: (params = {}) => api.get(`/certificates${toQuery(params)}`),
  getById: (id) => api.get(`/certificates/${id}`),
  issue: (payload) => api.post("/certificates/issue", payload),
  revoke: (id, reason) => api.post(`/certificates/${id}/revoke`, { reason }),

  listTemplates: () => api.get("/certificates/templates"),
  createTemplate: (payload) => api.post("/certificates/templates", payload),
  updateTemplate: (id, payload) =>
    api.patch(`/certificates/templates/${id}`, payload),
  deleteTemplate: (id) => api.delete(`/certificates/templates/${id}`),
  delete: (id) => api.delete(`/certificates/${id}`),

  listMine: () => api.get("/learning/my-certificates"),

  verify: (code) => {
    return fetch(`/api/certificates/verify/${encodeURIComponent(code)}`).then(
      async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          const err = new Error(
            json?.error?.message ?? "Certificate not found",
          );
          err.status = res.status;
          throw err;
        }
        return json.data;
      },
    );
  },

  async downloadPdf(id) {
    const token = getAccessToken();
    if (!token) throw new Error("Not authenticated");

    const res = await fetch(`/api/certificates/${id}/download`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) {
      const json = await res.json().catch(() => null);
      throw new Error(
        json?.error?.message ?? `Download failed (${res.status})`,
      );
    }

    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `certificate-${id}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => window.URL.revokeObjectURL(url), 1000);
  },
};
