import axios from "axios";
import { api, toApiError } from "./client.js";

const data = (request) => request.then((res) => res.data);

// API-01 to API-03
export const authApi = {
  register: (body) => data(api.post("/auth/register", body)),
  login: (body) => data(api.post("/auth/login", body)),
  logout: () => data(api.post("/auth/logout")),
};

// API-04 to API-07
export const usersApi = {
  me: () => data(api.get("/users/me")),
  update: (body) => data(api.patch("/users/me", body)),
  changePassword: (body) => data(api.post("/users/me/password", body)),
  remove: (password) => data(api.delete("/users/me", { data: { password } })),
};

// API-08 to API-13
export const documentsApi = {
  // A file is sent as multipart/form-data, pasted text as JSON.
  create: ({ file, text, title, domain }, onProgress) => {
    if (file) {
      const form = new FormData();
      form.append("domain", domain);
      if (title) form.append("title", title);
      form.append("file", file);
      return data(
        api.post("/documents", form, {
          onUploadProgress: (e) => onProgress?.(e.total ? Math.round((e.loaded / e.total) * 100) : 0),
        }),
      );
    }
    return data(api.post("/documents", { domain, text, ...(title ? { title } : {}) }));
  },
  list: (params, signal) => data(api.get("/documents", { params, signal })),
  get: (id) => data(api.get(`/documents/${id}`)),
  pages: (id) => data(api.get(`/documents/${id}/pages`)),
  fileLink: (id) => data(api.get(`/documents/${id}/file`)),
  remove: (id) => data(api.delete(`/documents/${id}`)),
  // Downloads the original file from the short-lived signed link, so it can be shown inside the page.
  downloadFile: async (url) => {
    try {
      const res = await axios.get(url, { responseType: "blob", timeout: 60000 });
      return res.data;
    } catch (err) {
      throw toApiError(err);
    }
  },
};

// API-26, API-30, API-31
export const adminApi = {
  stats: (params) => data(api.get("/admin/stats", { params })),
  users: (params, signal) => data(api.get("/admin/users", { params, signal })),
  setActive: (id, isActive) => data(api.patch(`/admin/users/${id}`, { is_active: isActive })),
};

// API-32
export const systemApi = {
  health: () => data(api.get("/health", { timeout: 15000 })),
};
