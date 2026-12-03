const authTokenStorageKey = "forma_auth_token";

type UnauthorizedListener = () => void;

const unauthorizedListeners = new Set<UnauthorizedListener>();
let memoryToken: string | undefined;

export const getAuthToken = (): string | undefined => {
  if (memoryToken) return memoryToken;

  try {
    const stored = window.localStorage.getItem(authTokenStorageKey) ?? undefined;
    memoryToken = stored;
    return stored;
  } catch {
    return memoryToken;
  }
};

export const setAuthToken = (token: string) => {
  memoryToken = token;
  try {
    window.localStorage.setItem(authTokenStorageKey, token);
  } catch {
    // 隐私模式或存储受限时退回内存持有令牌
  }
};

export const clearAuthToken = () => {
  memoryToken = undefined;
  try {
    window.localStorage.removeItem(authTokenStorageKey);
  } catch {
    // 忽略存储不可用错误
  }
};

export const onUnauthorized = (listener: UnauthorizedListener) => {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
};

export const notifyUnauthorized = () => {
  clearAuthToken();
  for (const listener of unauthorizedListeners) {
    listener();
  }
};
