import Sidebar from "./Sidebar";
import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import {
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import { translations } from "../translations";
import "../App.css";

function AdminPanel() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [activeAdminTab, setActiveAdminTab] = useState("users");
  const [stats, setStats] = useState({ total_analyses: 0, top_user: "...", total_users: 0, chart_data: [] });
  const [loading, setLoading] = useState(true);

  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [selectedUser, setSelectedUser] = useState(null);

  const lang = localStorage.getItem("lang") || "tr";
  const t = translations[lang];

  const userRole = localStorage.getItem("userRole");
  const userName = localStorage.getItem("userName") || "Admin";

  const openAdminModal = (user) => {
    setSelectedUser(user);
    setShowAdminModal(true);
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
      {/* SIDEBAR */}
      <Sidebar 
        activeTab={activeAdminTab} 
        setActiveTab={setActiveAdminTab} 
        userRole={userRole} 
        t={t} 
      />

      <div className="main-content">
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '2.2rem' }}>{t.admin_title.split(' ')[0]} <span style={{ color: '#f87171' }}>{t.admin_title.split(' ')[1]}</span></h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '5px' }}>{t.welcome}, {userName} 🛡️</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <span style={{ color: '#f87171', fontSize: '0.8rem' }}>● {t.admin_active}</span>
            <button className="auth-tab" style={{ padding: '5px 15px', border: '1px solid #f87171', color: '#f87171' }} onClick={() => { localStorage.clear(); navigate("/") }}>{t.logout}</button>
          </div>
        </header>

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

        {/* GRAFİK BÖLÜMÜ */}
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

        <div className="history-container" style={{ marginTop: '30px' }}>
          <h3 style={{ marginBottom: '20px', color: '#f87171' }}>
            {activeAdminTab === 'users' ? t.user_list : t.all_analyses}
          </h3>
          {loading ? (
            <div className="stat-card" style={{ textAlign: 'center', padding: '40px' }}>{t.loading}</div>
          ) : activeAdminTab === 'users' ? (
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
                        {u.role !== 'admin' && (
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              className="primary-btn"
                              style={{ width: 'auto', padding: '5px 15px', fontSize: '0.7rem' }}
                              onClick={() => openAdminModal(u)}
                            >
                              {t.make_admin}
                            </button>
                            <button
                              className="primary-btn"
                              style={{ width: 'auto', padding: '5px 15px', fontSize: '0.7rem', background: '#b91c1c' }}
                              onClick={() => openDeleteModal(u)}
                            >
                              {t.delete}
                            </button>
                          </div>
                        )}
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
      </div>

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

      {/* SİLME ONAY MODAL */}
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
    </div>
  );
}

export default AdminPanel;
