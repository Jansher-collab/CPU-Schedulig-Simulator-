import axios from "axios";

const baseURL =
  import.meta.env.VITE_API_BASE_URL?.toString().trim() || "http://localhost:5246/api";

export const apiClient = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error?.response?.data?.message ||
      error?.response?.data?.title ||
      error?.message ||
      "An unexpected network error occurred.";
    return Promise.reject(new Error(message));
  }
);
