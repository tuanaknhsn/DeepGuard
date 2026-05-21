import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE = 'http://127.0.0.1:8000';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!localStorage.getItem('access_token'));
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'signup'
  const [signupData, setSignupData] = useState({ firstName: '', lastName: '', email: '', password: '', confirmPassword: '', code: '' });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emails, setEmails] = useState([]);
  const [selectedEmail, setSelectedEmail] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // --- ÇIKIŞ FONKSİYONU ---
  const handleLogout = useCallback(() => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('user_email');
    setIsLoggedIn(false);
    setAuthMode('login');
    setSignupData({ firstName: '', lastName: '', email: '', password: '', confirmPassword: '', code: '' });
    setEmail('');
    setPassword('');
    setError('');
    setSuccess('');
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

  // --- KAYIT TAMAMLA (Kodsuz) ---
  const handleSimpleSignup = async (e) => {
    e.preventDefault();
    if (signupData.password !== signupData.confirmPassword) {
      setError('Şifreler eşleşmiyor!');
      return;
    }
    if (!signupData.email.endsWith('@deepguard.com')) {
      setError('Sadece @deepguard.com uzantılı e-postalar kabul edilmektedir!');
      return;
    }
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const response = await axios.post(`${API_BASE}/auth/deepmail/signup`, {
        first_name: signupData.firstName,
        last_name: signupData.lastName,
        email: signupData.email,
        password: signupData.password,
        code: null 
      });
      localStorage.setItem('access_token', response.data.access_token);
      localStorage.setItem('user_email', response.data.email);
      setIsLoggedIn(true);
      setSuccess('Hesabınız başarıyla oluşturuldu!');
    } catch (err) {
      setError(err.response?.data?.detail || 'Kayıt başarısız.');
    } finally {
      setLoading(false);
    }
  };

  // --- GİRİŞ FONKSİYONU ---
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const response = await axios.post(`${API_BASE}/auth/deepmail/login`, {
        email,
        password
      });
      localStorage.setItem('access_token', response.data.access_token);
      localStorage.setItem('user_email', response.data.email);
      setIsLoggedIn(true);
    } catch (err) {
      if (err.response) {
        setError(err.response.data.detail || 'Giriş başarısız. Lütfen bilgilerinizi kontrol edin.');
      } else if (err.request) {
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
        <div className="login-box" style={{ width: authMode === 'signup' ? '550px' : '420px' }}>
          <div className="logo">🛡️ DeepMail</div>
          <p className="subtitle">Dahili Mesajlaşma Sistemi</p>

          <div className="auth-tabs" style={{ display: 'flex', background: 'rgba(0,0,0,0.2)', padding: '5px', borderRadius: '12px', marginBottom: '30px' }}>
             <button onClick={() => { setAuthMode('login'); setError(''); setSuccess(''); }} style={{ flex: 1, padding: '10px', border: 'none', borderRadius: '8px', background: authMode === 'login' ? 'var(--primary)' : 'transparent', color: 'white', fontWeight: '600', cursor: 'pointer', transition: '0.3s' }}>Giriş Yap</button>
             <button onClick={() => { setAuthMode('signup'); setError(''); setSuccess(''); }} style={{ flex: 1, padding: '10px', border: 'none', borderRadius: '8px', background: authMode === 'signup' ? 'var(--primary)' : 'transparent', color: 'white', fontWeight: '600', cursor: 'pointer', transition: '0.3s' }}>Kayıt Ol</button>
          </div>

          {error && <div className="error-bar">{error}</div>}
          {success && <div className="success-bar">{success}</div>}

          {authMode === 'login' ? (
            <form onSubmit={handleLogin}>
              <div className="form-group">
                <label>E-POSTA</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="isminiz@deepguard.com" required />
              </div>
              <div className="form-group">
                <label>ŞİFRE</label>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
              </div>
              <button type="submit" className="login-btn" disabled={loading}>{loading ? '...' : 'Sisteme Bağlan'}</button>
            </form>
          ) : (
            <form onSubmit={handleSimpleSignup}>
              <div style={{ display: 'flex', gap: '15px' }}>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>AD</label>
                  <input type="text" placeholder="Adınız" value={signupData.firstName} onChange={(e) => setSignupData({...signupData, firstName: e.target.value})} required />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label>SOYAD</label>
                  <input type="text" placeholder="Soyadınız" value={signupData.lastName} onChange={(e) => setSignupData({...signupData, lastName: e.target.value})} required />
                </div>
              </div>
              <div className="form-group">
                <label>E-POSTA</label>
                <input type="email" placeholder="ornek@deepguard.com" value={signupData.email} onChange={(e) => setSignupData({...signupData, email: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>ŞİFRE</label>
                <input type="password" placeholder="••••••••" value={signupData.password} onChange={(e) => setSignupData({...signupData, password: e.target.value})} required />
              </div>
              <div className="form-group">
                <label>ŞİFRE TEKRAR</label>
                <input type="password" placeholder="••••••••" value={signupData.confirmPassword} onChange={(e) => setSignupData({...signupData, confirmPassword: e.target.value})} required />
              </div>
              <div style={{ display: 'flex', gap: '15px' }}>
                <button type="button" className="discard-btn" style={{ flex: 1, padding: '16px' }} onClick={() => setAuthMode('login')}>Vazgeç</button>
                <button type="submit" className="login-btn" style={{ flex: 2, marginTop: 0 }} disabled={loading}>{loading ? '...' : 'Hesap Oluştur'}</button>
              </div>
            </form>
          )}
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

        <main className="email-viewer">
          {selectedEmail ? (
            <div className="viewer-content" style={{ margin: '0', maxWidth: 'none' }}>
              <div className="viewer-header">
                <h2>{selectedEmail.subject}</h2>
                <div className="meta">
                  <span>Alıcı: {selectedEmail.receiver_email}</span>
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
