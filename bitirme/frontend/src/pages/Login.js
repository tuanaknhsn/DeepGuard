import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { translations } from "../translations";
import "../App.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  const [lang, setLang] = useState(localStorage.getItem("lang") || "tr");
  const t = translations[lang];

  const toggleLang = (newLang) => {
    setLang(newLang);
    localStorage.setItem("lang", newLang);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("http://localhost:8000/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("token", data.access_token);
        localStorage.setItem("userName", data.full_name);
<<<<<<< HEAD
        localStorage.setItem("email", data.email);
=======
        localStorage.setItem("userRole", data.role); // <-- BU SATIRI EKLE
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a
        navigate("/dashboard");
      } else {
        alert(data.detail || t.auth_error);
      }
    } catch (error) {
      alert(t.server_error);
    }
  };

  return (
    <div className="auth-container">
      {/* Dil Seçici */}
      <div style={{ position: 'absolute', top: '20px', right: '20px', display: 'flex', gap: '10px' }}>
        <button onClick={() => toggleLang('tr')} className={`auth-tab ${lang === 'tr' ? 'active' : ''}`} style={{ padding: '5px 10px', width: 'auto', minWidth: '40px' }}>TR</button>
        <button onClick={() => toggleLang('en')} className={`auth-tab ${lang === 'en' ? 'active' : ''}`} style={{ padding: '5px 10px', width: 'auto', minWidth: '40px' }}>EN</button>
      </div>

      <div className="auth-logo-section">
        <div className="logo-icon">🛡️</div>
        <h1 style={{ margin: 0, letterSpacing: '2px' }}>{t.brand}</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{t.system_name}</p>
      </div>

      <div className="auth-card">
        <div className="auth-tabs">
          <div className="auth-tab active">{t.login}</div>
          <div className="auth-tab" onClick={() => navigate("/signup")}>{t.signup}</div>
        </div>

        <form onSubmit={handleLogin}>
          <div className="input-group">
            <label>{t.email}</label>
            <input
              type="email"
              placeholder={t.email_placeholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="input-group">
            <label>{t.password}</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <div
              onClick={() => navigate("/forgot-password")}
              style={{
                textAlign: 'right',
                fontSize: '0.75rem',
                color: 'var(--primary-purple)',
                marginTop: '5px',
                cursor: 'pointer',
                fontWeight: '600'
              }}
            >
              {t.forgot_password}
            </div>
          </div>
          <button type="submit" className="primary-btn">{t.login}</button>
        </form>
      </div>
    </div>
  );
}

export default Login;