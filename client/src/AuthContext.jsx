import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import {
  login as apiLogin,
  register as apiRegister,
  fetchMe,
} from "./api/auth.js";
import { setAuthToken, setUnauthorizedHandler } from "./api/request.js";

const STORAGE_KEY = "reading_list_session";

function loadStoredSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { token: null, user: null };

    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.token === "string" &&
      parsed.token.length > 0 &&
      parsed.user &&
      typeof parsed.user === "object"
    ) {
      return { token: parsed.token, user: parsed.user };
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }

  return { token: null, user: null };
}

function saveSession(token, user) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, user }));
}

function clearStoredSession() {
  localStorage.removeItem(STORAGE_KEY);
}

const initialSession = loadStoredSession();
if (initialSession.token) {
  setAuthToken(initialSession.token);
}

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(initialSession.token);
  const [user, setUser] = useState(initialSession.user);
  const [sessionMessage, setSessionMessage] = useState("");

  const clearSession = useCallback((message = "") => {
    setAuthToken(null);
    clearStoredSession();
    setToken(null);
    setUser(null);
    setSessionMessage(message);
  }, []);

  const logout = useCallback(() => {
    clearSession("");
  }, [clearSession]);

  const clearSessionMessage = useCallback(() => {
    setSessionMessage("");
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession("Your session has expired");
    });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [clearSession]);

  useEffect(() => {
    if (!token) return undefined;

    const controller = new AbortController();

    async function verifySession() {
      try {
        const freshUser = await fetchMe(controller.signal);
        setUser(freshUser);
        saveSession(token, freshUser);
      } catch (err) {
        if (err.name !== "AbortError" && err.status === 401) {
          clearSession("Your session has expired");
        }
      }
    }

    verifySession();

    return () => {
      controller.abort();
    };
  }, [token, clearSession]);

  const login = useCallback(async (email, password) => {
    const data = await apiLogin(email, password);
    setAuthToken(data.token);
    saveSession(data.token, data.user);
    setToken(data.token);
    setUser(data.user);
    setSessionMessage("");
    return data.user;
  }, []);

  const register = useCallback(
    async (email, password) => {
      await apiRegister(email, password);
      return login(email, password);
    },
    [login],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        register,
        logout,
        sessionMessage,
        clearSessionMessage,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}
