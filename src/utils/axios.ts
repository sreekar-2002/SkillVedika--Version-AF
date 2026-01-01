import axios from "axios";
import toast from "react-hot-toast";

/* =====================================================
   BASE URL HELPERS
===================================================== */

// Root backend URL (NO /api)
const getBackendRoot = () => {
  const url = process.env.NEXT_PUBLIC_API_URL;

  if (!url) {
    console.warn(
      "[Axios] NEXT_PUBLIC_API_URL not set, defaulting to http://localhost:8000"
    );
    return "http://localhost:8000";
  }

  // Remove /api and trailing slash if present
  return url.replace(/\/api\/?$/, "").replace(/\/$/, "");
};

// API URL (ALWAYS /api)
const getApiURL = () => {
  const root = getBackendRoot();
  return `${root}/api`;
};

/* =====================================================
   SANCTUM AXIOS (CSRF)
===================================================== */

export const apiSanctum = axios.create({
  baseURL: getBackendRoot(),
  withCredentials: true, // 🔥 REQUIRED
  headers: {
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
  },
});

/* =====================================================
   API AXIOS (AUTHENTICATED)
===================================================== */

export const api = axios.create({
  baseURL: getApiURL(),
  withCredentials: true, // 🔥 REQUIRED
  headers: {
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
  },
});

/* =====================================================
   CSRF INTERCEPTOR (SANCTUM REQUIREMENT)
===================================================== */

api.interceptors.request.use(async (config) => {
  if (typeof window === "undefined") return config;

  const method = (config.method || "get").toLowerCase();
  const needsCsrf = !["get", "head", "options"].includes(method);

  if (needsCsrf) {
    // Get XSRF-TOKEN from cookies
    const getCookie = (name: string): string | null => {
      const value = `; ${document.cookie}`;
      const parts = value.split(`; ${name}=`);
      if (parts.length === 2) {
        return parts.pop()?.split(';').shift() || null;
      }
      return null;
    };

    let xsrfToken = getCookie('XSRF-TOKEN');
    
    // If no XSRF token, fetch it first
    if (!xsrfToken) {
      try {
        await apiSanctum.get("/sanctum/csrf-cookie");
        xsrfToken = getCookie('XSRF-TOKEN');
      } catch {
        if (process.env.NODE_ENV === "development") {
          console.warn("[Axios] CSRF cookie fetch failed (non-blocking)");
        }
      }
    }

    // Set X-XSRF-TOKEN header if we have the token
    if (xsrfToken) {
      // Decode the token (Laravel encodes it)
      const decodedToken = decodeURIComponent(xsrfToken);
      config.headers['X-XSRF-TOKEN'] = decodedToken;
    }
  }

  return config;
});

/* =====================================================
   RESPONSE INTERCEPTOR (FIXED)
===================================================== */
let sessionToastShown = false;

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;

    if (typeof window !== "undefined" && status === 401) {
      /**
       * ✅ Show toast ONLY ONCE
       * ✅ Do NOT redirect immediately
       * ✅ Let middleware handle navigation
       */
      if (!sessionToastShown) {
        sessionToastShown = true;

        toast.error("Session expired. Please log in again.", {
          id: "session-expired",
        });

        console.warn("[Axios] Session expired (401 received)");
      }
    }

    return Promise.reject(error);
  }
);
