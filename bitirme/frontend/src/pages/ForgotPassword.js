import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { translations } from "../translations";
import "../App.css";

function ForgotPassword() {
    const [step, setStep] = useState(1); // 1: Email, 2: Code, 3: New Password
    const [email, setEmail] = useState("");
    const [resetCode, setResetCode] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    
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

    const getStrengthInfo = (pass) => {
        if (!pass) return { width: '0%', color: '#1a1f26', label: '' };
        const hasUpper = /[A-ZĞÜŞİÖÇ]/.test(pass);
        const hasSymbol = /[.,!@#$%^&*()_+|~=`{}[:";'<>?]/.test(pass);
        const isLongEnough = pass.length >= 8;
        if (!isLongEnough) return { width: '33%', color: '#ef4444', label: t.weak };
        if (isLongEnough && (hasUpper && hasSymbol)) return { width: '100%', color: '#22c55e', label: t.strong };
        if (isLongEnough && (hasUpper || hasSymbol)) return { width: '66%', color: '#f59e0b', label: t.medium };
        return { width: '33%', color: '#ef4444', label: t.weak };
    };

    // STAGE 1: REQUEST CODE
    const handleRequestCode = async (e) => {
        e.preventDefault();
        if (!email.trim()) return;
        setLoading(true);
        try {
            const res = await fetch("http://localhost:8000/auth/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
            });
            const data = await res.json();
            if (res.ok) {
                showModal(
                    lang === 'tr' ? "Kod Gönderildi" : "Code Sent",
                    lang === 'tr' ? "6 haneli doğrulama kodunuz DeepMail (localhost:3001) portalına gönderilmiştir." : "Your 6-digit verification code has been sent to DeepMail (localhost:3001).",
                    "success",
                    () => setStep(2)
                );
            } else {
                showModal(lang === 'tr' ? "Hata" : "Error", data.detail || t.server_error, "error");
            }
        } catch (err) {
            showModal(lang === 'tr' ? "Hata" : "Error", t.server_error, "error");
        } finally {
            setLoading(false);
        }
    };

    // STAGE 2: VERIFY CODE
    const handleVerifyCode = async (e) => {
        e.preventDefault();
        if (resetCode.length !== 6) return;
        setLoading(true);
        try {
            const res = await fetch("http://localhost:8000/auth/verify-reset-code", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, code: resetCode }),
            });
            const data = await res.json();
            if (res.ok) {
                setStep(3);
            } else {
                showModal(lang === 'tr' ? "Hata" : "Error", data.detail || "Geçersiz kod", "error");
            }
        } catch (err) {
            showModal(lang === 'tr' ? "Hata" : "Error", t.server_error, "error");
        } finally {
            setLoading(false);
        }
    };

    // STAGE 3: UPDATE PASSWORD
    const handleResetPassword = async (e) => {
        e.preventDefault();
        const passRegex = /^(?=.*[A-ZĞÜŞİÖÇ])(?=.*[.,!@#$%^&*()_+|~=`{}[:";'<>?]).{8,}$/;
        if (!passRegex.test(newPassword)) {
            showModal(lang === 'tr' ? "Zayıf Şifre" : "Weak Password", t.pass_short, "error");
            return;
        }
        if (newPassword !== confirmPassword) {
            showModal(lang === 'tr' ? "Hata" : "Error", t.pass_mismatch, "error");
            return;
        }
        setLoading(true);
        try {
            const res = await fetch("http://localhost:8000/auth/reset-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, code: resetCode, new_password: newPassword }),
            });
            if (res.ok) {
                showModal(
                    lang === 'tr' ? "Başarılı" : "Success",
                    lang === 'tr' ? "Şifreniz başarıyla güncellendi." : "Your password has been updated successfully.",
                    "success",
                    () => navigate("/")
                );
            } else {
                const data = await res.json();
                showModal(lang === 'tr' ? "Hata" : "Error", data.detail || t.server_error, "error");
            }
        } catch (err) {
            showModal(lang === 'tr' ? "Hata" : "Error", t.server_error, "error");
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
                            {lang === 'tr' ? 'Tamam' : 'OK'}
                        </button>
                    </div>
                </div>
            )}

            <div className="auth-logo-section">
                <div className="logo-icon">🛡️</div>
                <h1 style={{ letterSpacing: '2px' }}>{t.brand}</h1>
                <p style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{lang === 'tr' ? 'ŞİFRE YENİLEME SİSTEMİ' : 'PASSWORD RESET SYSTEM'}</p>
            </div>

            <div className="auth-card">
                <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '30px' }}>
                    {[1, 2, 3].map(s => (
                        <div key={s} style={{ width: '30px', height: '6px', borderRadius: '10px', background: s <= step ? '#6366f1' : 'rgba(255,255,255,0.1)', transition: '0.3s' }} />
                    ))}
                </div>

                {step === 1 && (
                    <form onSubmit={handleRequestCode} className="fade-in">
                        <h2 style={{ color: 'white', marginBottom: '15px', fontSize: '1.2rem' }}>{t.email}</h2>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '25px' }}>{lang === 'tr' ? 'Şifrenizi sıfırlamak için kayıtlı e-posta adresinizi girin.' : 'Enter your registered email to reset your password.'}</p>
                        <div className="input-group">
                            <input type="email" placeholder={t.email_placeholder} value={email} onChange={(e) => setEmail(e.target.value)} required />
                        </div>
                        <button type="submit" className="primary-btn" disabled={loading}>{loading ? '...' : (lang === 'tr' ? 'Kod Gönder' : 'Send Code')}</button>
                    </form>
                )}

                {step === 2 && (
                    <form onSubmit={handleVerifyCode} className="fade-in">
                        <h2 style={{ color: 'white', marginBottom: '15px', fontSize: '1.2rem' }}>{lang === 'tr' ? 'Doğrulama Kodu' : 'Verification Code'}</h2>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '25px' }}>{lang === 'tr' ? 'DeepMail portalına gönderilen 6 haneli kodu girin.' : 'Enter the 6-digit code sent to DeepMail portal.'}</p>
                        <div className="input-group">
                            <input type="text" maxLength="6" placeholder="000000" value={resetCode} onChange={(e) => setResetCode(e.target.value.replace(/\D/g, ""))} style={{ textAlign: 'center', letterSpacing: '8px', fontSize: '1.5rem' }} required />
                        </div>
                        <button type="submit" className="primary-btn" disabled={loading || resetCode.length !== 6}>{loading ? '...' : (lang === 'tr' ? 'Kodu Doğrula' : 'Verify Code')}</button>
                    </form>
                )}

                {step === 3 && (
                    <form onSubmit={handleResetPassword} className="fade-in">
                        <h2 style={{ color: 'white', marginBottom: '20px', fontSize: '1.2rem' }}>{t.reset_pass_title}</h2>
                        <div className="input-group">
                            <label>{t.new_pass}</label>
                            <input type="password" placeholder="••••••••" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
                            {newPassword && (
                                <div style={{ marginTop: '15px' }}>
                                    <div className="strength-bar-container" style={{ height: '4px', background: 'rgba(255,255,255,0.1)' }}>
                                        <div className="strength-bar" style={{ width: getStrengthInfo(newPassword).width, backgroundColor: getStrengthInfo(newPassword).color }} />
                                    </div>
                                    <div className="strength-text" style={{ color: getStrengthInfo(newPassword).color, fontSize: '0.65rem', marginTop: '5px' }}>{getStrengthInfo(newPassword).label}</div>
                                </div>
                            )}
                        </div>
                        <div className="input-group">
                            <label>{t.confirm_password}</label>
                            <input type="password" placeholder="••••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                        </div>
                        <button type="submit" className="primary-btn" disabled={loading}>{loading ? '...' : t.update_pass}</button>
                    </form>
                )}

                <p onClick={() => navigate("/")} style={{ textAlign: 'center', marginTop: '25px', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '0.85rem' }}>{t.back}</p>
            </div>
        </div>
    );
}

export default ForgotPassword;