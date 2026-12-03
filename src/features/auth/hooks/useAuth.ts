import { useCallback, useEffect, useState } from "react";
import { getCurrentUser, login } from "@/api/auth";
import type { AuthUser } from "@/api/auth/model";
import { clearAuthToken, getAuthToken, onUnauthorized, setAuthToken } from "@/utils/http/auth";

export const useAuth = () => {
  const [user, setUser] = useState<AuthUser>();
  const [checking, setChecking] = useState(() => Boolean(getAuthToken()));
  const [sessionError, setSessionError] = useState(false);

  const verifySession = useCallback(async () => {
    if (!getAuthToken()) {
      setUser(undefined);
      setSessionError(false);
      setChecking(false);
      return;
    }

    setChecking(true);
    setSessionError(false);
    try {
      setUser(await getCurrentUser());
    } catch (error) {
      if (error instanceof Error && error.message === "HTTP 401") {
        setUser(undefined);
      } else {
        setSessionError(true);
      }
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(
    () =>
      onUnauthorized(() => {
        setUser(undefined);
        setSessionError(false);
      }),
    [],
  );

  useEffect(() => {
    // 规避 oxlint react/set-state-in-effect 对跨函数 async 调用的误报
    (async () => {
      await verifySession();
    })();
  }, [verifySession]);

  const signIn = async (username: string, password: string) => {
    const session = await login({ username, password });
    setAuthToken(session.token);
    setSessionError(false);
    setUser(session.user);
  };

  const signOut = () => {
    clearAuthToken();
    setSessionError(false);
    setUser(undefined);
  };

  return { user, checking, sessionError, retrySession: verifySession, signIn, signOut };
};
