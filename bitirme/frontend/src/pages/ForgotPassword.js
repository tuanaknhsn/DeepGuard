import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { translations } from "../translations";
import "../App.css";

function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [infoModal, setInfoModal] = useState({
        visible: false,
        title: "",
        message: "",
        type: "info", // "success", "error", "info"
        onClose: null
    });

    const navigate = useNavigate();
    const lang = localStorage.getItem("lang") || "tr";
    const t = translations[lang];

    const getStrengthInfo = (pass) => {
        if (!pass) return { width: '0%', color: '#1a1f26', label: '' };
        
        const hasUpper = /[A-Z]/.test(pass);
        const hasSymbol = /[.,!@#$%^&*()_+|~=`{}[:";'<>?]/.test(pass);
        const isLongEnough = pass.length >= 8;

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

    const handleReset = async (e) => {
        e.preventDefault();

        // 1. Boşluk Kontrolü
        if (!email.trim() || !newPassword.trim()) {
            setInfoModal({
                visible: true,
                title: lang === 'tr' ? "Eksik Bilgi" : "Missing Info",
                message: lang === 'tr' ? "Lütfen tüm alanları doldurun." : "Please fill in all fields.",
                type: "error"
            });
            return;
        }

        // 2. Şifre Karmaşıklığı Kontrolü (Regex)
        const passRegex = /^(?=.*[A-ZĞÜŞİÖÇ])(?=.*[.,!@#$%^&*()_+|~=`{}[:";'<>?]).{8,}$/;
        if (!passRegex.test(newPassword)) {
            setInfoModal({
                visible: true,
                title: lang === 'tr' ? "Zayıf Şifre" : "Weak Password",
                message: t.pass_short,
                type: "error"
            });
            return;
        }

        // 3. Şifre Eşleşme Kontrolü
        if (newPassword !== confirmPassword) {
            setInfoModal({
                visible: true,
                title: lang === 'tr' ? "Hata" : "Error",
                message: t.pass_mismatch,
                type: "error"
            });
            return;
        }

        try {
            const res = await fetch("http://localhost:8000/auth/reset-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email, new_password: newPassword }),
            });

            const data = await res.json();

            if (res.ok) {
                navigate("/");
            } else {
                setInfoModal({
                    visible: true,
                    title: lang === 'tr' ? "Hata" : "Error",
                    message: data.detail || t.server_error,
                    type: "error"
                });
            }
        } catch (error) {
            setInfoModal({
                visible: true,
                title: lang === 'tr' ? "Sunucu Hatası" : "Server Error",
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
                            background: infoModal.type === 'success' ? 'rgba(74, 222, 128, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '2rem',
                            marginBottom: '20px',
                            margin: '0 auto 20px',
                            color: infoModal.type === 'success' ? '#4ade80' : '#ef4444',
                            border: `1px solid ${infoModal.type === 'success' ? 'rgba(74, 222, 128, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`
                        }}>
                            {infoModal.type === 'success' ? '✅' : '❌'}
                        </div>
                        <h3 style={{ color: 'white', marginBottom: '10px', fontSize: '1.4rem' }}>{infoModal.title}</h3>
                        <p style={{ color: 'var(--text-muted)', marginBottom: '30px', lineHeight: '1.5' }}>{infoModal.message}</p>
                        <button 
                            className="primary-btn"
                            style={{ 
                                background: infoModal.type === 'success' ? '#6366f1' : '#374151',
                                border: 'none',
                                padding: '12px 0',
                                borderRadius: '12px'
                            }}
                            onClick={() => {
                                setInfoModal({ ...infoModal, visible: false });
                                if (infoModal.onClose) infoModal.onClose();
                            }}
                        >
                            {lang === 'tr' ? 'Tamam' : 'OK'}
                        </button>
                    </div>
                </div>
            )}

            <div className="auth-logo-section">
                <div className="logo-icon">🛡️</div>
                <h1 style={{ letterSpacing: '2px' }}>{t.brand}</h1>
                <p style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{lang === 'tr' ? 'ŞİFRE YENİLEME' : 'PASSWORD RESET'}</p>
            </div>

            <div className="auth-card">
                <h2 style={{ textAlign: 'center', marginBottom: '20px', fontSize: '1.2rem', color: 'white' }}>{t.reset_pass_title}</h2>

                <form onSubmit={handleReset}>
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
                        <label>{t.new_pass}</label>
                        <input
                            type="password"
                            placeholder="••••••••"
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            required
                        />
                        {newPassword && (
                            <div style={{ marginTop: '20px' }}>
                                <div className="strength-bar-container" style={{ marginBottom: '5px', marginTop: '5px' }}>
                                    <div 
                                        className="strength-bar" 
                                        style={{ 
                                            width: getStrengthInfo(newPassword).width, 
                                            backgroundColor: getStrengthInfo(newPassword).color 
                                        }} 
                                    />
                                </div>
                                <div className="strength-text" style={{ color: getStrengthInfo(newPassword).color, fontSize: '0.65rem' }}>
                                    {getStrengthInfo(newPassword).label}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="input-group">
                        <label>{t.confirm_password}</label>
                        <input
                            type="password"
                            placeholder="••••••••"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                        />
                    </div>

                    <button type="submit" className="primary-btn">{t.update_pass}</button>

                    <p
                        onClick={() => navigate("/")}
                        style={{
                            textAlign: 'center',
                            marginTop: '20px',
                            color: 'var(--text-muted)',
                            cursor: 'pointer',
                            fontSize: '0.85rem',
                            fontWeight: '500'
                        }}
                    >
                        {t.back}
                    </p>
                </form>
            </div>
        </div>
    );
}

export default ForgotPassword;