import { api } from "./api.js";

export const profileService = {
  getPublic: () => api.get("/profile/public"),
  get: () => api.get("/profile"),
  update: (patch) => api.patch("/profile", patch),
};
