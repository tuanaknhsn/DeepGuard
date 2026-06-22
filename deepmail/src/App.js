import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE = 'http://localhost:8000';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('mail_token'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emails, setEmails] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // --- LOGIN HANDLER ---
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const response = await axios.post(`${API_BASE}/auth/login`, {
        email,
        password
      });
      localStorage.setItem('mail_token', response.data.access_token);
      localStorage.setItem('mail_user_email', response.data.email);
      setIsLoggedIn(true);
    } catch (err) {
      setError(err.response?.data?.detail || 'Giriş yapılamadı.');
    } finally {
      setLoading(false);
    }
  };

  // --- FETCH EMAILS ---
  const fetchEmails = async () => {
    const token = localStorage.getItem('mail_token');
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
  };

  // --- POLLING ---
  useEffect(() => {
    if (isLoggedIn) {
      fetchEmails();
      const interval = setInterval(fetchEmails, 10000); // 10 seconds
      return () => clearInterval(interval);
    }
  }, [isLoggedIn]);

  // --- LOGOUT ---
  const handleLogout = () => {
    localStorage.removeItem('mail_token');
    localStorage.removeItem('mail_user_email');
    setIsLoggedIn(false);
    setEmails([]);
    setSelectedEmail(null);
  };

  if (!isLoggedIn) {
    return (
      <div className="login-container">
        <div className="login-card fade-in">
          <h1>DeepMail</h1>
          <p>Kurumsal Posta Girişi</p>
          {error && <div style={{ color: '#f87171', fontSize: '0.85rem', marginBottom: '15px', textAlign: 'center' }}>{error}</div>}
          <form onSubmit={handleLogin}>
            <div className="input-group">
              <label>E-POSTA ADRESİ</label>
              <input 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                placeholder="ornek@deepguard.com"
                required 
              />
            </div>
            <div className="input-group">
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
              {loading ? 'Giriş Yapılıyor...' : 'Giriş Yap'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="app-container">
      <header className="header">
        <div className="logo">🛡️ DEEPMAIL</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            {localStorage.getItem('mail_user_email')}
          </span>
          <button className="logout-btn" onClick={handleLogout}>Çıkış Yap</button>
        </div>
      </header>

      <main className="main-content">
        {/* LEFT: EMAIL LIST */}
        <div className="email-list">
          {emails.length === 0 ? (
            <div className="empty-state">
              <p>Gelen kutunuz boş.</p>
            </div>
          ) : (
            emails.map((mail) => (
              <div 
                key={mail.id} 
                className={`email-item ${selectedEmail?.id === mail.id ? 'active' : ''}`}
                onClick={() => setSelectedEmail(mail)}
              >
                <div className="subject">{mail.subject}</div>
                <div className="date">{new Date(mail.created_at).toLocaleString('tr-TR')}</div>
              </div>
            ))
          )}
        </div>

        {/* RIGHT: EMAIL DETAIL */}
        <div className="email-detail">
          {selectedEmail ? (
            <div className="fade-in">
              <div className="detail-header">
                <h2>{selectedEmail.subject}</h2>
                <div className="meta">
                  <span>Kimden: system@deepguard.com</span>
                  <br />
                  <span>Tarih: {new Date(selectedEmail.created_at).toLocaleString('tr-TR')}</span>
                </div>
              </div>
              <div className="detail-body">
                {selectedEmail.body}
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">📬</div>
              <h3>Okumak için bir mail seçin</h3>
              <p>Gelen kutunuzdaki mesajları görüntülemek için sol listeden seçim yapın.</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
