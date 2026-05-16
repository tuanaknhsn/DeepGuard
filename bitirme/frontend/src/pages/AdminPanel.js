import Sidebar from "./Sidebar";
import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area,
  PieChart, Pie, Cell
} from 'recharts';
import { translations } from "../translations";
import "../App.css";

function AdminPanel() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [stats, setStats] = useState({ total_analyses: 0, top_user: "...", total_users: 0, chart_data: [] });
  const [serverHealth, setServerHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "dark");
  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: ""
  });
  const [trashDays, setTrashDays] = useState(parseInt(localStorage.getItem("trashDays")) || 30);
  const [notification, setNotification] = useState({ message: "", type: "", visible: false });

  // --- MESSAGING STATE ---
  const [messages, setMessages] = useState([]);
  const [messageFolder, setMessageFolder] = useState("inbox");
  const [usersList, setUsersList] = useState([]);
  const [showComposeModal, setShowComposeModal] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [showMessageDetail, setShowMessageDetail] = useState(false);
  const [composeData, setComposeData] = useState({ receiver_email: "", subject: "", body: "" });

  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showDemoteModal, setShowDemoteModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);
  const [confirmModal, setConfirmModal] = useState({ 
    visible: false, 
    title: "", 
    message: "", 
    confirmText: "", 
    cancelText: "", 
    onConfirm: () => {}, 
    isDanger: false 
  });

  // New User Form States
  const [newFirstName, setNewFirstName] = useState("");
  const [newLastName, setNewLastName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newConfirmPassword, setNewConfirmPassword] = useState("");
  const [formError, setFormError] = useState("");

  const lang = localStorage.getItem("lang") || "tr";
  const t = translations[lang];

  const userRole = localStorage.getItem("userRole");
  const userName = localStorage.getItem("userName") || "Admin";

  // --- BİLDİRİM FONKSİYONU ---
  const showNotification = (message, type = "info") => {
    setNotification({ message, type, visible: true });
    setTimeout(() => {
      setNotification(prev => ({ ...prev, visible: false }));
    }, 3000);
  };

  useEffect(() => {
    if (theme === "light") {
      document.body.classList.add("light-mode");
    } else {
      document.body.classList.remove("light-mode");
    }
    localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = (newTheme) => {
    setTheme(newTheme);
  };

  const changeLanguage = (newLang) => {
    localStorage.setItem("lang", newLang);
    window.location.reload();
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    
    const passRegex = /^(?=.*[A-ZĞÜŞİÖÇ])(?=.*[.,!@#$%^&*()_+|~=`{}[:";'<>?]).{8,}$/;
    if (!passRegex.test(passwords.new)) {
      showNotification(t.pass_short, "error");
      return;
    }

    if (passwords.new !== passwords.confirm) {
      showNotification(t.pass_mismatch, "error");
      setPasswords(prev => ({ ...prev, new: "", confirm: "" }));
      return;
    }

    const token = localStorage.getItem("token");
    try {
      await axios.post("http://localhost:8000/auth/change-password",
        {
          current_password: passwords.current,
          new_password: passwords.new
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showNotification(t.success_pass, "success");
      setPasswords({ current: "", new: "", confirm: "" });
    } catch (err) {
      showNotification(err.response?.data?.detail || t.server_error, "error");
    }
  };

  const openAdminModal = (user) => {
    setSelectedUser(user);
    setShowAdminModal(true);
  };

  const openDemoteModal = (user) => {
    setSelectedUser(user);
    setShowDemoteModal(true);
  };

  const openDeleteModal = (user) => {
    setSelectedUser(user);
    setShowDeleteModal(true);
  };

  const confirmDeleteUser = async () => {
    if (!selectedUser) return;

    const token = localStorage.getItem("token");
    try {
      await axios.delete(`http://localhost:8000/admin/users/${selectedUser.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccessMessage(`${selectedUser.first_name} ${selectedUser.last_name} ${lang === 'tr' ? 'sistemden başarıyla silindi.' : 'successfully deleted from system.'}`);
      setShowDeleteModal(false);
      setShowSuccessModal(true);

      // Veriyi yenile
      const [usersRes, statsRes, analysesRes] = await Promise.all([
        axios.get("http://localhost:8000/admin/users", { headers: { Authorization: `Bearer ${token}` } }),
        axios.get("http://localhost:8000/admin/stats", { headers: { Authorization: `Bearer ${token}` } }),
        axios.get("http://localhost:8000/admin/analyses", { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setUsers(usersRes.data);
      setStats(statsRes.data);
      setAnalyses(analysesRes.data);
    } catch (err) {
      alert(lang === 'tr' ? "Silme işlemi sırasında bir hata oluştu." : "Error occurred during deletion.");
    }
  };

  const confirmMakeAdmin = async () => {
    if (!selectedUser) return;

    const token = localStorage.getItem("token");
    try {
      await axios.patch(`http://localhost:8000/admin/users/${selectedUser.id}/make-admin`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccessMessage(`${selectedUser.first_name} ${selectedUser.last_name} ${lang === 'tr' ? 'artık bir yönetici.' : 'is now an admin.'}`);
      setShowAdminModal(false);
      setShowSuccessModal(true);

      // Veriyi yenile
      const [usersRes, statsRes, analysesRes] = await Promise.all([
        axios.get("http://localhost:8000/admin/users", { headers: { Authorization: `Bearer ${token}` } }),
        axios.get("http://localhost:8000/admin/stats", { headers: { Authorization: `Bearer ${token}` } }),
        axios.get("http://localhost:8000/admin/analyses", { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setUsers(usersRes.data);
      setStats(statsRes.data);
      setAnalyses(analysesRes.data);
    } catch (err) {
      alert(lang === 'tr' ? "İşlem sırasında bir hata oluştu." : "Error occurred during process.");
    }
  };

  const confirmDemoteAdmin = async () => {
    if (!selectedUser) return;

    const token = localStorage.getItem("token");
    try {
      await axios.patch(`http://localhost:8000/admin/users/${selectedUser.id}/demote`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccessMessage(`${selectedUser.first_name} ${selectedUser.last_name} ${lang === 'tr' ? 'yetkisi başarıyla kaldırıldı.' : 'privileges successfully revoked.'}`);
      setShowDemoteModal(false);
      setShowSuccessModal(true);

      // Veriyi yenile
      const [usersRes, statsRes, analysesRes] = await Promise.all([
        axios.get("http://localhost:8000/admin/users", { headers: { Authorization: `Bearer ${token}` } }),
        axios.get("http://localhost:8000/admin/stats", { headers: { Authorization: `Bearer ${token}` } }),
        axios.get("http://localhost:8000/admin/analyses", { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setUsers(usersRes.data);
      setStats(statsRes.data);
      setAnalyses(analysesRes.data);
    } catch (err) {
      alert(lang === 'tr' ? "İşlem sırasında bir hata oluştu." : "Error occurred during process.");
    }
  };

  const getPasswordStrength = (pass) => {
    if (!pass) return { width: '0%', color: '#1a1f26', label: '' };
    const hasUpper = /[A-ZĞÜŞİÖÇ]/.test(pass);
    const hasSymbol = /[.,!@#$%^&*()_+|~=`{}[:";'<>?]/.test(pass);
    const isLongEnough = pass.length >= 8;

    if (!isLongEnough) return { width: '33%', color: '#ef4444', label: t.weak };
    if (hasUpper && hasSymbol) return { width: '100%', color: '#22c55e', label: t.strong };
    if (hasUpper || hasSymbol) return { width: '66%', color: '#f59e0b', label: t.medium };
    return { width: '33%', color: '#ef4444', label: t.weak };
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!newFirstName.trim() || !newLastName.trim()) {
      setFormError(t.name_error);
      return;
    }

    const nameRegex = /^[a-zA-ZğüşıöçĞÜŞİÖÇ\s]+$/;
    if (!nameRegex.test(newFirstName) || !nameRegex.test(newLastName)) {
      setFormError(t.name_format_error);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      setFormError(t.invalid_email);
      return;
    }

    const passRegex = /^(?=.*[A-ZĞÜŞİÖÇ])(?=.*[.,!@#$%^&*()_+|~=`{}[:";'<>?]).{8,}$/;
    if (!passRegex.test(newPassword)) {
      setFormError(t.pass_short);
      return;
    }

    if (newPassword !== newConfirmPassword) {
      setFormError(t.pass_mismatch);
      return;
    }

    const token = localStorage.getItem("token");
    try {
      await axios.post("http://localhost:8000/admin/users", {
        first_name: newFirstName,
        last_name: newLastName,
        email: newEmail,
        password: newPassword
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setSuccessMessage(lang === 'tr' ? "Kullanıcı başarıyla oluşturuldu!" : "User created successfully!");
      setShowCreateUserModal(false);
      setShowSuccessModal(true);

      // Formu temizle
      setNewFirstName("");
      setNewLastName("");
      setNewEmail("");
      setNewPassword("");
      setNewConfirmPassword("");

      // Veriyi yenile
      const usersRes = await axios.get("http://localhost:8000/admin/users", { headers: { Authorization: `Bearer ${token}` } });
      setUsers(usersRes.data);
    } catch (err) {
      setFormError(err.response?.data?.detail || (lang === 'tr' ? "Kullanıcı oluşturulurken bir hata oluştu." : "Error creating user."));
    }
  };

  const fetchMessages = useCallback(async (folder = messageFolder) => {
    const token = localStorage.getItem("token");
    try {
      const res = await axios.get(`http://localhost:8000/messages/folder/${folder}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(res.data);
    } catch (err) { console.error(err); }
  }, [messageFolder]);

  const fetchUsersList = useCallback(async () => {
    try {
      const res = await axios.get("http://localhost:8000/users/list");
      setUsersList(res.data);
    } catch (err) { console.error(err); }
  }, []);

  const handleMessageClick = async (msg) => {
    setSelectedMessage(msg);
    setShowMessageDetail(true);
    
    if (!msg.is_read) {
      const token = localStorage.getItem("token");
      try {
        await axios.patch(`http://localhost:8000/messages/${msg.id}/read`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, is_read: true } : m));
      } catch (err) {
        console.error("Error marking message as read:", err);
      }
    }
  };

  const handleToggleMessageFavorite = async (e, msgId) => {
    e.stopPropagation();
    const token = localStorage.getItem("token");
    try {
      const res = await axios.patch(`http://localhost:8000/messages/favorite/${msgId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(prev => prev.map(m => m.id === msgId ? { ...m, is_important: res.data.is_important } : m));
      showNotification(res.data.is_important ? (lang === 'tr' ? "Önemli olarak işaretlendi" : "Marked as important") : (lang === 'tr' ? "Önemli işareti kaldırıldı" : "Removed from important"), "success");
    } catch (err) { console.error(err); }
  };

  const handleToggleMessageTrash = async (e, msgId) => {
    e.stopPropagation();
    const token = localStorage.getItem("token");
    try {
      const res = await axios.patch(`http://localhost:8000/messages/trash/${msgId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(prev => prev.filter(m => m.id !== msgId));
      showNotification(res.data.is_deleted ? (lang === 'tr' ? "Çöp kutusuna taşındı" : "Moved to trash") : (lang === 'tr' ? "Çöp kutusundan çıkarıldı" : "Removed from trash"), "success");
    } catch (err) { console.error(err); }
  };

  const handleToggleMessageSpam = async (e, msgId) => {
    e.stopPropagation();
    const token = localStorage.getItem("token");
    try {
      const res = await axios.patch(`http://localhost:8000/messages/spam/${msgId}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(prev => prev.filter(m => m.id !== msgId));
      showNotification(res.data.is_spam ? (lang === 'tr' ? "Spam olarak işaretlendi" : "Marked as spam") : (lang === 'tr' ? "Spam işareti kaldırıldı" : "Removed from spam"), "success");
    } catch (err) { console.error(err); }
  };


  const handleSendMessage = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    try {
      await axios.post("http://localhost:8000/messages/send", composeData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showNotification(lang === 'tr' ? "Mesaj başarıyla gönderildi!" : "Message sent successfully!", "success");
      setShowComposeModal(false);
      setComposeData({ receiver_email: "", subject: "", body: "" });
      fetchMessages();
    } catch (err) {
      showNotification(err.response?.data?.detail || t.server_error, "error");
    }
  };

  useEffect(() => {
    let interval;
    const fetchHealth = async () => {
      const token = localStorage.getItem("token");
      try {
        const res = await axios.get("http://localhost:8000/admin/server-health", { 
          headers: { Authorization: `Bearer ${token}` } 
        });
        setServerHealth(res.data);
      } catch (err) {
        console.error("Health check error:", err);
      }
    };

    if (activeTab === 'status') {
      fetchHealth();
      interval = setInterval(fetchHealth, 10000);
    } else if (activeTab === 'inbox') {
      fetchMessages(messageFolder);
      fetchUsersList();
    }
    return () => clearInterval(interval);
  }, [activeTab, fetchMessages, fetchUsersList]);

  useEffect(() => {
    if (userRole !== "admin") {
      navigate("/dashboard");
      return;
    }

    const fetchData = async () => {
      const token = localStorage.getItem("token");
      try {
        const [usersRes, statsRes, analysesRes] = await Promise.all([
          axios.get("http://localhost:8000/admin/users", { headers: { Authorization: `Bearer ${token}` } }),
          axios.get("http://localhost:8000/admin/stats", { headers: { Authorization: `Bearer ${token}` } }),
          axios.get("http://localhost:8000/admin/analyses", { headers: { Authorization: `Bearer ${token}` } })
        ]);
        setUsers(usersRes.data);
        setStats(statsRes.data);
        setAnalyses(analysesRes.data);
      } catch (err) {
        console.error("Veri çekme hatası:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [navigate, userRole]);

  return (
    <div className="dashboard-layout">
      {/* GENEL ONAY MODALI */}
      {confirmModal.visible && (
        <div className="modal-overlay" style={{ zIndex: 100000, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(10px)' }}>
          <div className="modal-content glass-modal" style={{ maxWidth: '450px', padding: '40px', border: confirmModal.isDanger ? '1px solid rgba(239, 68, 68, 0.2)' : '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ fontSize: '3.5rem', marginBottom: '20px' }}>{confirmModal.isDanger ? '⚠️' : '❓'}</div>
            <h3 style={{ color: confirmModal.isDanger ? '#ef4444' : '#fff', marginBottom: '15px' }}>{confirmModal.title}</h3>
            <p style={{ color: 'var(--text-muted)', marginBottom: '35px', lineHeight: '1.6' }}>{confirmModal.message}</p>
            <div style={{ display: 'flex', gap: '15px', justifyContent: 'center' }}>
              <button 
                className="primary-btn" 
                style={{ background: confirmModal.isDanger ? '#ef4444' : 'linear-gradient(135deg, #6366f1, #a855f7)', border: 'none', minWidth: '120px' }}
                onClick={() => { confirmModal.onConfirm(); setConfirmModal({...confirmModal, visible: false}); }}
              >
                {confirmModal.confirmText}
              </button>
              <button 
                className="primary-btn" 
                style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', minWidth: '120px' }}
                onClick={() => setConfirmModal({...confirmModal, visible: false})}
              >
                {confirmModal.cancelText}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODERN BİLDİRİM PANELİ */}
      {notification.visible && (
        <div className={`notification-toast ${notification.type}`} style={{
          position: 'fixed',
          top: '30px',
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          flexDirection: 'row',
          padding: '12px 25px',
          minWidth: '350px',
          alignItems: 'center',
          gap: '15px',
          borderRadius: '100px',
          background: '#1e1e2e',
          border: '1px solid rgba(255,255,255,0.1)',
          boxShadow: '0 10px 30px rgba(0,0,0,0.3)',
          zIndex: 50000,
          animation: 'fadeInDown 0.4s ease'
        }}>
          <div style={{ fontSize: '1.2rem' }}>
            {notification.type === 'success' ? '✅' : notification.type === 'error' ? '❌' : 'ℹ️'}
          </div>
          <div style={{ textAlign: 'left' }}>
            <div style={{ color: '#f1f5f9', fontSize: '0.85rem', fontWeight: '500' }}>
              {notification.message}
            </div>
          </div>
        </div>
      )}
      {/* SIDEBAR */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        userRole={userRole} 
        t={t} 
      />

      <div className="main-content">
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
          <div>
            <h1 
              style={{ margin: 0, fontSize: '2.2rem', cursor: 'pointer' }} 
              onClick={() => setActiveTab('dashboard')}
            >
              {t.admin_title.split(' ')[0]} <span style={{ color: '#f87171' }}>{t.admin_title.split(' ')[1]}</span>
            </h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '5px' }}>{t.welcome}, {userName} 🛡️</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <span style={{ color: '#f87171', fontSize: '0.8rem' }}>● {t.admin_active}</span>
            <button className="auth-tab" style={{ padding: '5px 15px', border: '1px solid #f87171', color: '#f87171' }} onClick={() => { localStorage.clear(); navigate("/") }}>{t.logout}</button>
          </div>
        </header>

        {(activeTab === 'dashboard' || activeTab === 'users') && (
          <div className="stats-grid">
            <div className="stat-card" style={{ borderTop: '4px solid #f87171' }}>
              <p className="stat-label">{t.total_analysis}</p>
              <h2 className="stat-value">{stats.total_analyses}</h2>
            </div>
            <div className="stat-card" style={{ borderTop: '4px solid #4ade80' }}>
              <p className="stat-label">{t.active_user}</p>
              <h2 className="stat-value" style={{ fontSize: '1.2rem' }}>{stats.top_user}</h2>
            </div>
            <div className="stat-card" style={{ borderTop: '4px solid #22d3ee' }}>
              <p className="stat-label">{t.system_members}</p>
              <h2 className="stat-value">{stats.total_users}</h2>
            </div>
          </div>
        )}

        {/* GRAFİK BÖLÜMÜ - Sadece Dashboard'da */}
        {activeTab === 'dashboard' && (
          <div className="stat-card" style={{ marginTop: '30px', padding: '20px', height: '400px' }}>
            <h3 style={{ marginBottom: '20px', color: '#f87171' }}>{t.analysis_trend}</h3>
            <ResponsiveContainer width="100%" height="90%">
              <AreaChart data={stats.chart_data}>
                <defs>
                  <linearGradient id="colorAnaliz" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f87171" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#f87171" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2d3748" />
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1a202c', border: '1px solid #2d3748', color: '#fff' }}
                  itemStyle={{ color: '#f87171' }}
                />
                <Area type="monotone" dataKey="analiz" stroke="#f87171" fillOpacity={1} fill="url(#colorAnaliz)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* SUNUCU DURUMU BÖLÜMÜ */}
        {activeTab === 'status' && serverHealth && (
          <div className="history-container" style={{ marginTop: '30px' }}>
            <h3 style={{ marginBottom: '30px', color: '#f87171' }}>{t.admin_status || "Sunucu Sağlık Raporu"}</h3>
            
            <div className="stats-grid">
              {/* CPU GAUGE */}
              <div className="stat-card" style={{ textAlign: 'center', position: 'relative' }}>
                <p className="stat-label">CPU {t.usage || "KULLANIMI"}</p>
                <div style={{ height: '180px', width: '100%' }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={[
                          { value: serverHealth.cpu },
                          { value: 100 - serverHealth.cpu }
                        ]}
                        startAngle={180}
                        endAngle={0}
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={0}
                        dataKey="value"
                      >
                        <Cell fill="#f87171" stroke="none" />
                        <Cell fill="#1a1f26" stroke="none" />
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ position: 'absolute', top: '105px', left: '50%', transform: 'translateX(-50%)', fontSize: '1.5rem', fontWeight: 'bold' }}>
                    %{serverHealth.cpu.toFixed(0)}
                  </div>
                </div>
              </div>

              {/* RAM GAUGE */}
              <div className="stat-card" style={{ textAlign: 'center', position: 'relative' }}>
                <p className="stat-label">RAM {t.usage || "KULLANIMI"}</p>
                <div style={{ height: '180px', width: '100%' }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={[
                          { value: serverHealth.ram },
                          { value: 100 - serverHealth.ram }
                        ]}
                        startAngle={180}
                        endAngle={0}
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={0}
                        dataKey="value"
                      >
                        <Cell fill="#22d3ee" stroke="none" />
                        <Cell fill="#1a1f26" stroke="none" />
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ position: 'absolute', top: '105px', left: '50%', transform: 'translateX(-50%)', fontSize: '1.5rem', fontWeight: 'bold' }}>
                    %{serverHealth.ram.toFixed(0)}
                  </div>
                </div>
              </div>

              {/* DISK GAUGE */}
              <div className="stat-card" style={{ textAlign: 'center', position: 'relative' }}>
                <p className="stat-label">DISK {t.usage || "DOLULUK"}</p>
                <div style={{ height: '180px', width: '100%' }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={[
                          { value: serverHealth.disk },
                          { value: 100 - serverHealth.disk }
                        ]}
                        startAngle={180}
                        endAngle={0}
                        innerRadius={60}
                        outerRadius={80}
                        paddingAngle={0}
                        dataKey="value"
                      >
                        <Cell fill="#4ade80" stroke="none" />
                        <Cell fill="#1a1f26" stroke="none" />
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ position: 'absolute', top: '105px', left: '50%', transform: 'translateX(-50%)', fontSize: '1.5rem', fontWeight: 'bold' }}>
                    %{serverHealth.disk.toFixed(0)}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '20px' }}>
              <div className="stat-card">
                <h4 style={{ color: '#f87171', marginBottom: '20px', fontSize: '0.9rem' }}>🛡️ {t.system_status || "Sistem Servisleri"}</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>API Gateway</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div className="led-status led-green"></div>
                      <span style={{ fontSize: '0.8rem', color: '#4ade80' }}>ONLINE</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>Database (SQL)</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div className={`led-status ${serverHealth.db_status === 'ONLINE' ? 'led-green' : 'led-red'}`}></div>
                      <span style={{ fontSize: '0.8rem', color: serverHealth.db_status === 'ONLINE' ? '#4ade80' : '#f87171' }}>{serverHealth.db_status}</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span>AI Analysis Model</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div className={`led-status ${serverHealth.ai_status === 'ONLINE' ? 'led-green' : 'led-red'}`}></div>
                      <span style={{ fontSize: '0.8rem', color: serverHealth.ai_status === 'ONLINE' ? '#4ade80' : '#f87171' }}>{serverHealth.ai_status}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="stat-card">
                <h4 style={{ color: '#f87171', marginBottom: '20px', fontSize: '0.9rem' }}>ℹ️ {t.server_info || "Sunucu Bilgileri"}</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Uptime:</span>
                    <span style={{ fontWeight: 'bold' }}>
                      {Math.floor(serverHealth.uptime_seconds / 3600)}h {Math.floor((serverHealth.uptime_seconds % 3600) / 60)}m
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Uploads Size:</span>
                    <span style={{ fontWeight: 'bold' }}>{(serverHealth.uploads_size_bytes / (1024 * 1024)).toFixed(2)} MB</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Disk Free:</span>
                    <span style={{ fontWeight: 'bold', color: '#4ade80' }}>{serverHealth.disk_free_gb} GB</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TABLO BÖLÜMÜ - Kullanıcılar veya Analizler */}
        {(activeTab === 'users' || activeTab === 'analyses') && (
          <div className="history-container" style={{ marginTop: '30px' }}>
            <h3 style={{ marginBottom: '20px', color: '#f87171' }}>
              {activeTab === 'users' ? t.user_list : t.all_analyses}
            </h3>
            {loading ? (
              <div className="stat-card" style={{ textAlign: 'center', padding: '40px' }}>{t.loading}</div>
            ) : activeTab === 'users' ? (
              <div className="admin-table-container" style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: 'white', minWidth: '800px' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid #2d3748' }}>
                      <th style={{ padding: '15px' }}>{t.id}</th>
                      <th style={{ padding: '15px' }}>{t.full_name}</th>
                      <th style={{ padding: '15px' }}>{t.email}</th>
                      <th style={{ padding: '15px' }}>{t.role}</th>
                      <th style={{ padding: '15px' }}>{t.last_activity}</th>
                      <th style={{ padding: '15px' }}>{t.reg_date}</th>
                      <th style={{ padding: '15px' }}>{t.actions}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.id} style={{ borderBottom: '1px solid #1a202c' }}>
                        <td style={{ padding: '15px' }}>{u.id}</td>
                        <td style={{ padding: '15px' }}>{u.first_name} {u.last_name}</td>
                        <td style={{ padding: '15px' }}>{u.email}</td>
                        <td style={{ padding: '15px' }}>
                          <span style={{
                            padding: '4px 8px',
                            borderRadius: '6px',
                            fontSize: '0.7rem',
                            fontWeight: 'bold',
                            background: u.role === 'admin' ? 'rgba(248, 113, 113, 0.1)' : 'rgba(99, 102, 241, 0.1)',
                            color: u.role === 'admin' ? '#f87171' : '#6366f1',
                            border: `1px solid ${u.role === 'admin' ? '#f87171' : '#6366f1'}`
                          }}>
                            {u.role ? u.role.toUpperCase() : "USER"}
                          </span>
                        </td>
                        <td style={{ padding: '15px', fontSize: '0.8rem', color: '#94a3b8' }}>
                          {u.last_analysis ? new Date(u.last_analysis).toLocaleString('tr-TR') : t.no_action}
                        </td>
                        <td style={{ padding: '15px', fontSize: '0.8rem', color: '#94a3b8' }}>
                          {new Date(u.created_at).toLocaleDateString('tr-TR')}
                        </td>
                        <td style={{ padding: '15px' }}>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            {u.role === 'user' ? (
                              <button
                                className="primary-btn"
                                style={{ width: 'auto', padding: '5px 15px', fontSize: '0.7rem' }}
                                onClick={() => openAdminModal(u)}
                              >
                                {t.make_admin}
                              </button>
                            ) : (
                              <button
                                className="primary-btn"
                                style={{ 
                                  width: 'auto', 
                                  padding: '5px 15px', 
                                  fontSize: '0.7rem', 
                                  background: '#f59e0b',
                                  opacity: u.email === localStorage.getItem("email") ? 0.5 : 1,
                                  cursor: u.email === localStorage.getItem("email") ? 'not-allowed' : 'pointer'
                                }}
                                disabled={u.email === localStorage.getItem("email")}
                                onClick={() => openDemoteModal(u)}
                              >
                                {t.demote_admin}
                              </button>
                            )}
                            <button
                              className="primary-btn"
                              style={{ 
                                width: 'auto', 
                                padding: '5px 15px', 
                                fontSize: '0.7rem', 
                                background: '#b91c1c',
                                opacity: u.email === localStorage.getItem("email") ? 0.5 : 1,
                                cursor: u.email === localStorage.getItem("email") ? 'not-allowed' : 'pointer'
                              }}
                              disabled={u.email === localStorage.getItem("email")}
                              onClick={() => openDeleteModal(u)}
                            >
                              {t.delete}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="admin-table-container" style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', color: 'white', minWidth: '900px' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid #2d3748' }}>
                      <th style={{ padding: '15px' }}>{t.id}</th>
                      <th style={{ padding: '15px' }}>{t.user}</th>
                      <th style={{ padding: '15px' }}>{t.result}</th>
                      <th style={{ padding: '15px' }}>{t.confidence_short}</th>
                      <th style={{ padding: '15px' }}>{t.face_count}</th>
                      <th style={{ padding: '15px' }}>{t.duration}</th>
                      <th style={{ padding: '15px' }}>{t.date}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analyses.map(analysis => (
                      <tr key={analysis.id} style={{ borderBottom: '1px solid #1a202c' }}>
                        <td style={{ padding: '15px' }}>{analysis.id}</td>
                        <td style={{ padding: '15px' }}>
                          <div style={{ fontWeight: 'bold' }}>{analysis.user_name}</div>
                          <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>{analysis.user_email}</div>
                        </td>
                        <td style={{ padding: '15px' }}>
                          <span style={{
                            padding: '4px 8px',
                            borderRadius: '6px',
                            fontSize: '0.7rem',
                            fontWeight: 'bold',
                            background: analysis.result === 'REAL' ? 'rgba(74, 222, 128, 0.1)' : analysis.result === 'SUSPICIOUS' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(248, 113, 113, 0.1)',
                            color: analysis.result === 'REAL' ? '#4ade80' : analysis.result === 'SUSPICIOUS' ? '#f59e0b' : '#f87171',
                            border: `1px solid ${analysis.result === 'REAL' ? '#4ade80' : analysis.result === 'SUSPICIOUS' ? '#f59e0b' : '#f87171'}`
                          }}>
                            {analysis.result === 'REAL' ? t.real : analysis.result === 'SUSPICIOUS' ? t.suspicious : t.fake}
                          </span>
                        </td>
                        <td style={{ padding: '15px' }}>%{(analysis.confidence_score * 100).toFixed(1)}</td>
                        <td style={{ padding: '15px' }}>{analysis.faces_detected}</td>
                        <td style={{ padding: '15px' }}>{analysis.processing_time} sn</td>
                        <td style={{ padding: '15px', fontSize: '0.8rem', color: '#94a3b8' }}>
                          {new Date(analysis.created_at).toLocaleString('tr-TR')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* AYARLAR BÖLÜMÜ */}
        {activeTab === 'settings' && (
          <div className="history-container" style={{ animation: 'fadeIn 0.4s ease' }}>
            <div style={{ maxWidth: '1000px', margin: '0', textAlign: 'left' }}>
              <h2 style={{ marginBottom: '30px', fontSize: '1.8rem', fontWeight: '700', color: 'var(--text-main)' }}>
                {t.sys_settings}
              </h2>
              
              <div className="stat-card" style={{ padding: '35px', marginBottom: '30px', borderLeft: '4px solid #f87171' }}>
                <div style={{ display: 'flex', alignItems: 'start', gap: '20px', marginBottom: '30px' }}>
                  <div style={{ background: '#f87171', padding: '12px', borderRadius: '12px', fontSize: '1.5rem' }}>👤</div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: '700' }}>{t.account_profile}</h3>
                    <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                      {t.profile_desc}
                    </p>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '30px' }}>
                  <div className="input-group" style={{ margin: 0 }}>
                    <label style={{ color: 'var(--text-muted)', fontWeight: '600', fontSize: '0.75rem', letterSpacing: '1px' }}>{t.full_name}</label>
                    <input
                      type="text"
                      value={localStorage.getItem("userName")}
                      readOnly
                      style={{ background: 'var(--bg-dark)', border: '1px solid var(--border-color)', marginTop: '8px', cursor: 'default' }}
                    />
                  </div>
                  <div className="input-group" style={{ margin: 0 }}>
                    <label style={{ color: 'var(--text-muted)', fontWeight: '600', fontSize: '0.75rem', letterSpacing: '1px' }}>{t.email}</label>
                    <input
                      type="text"
                      value={localStorage.getItem("email") || "Email not found"}
                      readOnly
                      style={{ background: 'var(--bg-dark)', border: '1px solid var(--border-color)', marginTop: '8px', cursor: 'default' }}
                    />
                  </div>
                </div>
              </div>

              <div className="stat-card" style={{ padding: '35px', marginBottom: '30px', borderLeft: '4px solid #3b82f6' }}>
                <div style={{ display: 'flex', alignItems: 'start', gap: '20px', marginBottom: '30px' }}>
                  <div style={{ background: '#3b82f6', padding: '12px', borderRadius: '12px', fontSize: '1.5rem' }}>🌐</div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: '700' }}>{t.language}</h3>
                    <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>{t.ui_desc}</p>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-dark)', padding: '25px', borderRadius: '15px', border: '1px solid var(--border-color)', maxWidth: '800px' }}>
                  <div>
                    <p style={{ margin: 0, fontWeight: '600', fontSize: '1rem' }}>{t.language}</p>
                  </div>
                  <div style={{ display: 'flex', background: 'var(--card-bg)', padding: '5px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    <button onClick={() => changeLanguage('tr')} style={{ padding: '10px 25px', border: 'none', borderRadius: '10px', cursor: 'pointer', background: lang === 'tr' ? '#f87171' : 'transparent', color: lang === 'tr' ? 'white' : 'var(--text-muted)', fontWeight: '600' }}>Türkçe</button>
                    <button onClick={() => changeLanguage('en')} style={{ padding: '10px 25px', border: 'none', borderRadius: '10px', cursor: 'pointer', background: lang === 'en' ? '#f87171' : 'transparent', color: lang === 'en' ? 'white' : 'var(--text-muted)', fontWeight: '600' }}>English</button>
                  </div>
                </div>
              </div>

              <div className="stat-card" style={{ padding: '35px', borderLeft: '4px solid #8b5cf6', marginBottom: '30px' }}>
                <div style={{ display: 'flex', alignItems: 'start', gap: '20px', marginBottom: '30px' }}>
                  <div style={{ background: '#8b5cf6', padding: '12px', borderRadius: '12px', fontSize: '1.5rem' }}>🎨</div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: '700' }}>{t.ui_appearance}</h3>
                    <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>{t.ui_desc}</p>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-dark)', padding: '25px', borderRadius: '15px', border: '1px solid var(--border-color)', maxWidth: '800px' }}>
                  <div>
                    <p style={{ margin: 0, fontWeight: '600', fontSize: '1rem' }}>{t.theme}</p>
                  </div>
                  <div style={{ display: 'flex', background: 'var(--card-bg)', padding: '5px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    <button onClick={() => toggleTheme('light')} style={{ padding: '10px 25px', border: 'none', borderRadius: '10px', cursor: 'pointer', background: theme === 'light' ? '#f87171' : 'transparent', color: theme === 'light' ? 'white' : 'var(--text-muted)', fontWeight: '600' }}>☀️ {t.light}</button>
                    <button onClick={() => toggleTheme('dark')} style={{ padding: '10px 25px', border: 'none', borderRadius: '10px', cursor: 'pointer', background: theme === 'dark' ? '#f87171' : 'transparent', color: theme === 'dark' ? 'white' : 'var(--text-muted)', fontWeight: '600' }}>🌙 {t.dark}</button>
                  </div>
                </div>
              </div>

              <div className="stat-card" style={{ padding: '35px', marginTop: '0', borderLeft: '4px solid #ef4444', marginBottom: '30px' }}>
                <div style={{ display: 'flex', alignItems: 'start', gap: '20px', marginBottom: '30px' }}>
                  <div style={{ background: '#ef4444', padding: '12px', borderRadius: '12px', fontSize: '1.5rem' }}>🗑️</div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: '700' }}>{t.trash_retention}</h3>
                    <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>{t.trash_desc}</p>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-dark)', padding: '25px', borderRadius: '15px', border: '1px solid var(--border-color)', maxWidth: '800px' }}>
                  <div>
                    <p style={{ margin: 0, fontWeight: '600', fontSize: '1rem' }}>{t.trash_retention}</p>
                  </div>
                  <div style={{ display: 'flex', background: 'var(--card-bg)', padding: '5px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    {[7, 21, 30].map(days => (
                      <button key={days} onClick={() => { setTrashDays(days); localStorage.setItem("trashDays", days); }} style={{ padding: '10px 20px', border: 'none', borderRadius: '10px', cursor: 'pointer', background: trashDays === days ? '#ef4444' : 'transparent', color: trashDays === days ? 'white' : 'var(--text-muted)', fontWeight: '600' }}>{days} {lang === 'tr' ? 'Gün' : 'Days'}</button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="stat-card" style={{ padding: '35px', marginTop: '0', borderLeft: '4px solid #f59e0b' }}>
                <div style={{ display: 'flex', alignItems: 'start', gap: '20px', marginBottom: '30px' }}>
                  <div style={{ background: '#f59e0b', padding: '12px', borderRadius: '12px', fontSize: '1.5rem' }}>🔐</div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: '700' }}>{t.security_settings}</h3>
                    <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>{t.security_desc}</p>
                  </div>
                </div>
                <form onSubmit={handlePasswordUpdate} style={{ maxWidth: '800px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '20px' }}>
                    <div className="input-group" style={{ margin: 0 }}>
                      <label style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>{t.current_pass}</label>
                      <input type="password" value={passwords.current} onChange={(e) => setPasswords({ ...passwords, current: e.target.value })} placeholder="••••••••" required style={{ background: 'var(--bg-dark)', border: '1px solid var(--border-color)', marginTop: '8px' }} />
                    </div>
                    <div className="input-group" style={{ margin: 0 }}>
                      <label style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>{t.new_pass}</label>
                      <input type="password" value={passwords.new} onChange={(e) => setPasswords({ ...passwords, new: e.target.value })} placeholder="••••••••" required style={{ background: 'var(--bg-dark)', border: '1px solid var(--border-color)', marginTop: '8px' }} />
                      {passwords.new && (
                        <div style={{ marginTop: '10px' }}>
                          <div className="strength-bar-container" style={{ marginBottom: '5px' }}>
                            <div className="strength-bar" style={{ width: getPasswordStrength(passwords.new).width, backgroundColor: getPasswordStrength(passwords.new).color }} />
                          </div>
                          <div className="strength-text" style={{ color: getPasswordStrength(passwords.new).color, fontSize: '0.65rem' }}>{getPasswordStrength(passwords.new).label}</div>
                        </div>
                      )}
                    </div>
                    <div className="input-group" style={{ margin: 0 }}>
                      <label style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>{t.confirm_password}</label>
                      <input type="password" value={passwords.confirm} onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })} placeholder="••••••••" required style={{ background: 'var(--bg-dark)', border: '1px solid var(--border-color)', marginTop: '8px' }} />
                    </div>
                  </div>
                  <button type="submit" className="primary-btn" style={{ width: 'auto', marginTop: '25px', padding: '12px 30px', fontSize: '0.9rem', background: '#f59e0b' }}>{t.update_pass}</button>
                </form>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'inbox' && (
          <div className="history-container" style={{ animation: 'fadeIn 0.4s ease', display: 'flex', gap: '30px', padding: '0', background: 'transparent' }}>
            {/* SUB-NAVIGATION (ADMIN E-MAIL STYLE) */}
            <div style={{ 
              width: '240px', 
              background: 'rgba(255,255,255,0.03)', 
              borderRadius: '24px', 
              padding: '20px', 
              display: 'flex', 
              flexDirection: 'column', 
              gap: '8px',
              border: '1px solid rgba(255,255,255,0.05)',
              height: 'fit-content'
            }}>
              <button 
                className="primary-btn" 
                style={{ 
                  marginBottom: '20px', 
                  background: 'linear-gradient(135deg, #f87171, #ef4444)', 
                  boxShadow: '0 10px 20px rgba(248, 113, 113, 0.3)',
                  border: 'none',
                  borderRadius: '14px',
                  fontWeight: '700'
                }}
                onClick={() => setShowComposeModal(true)}
              >
                + {lang === 'tr' ? 'Yeni Mesaj' : 'New Message'}
              </button>

              {[
                { id: 'inbox', label: lang === 'tr' ? 'Gelen Kutusu' : 'Inbox', icon: '📥' },
                { id: 'sent', label: lang === 'tr' ? 'Gönderilenler' : 'Sent', icon: '📤' },
                { id: 'important', label: lang === 'tr' ? 'Önemli' : 'Important', icon: '⭐' },
                { id: 'spam', label: lang === 'tr' ? 'Spam' : 'Spam', icon: '🚫' },
                { id: 'trash', label: lang === 'tr' ? 'Çöp Kutusu' : 'Trash', icon: '🗑️' }
              ].map(folder => (
                <div 
                  key={folder.id}
                  onClick={() => setMessageFolder(folder.id)}
                  style={{
                    padding: '12px 18px',
                    borderRadius: '12px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    transition: '0.3s',
                    background: messageFolder === folder.id ? 'rgba(248, 113, 113, 0.15)' : 'transparent',
                    color: messageFolder === folder.id ? '#f87171' : 'rgba(255,255,255,0.6)',
                    fontWeight: messageFolder === folder.id ? '700' : '500',
                    border: messageFolder === folder.id ? '1px solid rgba(248, 113, 113, 0.2)' : '1px solid transparent'
                  }}
                  onMouseOver={(e) => { if (messageFolder !== folder.id) e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; }}
                  onMouseOut={(e) => { if (messageFolder !== folder.id) e.currentTarget.style.background = 'transparent'; }}
                >
                  <span style={{ fontSize: '1.1rem' }}>{folder.icon}</span>
                  <span>{folder.label}</span>
                </div>
              ))}
            </div>

            {/* MESSAGE LIST (ADMIN) */}
            <div style={{ flex: 1 }}>
              {messages.length === 0 ? (
                <div className="stat-card" style={{ textAlign: 'center', padding: '100px', border: '1px dashed var(--border-color)', background: 'rgba(255,255,255,0.02)', borderRadius: '24px' }}>
                  <div style={{ fontSize: '4rem', marginBottom: '20px', opacity: 0.3 }}>📬</div>
                  <h3 style={{ color: 'var(--text-muted)' }}>{lang === 'tr' ? 'Henüz bir mesajınız yok.' : 'You don\'t have any messages yet.'}</h3>
                </div>
              ) : (
                <div style={{ borderRadius: '24px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.02)', boxShadow: '0 20px 40px rgba(0,0,0,0.2)' }}>
                  {messages.map((msg, index) => (
                    <div 
                      key={msg.id} 
                      onClick={() => handleMessageClick(msg)}
                      className="inbox-row"
                      style={{ 
                        padding: '20px 25px', 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '20px',
                        cursor: 'pointer',
                        borderBottom: index === messages.length - 1 ? 'none' : '1px solid rgba(255,255,255,0.05)',
                        transition: 'all 0.3s ease',
                        background: msg.is_important ? 'rgba(251, 191, 36, 0.02)' : (msg.is_read ? 'transparent' : 'rgba(248, 113, 113, 0.03)'),
                        borderLeft: msg.is_important ? '4px solid #fbbf24' : '4px solid transparent'
                      }}
                      onMouseOver={(e) => { 
                        e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; 
                        if (msg.is_important) e.currentTarget.style.borderLeftColor = '#fff';
                      }}
                      onMouseOut={(e) => { 
                        e.currentTarget.style.background = msg.is_important ? 'rgba(251, 191, 36, 0.02)' : (msg.is_read ? 'transparent' : 'rgba(248, 113, 113, 0.03)'); 
                        if (msg.is_important) e.currentTarget.style.borderLeftColor = '#fbbf24';
                      }}
                    >
                      {/* Importance Star */}
                      <div 
                        onClick={(e) => handleToggleMessageFavorite(e, msg.id)}
                        style={{ 
                          fontSize: '1.3rem', 
                          color: msg.is_important ? '#fbbf24' : 'rgba(255,255,255,0.1)', 
                          cursor: 'pointer',
                          transition: '0.3s',
                          textShadow: msg.is_important ? '0 0 10px rgba(251, 191, 36, 0.5)' : 'none'
                        }}
                      >
                        {msg.is_important ? '⭐' : '☆'}
                      </div>

                      <div style={{ minWidth: '150px', maxWidth: '200px', fontWeight: msg.is_read ? '400' : '700', color: msg.is_read ? 'rgba(255,255,255,0.5)' : 'white', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {messageFolder === 'sent' ? `To: ${msg.receiver_email}` : msg.sender_name}
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ fontWeight: msg.is_read ? '400' : '700', color: 'white', marginRight: '10px' }}>{msg.subject}</span>
                        <span style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.9rem' }}>- {msg.body.substring(0, 80)}...</span>
                      </div>

                      <div style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.8rem', whiteSpace: 'nowrap' }}>
                        {new Date(msg.created_at).toLocaleDateString('tr-TR')}
                      </div>

                      {/* Folder Actions */}
                      <div style={{ display: 'flex', gap: '10px', marginLeft: '10px' }}>
                        {messageFolder === 'trash' ? (
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleToggleMessageTrash(e, msg.id); }}
                            style={{ background: 'transparent', border: 'none', color: '#4ade80', cursor: 'pointer', fontSize: '1rem' }}
                            title={lang === 'tr' ? 'Geri Yükle' : 'Restore'}
                          >🔄</button>
                        ) : (
                          <button 
                            onClick={(e) => { e.stopPropagation(); setConfirmModal({ visible: true, title: t.delete, message: lang === 'tr' ? 'Bu mesajı silmek istediğinize emin misiniz?' : 'Are you sure you want to delete this message?', confirmText: t.yes_confirm, cancelText: t.cancel, onConfirm: () => handleToggleMessageTrash(e, msg.id), isDanger: true }); }}
                            style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.2)', cursor: 'pointer', fontSize: '1rem' }}
                            onMouseOver={(e) => e.currentTarget.style.color = '#ef4444'}
                            onMouseOut={(e) => e.currentTarget.style.color = 'rgba(255,255,255,0.2)'}
                            title={lang === 'tr' ? 'Sil' : 'Delete'}
                          >🗑️</button>
                        )}

                        {messageFolder === 'spam' ? (
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleToggleMessageSpam(e, msg.id); }}
                            style={{ background: 'transparent', border: 'none', color: '#4ade80', cursor: 'pointer', fontSize: '1rem' }}
                            title={lang === 'tr' ? 'Spam Değil' : 'Not Spam'}
                          >🛡️</button>
                        ) : messageFolder !== 'sent' && (
                          <button 
                            onClick={(e) => { e.stopPropagation(); handleToggleMessageSpam(e, msg.id); }}
                            style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.2)', cursor: 'pointer', fontSize: '1rem' }}
                            onMouseOver={(e) => e.currentTarget.style.color = '#f59e0b'}
                            onMouseOut={(e) => e.currentTarget.style.color = 'rgba(255,255,255,0.2)'}
                            title={lang === 'tr' ? 'Spam Olarak İşaretle' : 'Mark as Spam'}
                          >🚫</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* YÜZEN EKLEME BUTONU */}
        {activeTab === 'users' && (
          <button 
            className="floating-add-btn"
            onClick={() => setShowCreateUserModal(true)}
            title={t.add_user || "Kullanıcı Ekle"}
          >
            +
          </button>
        )}
      </div>

      {/* KULLANICI EKLEME MODAL */}
      {showCreateUserModal && (
        <div className="modal-overlay">
          <div className="modal-content glass-modal" style={{ maxWidth: '500px', textAlign: 'left' }}>
            <h3 style={{ color: '#f87171', marginBottom: '25px', textAlign: 'center' }}>{t.add_user || "Yeni Kullanıcı Oluştur"}</h3>
            
            {formError && (
              <div className="auth-error-msg" style={{ marginBottom: '20px', textAlign: 'center' }}>{formError}</div>
            )}

            <form onSubmit={handleAddUser}>
              <div style={{ display: 'flex', gap: '15px' }}>
                <div className="input-group" style={{ flex: 1 }}>
                  <label>{t.first_name}</label>
                  <input
                    type="text"
                    placeholder={t.first_name_placeholder}
                    value={newFirstName}
                    onChange={(e) => setNewFirstName(e.target.value)}
                  />
                </div>
                <div className="input-group" style={{ flex: 1 }}>
                  <label>{t.last_name}</label>
                  <input
                    type="text"
                    placeholder={t.last_name_placeholder}
                    value={newLastName}
                    onChange={(e) => setNewLastName(e.target.value)}
                  />
                </div>
              </div>

              <div className="input-group">
                <label>{t.email}</label>
                <input
                  type="email"
                  placeholder={t.email_placeholder}
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                />
              </div>

              <div className="input-group">
                <label>{t.password}</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              {newPassword && (
                <div style={{ marginBottom: '20px', marginTop: '-15px' }}>
                  <div className="strength-bar-container">
                    <div
                      className="strength-bar"
                      style={{
                        width: getPasswordStrength(newPassword).width,
                        backgroundColor: getPasswordStrength(newPassword).color
                      }}
                    />
                  </div>
                  <div className="strength-text" style={{ color: getPasswordStrength(newPassword).color }}>
                    {getPasswordStrength(newPassword).label}
                  </div>
                </div>
              )}

              <div className="input-group">
                <label>{t.confirm_password}</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={newConfirmPassword}
                  onChange={(e) => setNewConfirmPassword(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '15px', marginTop: '30px' }}>
                <button type="submit" className="primary-btn" style={{ flex: 1 }}>{t.signup}</button>
                <button 
                  type="button" 
                  className="primary-btn" 
                  style={{ flex: 1, background: '#374151' }}
                  onClick={() => setShowCreateUserModal(false)}
                >
                  {t.cancel}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* YETKİ ONAY MODAL (ÖZEL TASARIM) */}
      {showAdminModal && selectedUser && (
        <div className="modal-overlay">
          <div className="modal-content glass-modal">
            <div style={{ fontSize: '3rem', marginBottom: '15px' }}>🔑</div>
            <h3 style={{ color: '#f87171' }}>{t.auth_change}</h3>
            <p style={{ marginTop: '15px', color: 'var(--text-muted)' }}>
              <strong>{selectedUser.first_name} {selectedUser.last_name}</strong> {t.make_admin_confirm}
            </p>

            <div style={{ display: 'flex', gap: '15px', marginTop: '30px' }}>
              <button
                className="primary-btn"
                style={{ background: '#f87171', border: 'none' }}
                onClick={confirmMakeAdmin}
              >
                {t.yes_confirm}
              </button>
              <button
                className="primary-btn"
                style={{ background: '#374151', border: 'none' }}
                onClick={() => setShowAdminModal(false)}
              >
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* YETKİ KALDIRMA ONAY MODAL */}
      {showDemoteModal && selectedUser && (
        <div className="modal-overlay">
          <div className="modal-content glass-modal">
            <div style={{ fontSize: '3rem', marginBottom: '15px' }}>📉</div>
            <h3 style={{ color: '#f59e0b' }}>{t.auth_change}</h3>
            <p style={{ marginTop: '15px', color: 'var(--text-muted)' }}>
              <strong>{selectedUser.first_name} {selectedUser.last_name}</strong> {t.demote_confirm}
            </p>

            <div style={{ display: 'flex', gap: '15px', marginTop: '30px' }}>
              <button
                className="primary-btn"
                style={{ background: '#f59e0b', border: 'none' }}
                onClick={confirmDemoteAdmin}
              >
                {t.yes_confirm}
              </button>
              <button
                className="primary-btn"
                style={{ background: '#374151', border: 'none' }}
                onClick={() => setShowDemoteModal(false)}
              >
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      )}
      {showDeleteModal && selectedUser && (
        <div className="modal-overlay">
          <div className="modal-content glass-modal">
            <div style={{ fontSize: '3rem', marginBottom: '15px' }}>⚠️</div>
            <h3 style={{ color: '#ef4444' }}>{t.delete}</h3>
            <p style={{ marginTop: '15px', color: 'var(--text-muted)' }}>
              <strong>{selectedUser.first_name} {selectedUser.last_name}</strong> {t.delete_user_confirm}
            </p>

            <div style={{ display: 'flex', gap: '15px', marginTop: '30px' }}>
              <button
                className="primary-btn"
                style={{ background: '#ef4444', border: 'none' }}
                onClick={confirmDeleteUser}
              >
                {t.perm_delete_user}
              </button>
              <button
                className="primary-btn"
                style={{ background: '#374151', border: 'none' }}
                onClick={() => setShowDeleteModal(false)}
              >
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MESSAGE DETAIL MODAL (ADMIN) */}
      {showMessageDetail && selectedMessage && (
        <div className="modal-overlay" style={{ zIndex: 65000, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(15px)' }} onClick={() => setShowMessageDetail(false)}>
          <div style={{
            maxWidth: '700px',
            width: '90%',
            background: 'rgba(21, 21, 33, 0.95)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '28px',
            padding: '40px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
            animation: 'modalFadeIn 0.3s ease'
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '30px' }}>
              <div style={{ flex: 1 }}>
                <h3 style={{ margin: 0, fontSize: '1.8rem', fontWeight: '800', color: '#fff', letterSpacing: '-0.5px' }}>{selectedMessage.subject}</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '10px' }}>
                  <div style={{ 
                    background: 'linear-gradient(135deg, #f87171, #ef4444)', 
                    width: '35px', 
                    height: '35px', 
                    borderRadius: '10px', 
                    display: 'flex', 
                    alignItems: 'center', 
                    justifyContent: 'center', 
                    fontWeight: 'bold',
                    color: 'white'
                  }}>
                    {selectedMessage.sender_name ? selectedMessage.sender_name[0] : 'S'}
                  </div>
                  <div>
                    <p style={{ margin: 0, fontSize: '1rem', fontWeight: '600', color: '#e2e8f0' }}>{selectedMessage.sender_name}</p>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(selectedMessage.created_at).toLocaleString('tr-TR')}</p>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setShowMessageDetail(false)} 
                style={{ 
                  background: 'rgba(255,255,255,0.05)', 
                  border: '1px solid rgba(255,255,255,0.1)', 
                  color: 'white', 
                  width: '35px', 
                  height: '35px', 
                  borderRadius: '10px', 
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: '0.2s',
                  fontSize: '1.2rem'
                }}
                onMouseOver={(e) => e.target.style.background = 'rgba(255,255,255,0.1)'}
                onMouseOut={(e) => e.target.style.background = 'rgba(255,255,255,0.05)'}
              >✕</button>
            </div>
            
            <div style={{ 
              background: 'rgba(255,255,255,0.02)', 
              padding: '30px', 
              borderRadius: '20px', 
              border: '1px solid rgba(255,255,255,0.05)',
              minHeight: '200px',
              maxHeight: '400px',
              overflowY: 'auto',
              lineHeight: '1.8',
              color: '#cbd5e1',
              fontSize: '1.05rem',
              whiteSpace: 'pre-wrap'
            }}>
              {selectedMessage.body}
            </div>

            <div style={{ marginTop: '30px', display: 'flex', justifyContent: 'flex-end' }}>
              <button 
                className="primary-btn" 
                style={{ 
                  width: 'auto', 
                  padding: '12px 30px', 
                  background: 'rgba(255,255,255,0.05)', 
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px',
                  color: 'white',
                  cursor: 'pointer'
                }} 
                onClick={() => setShowMessageDetail(false)}
              >
                {lang === 'tr' ? 'Listeye Dön' : 'Back to List'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BAŞARI BİLGİ MODAL */}
      {showSuccessModal && (
        <div className="modal-overlay">
          <div className="modal-content glass-modal">
            <div style={{ fontSize: '3.5rem', marginBottom: '15px' }}>✅</div>
            <h3 style={{ color: '#4ade80' }}>{t.success}</h3>
            <p style={{ marginTop: '15px', color: 'var(--text-muted)', fontSize: '1.1rem' }}>
              {successMessage}
            </p>

            <div style={{ marginTop: '30px' }}>
              <button
                className="primary-btn"
                style={{ background: '#4ade80', border: 'none', width: '150px' }}
                onClick={() => setShowSuccessModal(false)}
              >
                {t.ok}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COMPOSE MESSAGE MODAL (ADMIN) */}
      {showComposeModal && (
        <div className="modal-overlay" style={{ zIndex: 60000, background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(10px)' }}>
          <div style={{
            maxWidth: '550px',
            width: '90%',
            background: 'rgba(21, 21, 33, 0.98)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '24px',
            padding: '30px',
            animation: 'modalFadeIn 0.3s ease'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '25px' }}>
              <h3 style={{ margin: 0, fontSize: '1.5rem', color: '#f87171' }}>{lang === 'tr' ? 'Yeni Mesaj' : 'New Message'}</h3>
              <button onClick={() => setShowComposeModal(false)} style={{ background: 'transparent', border: 'none', color: 'white', fontSize: '1.5rem', cursor: 'pointer' }}>✕</button>
            </div>
            <form onSubmit={handleSendMessage}>
              <div className="input-group">
                <label>{lang === 'tr' ? 'Alıcı' : 'Recipient'}</label>
                <select 
                  value={composeData.receiver_email} 
                  onChange={(e) => setComposeData({...composeData, receiver_email: e.target.value})}
                  required
                  style={{ width: '100%', boxSizing: 'border-box', background: '#0f172a', border: '1px solid var(--border-color)', color: 'white', marginTop: '8px', padding: '12px', borderRadius: '12px' }}
                >
                  <option value="">{lang === 'tr' ? 'Bir kullanıcı seçin...' : 'Select a user...'}</option>
                  {usersList.map(u => (
                    <option key={u.email} value={u.email}>{u.full_name} ({u.email})</option>
                  ))}
                </select>
              </div>
              <div className="input-group">
                <label>{lang === 'tr' ? 'Konu' : 'Subject'}</label>
                <input 
                  type="text" 
                  value={composeData.subject} 
                  onChange={(e) => setComposeData({...composeData, subject: e.target.value})}
                  placeholder={lang === 'tr' ? 'Mesaj konusu' : 'Message subject'}
                  required 
                  style={{ width: '100%', boxSizing: 'border-box', background: '#0f172a', border: '1px solid var(--border-color)', color: 'white', marginTop: '8px', padding: '12px', borderRadius: '12px' }}
                />
              </div>
              <div className="input-group">
                <label>{lang === 'tr' ? 'Mesaj' : 'Message'}</label>
                <textarea 
                  value={composeData.body} 
                  onChange={(e) => setComposeData({...composeData, body: e.target.value})}
                  placeholder={lang === 'tr' ? 'Mesajınızı buraya yazın...' : 'Write your message here...'}
                  rows="5"
                  required
                  style={{ width: '100%', boxSizing: 'border-box', background: '#0f172a', border: '1px solid var(--border-color)', color: 'white', marginTop: '8px', padding: '12px', resize: 'none', borderRadius: '12px' }}
                ></textarea>
              </div>
              <div style={{ display: 'flex', gap: '15px', marginTop: '30px' }}>
                <button type="submit" className="primary-btn" style={{ flex: 1, background: '#f87171' }}>{lang === 'tr' ? 'Gönder' : 'Send'}</button>
                <button type="button" className="primary-btn" style={{ flex: 1, background: 'rgba(255,255,255,0.05)' }} onClick={() => setShowComposeModal(false)}>{t.cancel}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminPanel;
