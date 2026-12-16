/**
 * The only place that reads environment values. Change them in `.env`, never in code.
 * vite.config.js stops the build when a required value is missing.
 * The company wallet that receives payments comes from the backend `.env`.
 */
export const API_ORIGIN = String(import.meta.env.VITE_API_ORIGIN || "").trim().replace(/\/+$/, "");
export const API_BASE_URL = `${API_ORIGIN}/api`;
export const USDT_ADDRESS = String(import.meta.env.VITE_USDT_ADDRESS || "").trim();
