import { useState } from "react";
import Icon from "../components/Icon";
import { heroImage } from "../lib/eventImages";
import { login, loginWithGoogle, registerStudent } from "../lib/api";

function LoginPage({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
  };

  const submitAuth = (event) => {
    event.preventDefault();

    const action =
      mode === "register"
        ? registerStudent({
            full_name: form.full_name,
            email: form.email,
            password: form.password,
          })
        : login({
            email: form.email,
            password: form.password,
          });

    action.then(onAuthenticated).catch((apiError) => setError(apiError.message));
  };

  return (
    <div className="login-page">
      <section
        className="login-left"
        style={{ "--login-hero-image": `url("${heroImage}")` }}
      >
        <div className="brand-lockup">
          <img className="logo-image" src="/usv-logo.png" alt="USV" />
          <div>
            <strong>Universitatea</strong>
            <span>Stefan cel Mare din Suceava</span>
          </div>
        </div>

        <div className="login-copy">
          <h1>Toate evenimentele universitare, intr-un singur loc.</h1>
          <p>
            Descopera, participa si ramai conectat la conferinte, workshop-uri,
            concursuri si targuri de cariere organizate in cadrul USV.
          </p>
        </div>

        <div className="login-features">
          <div>
            <span>
              <Icon name="calendar" />
            </span>
            <div>
              <strong>Vezi toate evenimentele</strong>
              <p>Gaseste rapid ce se intampla in campus.</p>
            </div>
          </div>
          <div>
            <span>
              <Icon name="bell" />
            </span>
            <div>
              <strong>Primeste notificari</strong>
              <p>Urmareste evenimentele importante pentru tine.</p>
            </div>
          </div>
          <div>
            <span>
              <Icon name="users" />
            </span>
            <div>
              <strong>Participa si implica-te</strong>
              <p>Inscrie-te usor si lasa feedback dupa eveniment.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="login-right">
        <form className="login-card" onSubmit={submitAuth}>
          <header>
            <h2>Bine ai venit!</h2>
            <p>Autentifica-te pentru a continua</p>
          </header>

          <div className="auth-switch" role="tablist">
            <button
              className={mode === "login" ? "active" : ""}
              onClick={() => setMode("login")}
              type="button"
            >
              Autentificare
            </button>
            <button
              className={mode === "register" ? "active" : ""}
              onClick={() => setMode("register")}
              type="button"
            >
              Cont student
            </button>
          </div>

          {mode === "register" && (
            <label className="input-wrap">
              <Icon name="user" />
              <input
                autoComplete="name"
                onChange={(event) => updateField("full_name", event.target.value)}
                placeholder="Nume complet"
                required
                value={form.full_name}
              />
            </label>
          )}

          <label className="input-wrap">
            <Icon name="mail" />
            <input
              autoComplete="email"
              onChange={(event) => updateField("email", event.target.value)}
              placeholder="Adresa de email"
              required
              type="email"
              value={form.email}
            />
          </label>

          <label className="input-wrap">
            <Icon name="lock" />
            <input
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              onChange={(event) => updateField("password", event.target.value)}
              placeholder="Parola"
              required
              type="password"
              value={form.password}
            />
          </label>

          {error && <div className="status-banner error">{error}</div>}

          <button className="primary-button" type="submit">
            {mode === "register" ? "Creeaza cont student" : "Autentifica-te"}
          </button>

          <div className="divider">
            <span />
            <p>sau</p>
            <span />
          </div>

          <button className="secondary-button" onClick={loginWithGoogle} type="button">
            <Icon name="building" />
            Autentifica-te cu contul USV (SSO)
          </button>

          <p className="contact-text">
            Organizatorii primesc cont de la administrator.
          </p>
        </form>
      </section>
    </div>
  );
}

export default LoginPage;
