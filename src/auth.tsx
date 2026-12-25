import { ssoEnabled, ssoRequest } from "./sso";
import Loader from "@component/Loader/Loader";
import { AuthAPI } from "@api";
import {
  AUTH_TOKEN_KEY,
  SESSION_CHECK_INTERVAL_MS,
} from "@interface/constant";
import { User } from "@interface/entity.interface";
import {
  APIResponse,
  LoginResponse,
  ServiceResponse,
} from "@interface/http.interface";
import {
  getUserCookie,
  hasValidTokenCookie,
  setTokenCookie,
  setUserCookie,
} from "@service/cookie.service";
import {
  clearSession,
  expireSession,
  registerSessionExpiredHandler,
  resetSessionExpiryGuard,
} from "@service/session.service";
import { getUTCTimestamp } from "@util";
import { AxiosResponse } from "axios";
import { useCurrency } from "currency";
import { encryptPayload } from "encryptor";
import { useRouter } from "next/router";
import {
  ComponentType,
  FC,
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

const DefaultUser: User = {
  id: 0,
  name: "",
  email: "",
  currency: "",
};

type AuthContextType = {
  isAuthenticated: boolean;
  loading: boolean;
  user: User;
  login: (username: string, password: string) => Promise<ServiceResponse>;
  logout: () => void;
  register: (
    name: string,
    email: string,
    password: string
  ) => Promise<ServiceResponse>;
};

const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  user: DefaultUser,
  loading: true,
  login: async (username: string, password: string) => {
    try {
      if (!username && !password) {
        throw new Error("Login failed");
      }
      return { success: true, message: "" };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  },
  logout: () => {
    // This function is purposely left blank
    // because it is only used for
    // the createContext default value
  },
  register: async (name: string, email: string, password: string) => {
    try {
      if (!name && !email && !password) {
        throw new Error("Register failed");
      }
      return { success: true, message: "" };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  },
});

export const AuthProvider: FC<{ children: any }> = ({ children }) => {
  const [user, setUser] = useState<User>(DefaultUser);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { updateCurrency } = useCurrency();

  useEffect(() => {
    registerSessionExpiredHandler(() => {
      setUser(DefaultUser);
      router.replace("/login");
    });
    return () => registerSessionExpiredHandler(null);
  }, [router]);

  useEffect(() => {
    if (ssoEnabled) {
      ssoRequest("session").then(session => {
        if (session.state === "authenticated" && session.user) {
          setUser(session.user as User);
          updateCurrency(session.user.currency);
        } else clearSession();
      }).catch(() => { clearSession(); }).finally(() => setLoading(false));
      return;
    }
    function loadUserFromCookies() {
      if (!hasValidTokenCookie()) {
        if (getUserCookie()) clearSession();
        setLoading(false);
        return;
      }

      const userString = getUserCookie();
      if (userString) {
        const user: User = JSON.parse(userString);
        updateCurrency(user.currency);
        setUser(user);
      }
      setLoading(false);
    }
    loadUserFromCookies();
  }, []);

  useEffect(() => {
    if (ssoEnabled || loading || !user.id) return;

    const verifySession = () => {
      if (!hasValidTokenCookie()) expireSession();
    };
    const verifySessionOnVisible = () => {
      if (document.visibilityState === "visible") verifySession();
    };

    verifySession();
    const interval = window.setInterval(
      verifySession,
      SESSION_CHECK_INTERVAL_MS
    );
    window.addEventListener("focus", verifySession);
    document.addEventListener("visibilitychange", verifySessionOnVisible);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", verifySession);
      document.removeEventListener("visibilitychange", verifySessionOnVisible);
    };
  }, [loading, user.id]);

  const login = async (
    email: string,
    password: string
  ): Promise<ServiceResponse> => {
    // Login user
    try {
      // get server timestamp
      const resp: AxiosResponse<APIResponse<number>> = await AuthAPI.get(
        "/login-state"
      );

      // encrypt payload
      const encPassword = encryptPayload(
        password,
        resp.data.data || getUTCTimestamp()
      );

      const { headers, data }: AxiosResponse<APIResponse<LoginResponse>> =
        await AuthAPI.post("/auth/login", {
          email,
          enc_password: encPassword,
        });
      const loginResponse = data.data as LoginResponse;
      const user: User = {
        id: loginResponse.id || 0,
        name: loginResponse.name,
        email: loginResponse.email,
        currency: loginResponse.currency,
        is_admin: loginResponse.is_admin,
      };
      const token: string = headers[AUTH_TOKEN_KEY] || "";
      if (token) {
        setTokenCookie(token);
        setUserCookie(user);
        resetSessionExpiryGuard();
        setUser(user);
        updateCurrency(user.currency);
        window.location.pathname = "/dashboard";
      }
      return { success: true, message: "Login success" };
    } catch (error: any) {
      if (error.response)
        return {
          success: false,
          message: error.response.data.error
            ? error.response.data.error
            : error.response.data.message,
        };
      return {
        success: false,
        message: error.message ? error.message : "Error when login",
      };
    }
  };

  const logout = () => {
    if (ssoEnabled) {
      ssoRequest("logout", {}).then(() => {
        clearSession();
        setUser(DefaultUser);
        window.location.replace("/login?sso=signed-out");
      }).catch(() => window.alert("Sign-out failed. Please try again."));
      return;
    }
    clearSession();
    setUser(DefaultUser);
    window.location.pathname = "/login";
  };

  const register = async (
    name: string,
    email: string,
    password: string
  ): Promise<ServiceResponse> => {
    try {
      const { data }: AxiosResponse<APIResponse<null>> = await AuthAPI.post(
        "/auth/register",
        {
          name,
          email,
          password,
        }
      );
      return { success: true, message: data.message };
    } catch (error: any) {
      if (error.response)
        return {
          success: false,
          message: error.response.data.error
            ? error.response.data.error
            : error.response.data.message,
        };
      return {
        success: false,
        message: error.message ? error.message : "Error when register",
      };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: !!user.id,
        user,
        login,
        loading,
        logout,
        register,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useCurrency must be used within a CurrencyProvider");
  }
  return context;
}

export const ProtectRoute = (
  Page: ComponentType,
  isAuthRoute = false
): (() => JSX.Element | null) => {
  return () => {
    const router = useRouter();
    const { isAuthenticated, loading, user } = useAuth();

    useEffect(() => {
      if (loading) return;

      if (ssoEnabled && (router.pathname === "/register" || router.pathname.startsWith("/password/"))) {
        router.replace("/login");
        return;
      }

      if (isAuthRoute) {
        if (isAuthenticated) {
          router.replace("/dashboard");
        }
        return;
      }

      if (!isAuthenticated) {
        router.replace("/login");
      }
    }, [loading, isAuthenticated, isAuthRoute, router]);

    if (loading || (ssoEnabled && (router.pathname === "/register" || router.pathname.startsWith("/password/")))) {
      return <Loader />;
    }

    if (isAuthRoute) {
      if (isAuthenticated) {
        return null;
      }

      return <Page />;
    }

    if (!isAuthenticated) {
      return null;
    }

    return <Page />;
  };
};
