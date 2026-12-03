import { getAuthToken, notifyUnauthorized } from "./auth";
import type { RequestOptions } from "./model";

type InternalRequestOptions = RequestInit & {
  skipAuth?: boolean;
};

const request = async (url: string, options: InternalRequestOptions): Promise<Response> => {
  const { skipAuth, ...fetchOptions } = options;
  const headers = new Headers(fetchOptions.headers);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  if (fetchOptions.method === "POST" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const token = skipAuth ? undefined : getAuthToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(url, {
    cache: "no-store",
    ...fetchOptions,
    headers,
  });

  if (response.status === 401 && token && getAuthToken() === token) {
    notifyUnauthorized();
  }
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  return response;
};

const get = async <Data = unknown>(url: string, options?: RequestOptions): Promise<Data> => {
  const response = await request(url, { ...options, method: "GET" });
  return response.json() as Promise<Data>;
};

const post = async <Data = void>(url: string, body: unknown, options?: RequestOptions): Promise<Data> => {
  const response = await request(url, { ...options, method: "POST", body: JSON.stringify(body) });
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as Data;
};

const postStream = (url: string, body: unknown, options?: RequestOptions): Promise<Response> => {
  const headers = new Headers(options?.headers);
  if (!headers.has("Accept")) headers.set("Accept", "text/event-stream");
  return request(url, { ...options, method: "POST", headers, body: JSON.stringify(body) });
};

const del = async (url: string, options?: RequestOptions): Promise<void> => {
  await request(url, { ...options, method: "DELETE" });
};

export const http = { get, post, postStream, del };
