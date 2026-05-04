import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { translations } from "../translations";
import "../App.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [infoModal, setInfoModal] = useState({
    visible: false,
    title: "",
    message: "",
    type: "info"
  });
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
        localStorage.setItem("email", data.email);
        localStorage.setItem("userRole", data.role);
        
        if (data.role === "admin") {
          navigate("/admin-panel");
        } else {
          navigate("/dashboard");
        }
      } else {
        setInfoModal({
          visible: true,
          title: lang === 'tr' ? "Giriş Başarısız" : "Login Failed",
          message: data.detail || t.auth_error,
          type: "error"
        });
      }
    } catch (error) {
      setInfoModal({
        visible: true,
        title: lang === 'tr' ? "Bağlantı Hatası" : "Connection Error",
        message: t.server_error,
        type: "error"
      });
    }
  };

  return (
    <div className="auth-container">
      {/* ÖZEL BİLDİRİM MODALI */}
      {infoModal.visible && (
        <div className="modal-overlay" style={{ 
          zIndex: 50000, 
          background: 'rgba(0,0,0,0.6)', 
          backdropFilter: 'blur(15px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center'
        }}>
          <div style={{
            maxWidth: '400px',
            width: '90%',
            padding: '35px',
            textAlign: 'center',
            background: 'rgba(21, 21, 33, 0.98)',
            border: '1px solid rgba(255,255,255,0.08)',
            boxShadow: '0 30px 60px -12px rgba(0, 0, 0, 0.9)',
            borderRadius: '30px',
            animation: 'modalFadeIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
          }}>
            <div style={{
              width: '60px',
              height: '60px',
              borderRadius: '20px',
              background: infoModal.type === 'success' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '2rem',
              marginBottom: '20px',
              margin: '0 auto 20px',
              color: infoModal.type === 'success' ? '#22c55e' : '#ef4444',
              border: `1px solid ${infoModal.type === 'success' ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`
            }}>
              {infoModal.type === 'success' ? '✅' : '❌'}
            </div>
            <h3 style={{ color: 'white', marginBottom: '10px', fontSize: '1.4rem' }}>{infoModal.title}</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '30px', lineHeight: '1.5' }}>{infoModal.message}</p>
            <button 
              className="primary-btn"
              style={{ 
                background: '#374151',
                border: 'none',
                padding: '12px 0',
                borderRadius: '12px'
              }}
              onClick={() => setInfoModal({ ...infoModal, visible: false })}
            >
              {lang === 'tr' ? 'Tamam' : 'OK'}
            </button>
          </div>
        </div>
      )}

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