import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { translations } from "../translations";
import "../App.css";

function Signup() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const navigate = useNavigate();
  const lang = localStorage.getItem("lang") || "tr";
  const t = translations[lang];

  const getStrengthInfo = () => {
    if (!password) return { width: '0%', color: '#1a1f26', label: '' };

    const hasUpper = /[A-Z]/.test(password);
    const hasSymbol = /[.,!@#$%^&*()_+|~=`{}[:";'<>?]/.test(password);
    const isLongEnough = password.length >= 8;

    if (!isLongEnough) {
      return { width: '33%', color: '#ef4444', label: t.weak };
    }

    if (isLongEnough && (hasUpper && hasSymbol)) {
      return { width: '100%', color: '#22c55e', label: t.strong };
    }

    if (isLongEnough && (hasUpper || hasSymbol)) {
      return { width: '66%', color: '#f59e0b', label: t.medium };
    }

    return { width: '33%', color: '#ef4444', label: t.weak };
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!firstName.trim() || !lastName.trim()) {
      setErrorMessage(t.name_error);
      return;
    }

    // İsim/Soyisim Regex: Türkçe karakterler ve boşluk destekli
    const nameRegex = /^[a-zA-ZğüşıöçĞÜŞİÖÇ\s]+$/;
    if (!nameRegex.test(firstName) || !nameRegex.test(lastName)) {
      setErrorMessage(t.name_format_error);
      return;
    }

    // 1. BASİT FORMAT KONTROLÜ (Regex)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setErrorMessage(t.invalid_email);
      return;
    }

    // Şifre karmaşıklığı kontrolü (8 karakter, 1 büyük harf (Türkçe dahil), 1 sembol)
    const passRegex = /^(?=.*[A-ZĞÜŞİÖÇ])(?=.*[.,!@#$%^&*()_+|~=`{}[:";'<>?]).{8,}$/;
    if (!passRegex.test(password)) {
      setErrorMessage(t.pass_short);
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage(t.pass_mismatch);
      return;
    }

    const payload = {
      first_name: firstName,
      last_name: lastName,
      email: email,
      password: password
    };

    try {
      const res = await fetch("http://localhost:8000/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=UTF-8"
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
        // Eğer bir yönetici zaten giriş yapmışsa ve kullanıcı ekliyorsa yönlendirme yapma
        const loggedInRole = localStorage.getItem("userRole");
        
        if (loggedInRole === "admin") {
          setErrorMessage(lang === 'tr' ? "Kullanıcı başarıyla oluşturuldu!" : "User created successfully!");
          // Formu temizle
          setFirstName("");
          setLastName("");
          setEmail("");
          setPassword("");
          setConfirmPassword("");
          return;
        }

        // OTOMATİK GİRİŞ MANTIĞI (Yeni Kayıt)
        localStorage.setItem("token", data.access_token);
        localStorage.setItem("userName", data.full_name);
        localStorage.setItem("email", data.email);
        localStorage.setItem("userRole", data.role);

        // Kullanıcıya bilgi ver ve yönlendir
        setErrorMessage(lang === 'tr' ? "Kayıt başarılı! Yönlendiriliyorsunuz..." : "Signup successful! Redirecting...");
        
        setTimeout(() => {
          if (data.role === 'admin') {
            navigate("/admin-panel");
          } else {
            navigate("/dashboard");
          }
        }, 1500);
      } else {
        // Backend'den gelen e-posta kayıtlı hatasını yakalıyoruz
        const collisionMsgs = [
          "Bu e-posta adresi ile zaten bir hesap oluşturulmuş",
          "Bu e-posta zaten kayıtlı"
        ];

        if (collisionMsgs.includes(data.detail)) {
          setErrorMessage(t.email_in_use);
        } else {
          setErrorMessage(data.detail || t.server_error);
        }
      }
    } catch (error) {
      console.error("Signup Error:", error);
      setErrorMessage(t.server_error + " (Bağlantı Hatası)");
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
          {errorMessage && (
            <div className="auth-error-msg" style={{
              background: 'rgba(239, 68, 68, 0.1)',
              color: '#ef4444',
              padding: '10px',
              borderRadius: '8px',
              fontSize: '0.85rem',
              marginBottom: '15px',
              textAlign: 'center',
              border: '1px solid rgba(239, 68, 68, 0.2)',
              animation: 'shake 0.5s ease-in-out'
            }}>
              {errorMessage}
            </div>
          )}

          <div style={{ display: 'flex', gap: '15px' }}>
            <div className="input-group" style={{ flex: 1 }}>
              <label>{t.first_name}</label>
              <input
                type="text"
                placeholder={t.first_name_placeholder}
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div className="input-group" style={{ flex: 1 }}>
              <label>{t.last_name}</label>
              <input
                type="text"
                placeholder={t.last_name_placeholder}
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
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

          {password && (
            <div style={{ marginBottom: '20px', marginTop: '-15px' }}>
              <div className="strength-bar-container">
                <div
                  className="strength-bar"
                  style={{
                    width: getStrengthInfo().width,
                    backgroundColor: getStrengthInfo().color
                  }}
                />
              </div>
              <div className="strength-text" style={{ color: getStrengthInfo().color }}>
                {getStrengthInfo().label}
              </div>
            </div>
          )}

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
    </div>
  );
}

export default Signup;