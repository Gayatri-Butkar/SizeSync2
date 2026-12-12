import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000";
const TOKEN_KEY = "sizesync_access_token";

export async function getToken() {
  try { return Platform.OS === "web" ? localStorage.getItem(TOKEN_KEY) : await SecureStore.getItemAsync(TOKEN_KEY); } catch { return null; }
}
export async function saveToken(token: string) {
  if (Platform.OS === "web") localStorage.setItem(TOKEN_KEY, token); else await SecureStore.setItemAsync(TOKEN_KEY, token);
}
export async function clearToken() {
  try { if (Platform.OS === "web") localStorage.removeItem(TOKEN_KEY); else await SecureStore.deleteItemAsync(TOKEN_KEY); } catch {}
}
export async function api<T = any>(path: string, options: RequestInit = {}, authenticated = true): Promise<T> {
  const token = authenticated ? await getToken() : null;
  const response = await fetch(API_URL + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(options.headers ?? {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) { const details = data.details?.fieldErrors ? Object.entries(data.details.fieldErrors).filter(([,v]) => Array.isArray(v) && v.length).map(([k,v]) => k + ": " + (v as string[]).join(", ")).join(" | ") : ""; throw new Error([data.error ?? data.reason ?? data.message ?? "Request failed (" + response.status + ")", details].filter(Boolean).join(" — ")); }
  return data as T;
}
