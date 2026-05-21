import { useState, useEffect } from "react";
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

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "dark";
    if (savedTheme === "light") {
      document.body.classList.add("light-mode");
    } else {
      document.body.classList.remove("light-mode");
    }
  }, []);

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
    <div className="auth-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', position: 'relative' }}>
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
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            boxShadow: '0 30px 60px -12px rgba(0, 0, 0, 0.4)',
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
            <h3 style={{ color: 'var(--text-main)', marginBottom: '10px', fontSize: '1.4rem' }}>{infoModal.title}</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '30px', lineHeight: '1.5' }}>{infoModal.message}</p>
            <button 
              className="primary-btn"
              style={{ 
                background: '#374151',
                border: 'none',
                padding: '12px 0',
                borderRadius: '12px',
                width: '100%'
              }}
              onClick={() => setInfoModal({ ...infoModal, visible: false })}
            >
              {lang === 'tr' ? 'Tamam' : 'OK'}
            </button>
          </div>
        </div>
      )}

      {/* Dil Seçici */}
      <div style={{ position: 'absolute', top: '20px', right: '20px', display: 'flex', gap: '10px', zIndex: 10 }}>
        <button onClick={() => toggleLang('tr')} className={`auth-tab ${lang === 'tr' ? 'active' : ''}`} style={{ padding: '5px 10px', width: 'auto', minWidth: '40px', background: lang === 'tr' ? 'var(--primary)' : 'rgba(0,0,0,0.2)', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>TR</button>
        <button onClick={() => toggleLang('en')} className={`auth-tab ${lang === 'en' ? 'active' : ''}`} style={{ padding: '5px 10px', width: 'auto', minWidth: '40px', background: lang === 'en' ? 'var(--primary)' : 'rgba(0,0,0,0.2)', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>EN</button>
      </div>

      <div className="auth-card" style={{ width: '100%', maxWidth: '420px', padding: '40px', background: 'var(--bg-card)', backdropFilter: 'var(--glass-blur)', borderRadius: '30px', border: '1px solid var(--border-color)' }}>
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '10px' }}>🛡️</div>
          <h1 style={{ margin: 0, fontSize: '1.8rem', letterSpacing: '2px', fontWeight: '800', color: 'var(--text-main)' }}>DEEPGUARD</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{t.system_name}</p>
        </div>

        <div className="auth-tabs" style={{ display: 'flex', background: 'rgba(0,0,0,0.2)', padding: '5px', borderRadius: '12px', marginBottom: '30px' }}>
          <div className="auth-tab active" style={{ flex: 1, textAlign: 'center', padding: '10px', borderRadius: '8px', background: 'var(--primary)', color: 'white', fontWeight: 'bold' }}>{t.login}</div>
          <div className="auth-tab" onClick={() => navigate("/signup")} style={{ flex: 1, textAlign: 'center', padding: '10px', cursor: 'pointer', color: 'var(--text-muted)' }}>{t.signup}</div>
        </div>

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="input-group">
            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px', display: 'block' }}>{t.email}</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', padding: '12px', borderRadius: '10px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-main)', boxSizing: 'border-box' }} placeholder={t.email_placeholder} required />
          </div>
          <div className="input-group">
            <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px', display: 'block' }}>{t.password}</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: '100%', padding: '12px', borderRadius: '10px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-main)', boxSizing: 'border-box' }} placeholder="••••••••" required />
          </div>
          <button type="submit" className="primary-btn" style={{ marginTop: '10px' }}>{t.login}</button>
        </form>
        
        <p onClick={() => navigate("/forgot-password")} style={{ textAlign: 'center', fontSize: '0.85rem', color: 'var(--primary)', marginTop: '20px', cursor: 'pointer' }}>{t.forgot_password}</p>
      </div>
    </div>
  );
}

export default Login;