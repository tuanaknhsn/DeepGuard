import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE = 'http://127.0.0.1:8000';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('access_token'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emails, setEmails] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // --- ÇIKIŞ FONKSİYONU ---
  const handleLogout = useCallback(() => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user_email');
    setIsLoggedIn(false);
    setEmails([]);
    setSelectedEmail(null);
  }, []);

  // --- MAİLLERİ ÇEKME ---
  const fetchEmails = useCallback(async () => {
    const token = localStorage.getItem('access_token');
    if (!token) return;
    try {
      const response = await axios.get(`${API_BASE}/emails`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setEmails(response.data);
    } catch (err) {
      if (err.response?.status === 401) {
        handleLogout();
      }
    }
  }, [handleLogout]);

  // --- GİRİŞ FONKSİYONU ---
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await axios.post(`${API_BASE}/auth/login`, {
        email,
        password
      });
      localStorage.setItem('access_token', response.data.access_token);
      localStorage.setItem('user_email', response.data.email);
      setIsLoggedIn(true);
    } catch (err) {
      if (err.response) {
        // Sunucu yanıt verdi (401, 404, 500 vb.)
        setError(err.response.data.detail || 'Giriş başarısız. Lütfen bilgilerinizi kontrol edin.');
      } else if (err.request) {
        // İstek yapıldı ama yanıt gelmedi (Sunucu kapalı veya CORS)
        setError('Sunucuya bağlanılamadı. Lütfen API\'nin çalıştığından emin olun.');
      } else {
        setError('Bir hata oluştu: ' + err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  // --- REAL-TIME POLLING (10 Saniye) ---
  useEffect(() => {
    if (isLoggedIn) {
      fetchEmails();
      const interval = setInterval(fetchEmails, 10000);
      return () => clearInterval(interval);
    }
  }, [isLoggedIn, fetchEmails]);

  if (!isLoggedIn) {
    return (
      <div className="login-screen">
        <div className="login-box">
          <div className="logo">🛡️ DeepMail</div>
          <p className="subtitle">Dahili Mesajlaşma Sistemi</p>
          {error && <div className="error-bar">{error}</div>}
          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label>E-POSTA</label>
              <input 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                placeholder="isminiz@deepguard.com"
                required 
              />
            </div>
            <div className="form-group">
              <label>ŞİFRE</label>
              <input 
                type="password" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                placeholder="••••••••"
                required 
              />
            </div>
            <button type="submit" className="login-btn" disabled={loading}>
              {loading ? 'Giriş Yapılıyor...' : 'Sisteme Bağlan'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="inbox-layout">
      <nav className="top-nav">
        <div className="brand">🛡️ DEEPMAIL <span className="tag">Portal</span></div>
        <div className="user-info">
          <span>{localStorage.getItem('user_email')}</span>
          <button className="logout-btn" onClick={handleLogout}>Güvenli Çıkış</button>
        </div>
      </nav>

      <div className="content-area">
        {/* SOL: MAİL LİSTESİ */}
        <aside className="email-sidebar">
          <div className="sidebar-header">Gelen Kutusu</div>
          {emails.length === 0 ? (
            <div className="no-mails">Mesaj bulunamadı.</div>
          ) : (
            emails.map((mail) => (
              <div 
                key={mail.id} 
                className={`email-card ${selectedEmail?.id === mail.id ? 'active' : ''}`}
                onClick={() => setSelectedEmail(mail)}
              >
                <div className="subject">{mail.subject}</div>
                <div className="date">{new Date(mail.created_at).toLocaleString('tr-TR')}</div>
              </div>
            ))
          )}
        </aside>

        {/* SAĞ: MAİL İÇERİĞİ */}
        <main className="email-viewer">
          {selectedEmail ? (
            <div className="viewer-content">
              <div className="viewer-header">
                <h2>{selectedEmail.subject}</h2>
                <div className="meta">
                  <span>Kimden: system@deepguard.com</span>
                  <br />
                  <span>Tarih: {new Date(selectedEmail.created_at).toLocaleString('tr-TR')}</span>
                </div>
              </div>
              <div className="viewer-body">
                {selectedEmail.body}
              </div>
            </div>
          ) : (
            <div className="empty-viewer">
              <div className="big-icon">📬</div>
              <h3>Görüntülenecek mesaj yok</h3>
              <p>Okumak istediğiniz maili sol taraftaki listeden seçiniz.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
