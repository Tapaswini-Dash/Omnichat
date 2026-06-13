import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8000",
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

let isRefreshing = false;
let failedQueue = [];

const SKIP_AUTH_REDIRECT = new Set(["/users", "/admin/users"]);
const isAuthRoute = (url = "") =>
  url.includes("/auth/me") ||
  url.includes("/auth/login") ||
  url.includes("/auth/signup") ||
  url.includes("/auth/refresh") ||
  url.includes("/auth/token");

const shouldSkipRedirect = (url = "") => SKIP_AUTH_REDIRECT.has(new URL(url).pathname.replace('/api', ''));

const processQueue = (error) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve();
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const originalUrl = original?.url || '';

    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !isAuthRoute(originalUrl)
    ) {
      console.warn("API 401 detected, attempting refresh for:", originalUrl);
      
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(() => api(original)).catch((e) => Promise.reject(e));
      }

      original._retry = true;
      isRefreshing = true;

      try {
        await api.post("/auth/refresh");
        processQueue(null);
        console.log("Token refreshed successfully");
        return api(original);
      } catch (refreshError) {
        processQueue(refreshError);
        console.error("Refresh failed:", refreshError.response?.data || refreshError.message);
        if (!shouldSkipRedirect(originalUrl) && window.location.pathname !== "/auth") {
          window.location.href = "/auth";
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────────────
export const loginRequest    = (email, password) => api.post("/auth/login", { email, password });
export const signupRequest   = (data)            => api.post("/auth/signup", data);
export const getMe           = ()                => api.get("/auth/me");
export const logoutRequest   = ()                => api.post("/auth/logout");
export const logoutAllRequest= ()                => api.post("/auth/logout-all");
export const refreshTokenRequest = ()            => api.post("/auth/refresh");

// ── Users ─────────────────────────────────────────────────────────────────────
export const getUser        = (userId) => api.get(`/users/${userId}`);
export const searchUsers    = (q)      => api.get("/users", { params: { q } });
export const updateProfile  = (data)   => api.patch("/users/me", data);
export const getNotifications = ()     => api.get("/users/me/notifications");
export const markNotifRead  = (id)     => api.patch(`/users/me/notifications/${id}/read`);

// ── DM Messages ───────────────────────────────────────────────────────────────
export const getMessages    = (userId, page = 1) => api.get(`/messages/${userId}`, { params: { page } });
export const sendMessage    = (userId, data)     => api.post(`/messages/${userId}`, data);
export const editMessage    = (msgId, data)      => api.patch(`/messages/${msgId}`, data);
export const deleteMessage  = (msgId)            => api.delete(`/messages/${msgId}`);
export const reactToMessage = (msgId, emoji)     => api.post(`/messages/${msgId}/react`, { emoji });

// ── Groups ────────────────────────────────────────────────────────────────────
// FIX: was "/messages/groups/list" — backend router mounts at root, correct path is "/groups"
export const getGroups = () => api.get("/groups");

// FIX: was (groupName, groupDescription) with query params — backend expects JSON body with member_ids
export const createGroup = (body) => api.post("/groups", body);
// body shape: { group_name: string, group_description: string, member_ids: number[] }

// FIX: was "/messages/groups/{id}/join" — correct is "/groups/{id}/join"
export const joinGroup = (groupId) => api.post(`/groups/${groupId}/join`);

// This one was already correct — GET /groups/{id}/messages
export const getGroupMessages = (groupId, page = 1) =>
  api.get(`/groups/${groupId}/messages`, { params: { page } });

// ── Rooms (sidebar conversation list) ────────────────────────────────────────
export const getRooms        = ()                  => api.get("/rooms");
export const getRoomMembers  = (roomId)            => api.get(`/rooms/${roomId}/members`);
export const addRoomMember   = (roomId, userId)    => api.post(`/rooms/${roomId}/members`, null, { params: { user_id: userId } });
export const removeRoomMember= (roomId, userId)    => api.delete(`/rooms/${roomId}/members/${userId}`);

// ── Files ─────────────────────────────────────────────────────────────────────
export const uploadFile = (formData) =>
  api.post("/files/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

// ── Business ──────────────────────────────────────────────────────────────────
export const getBusinessProfile   = ()                         => api.get("/business/me");
export const updateBusinessProfile= (params)                   => api.patch("/business/me", null, { params });
export const getBusinessStats     = ()                         => api.get("/business/me/stats");
export const getBusinessChannels  = ()                         => api.get("/business/me/channels");
export const createChannel        = (name, description, isPrivate) =>
  api.post("/business/me/channels", null, { params: { name, description, is_private: isPrivate } });
export const getChannelMessages   = (channelId, page = 1)     => api.get(`/business/me/channels/${channelId}/messages`, { params: { page } });
export const sendChannelMessage   = (channelId, content, msgType = "text") =>
  api.post(`/business/me/channels/${channelId}/messages`, null, { params: { content, msg_type: msgType } });
export const getBroadcasts        = ()                         => api.get("/business/me/broadcasts");
export const sendBroadcast        = (title, content)           => api.post("/business/me/broadcasts", null, { params: { title, content } });
export const getInbox             = (status)                   => api.get("/business/me/inbox", { params: status ? { status } : {} });
export const updateTicket         = (ticketId, params)         => api.patch(`/business/me/inbox/${ticketId}`, null, { params });
export const getAnalytics         = (period = 30)              => api.get("/business/me/analytics", { params: { period } });

// ── Admin ─────────────────────────────────────────────────────────────────────
export const getAdminStats      = ()           => api.get("/admin/stats");
export const getAdminUsers      = (params)     => api.get("/admin/users", { params });
export const verifyUser         = (userId)     => api.patch(`/admin/users/${userId}/verify`);
export const banUser            = (userId)     => api.patch(`/admin/users/${userId}/ban`);
export const getAdminBusinesses = ()           => api.get("/admin/businesses");
export const verifyBusiness     = (bizId)      => api.patch(`/admin/businesses/${bizId}/verify`);
export const getSecurityLogs    = (page = 1)   => api.get("/admin/security-logs", { params: { page } });

export default api;