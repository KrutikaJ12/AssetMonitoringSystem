// AuthContext responsible only for authentication state and RBAC helper methods.
// Its job is to:
// Create the context.
// Store authentication state.
// Provide values.
import { createContext, useCallback, useMemo, useState } from "react";
import type { ReactNode } from "react";
interface AuthModule {
  moduleCode: string;
}

interface AuthPermission {
  PermissionCode: string;
}

interface AuthRole {
  roleCode: string;
}
interface AuthUser {
  fullName: string;
  emailId: string;
}

interface AuthState {
  accessToken: string | null;
  user: AuthUser | null;
  roles: AuthRole[];
  permissions: AuthPermission[];
  permissionCodes?: string[];
  modules: AuthModule[];
}

interface AuthContextValue extends AuthState {
  isAuthenticated: boolean;
  setAuthentication: (data: LoginAuthData) => void;
  clearAuthentication: () => void;
  logout: () => Promise<void>;
  hasPermission: (permissionCode: string) => boolean;
  hasAnyPermission: (...permissionCodes: string[]) => boolean;
  hasRole: (roleCode: string) => boolean;
  hasModule: (moduleCode: string) => boolean;
}
interface AuthUser {
  fullName: string;
  emailId: string;
  [key: string]: unknown;
}

interface LoginAuthData {
  accessToken: string;
  user: AuthUser;
  roles?: AuthRole[];
  permissions?: AuthPermission[];
  permissionCodes?: string[];
  modules?: AuthModule[];
}

export const AuthContext = createContext<AuthContextValue | null>(null);

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const STORAGE_KEY = "asset-monitoring-auth";
const emptyAuthState: AuthState = {
  accessToken: null,
  user: null,
  roles: [],
  permissions: [],
  permissionCodes: [],
  modules: [],
};

function loadStoredAuthentication(): AuthState {
  
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    if (!stored) {
      return emptyAuthState;
    }

    return JSON.parse(stored);
  } catch {
    localStorage.removeItem(STORAGE_KEY);

    return emptyAuthState;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>(
    loadStoredAuthentication,
  );

  const permissionSet = useMemo(
    () =>
      new Set(
        authState.permissions.map((permission) => permission.PermissionCode),
      ),
    [authState.permissions],
  );

  // const saveAuthentication = useCallback((newState) => {
  //   setAuthState(newState);

  //   sessionStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
  // }, []);
  const setAuthentication = useCallback((data: LoginAuthData) => {
    const newState: AuthState = {
      accessToken: data.accessToken,
      user: data.user,
      roles: data.roles ?? [],
      permissions: data.permissions ?? [],
      permissionCodes: data.permissionCodes ?? [],
      modules: data.modules ?? [],
    };

    setAuthState(newState);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(newState));
    localStorage.setItem("accessToken", data.accessToken);
  }, []);
  const clearAuthentication = useCallback(() => {
    setAuthState(emptyAuthState);

    localStorage.removeItem("asset-monitoring-auth");
    localStorage.removeItem("accessToken");
    // sessionStorage.removeItem(STORAGE_KEY);
  }, []);

  //   const login = useCallback(
  //     async (loginId, password) => {
  //       const response = await fetch(`${API_BASE_URL}/auth/login`, {
  //         method: "POST",

  //         headers: {
  //           "Content-Type": "application/json",
  //         },

  //         body: JSON.stringify({
  //           loginId,
  //           password,
  //         }),
  //       });

  //       const result = await response.json();

  //       if (!response.ok) {
  //         throw new Error(result.message || "Login failed.");
  //       }

  //       const newState = {
  //         accessToken: result.accessToken,

  //         user: result.user,

  //         roles: result.roles || [],

  //         permissions: result.permissions || [],

  //         permissionCodes: result.permissionCodes || [],

  //         modules: result.modules || [],
  //       };

  //       saveAuthentication(newState);

  //       return newState;
  //     },
  //     [saveAuthentication],
  //   );

  const logout = useCallback(async () => {
    try {
      if (authState.accessToken) {
        await fetch(`${API_BASE_URL}/auth/logout`, {
          method: "POST",

          headers: {
            Authorization: `Bearer ${authState.accessToken}`,
          },
        });
      }
    } catch (error) {
      console.error("Logout request failed:", error);
    } finally {
      clearAuthentication();
    }
  }, [authState.accessToken, clearAuthentication]);

  const hasPermission = useCallback(
    (permissionCode: string) => permissionSet.has(permissionCode),
    [permissionSet],
  );

  const hasAnyPermission = useCallback(
    (...permissionCodes: string[]) =>
      permissionCodes.some((code) => permissionSet.has(code)),
    [permissionSet],
  );

  const hasRole = useCallback(
    (roleCode: string) =>
      authState.roles.some((role) => role.roleCode === roleCode),
    [authState.roles],
  );
  const hasModule = useCallback(
    (moduleCode: string): boolean =>
      authState.modules.some(
        (module: { moduleCode: string }) => module.moduleCode === moduleCode,
      ),
    [authState.modules],
  );
  // const authFetch = useCallback(
  //     async (url, options = {}) => {
  //         if (!authState.accessToken) {
  //             throw new Error(
  //                 "Authentication is required."
  //             );
  //         }

  //         const headers = new Headers(
  //             options.headers || {}
  //         );

  //         headers.set(
  //             "Authorization",
  //             `Bearer ${authState.accessToken}`
  //         );

  //         if (
  //             options.body &&
  //             !headers.has("Content-Type")
  //         ) {
  //             headers.set(
  //                 "Content-Type",
  //                 "application/json"
  //             );
  //         }

  //         const response = await fetch(
  //             `${API_BASE_URL}${url}`,
  //             {
  //                 ...options,
  //                 headers
  //             }
  //         );

  //         if (response.status === 401) {
  //             clearAuthentication();
  //         }

  //         return response;
  //     },
  //     [
  //         authState.accessToken,
  //         clearAuthentication
  //     ]
  // );

  const contextValue = useMemo(
    () => ({
      ...authState,

      isAuthenticated: Boolean(authState.accessToken && authState.user),

      setAuthentication,
      clearAuthentication,
      logout,
      hasPermission,
      hasAnyPermission,
      hasRole,
      hasModule,
    }),
    [
      authState,
      setAuthentication,
      clearAuthentication,
      logout,
      hasPermission,
      hasAnyPermission,
      hasRole,
      hasModule,
    ],
  );

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
}
