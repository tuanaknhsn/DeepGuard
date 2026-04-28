import { useState } from "react";
import { useNavigate } from "react-router-dom";
<<<<<<< HEAD
import { translations } from "../translations";
=======
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a
import "../App.css";

function Signup() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const navigate = useNavigate();
  const lang = localStorage.getItem("lang") || "tr";
  const t = translations[lang];

  const handleSignup = async (e) => {
    e.preventDefault();

    // 1. BASİT FORMAT KONTROLÜ (Regex)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      alert(t.invalid_email);
      return;
    }

    if (password.length < 6) {
      alert(t.pass_short);
      return;
    }

    if (password !== confirmPassword) {
      alert(t.pass_mismatch);
      return;
    }

<<<<<<< HEAD
    // --- SPLIT MANTIĞI BURADA ---
=======
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a
    const nameParts = fullName.trim().split(" ");
    const first_name = nameParts[0];
    const last_name = nameParts.length > 1 ? nameParts.slice(1).join(" ") : "-";

    const payload = {
      first_name: first_name,
      last_name: last_name,
      email: email,
      password: password
    };

    try {
      const res = await fetch("http://localhost:8000/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
<<<<<<< HEAD
        alert(t.signup_success);
        navigate("/");
=======
        setShowSuccessModal(true);
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a
      } else {
        alert(data.detail || t.server_error);
      }
    } catch (error) {
      alert(t.server_error);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-logo-section">
        <div className="logo-icon">🛡️</div>
        <h1 style={{ letterSpacing: '2px' }}>{t.brand}</h1>
        <p style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{t.system_name}</p>
      </div>

      <div className="auth-card">
        <div className="auth-tabs">
          <div className="auth-tab" onClick={() => navigate("/")}>{t.login}</div>
          <div className="auth-tab active">{t.signup}</div>
        </div>

        <form onSubmit={handleSignup}>
          <div className="input-group">
            <label>{t.full_name}</label>
            <input
              type="text"
              placeholder={t.full_name_placeholder}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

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
              placeholder={t.min_6_chars}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label>{t.confirm_password}</label>
            <input
              type="password"
              placeholder={t.repeat_password}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="primary-btn">{t.signup}</button>

          <div
            onClick={() => navigate("/")}
            style={{
              textAlign: 'center',
              marginTop: '15px',
              fontSize: '0.85rem',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              fontWeight: '500',
              transition: '0.3s'
            }}
            onMouseOver={(e) => e.target.style.color = 'var(--primary-purple)'}
            onMouseOut={(e) => e.target.style.color = 'var(--text-muted)'}
          >
            {t.back}
          </div>
        </form>
      </div>

      {/* BAŞARI MODALI */}
      {showSuccessModal && (
        <div className="modal-overlay">
          <div className="modal-content glass-modal">
            <div style={{ fontSize: '3.5rem', marginBottom: '15px' }}>🎉</div>
            <h3 style={{ color: '#4ade80' }}>Kayıt Başarılı!</h3>
            <p style={{ marginTop: '15px', color: 'var(--text-muted)', fontSize: '1.1rem' }}>
              Hesabınız başarıyla oluşturuldu. Şimdi giriş yaparak sistemi kullanmaya başlayabilirsiniz.
            </p>

            <div style={{ marginTop: '30px' }}>
              <button
                className="primary-btn"
                style={{ background: '#4ade80', border: 'none', width: '150px' }}
                onClick={() => navigate("/")}
              >
                Giriş Yap
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Signup;