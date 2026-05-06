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

  // --- MESSAGING STATE ---
  const [showComposeModal, setShowComposeModal] = useState(false);
  const [usersList, setUsersList] = useState([]);
  const [composeData, setComposeData] = useState({
    receiver_email: '',
    subject: '',
    body: ''
  });
  const [toast, setToast] = useState({ visible: false, message: '', type: 'success' });

  const showToast = (message, type = 'success') => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast({ visible: false, message: '', type: 'success' }), 3000);
  };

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

  // --- KULLANICI LİSTESİNİ ÇEKME ---
  const fetchUsers = useCallback(async () => {
    try {
      const response = await axios.get(`${API_BASE}/admin/users-list`);
      setUsersList(response.data);
    } catch (err) {
      console.error("Kullanıcı listesi çekilemedi");
    }
  }, []);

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

  // --- MESAJ GÖNDERME ---
  const handleSendMessage = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('access_token');
    if (!token) return;
    
    setLoading(true);
    try {
      await axios.post(`${API_BASE}/emails/send`, composeData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showToast('Mesaj başarıyla gönderildi!');
      setShowComposeModal(false);
      setComposeData({ receiver_email: '', subject: '', body: '' });
      fetchEmails(); // Listeyi yenile
    } catch (err) {
      showToast(err.response?.data?.detail || 'Mesaj gönderilemedi.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // --- REAL-TIME POLLING (10 Saniye) ---
  useEffect(() => {
    if (isLoggedIn) {
      fetchEmails();
      fetchUsers();
      const interval = setInterval(fetchEmails, 10000);
      return () => clearInterval(interval);
    }
  }, [isLoggedIn, fetchEmails, fetchUsers]);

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
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="isminiz@deepguard.com" required />
            </div>
            <div className="form-group">
              <label>ŞİFRE</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" required />
            </div>
            <button type="submit" className="login-btn" disabled={loading}>{loading ? 'Giriş Yapılıyor...' : 'Sisteme Bağlan'}</button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="inbox-layout">
      {/* TOAST NOTIFICATION */}
      {toast.visible && (
        <div className={`toast ${toast.type}`}>
          {toast.message}
        </div>
      )}

      {/* COMPOSE MODAL */}
      {showComposeModal && (
        <div className="modal-overlay">
          <div className="compose-modal">
            <div className="modal-header">
              <h3>Yeni Mesaj Oluştur</h3>
              <button className="close-btn" onClick={() => setShowComposeModal(false)}>×</button>
            </div>
            <form onSubmit={handleSendMessage}>
              <div className="modal-body">
                <div className="input-group">
                  <label>Alıcı</label>
                  <select 
                    value={composeData.receiver_email} 
                    onChange={(e) => setComposeData({...composeData, receiver_email: e.target.value})}
                    required
                  >
                    <option value="">Bir alıcı seçin...</option>
                    {usersList.map(u => (
                      <option key={u.email} value={u.email}>{u.full_name} ({u.email})</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label>Konu</label>
                  <input 
                    type="text" 
                    value={composeData.subject} 
                    onChange={(e) => setComposeData({...composeData, subject: e.target.value})}
                    placeholder="Mesaj konusu"
                    required 
                  />
                </div>
                <div className="input-group">
                  <label>Mesaj</label>
                  <textarea 
                    value={composeData.body} 
                    onChange={(e) => setComposeData({...composeData, body: e.target.value})}
                    placeholder="Mesajınızı buraya yazın..."
                    rows="6"
                    required
                  ></textarea>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="cancel-btn" onClick={() => setShowComposeModal(false)}>İptal</button>
                <button type="submit" className="send-btn" disabled={loading}>
                  {loading ? 'Gönderiliyor...' : 'Gönder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <nav className="top-nav">
        <div className="brand">🛡️ DEEPMAIL <span className="tag">Portal</span></div>
        <div className="user-info">
          <span>{localStorage.getItem('user_email')}</span>
          <button className="logout-btn" onClick={handleLogout}>Güvenli Çıkış</button>
        </div>
      </nav>

      <div className="content-area">
        <aside className="email-sidebar">
          <div className="sidebar-header">
            Gelen Kutusu
            <button className="compose-btn" onClick={() => setShowComposeModal(true)}>+ Oluştur</button>
          </div>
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
            <div className="viewer-content">
              <div className="viewer-header">
                <h2>{selectedEmail.subject}</h2>
                <div className="meta">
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
