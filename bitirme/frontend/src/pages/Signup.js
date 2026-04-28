// frontend/src/pages/Signup.js
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../App.css";

function Signup() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const navigate = useNavigate();

  const handleSignup = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      alert("Şifreler eşleşmiyor!");
      return;
    }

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
        setShowSuccessModal(true);
      } else {
        alert("Hata: " + (data.detail || "Kayıt başarısız"));
      }
    } catch (error) {
      alert("Sunucuya ulaşılamıyor.");
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-logo-section">
        <div className="logo-icon">🛡️</div>
        <h1 style={{ letterSpacing: '2px' }}>DeepGuard</h1>
        <p style={{ color: '#94a3b8', fontSize: '0.8rem' }}>DEEPFAKE TESPİT SİSTEMİ</p>
      </div>

      <div className="auth-card">
        <div className="auth-tabs">
          <div className="auth-tab" onClick={() => navigate("/")}>Giriş Yap</div>
          <div className="auth-tab active">Kayıt Ol</div>
        </div>

        <form onSubmit={handleSignup}>
          <div className="input-group">
            <label>AD SOYAD</label>
            <input
              type="text"
              placeholder="Adınızı ve soyadınızı girin"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label>E-POSTA</label>
            <input
              type="email"
              placeholder="ornek@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label>ŞİFRE</label>
            <input
              type="password"
              placeholder="En az 6 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="input-group">
            <label>ŞİFRE TEKRAR</label>
            <input
              type="password"
              placeholder="Şifrenizi tekrar girin"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="primary-btn">Kayıt Ol</button>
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