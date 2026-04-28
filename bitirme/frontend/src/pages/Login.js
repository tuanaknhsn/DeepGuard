import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../App.css";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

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
        localStorage.setItem("userRole", data.role); // <-- BU SATIRI EKLE
        navigate("/dashboard");
      } else {
        alert(data.detail);
      }
    } catch (error) {
      alert("Sunucu hatası.");
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-logo-section">
        <div className="logo-icon">🛡️</div>
        <h1 style={{ margin: 0, letterSpacing: '2px' }}>DeepGuard</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>DEEPFAKE TESPİT SİSTEMİ</p>
      </div>

      <div className="auth-card">
        <div className="auth-tabs">
          <div className="auth-tab active">Giriş Yap</div>
          <div className="auth-tab" onClick={() => navigate("/signup")}>Kayıt Ol</div>
        </div>

        <form onSubmit={handleLogin}>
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
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="primary-btn">Giriş Yap</button>
        </form>
      </div>
    </div>
  );
}

export default Login;