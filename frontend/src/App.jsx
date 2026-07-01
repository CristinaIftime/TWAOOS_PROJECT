import { useEffect, useState } from "react";
import "./App.css";
import LoginPage from "./pages/LoginPage";
import HomePage from "./pages/HomePage";
import { getCurrentUser, setAuthToken } from "./lib/api";

function App() {
  const initialUrl = new URL(window.location.href);
  const initialOAuthToken =
    initialUrl.pathname === "/oauth-success" ? initialUrl.searchParams.get("token") : null;
  const [user, setUser] = useState(null);
  const [isCheckingSession, setIsCheckingSession] = useState(
    Boolean(localStorage.getItem("authToken") || initialOAuthToken),
  );

  useEffect(() => {
    const url = new URL(window.location.href);
    const oauthToken = url.pathname === "/oauth-success" ? url.searchParams.get("token") : null;

    if (oauthToken) {
      setAuthToken(oauthToken);
      window.history.replaceState({}, "", "/");

      getCurrentUser()
        .then(setUser)
        .catch(() => setAuthToken(null))
        .finally(() => setIsCheckingSession(false));
      return;
    }

    if (!localStorage.getItem("authToken")) return;

    getCurrentUser()
      .then(setUser)
      .catch(() => setAuthToken(null))
      .finally(() => setIsCheckingSession(false));
  }, []);

  const handleAuthenticated = ({ access_token, user: authenticatedUser }) => {
    setAuthToken(access_token);
    setUser(authenticatedUser);
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
  };

  if (isCheckingSession) {
    return <div className="app-loader">Se verifica sesiunea...</div>;
  }

  return user ? (
    <HomePage user={user} onLogout={handleLogout} />
  ) : (
    <LoginPage onAuthenticated={handleAuthenticated} />
  );
}

export default App;
