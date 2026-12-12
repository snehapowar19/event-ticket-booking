import { createContext, useContext, useState, type ReactNode } from "react";

type TokenData = { id: string; role: "user" | "admin"; exp: number };

// Reads the saved token and returns the user, or null if missing or expired
function readToken(): TokenData | null {
  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const data = JSON.parse(atob(payload)) as TokenData;
    if (data.exp * 1000 < Date.now()) {
      localStorage.removeItem("token");
      return null;
    }
    return data;
  } catch {
    localStorage.removeItem("token");
    return null;
  }
}

type AuthState = {
  user: TokenData | null;
  login: (token: string) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<TokenData | null>(readToken);

  const login = (token: string) => {
    localStorage.setItem("token", token);
    setUser(readToken());
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}