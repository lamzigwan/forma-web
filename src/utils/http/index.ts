import type { RequestOptions } from "./model";

const request = async (url: string, options: RequestInit): Promise<Response> => {
  const headers = new Headers(options.headers);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  if (options.method === "POST" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    cache: "no-store",
    ...options,
    headers,
  });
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

const del = async (url: string, options?: RequestOptions): Promise<void> => {
  await request(url, { ...options, method: "DELETE" });
};

export const http = { get, post, del };
