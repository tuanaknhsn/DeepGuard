// frontend/src/pages/Singup.js
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../App.css"; // Önceki mesajda verdiğim CSS dosyasını kullandığını varsayıyorum

function Singup() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const navigate = useNavigate();

  const handleSingup = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      alert("Şifreler eşleşmiyor!");
      return;
    }

    // --- SPLIT MANTIĞI BURADA ---
    // Kullanıcı "Ahmet Yılmaz Ak" girerse:
    // first_name: "Ahmet"
    // last_name: "Yılmaz Ak" olur.
    const nameParts = fullName.trim().split(" ");
    const first_name = nameParts[0];
    const last_name = nameParts.length > 1 ? nameParts.slice(1).join(" ") : "-"; 
    // Eğer soyadı girilmezse veritabanına "-" veya boşluk gider.

    const payload = {
      first_name: first_name,
      last_name: last_name,
      email: email,
      password: password
    };

    try {
      const res = await fetch("http://localhost:8000/auth/singup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
        alert("Kayıt başarılı! Giriş yapabilirsiniz.");
        navigate("/");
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

        <form onSubmit={handleSingup}>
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
    </div>
  );
}

export default Singup;