export type RequestOptions = Omit<RequestInit, "method" | "body"> & {
  skipAuth?: boolean; // 跳过鉴权头与 401 登出拦截
};
