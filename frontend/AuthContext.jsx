
import {
  createContext,
  useContext,
  useState
} from "react";

import { apiRequest } from "./api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);

  async function signup(formData) {
    const data = await apiRequest("/auth/signup", {
      method: "POST",
      body: formData
    });

    setToken(data.token);
    setUser(data.user);
  }

  async function login(formData) {
    const data = await apiRequest("/auth/login", {
      method: "POST",
      body: formData
    });

    setToken(data.token);
    setUser(data.user);
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        signup,
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider."
    );
  }

  return context;
}
