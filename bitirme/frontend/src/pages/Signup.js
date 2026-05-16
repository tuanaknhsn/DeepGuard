import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { translations } from "../translations";
import "../App.css";

function Signup() {
  const [step, setStep] = useState(1); // 1: Bilgiler, 2: Doğrulama
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [infoModal, setInfoModal] = useState({
    visible: false,
    title: "",
    message: "",
    type: "info",
    onClose: null
  });

  const navigate = useNavigate();
  const lang = localStorage.getItem("lang") || "tr";
  const t = translations[lang];

  const showModal = (title, message, type = "info", onClose = null) => {
    setInfoModal({ visible: true, title, message, type, onClose });
  };

  const getStrengthInfo = () => {
    if (!password) return { width: '0%', color: '#1a1f26', label: '' };

    const hasUpper = /[A-ZĞÜŞİÖÇ]/.test(password);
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

  const handleInitialSignup = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!firstName.trim() || !lastName.trim()) {
      setErrorMessage(t.name_error);
      return;
    }

    const nameRegex = /^[a-zA-ZğüşıöçĞÜŞİÖÇ\s]+$/;
    if (!nameRegex.test(firstName) || !nameRegex.test(lastName)) {
      setErrorMessage(t.name_format_error);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setErrorMessage(t.invalid_email);
      return;
    }

    if (!email.endsWith("@deepguard.com")) {
      setErrorMessage(t.invalid_domain);
      return;
    }

    const passRegex = /^(?=.*[A-ZĞÜŞİÖÇ])(?=.*[.,!@#$%^&*()_+|~=`{}[:";'<>?]).{8,}$/;
    if (!passRegex.test(password)) {
      setErrorMessage(t.pass_short);
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage(t.pass_mismatch);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("http://localhost:8000/auth/request-signup-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (res.ok) {
        showModal(
          lang === 'tr' ? "Doğrulama Kodu Gönderildi" : "Verification Code Sent",
          t.code_sent_msg,
          "success",
          () => setStep(2)
        );
      } else {
        setErrorMessage(data.detail || t.server_error);
      }
    } catch (error) {
      setErrorMessage(t.server_error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndComplete = async (e) => {
    e.preventDefault();
    if (verificationCode.length !== 6) return;

    setLoading(true);
    setErrorMessage("");

    const payload = {
      first_name: firstName,
      last_name: lastName,
      email: email,
      password: password,
      code: verificationCode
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
        const loggedInRole = localStorage.getItem("userRole");
        
        if (loggedInRole === "admin") {
          showModal(
            lang === 'tr' ? "Başarılı" : "Success",
            lang === 'tr' ? "Kullanıcı başarıyla oluşturuldu!" : "User created successfully!",
            "success",
            () => {
              setFirstName("");
              setLastName("");
              setEmail("");
              setPassword("");
              setConfirmPassword("");
              setVerificationCode("");
              setStep(1);
            }
          );
          return;
        }

        localStorage.setItem("token", data.access_token);
        localStorage.setItem("userName", data.full_name);
        localStorage.setItem("email", data.email);
        localStorage.setItem("userRole", data.role);

        showModal(
          lang === 'tr' ? "Kayıt Başarılı" : "Signup Successful",
          lang === 'tr' ? "Aramıza hoş geldin! Yönlendiriliyorsunuz..." : "Welcome! You are being redirected...",
          "success",
          () => {
            if (data.role === 'admin') navigate("/admin-panel");
            else navigate("/dashboard");
          }
        );
      } else {
        setErrorMessage(data.detail || t.server_error);
      }
    } catch (error) {
      setErrorMessage(t.server_error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      {infoModal.visible && (
        <div className="modal-overlay" style={{ zIndex: 50000, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(15px)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ maxWidth: '400px', width: '90%', padding: '35px', textAlign: 'center', background: 'rgba(21, 21, 33, 0.98)', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 30px 60px -12px rgba(0, 0, 0, 0.9)', borderRadius: '30px' }}>
            <div style={{ width: '60px', height: '60px', borderRadius: '20px', background: infoModal.type === 'success' ? 'rgba(74, 222, 128, 0.1)' : 'rgba(239, 68, 68, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', margin: '0 auto 20px', color: infoModal.type === 'success' ? '#4ade80' : '#ef4444', border: `1px solid ${infoModal.type === 'success' ? 'rgba(74, 222, 128, 0.2)' : 'rgba(239, 68, 68, 0.2)'}` }}>
              {infoModal.type === 'success' ? '✅' : '❌'}
            </div>
            <h3 style={{ color: 'white', marginBottom: '10px', fontSize: '1.4rem' }}>{infoModal.title}</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '30px', lineHeight: '1.5' }}>{infoModal.message}</p>
            <button className="primary-btn" style={{ background: infoModal.type === 'success' ? '#6366f1' : '#374151', padding: '12px 0', borderRadius: '12px' }} onClick={() => { setInfoModal({ ...infoModal, visible: false }); if (infoModal.onClose) infoModal.onClose(); }}>
              {t.ok}
            </button>
          </div>
        </div>
      )}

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

        {step === 1 ? (
          <form onSubmit={handleInitialSignup} className="fade-in">
            {errorMessage && (
              <div className="auth-error-msg" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '10px', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '15px', textAlign: 'center', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                {errorMessage}
              </div>
            )}

            <div style={{ display: 'flex', gap: '15px' }}>
              <div className="input-group" style={{ flex: 1 }}>
                <label>{t.first_name}</label>
                <input type="text" placeholder={t.first_name_placeholder} value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
              </div>
              <div className="input-group" style={{ flex: 1 }}>
                <label>{t.last_name}</label>
                <input type="text" placeholder={t.last_name_placeholder} value={lastName} onChange={(e) => setLastName(e.target.value)} required />
              </div>
            </div>

            <div className="input-group">
              <label>{t.email}</label>
              <input type="email" placeholder={t.email_placeholder} value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>

            <div className="input-group">
              <label>{t.password}</label>
              <input type="password" placeholder={t.min_6_chars} value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>

            {password && (
              <div style={{ marginBottom: '20px', marginTop: '-15px' }}>
                <div className="strength-bar-container">
                  <div className="strength-bar" style={{ width: getStrengthInfo().width, backgroundColor: getStrengthInfo().color }} />
                </div>
                <div className="strength-text" style={{ color: getStrengthInfo().color }}>{getStrengthInfo().label}</div>
              </div>
            )}

            <div className="input-group">
              <label>{t.confirm_password}</label>
              <input type="password" placeholder={t.repeat_password} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
            </div>

            <button type="submit" className="primary-btn" disabled={loading}>{loading ? "..." : t.signup}</button>
          </form>
        ) : (
          <form onSubmit={handleVerifyAndComplete} className="fade-in">
            <h2 style={{ color: 'white', marginBottom: '15px', fontSize: '1.2rem', textAlign: 'center' }}>{t.verify_email_title}</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '25px', textAlign: 'center' }}>{t.verify_email_desc}</p>
            
            {errorMessage && (
              <div className="auth-error-msg" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '10px', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '15px', textAlign: 'center', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                {errorMessage}
              </div>
            )}

            <div className="input-group">
              <input 
                type="text" 
                maxLength="6" 
                placeholder="000000" 
                value={verificationCode} 
                onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ""))} 
                style={{ textAlign: 'center', letterSpacing: '8px', fontSize: '1.5rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }} 
                required 
              />
            </div>

            <button type="submit" className="primary-btn" disabled={loading || verificationCode.length !== 6}>
              {loading ? "..." : t.verify_btn}
            </button>

            <div 
              onClick={() => setStep(1)} 
              style={{ textAlign: 'center', marginTop: '15px', fontSize: '0.85rem', color: 'var(--text-muted)', cursor: 'pointer', transition: '0.3s' }}
              onMouseOver={(e) => e.target.style.color = 'white'}
              onMouseOut={(e) => e.target.style.color = 'var(--text-muted)'}
            >
              {lang === 'tr' ? "← Bilgileri Düzenle" : "← Edit Information"}
            </div>
          </form>
        )}

        {step === 1 && (
          <div
            onClick={() => navigate("/")}
            style={{ textAlign: 'center', marginTop: '15px', fontSize: '0.85rem', color: 'var(--text-muted)', cursor: 'pointer', fontWeight: '500', transition: '0.3s' }}
            onMouseOver={(e) => e.target.style.color = 'var(--primary-purple)'}
            onMouseOut={(e) => e.target.style.color = 'var(--text-muted)'}
          >
            {t.back}
          </div>
        )}
      </div>
    </div>
  );
}

export default Signup;