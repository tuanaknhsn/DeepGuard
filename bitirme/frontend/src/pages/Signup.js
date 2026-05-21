import { useState, useEffect } from "react";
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

  useEffect(() => {
    const savedTheme = localStorage.getItem("theme") || "dark";
    if (savedTheme === "light") {
      document.body.classList.add("light-mode");
    } else {
      document.body.classList.remove("light-mode");
    }
  }, []);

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
    <div className="auth-container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', position: 'relative' }}>
      {infoModal.visible && (
        <div className="modal-overlay" style={{ zIndex: 50000, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(15px)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ maxWidth: '400px', width: '90%', padding: '35px', textAlign: 'center', background: 'var(--bg-card)', border: '1px solid var(--border-color)', boxShadow: '0 30px 60px -12px rgba(0, 0, 0, 0.4)', borderRadius: '30px' }}>
            <div style={{ width: '60px', height: '60px', borderRadius: '20px', background: infoModal.type === 'success' ? 'rgba(74, 222, 128, 0.1)' : 'rgba(239, 68, 68, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', margin: '0 auto 20px', color: infoModal.type === 'success' ? '#4ade80' : '#ef4444', border: `1px solid ${infoModal.type === 'success' ? 'rgba(74, 222, 128, 0.2)' : 'rgba(239, 68, 68, 0.2)'}` }}>
              {infoModal.type === 'success' ? '✅' : '❌'}
            </div>
            <h3 style={{ color: 'var(--text-main)', marginBottom: '10px', fontSize: '1.4rem' }}>{infoModal.title}</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '30px', lineHeight: '1.5' }}>{infoModal.message}</p>
            <button className="primary-btn" style={{ background: infoModal.type === 'success' ? '#6366f1' : '#374151', padding: '12px 0', borderRadius: '12px', width: '100%' }} onClick={() => { setInfoModal({ ...infoModal, visible: false }); if (infoModal.onClose) infoModal.onClose(); }}>
              {t.ok}
            </button>
          </div>
        </div>
      )}

      <div className="auth-card" style={{ width: '100%', maxWidth: '450px', padding: '40px', background: 'var(--bg-card)', backdropFilter: 'var(--glass-blur)', borderRadius: '30px', border: '1px solid var(--border-color)' }}>
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <div style={{ fontSize: '3rem', marginBottom: '10px' }}>🛡️</div>
          <h1 style={{ margin: 0, fontSize: '1.8rem', letterSpacing: '2px', fontWeight: '800', color: 'var(--text-main)' }}>DEEPGUARD</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{t.system_name}</p>
        </div>

        <div className="auth-tabs" style={{ display: 'flex', background: 'rgba(0,0,0,0.2)', padding: '5px', borderRadius: '12px', marginBottom: '25px' }}>
          <div className="auth-tab" onClick={() => navigate("/")} style={{ flex: 1, textAlign: 'center', padding: '10px', cursor: 'pointer', color: 'var(--text-muted)' }}>{t.login}</div>
          <div className="auth-tab active" style={{ flex: 1, textAlign: 'center', padding: '10px', borderRadius: '8px', background: 'var(--primary)', color: 'white', fontWeight: 'bold' }}>{t.signup}</div>
        </div>

        {step === 1 ? (
          <form onSubmit={handleInitialSignup} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }} className="fade-in">
            {errorMessage && (
              <div className="auth-error-msg" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '10px', borderRadius: '8px', fontSize: '0.85rem', textAlign: 'center', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                {errorMessage}
              </div>
            )}

            <div style={{ display: 'flex', gap: '15px' }}>
              <div className="input-group" style={{ flex: 1 }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '6px', display: 'block' }}>{t.first_name}</label>
                <input type="text" placeholder={t.first_name_placeholder} value={firstName} onChange={(e) => setFirstName(e.target.value)} style={{ width: '100%', padding: '12px', borderRadius: '10px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-main)', boxSizing: 'border-box' }} required />
              </div>
              <div className="input-group" style={{ flex: 1 }}>
                <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '6px', display: 'block' }}>{t.last_name}</label>
                <input type="text" placeholder={t.last_name_placeholder} value={lastName} onChange={(e) => setLastName(e.target.value)} style={{ width: '100%', padding: '12px', borderRadius: '10px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-main)', boxSizing: 'border-box' }} required />
              </div>
            </div>

            <div className="input-group">
              <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '6px', display: 'block' }}>{t.email}</label>
              <input type="email" placeholder={t.email_placeholder} value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', padding: '12px', borderRadius: '10px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-main)', boxSizing: 'border-box' }} required />
            </div>

            <div className="input-group">
              <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '6px', display: 'block' }}>{t.password}</label>
              <input type="password" placeholder={t.min_6_chars} value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: '100%', padding: '12px', borderRadius: '10px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-main)', boxSizing: 'border-box' }} required />
            </div>

            {password && (
              <div style={{ marginTop: '-8px', marginBottom: '4px' }}>
                <div className="strength-bar-container">
                  <div className="strength-bar" style={{ width: getStrengthInfo().width, backgroundColor: getStrengthInfo().color }} />
                </div>
                <div className="strength-text" style={{ color: getStrengthInfo().color }}>{getStrengthInfo().label}</div>
              </div>
            )}

            <div className="input-group">
              <label style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '6px', display: 'block' }}>{t.confirm_password}</label>
              <input type="password" placeholder={t.repeat_password} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} style={{ width: '100%', padding: '12px', borderRadius: '10px', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-main)', boxSizing: 'border-box' }} required />
            </div>

            <button type="submit" className="primary-btn" style={{ width: '100%', marginTop: '10px' }} disabled={loading}>{loading ? "..." : t.signup}</button>
          </form>
        ) : (
          <form onSubmit={handleVerifyAndComplete} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }} className="fade-in">
            <h2 style={{ color: 'var(--text-main)', marginBottom: '10px', fontSize: '1.2rem', textAlign: 'center' }}>{t.verify_email_title}</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '20px', textAlign: 'center' }}>{t.verify_email_desc}</p>
            
            {errorMessage && (
              <div className="auth-error-msg" style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', padding: '10px', borderRadius: '8px', fontSize: '0.85rem', textAlign: 'center', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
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
                style={{ width: '100%', boxSizing: 'border-box', padding: '12px', borderRadius: '10px', textAlign: 'center', letterSpacing: '8px', fontSize: '1.5rem', background: 'var(--bg-input)', border: '1px solid var(--border-color)', color: 'var(--text-main)' }} 
                required 
              />
            </div>

            <button type="submit" className="primary-btn" style={{ width: '100%', marginTop: '10px' }} disabled={loading || verificationCode.length !== 6}>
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
            style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.85rem', color: 'var(--text-muted)', cursor: 'pointer', fontWeight: '500', transition: '0.3s' }}
            onMouseOver={(e) => e.target.style.color = 'var(--primary)'}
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