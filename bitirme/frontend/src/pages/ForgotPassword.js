import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { translations } from "../translations";
import "../App.css";

function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const navigate = useNavigate();
    const lang = localStorage.getItem("lang") || "tr";
    const t = translations[lang];

    const handleReset = async (e) => {
        e.preventDefault();

        if (newPassword !== confirmPassword) {
            alert(t.pass_mismatch);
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
                alert(lang === 'tr' ? "Şifreniz başarıyla değiştirildi! Giriş yapabilirsiniz." : "Password changed successfully! You can now login.");
                navigate("/");
            } else {
                alert((lang === 'tr' ? "Hata: " : "Error: ") + (data.detail || t.server_error));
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
                <p style={{ color: '#94a3b8', fontSize: '0.8rem' }}>{lang === 'tr' ? 'ŞİFRE YENİLEME' : 'PASSWORD RESET'}</p>
            </div>

            <div className="auth-card">
                <h2 style={{ textAlign: 'center', marginBottom: '20px', fontSize: '1.2rem' }}>{t.reset_pass_title}</h2>

                <form onSubmit={handleReset}>
                    <div className="input-group">
                        <label>{lang === 'tr' ? 'E-POSTA ADRESİNİZ' : 'YOUR EMAIL ADDRESS'}</label>
                        <input
                            type="email"
                            placeholder="ornek@email.com"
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
                            fontSize: '0.85rem'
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