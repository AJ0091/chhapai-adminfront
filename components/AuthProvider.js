"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { PageLoader } from "@/components/ui";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(
    () =>
      api
        .get("/auth/me")
        .then((res) => setUser(res.data))
        .catch(() => {
          setUser(null);
          // full reload so no stale screen state survives
          // eslint-disable-next-line @next/next/no-location-assign-relative-destination
          window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
        })
        .finally(() => setLoading(false)),
    [],
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      // full reload clears every cached screen of the old session
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/login";
    }
  }, []);

  const can = useCallback((...perms) => !!user && (user.isSuperAdmin || perms.flat().some((p) => user.permissions.includes(p))), [user]);

  if (loading || !user) return <PageLoader />;
  return <AuthContext.Provider value={{ user, can, logout, refresh }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

/** Renders children only when the user has any of `perms`; otherwise a "no access" message. */
export function RequirePermission({ perms, children }) {
  const { can } = useAuth();
  if (!can(perms)) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-6 py-10 text-center">
        <p className="font-medium text-amber-900">You do not have access to this page.</p>
        <p className="mt-1 text-sm text-amber-700">Ask a Super Admin to give you the required permission.</p>
      </div>
    );
  }
  return children;
}
