import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the server rejects our token, sign out instead of leaving a half-logged-in screen.
// The auth endpoints are excluded: a wrong password is a 401 too, and /auth/me runs at startup.
const AUTH_CHECK_PATHS = ["/auth/login", "/auth/register", "/auth/me"];

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url || "";
    const isAuthCheck = AUTH_CHECK_PATHS.some((path) => url.startsWith(path));

    if (error.response?.status === 401 && !isAuthCheck && localStorage.getItem("token")) {
      localStorage.removeItem("token");
      window.location.assign("/login");
    }
    return Promise.reject(error);
  }
);

export default api;