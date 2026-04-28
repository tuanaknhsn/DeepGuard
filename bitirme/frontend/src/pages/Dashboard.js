import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
<<<<<<< HEAD
import { translations } from "../translations";
=======
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a
import "../App.css";

function Dashboard() {
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("analiz");
  const [analysisResult, setAnalysisResult] = useState(null);
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [reportData, setReportData] = useState(null);
<<<<<<< HEAD
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "dark");

  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: ""
  });

  const [deletedHistory, setDeletedHistory] = useState([]);
  const [isTimingOut, setIsTimingOut] = useState(false);
  const [notification, setNotification] = useState({ message: "", type: "", visible: false });
  const [confirmModal, setConfirmModal] = useState({ visible: false, message: "", onConfirm: null });
  const [lang, setLang] = useState(localStorage.getItem("lang") || "tr");
  const t = translations[lang];

  const changeLanguage = (newLang) => {
    setLang(newLang);
    localStorage.setItem("lang", newLang);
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

  // --- BİLDİRİM FONKSİYONU ---
  const showNotification = (message, type = "info") => {
    setNotification({ message, type, visible: true });
    setTimeout(() => {
      setNotification(prev => ({ ...prev, visible: false }));
    }, 3000);
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    if (passwords.new !== passwords.confirm) {
      showNotification(t.pass_mismatch, "error");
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
=======
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a

  const userName = localStorage.getItem("userName") || "Kullanıcı";
  const userRole = localStorage.getItem("userRole"); // <-- BU SATIRI EKLE

  const fetchHistory = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) { navigate("/"); return; }

    try {
      const res = await axios.get("http://localhost:8000/analysis/history", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setHistory(res.data);
    } catch (err) {
      if (err.response && err.response.status === 401) {
        localStorage.clear();
        navigate("/");
      }
    }
  }, [navigate]);

  const fetchDeletedHistory = useCallback(async () => {
    const token = localStorage.getItem("token");
    try {
      const res = await axios.get("http://localhost:8000/analysis/recently-deleted", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDeletedHistory(res.data);
    } catch (err) { console.error(err); }
  }, []);

  const calculateRemainingDays = (deletedAt) => {
    const delDate = new Date(deletedAt);
    const today = new Date();
    const diffTime = today - delDate;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const remaining = 30 - diffDays;
    return remaining > 0 ? remaining : 0;
  };

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleAutoLogout = useCallback(() => {
    setIsTimingOut(true);
    setTimeout(() => {
      localStorage.clear();
      navigate("/");
      window.location.reload();
    }, 3000);
  }, [navigate]);

  useEffect(() => {
    const INACTIVITY_LIMIT = 5 * 60 * 1000;
    let timeoutId;

    const resetTimer = () => {
      if (isTimingOut) return;
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        handleAutoLogout();
      }, INACTIVITY_LIMIT);
    };

    window.addEventListener("mousemove", resetTimer);
    window.addEventListener("keypress", resetTimer);
    window.addEventListener("scroll", resetTimer);
    window.addEventListener("click", resetTimer);

    resetTimer();

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      window.removeEventListener("mousemove", resetTimer);
      window.removeEventListener("keypress", resetTimer);
      window.removeEventListener("scroll", resetTimer);
      window.removeEventListener("click", resetTimer);
    };
  }, [handleAutoLogout, isTimingOut]);

  const handleDelete = async (id, isCurrentResult = false) => {
    if (!id) {
      if (isCurrentResult) setAnalysisResult(null);
      return;
    }

<<<<<<< HEAD
    setConfirmModal({
      visible: true,
      message: t.confirm_delete,
      onConfirm: async () => {
        const token = localStorage.getItem("token");
        try {
          await axios.delete(`http://localhost:8000/analysis/${id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (isCurrentResult) setAnalysisResult(null);
          showNotification(t.brand + " - " + (lang === 'tr' ? "Analiz çöp kutusuna taşındı." : "Analysis moved to trash."), "success");
          fetchHistory();
        } catch (err) {
          showNotification(t.server_error, "error");
        }
      }
    });
  };

  const handlePermanentDelete = async (id) => {
    setConfirmModal({
      visible: true,
      message: t.confirm_perm_delete,
      onConfirm: async () => {
        const token = localStorage.getItem("token");
        try {
          await axios.delete(`http://localhost:8000/analysis/permanent/${id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          showNotification(t.brand + " - " + (lang === 'tr' ? "Analiz kalıcı olarak silindi." : "Analysis permanently deleted."), "success");
          fetchDeletedHistory();
        } catch (err) {
          showNotification(t.server_error, "error");
        }
      }
    });
  };

  const handleRestore = async (id) => {
    setConfirmModal({
      visible: true,
      message: t.confirm_restore,
      onConfirm: async () => {
        const token = localStorage.getItem("token");
        try {
          await axios.post(`http://localhost:8000/analysis/restore/${id}`, {}, {
            headers: { Authorization: `Bearer ${token}` }
          });
          fetchDeletedHistory();
          fetchHistory();
          showNotification("Analiz başarıyla geri yüklendi.", "success");
        } catch (err) {
          showNotification("Geri yükleme sırasında bir hata oluştu.", "error");
        }
      }
    });
=======
    const token = localStorage.getItem("token");
    if (!window.confirm("Bu analizi kalıcı olarak silmek istediğinize emin misiniz?")) return;

    try {
      await axios.delete(`http://localhost:8000/analysis/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (isCurrentResult) {
        setAnalysisResult(null);
      }

      fetchHistory();
    } catch (err) {
      console.error("Silme hatası:", err);
      alert("Bu kayıt veritabanında bulunamadığı için silinemedi.");
      if (isCurrentResult) setAnalysisResult(null);
      fetchHistory();
    }
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a
  };

  const handleReportPreview = (data) => {
    if (!data) return;
    const doc = new jsPDF();
    const date = data.created_at ? new Date(data.created_at).toLocaleString('tr-TR') : new Date().toLocaleString('tr-TR');
    const prediction = data.result || data.prediction;
<<<<<<< HEAD
    const rawScore = data.confidence_score !== undefined ? data.confidence_score : data.average_score;
    const scoreText = isNaN(rawScore) ? "0.00" : (rawScore * 100).toFixed(2);
=======

    const rawScore = data.confidence_score !== undefined ? data.confidence_score : data.average_score;
    const scoreText = isNaN(rawScore) ? "0.00" : (rawScore * 100).toFixed(2);

>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a
    const rawPath = data.file_path || "";
    const fileName = rawPath.split(/[\\/]/).pop() || "Analiz_Edilen_Dosya";

    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(99, 102, 241);
<<<<<<< HEAD
    doc.text(`${t.brand} ${lang === 'tr' ? 'Analiz Raporu' : 'Analysis Report'}`, 105, 20, { align: "center" });
=======
    doc.text("DeepGuard Analiz Raporu", 105, 20, { align: "center" });
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`${lang === 'tr' ? 'Analiz Tarihi' : 'Analysis Date'}: ${date}`, 105, 28, { align: "center" });

    autoTable(doc, {
      startY: 35,
      head: [[lang === 'tr' ? 'Kategori' : 'Category', lang === 'tr' ? 'Analiz Detaylari' : 'Analysis Details']],
      body: [
        [lang === 'tr' ? 'Analizi Yapan' : 'Analyzed By', userName],
        [lang === 'tr' ? 'Dosya Adi' : 'File Name', fileName],
        [lang === 'tr' ? 'Model Versiyonu' : 'Model Version', data.model_version || 'DeepGuard AI v1.0.0'],
        [lang === 'tr' ? 'Tespit Edilen Yuz Sayisi' : 'Detected Faces', data.faces_detected || '1'],
        [lang === 'tr' ? 'Islem Suresi' : 'Processing Time', data.processing_time ? `${data.processing_time} sn` : '0.85 sn'],
        [lang === 'tr' ? 'Sonuc Karari' : 'Result Decision', prediction],
        [t.confidence, `%${scoreText}`],
      ],
      theme: 'grid',
      headStyles: { fillColor: [99, 102, 241] },
      styles: { font: "helvetica", fontSize: 10 }
    });

    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(lang === 'tr' ? "Bu rapor DeepGuard Yapay Zeka Tespit Sistemi tarafindan otomatik olarak olusturulmustur." : "This report was automatically generated by DeepGuard AI Detection System.", 105, 285, { align: "center" });

    const blobUrl = doc.output("bloburl");
    setReportData({ url: blobUrl, doc: doc, filename: `DeepGuard_Rapor_${fileName.split('.')[0]}.pdf` });
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const startTime = performance.now();
    setLoading(true);
    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("file", file);

    const endpoint = file.type.includes("video") ? "video" : "image";
    try {
      const res = await axios.post(`http://localhost:8000/analyze/${endpoint}`, formData, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "multipart/form-data" }
      });
      const durationSeconds = ((performance.now() - startTime) / 1000).toFixed(2);
      setAnalysisResult({ ...res.data, processing_time: durationSeconds });
      showNotification(lang === 'tr' ? "Analiz başarıyla tamamlandı." : "Analysis completed successfully.", "success");
      fetchHistory();
    } catch (err) {
      showNotification(t.server_error, "error");
    } finally { setLoading(false); }
  };

  const openMedia = (item) => {
    const baseUrl = "http://localhost:8000/";
    const normalizedPath = item.file_path.replace(/\\/g, '/');
    const fullUrl = baseUrl + normalizedPath;
    const isVideo = normalizedPath.toLowerCase().match(/\.(mp4|mov|avi|mkv|webm)$/);
    setSelectedMedia({ url: fullUrl, type: isVideo ? 'video' : 'image', title: normalizedPath.split('/').pop() });
  };

  const stats = {
    total: history.length,
    real: history.filter(h => h.result === "REAL").length,
    fake: history.filter(h => h.result === "FAKE").length
  };

  return (
    <div className="dashboard-layout">
<<<<<<< HEAD
      {/* MODERN BİLDİRİM PANELİ (Daha küçük ve enine) */}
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
          borderRadius: '100px', // Tam yuvarlak kenarlar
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
            <div style={{
              color: '#f1f5f9',
              fontSize: '0.85rem',
              fontWeight: '500'
            }}>
              {notification.message}
            </div>
          </div>
        </div>
      )}

      {/* ÖZEL ONAY MODALI (Görseldeki tam boyut ve stil) */}
      {confirmModal.visible && (
        <div className="modal-overlay" style={{ zIndex: 40000, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(10px)' }}>
          <div className="modal-content" style={{
            maxWidth: '420px',
            width: '90%',
            padding: '45px 35px',
            textAlign: 'center',
            background: '#232333', // Görseldeki koyu arka plan tonu
            border: '1px solid rgba(255,255,255,0.05)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
            borderRadius: '24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center'
          }}>
            <h3 style={{
              color: '#ff6b6b', // Görseldeki somon/kırmızı tonu
              margin: '0 0 15px 0',
              fontSize: '1.4rem',
              fontWeight: '700'
            }}>
              İşlem Onayı
            </h3>

            <p style={{
              color: '#cbd5e1',
              fontSize: '0.95rem',
              lineHeight: '1.6',
              margin: '0 0 30px 0',
              fontWeight: '400'
            }}>
              {confirmModal.message}
            </p>

            <div style={{
              display: 'flex',
              gap: '15px',
              justifyContent: 'center',
              width: '100%'
            }}>
              <button
                className="primary-btn"
                style={{
                  background: '#ff6b6b',
                  color: 'white',
                  border: 'none',
                  flex: 1,
                  padding: '14px 0',
                  borderRadius: '15px', // Görseldeki gibi daha yuvarlak
                  fontSize: '1rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  transition: 'transform 0.2s'
                }}
                onClick={() => { confirmModal.onConfirm(); setConfirmModal({ ...confirmModal, visible: false }); }}
                onMouseOver={(e) => e.target.style.transform = 'scale(1.02)'}
                onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
              >
                Evet, Onayla
              </button>
              <button
                className="primary-btn"
                style={{
                  background: '#374151',
                  color: 'white',
                  border: 'none',
                  flex: 1,
                  padding: '14px 0',
                  borderRadius: '15px',
                  fontSize: '1rem',
                  fontWeight: '700',
                  cursor: 'pointer',
                  transition: 'transform 0.2s'
                }}
                onClick={() => setConfirmModal({ ...confirmModal, visible: false })}
                onMouseOver={(e) => e.target.style.transform = 'scale(1.02)'}
                onMouseOut={(e) => e.target.style.transform = 'scale(1)'}
              >
                İptal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OTURUM SONLANIYOR MESAJI */}
      {isTimingOut && (
        <div className="timeout-overlay">
          <div className="timeout-content">
            <div style={{ fontSize: '3rem', marginBottom: '20px' }}>⚠️</div>
            <h2 style={{ color: '#ef4444', marginBottom: '10px' }}>{lang === 'tr' ? 'Oturumunuz Sonlanıyor' : 'Session Expiring'}</h2>
            <p style={{ color: 'var(--text-muted)' }}>
              {lang === 'tr'
                ? <>Uzun süredir işlem yapmadığınız için güvenliğiniz amacıyla <br /> oturumunuz kapatılıyor ve giriş sayfasına yönlendiriliyorsunuz.</>
                : <>Due to long inactivity, for your security <br /> your session is being closed and you are being redirected to the login page.</>
              }
            </p>
            <div className="loader" style={{ margin: '20px auto 0' }}></div>
=======
      {/* SIDEBAR */}
      <div className="sidebar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '40px' }}>
          <div className="logo-icon" style={{ width: '25px', height: '25px', fontSize: '0.8rem' }}>🛡️</div>
          <span style={{ fontWeight: 'bold', letterSpacing: '1px' }}>DeepGuard</span>
        </div>
        <div className="sidebar-menu">
          <p className="sidebar-label">ANA MENÜ</p>
          <div className={`menu-item ${activeTab === 'analiz' ? 'active' : ''}`} onClick={() => { setActiveTab('analiz'); setAnalysisResult(null); }}>🔍 Analiz</div>
          <div className={`menu-item ${activeTab === 'gecmis' ? 'active' : ''}`} onClick={() => setActiveTab('gecmis')}>📊 Geçmiş</div>
          <p className="sidebar-label" style={{ marginTop: '30px' }}>SİSTEM</p>

          {/* SADECE ADMİNİN GÖRECEĞİ BUTON */}
          {userRole === 'admin' && (
            <div
              className="menu-item"
              style={{ color: '#f87171', fontWeight: 'bold', border: '1px solid #f87171', borderRadius: '8px', padding: '10px' }}
              onClick={() => navigate("/admin-panel")}
            >
              🛡️ Yönetim Paneli
            </div>
          )}

          <div className="menu-item">⚙️ Ayarlar</div>
          <div className="menu-item" onClick={() => navigate("/about")}>ℹ️ Hakkında</div>
        </div>
      </div>

      <div className="main-content">
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '2.2rem' }}>{activeTab === 'analiz' ? <>Medya <span style={{ color: '#22d3ee' }}>Analizi</span></> : "Analiz Geçmişi"}</h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '5px' }}>Hoş geldin, {userName} 👋</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <span style={{ color: '#4ade80', fontSize: '0.8rem' }}>● API çevrimiçi</span>
            <button className="auth-tab" style={{ padding: '5px 15px', border: '1px solid #2d3748' }} onClick={() => { localStorage.clear(); navigate("/") }}>Çıkış Yap</button>
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a
          </div>
        </div>
      )}

      {/* SIDEBAR */}
      <div className="sidebar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '40px' }}>
          <div className="logo-icon" style={{ width: '25px', height: '25px', fontSize: '0.8rem' }}>🛡️</div>
          <span style={{ fontWeight: 'bold', letterSpacing: '1px', color: 'var(--text-main)' }}>DeepGuard</span>
        </div>
        <div className="sidebar-menu">
          <div className="sidebar-label">{t.main_menu}</div>
          <div className={`menu-item ${activeTab === 'analiz' ? 'active' : ''}`} onClick={() => { setActiveTab('analiz'); setAnalysisResult(null); }}>🔍 {t.analysis}</div>
          <div className={`menu-item ${activeTab === 'gecmis' ? 'active' : ''}`} onClick={() => setActiveTab('gecmis')}>📊 {t.history}</div>
          <div className={`menu-item ${activeTab === 'cop' ? 'active' : ''}`}
            onClick={() => { setActiveTab('cop'); fetchDeletedHistory(); }}>
            🗑️ {t.trash}
          </div>

          <div className="sidebar-label" style={{ marginTop: '30px' }}>{t.system}</div>
          <div className={`menu-item ${activeTab === 'ayarlar' ? 'active' : ''}`} onClick={() => setActiveTab('ayarlar')}>⚙️ {t.settings}</div>
          <div className="menu-item">ℹ️ {t.about}</div>
        </div>
      </div>

      <div className="main-content">
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '2.2rem', color: 'var(--text-main)' }}>
              {activeTab === 'analiz' ? <>{lang === 'tr' ? 'Medya' : 'Media'} <span style={{ color: '#22d3ee' }}>{lang === 'tr' ? 'Analizi' : 'Analysis'}</span></> : activeTab === 'gecmis' ? t.history : t.sys_settings}
            </h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '5px' }}>{lang === 'tr' ? 'Hoş geldin' : 'Welcome'}, {userName} 👋</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <span style={{ color: '#4ade80', fontSize: '0.8rem' }}>● API {lang === 'tr' ? 'çevrimiçi' : 'online'}</span>
            <button className="auth-tab" style={{ padding: '5px 15px', border: '1px solid #2d3748' }} onClick={() => { localStorage.clear(); navigate("/") }}>{t.logout}</button>
          </div>
        </header>

        {/* --- AYARLAR PANELİ --- */}
        {activeTab === 'ayarlar' ? (
          <div className="history-container" style={{ animation: 'fadeIn 0.4s ease' }}>
            <div style={{ maxWidth: '1000px', margin: '0', textAlign: 'left' }}>
              <h2 style={{ marginBottom: '30px', fontSize: '1.8rem', fontWeight: '700', color: 'var(--text-main)' }}>
                {t.sys_settings}
              </h2>
              <div className="stat-card" style={{ padding: '35px', marginBottom: '30px', borderLeft: '4px solid var(--primary-purple)' }}>
                <div style={{ display: 'flex', alignItems: 'start', gap: '20px', marginBottom: '30px' }}>
                  <div style={{ background: 'var(--primary-purple)', padding: '12px', borderRadius: '12px', fontSize: '1.5rem' }}>👤</div>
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

              {/* Dil Ayarları */}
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
                    <button onClick={() => changeLanguage('tr')} style={{ padding: '10px 25px', border: 'none', borderRadius: '10px', cursor: 'pointer', background: lang === 'tr' ? 'var(--primary-purple)' : 'transparent', color: lang === 'tr' ? 'white' : 'var(--text-muted)', fontWeight: '600' }}>Türkçe</button>
                    <button onClick={() => changeLanguage('en')} style={{ padding: '10px 25px', border: 'none', borderRadius: '10px', cursor: 'pointer', background: lang === 'en' ? 'var(--primary-purple)' : 'transparent', color: lang === 'en' ? 'white' : 'var(--text-muted)', fontWeight: '600' }}>English</button>
                  </div>
                </div>
              </div>

              <div className="stat-card" style={{ padding: '35px', borderLeft: '4px solid #8b5cf6' }}>
                <div style={{ display: 'flex', alignItems: 'start', gap: '20px', marginBottom: '30px' }}>
                  <div style={{ background: '#8b5cf6', padding: '12px', borderRadius: '12px', fontSize: '1.5rem' }}>🎨</div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: '700' }}>{t.ui_appearance}</h3>
                    <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                      {t.ui_desc}
                    </p>
                  </div>
                </div>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  background: 'var(--bg-dark)',
                  padding: '25px',
                  borderRadius: '15px',
                  border: '1px solid var(--border-color)',
                  maxWidth: '800px'
                }}>
                  <div>
                    <p style={{ margin: 0, fontWeight: '600', fontSize: '1rem' }}>{t.theme}</p>
                    <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>{lang === 'tr' ? 'Koyu ve aydınlık mod arasında seçim yapın.' : 'Switch between light and dark mode.'}</p>
                  </div>
                  <div style={{ display: 'flex', background: 'var(--card-bg)', padding: '5px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    <button
                      onClick={() => toggleTheme('light')}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 25px', border: 'none', borderRadius: '10px', cursor: 'pointer',
                        background: theme === 'light' ? 'var(--primary-purple)' : 'transparent',
                        color: theme === 'light' ? 'white' : 'var(--text-muted)',
                        fontWeight: '600', transition: '0.3s'
                      }}
                    >
                      ☀️ {t.light}
                    </button>
                    <button
                      onClick={() => toggleTheme('dark')}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 25px', border: 'none', borderRadius: '10px', cursor: 'pointer',
                        background: theme === 'dark' ? 'var(--primary-purple)' : 'transparent',
                        color: theme === 'dark' ? 'white' : 'var(--text-muted)',
                        fontWeight: '600', transition: '0.3s'
                      }}
                    >
                      🌙 {t.dark}
                    </button>
                  </div>
                </div>
              </div>

              <div className="stat-card" style={{ padding: '35px', marginTop: '30px', borderLeft: '4px solid #f59e0b' }}>
                <div style={{ display: 'flex', alignItems: 'start', gap: '20px', marginBottom: '30px' }}>
                  <div style={{ background: '#f59e0b', padding: '12px', borderRadius: '12px', fontSize: '1.5rem' }}>🔐</div>
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: '700' }}>{t.security_settings}</h3>
                    <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                      {t.security_desc}
                    </p>
                  </div>
                </div>
                <form onSubmit={handlePasswordUpdate} style={{ maxWidth: '800px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '20px' }}>
                    <div className="input-group" style={{ margin: 0 }}>
                      <label style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>{t.current_pass}</label>
                      <input
                        type="password"
                        value={passwords.current}
                        onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                        placeholder="••••••••"
                        required
                        style={{ background: 'var(--bg-dark)', border: '1px solid var(--border-color)', marginTop: '8px' }}
                      />
                    </div>
                    <div className="input-group" style={{ margin: 0 }}>
                      <label style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>{t.new_pass}</label>
                      <input
                        type="password"
                        value={passwords.new}
                        onChange={(e) => setPasswords({ ...passwords, new: e.target.value })}
                        placeholder="••••••••"
                        required
                        style={{ background: 'var(--bg-dark)', border: '1px solid var(--border-color)', marginTop: '8px' }}
                      />
                    </div>
                    <div className="input-group" style={{ margin: 0 }}>
                      <label style={{ fontSize: '0.7rem', letterSpacing: '1px' }}>{t.confirm_password}</label>
                      <input
                        type="password"
                        value={passwords.confirm}
                        onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                        placeholder="••••••••"
                        required
                        style={{ background: 'var(--bg-dark)', border: '1px solid var(--border-color)', marginTop: '8px' }}
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="primary-btn"
                    style={{ width: 'auto', marginTop: '25px', padding: '12px 30px', fontSize: '0.9rem', background: '#f59e0b' }}
                  >
                    {t.update_pass}
                  </button>
                </form>
              </div>
            </div>
          </div>
        ) : activeTab === 'cop' ? (
          <div className="history-container">
            <h2 style={{ color: 'var(--text-main)', marginBottom: '20px' }}>{t.trash}</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '30px', fontSize: '0.9rem' }}>
              {lang === 'tr' ? 'Buradaki öğeler 30 gün sonra sistemden kalıcı olarak silinecektir.' : 'Items here will be permanently deleted from the system after 30 days.'}
            </p>
            {deletedHistory.length === 0 ? (
              <div className="stat-card" style={{ textAlign: 'center', padding: '40px' }}>
                <p style={{ color: 'var(--text-muted)' }}>{t.trash_empty}</p>
              </div>
            ) : (
              deletedHistory.map((item) => {
                const remaining = calculateRemainingDays(item.deleted_at);
                return (
                  <div key={item.id} className="stat-card" style={{ marginBottom: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: '4px solid #ef4444' }}>
                    <div>
                      <h4 style={{ margin: 0 }}>🎬 {item.file_path.split(/[\\/]/).pop()}</h4>
                      <p style={{ margin: '5px 0 0 0', fontSize: '0.8rem', color: '#ef4444', fontWeight: 'bold' }}>
                        ⏳ {remaining} {lang === 'tr' ? 'gün sonra silinecek' : 'days until deletion'}
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button className="primary-btn" style={{ width: 'auto', padding: '8px 15px', background: '#4f46e5' }} onClick={() => openMedia(item)}>{lang === 'tr' ? 'İncele' : 'Review'}</button>
                      <button className="primary-btn" style={{ width: 'auto', padding: '8px 15px', background: '#374151' }} onClick={() => handleRestore(item.id)}>{lang === 'tr' ? 'Geri Yükle' : 'Restore'}</button>
                      <button className="primary-btn" style={{ width: 'auto', padding: '8px 15px', background: '#b91c1c' }}
                        onClick={() => handlePermanentDelete(item.id)}>{lang === 'tr' ? 'Kalıcı Sil' : 'Permanent Delete'}</button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : activeTab === 'analiz' ? (
          <>
            {!analysisResult && (
              <div className="stats-grid">
<<<<<<< HEAD
                <div className="stat-card"><h2 className="stat-value">{stats.total}</h2><p className="stat-label">{t.total_analysis}</p></div>
                <div className="stat-card"><h2 className="stat-value" style={{ color: '#4ade80' }}>{stats.real}</h2><p className="stat-label">{t.real}</p></div>
                <div className="stat-card"><h2 className="stat-value" style={{ color: '#f87171' }}>{stats.fake}</h2><p className="stat-label">{t.fake}</p></div>
=======
                <div className="stat-card"><p className="stat-label">TOPLAM ANALİZ</p><h2 className="stat-value">{stats.total}</h2></div>
                <div className="stat-card"><p className="stat-label">GERÇEK</p><h2 className="stat-value" style={{ color: '#4ade80' }}>{stats.real}</h2></div>
                <div className="stat-card"><p className="stat-label">DEEPFAKE</p><h2 className="stat-value" style={{ color: '#f87171' }}>{stats.fake}</h2></div>
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a
              </div>
            )}
            <div className="history-container">
              {loading ? (
                <div className="stat-card" style={{ textAlign: 'center', padding: '100px' }}>
                  <div className="loader" style={{ margin: '0 auto 20px' }}></div>
<<<<<<< HEAD
                  <h3 style={{ color: 'var(--primary-purple)' }}>{t.processing}</h3>
=======
                  <h3 style={{ color: 'var(--primary-purple)' }}>Yapay Zeka Analiz Ediyor...</h3>
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a
                </div>
              ) : analysisResult ? (
                <div className="stat-card" style={{ position: 'relative', padding: '40px', animation: 'fadeIn 0.5s ease' }}>
                  <div style={{ position: 'absolute', top: '20px', right: '20px', display: 'flex', gap: '10px' }}>
<<<<<<< HEAD
                    <button onClick={() => handleReportPreview(analysisResult)} style={{ background: 'var(--primary-purple)', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>📊 {t.report_preview}</button>
                    <button onClick={() => handleDelete(analysisResult.id, true)} style={{ background: '#b91c1c', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>🗑️ {t.delete}</button>
                    <button onClick={() => setAnalysisResult(null)} style={{ background: '#374151', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>✕ {t.close}</button>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ display: 'inline-block', padding: '20px 40px', borderRadius: '15px', background: analysisResult.prediction === 'REAL' ? 'rgba(74, 222, 128, 0.1)' : 'rgba(248, 113, 113, 0.1)', border: `2px solid ${analysisResult.prediction === 'REAL' ? '#4ade80' : '#f87171'}`, marginBottom: '30px' }}>
                      <h2 style={{ fontSize: '3rem', margin: 0, color: analysisResult.prediction === 'REAL' ? '#4ade80' : '#f87171' }}>{analysisResult.prediction || "ERROR"}</h2>
                      <p style={{ fontSize: '1.2rem', margin: '10px 0 0', fontWeight: 'bold' }}>
                        {t.confidence}: %{isNaN(analysisResult.average_score) ? "0.00" : (analysisResult.average_score * 100).toFixed(2)}
                      </p>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '5px' }}>{t.proc_time}: {analysisResult.processing_time || "0.00"} sn</p>
=======
                    <button onClick={() => handleReportPreview(analysisResult)} style={{ background: 'var(--primary-purple)', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>📊 Raporu İncele</button>
                    <button onClick={() => handleDelete(analysisResult.id, true)} style={{ background: '#b91c1c', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>🗑️ Sil</button>
                    <button onClick={() => setAnalysisResult(null)} style={{ background: '#374151', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>✕ Kapat</button>
                  </div>

                  <div style={{ textAlign: 'center' }}>
                    <div style={{ display: 'inline-block', padding: '20px 40px', borderRadius: '15px', background: analysisResult.prediction === 'REAL' ? 'rgba(74, 222, 128, 0.1)' : 'rgba(248, 113, 113, 0.1)', border: `2px solid ${analysisResult.prediction === 'REAL' ? '#4ade80' : '#f87171'}`, marginBottom: '30px' }}>
                      <h2 style={{ fontSize: '3rem', margin: 0, color: analysisResult.prediction === 'REAL' ? '#4ade80' : '#f87171' }}>{analysisResult.prediction || "HATA"}</h2>
                      <p style={{ fontSize: '1.2rem', margin: '10px 0 0', fontWeight: 'bold' }}>
                        Güven Skoru: %{isNaN(analysisResult.average_score) ? "0.00" : (analysisResult.average_score * 100).toFixed(2)}
                      </p>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '5px' }}>İşlem Süresi: {analysisResult.processing_time || "0.00"} sn</p>
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a
                    </div>
                  </div>
                </div>
              ) : (
                <div className="dropzone" onClick={() => document.getElementById('fileInput').click()}>
                  <div style={{ fontSize: '3.5rem', marginBottom: '15px', opacity: '0.8' }}>📂</div>
<<<<<<< HEAD
                  <h3>{t.dropzone_text}</h3>
=======
                  <h3>Dosya seçin veya sürükleyin</h3>
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a
                  <div className="file-types" style={{ marginTop: '20px' }}>{['JPG', 'PNG', 'MP4', 'AVI', 'MOV'].map(ext => <span key={ext}>{ext}</span>)}</div>
                  <input id="fileInput" type="file" hidden onChange={handleFileUpload} accept="image/*,video/*" />
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="history-container">
            {history.length === 0 ? (
<<<<<<< HEAD
              <div className="stat-card" style={{ textAlign: 'center', padding: '40px' }}><p style={{ color: 'var(--text-muted)' }}>{t.history_empty}</p></div>
=======
              <div className="stat-card" style={{ textAlign: 'center', padding: '40px' }}><p style={{ color: 'var(--text-muted)' }}>Henüz analiz geçmişiniz bulunmuyor.</p></div>
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a
            ) : (
              history.map((item) => (
                <div key={item.id} className="stat-card history-item" style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'default' }}>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: '0 0 5px 0' }}>🎬 {item.file_path.split(/[\\/]/).pop()}</h4>
                    <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--text-muted)' }}>{new Date(item.created_at).toLocaleString('tr-TR')}</p>
<<<<<<< HEAD
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ color: item.result === 'REAL' ? '#4ade80' : '#f87171', fontWeight: 'bold', background: item.result === 'REAL' ? 'rgba(74, 222, 128, 0.1)' : 'rgba(248, 113, 113, 0.1)', padding: '4px 10px', borderRadius: '10px', fontSize: '0.8rem' }}>%{(item.confidence_score * 100).toFixed(1)} {item.result}</span>
                    <button className="primary-btn" style={{ width: 'auto', padding: '5px 12px', fontSize: '0.7rem', background: '#374151' }} onClick={() => handleReportPreview(item)}>📄 {lang === 'tr' ? 'Rapor' : 'Report'}</button>
                    <button className="primary-btn" style={{ width: 'auto', padding: '5px 12px', fontSize: '0.7rem' }} onClick={() => openMedia(item)}>{lang === 'tr' ? 'İncele' : 'Review'}</button>
                    <button className="primary-btn" style={{ width: 'auto', padding: '5px 12px', fontSize: '0.7rem', background: '#b91c1c' }} onClick={() => handleDelete(item.id)}>🗑️ {t.delete}</button>
                  </div>
=======
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ color: item.result === 'REAL' ? '#4ade80' : '#f87171', fontWeight: 'bold', background: item.result === 'REAL' ? 'rgba(74, 222, 128, 0.1)' : 'rgba(248, 113, 113, 0.1)', padding: '4px 10px', borderRadius: '10px', fontSize: '0.8rem' }}>%{(item.confidence_score * 100).toFixed(1)} {item.result}</span>
                    <button className="primary-btn" style={{ width: 'auto', padding: '5px 12px', fontSize: '0.7rem', background: '#374151' }} onClick={() => handleReportPreview(item)}>📄 Raporu Gör</button>
                    {/* MEDYAYI AÇAN BUTON BURASI */}
                    <button className="primary-btn" style={{ width: 'auto', padding: '5px 12px', fontSize: '0.7rem' }} onClick={() => openMedia(item)}>İncele</button>
                    <button className="primary-btn" style={{ width: 'auto', padding: '5px 12px', fontSize: '0.7rem', background: '#b91c1c' }} onClick={() => handleDelete(item.id)}>🗑️ Sil</button>
                  </div>
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {selectedMedia && (
        <div className="modal-overlay" onClick={() => setSelectedMedia(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="close-modal" onClick={() => setSelectedMedia(null)}>Kapat ✕</button>
            <div style={{ marginBottom: '10px', width: '100%', textAlign: 'left' }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: 'bold' }}>Dosya: {selectedMedia.title}</span>
            </div>
            <div style={{ width: '100%', height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>
              {selectedMedia.type === 'video' ? (
                <video controls autoPlay style={{ maxWidth: '100%', maxHeight: '100%', borderRadius: '8px' }}><source src={selectedMedia.url} /></video>
              ) : (
                <img src={selectedMedia.url} alt="Önizleme" style={{ maxWidth: '100%', maxHeight: '100%', width: 'auto', height: 'auto', objectFit: 'contain', borderRadius: '8px' }} />
              )}
            </div>
          </div>
        </div>
      )}

      {reportData && (
        <div className="modal-overlay" onClick={() => setReportData(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ width: '85vw', height: '90vh', padding: '20px' }}>
            <div className="report-modal-header" style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginBottom: '15px' }}>
<<<<<<< HEAD
              <button className="primary-btn" style={{ width: 'auto', padding: '8px 20px' }} onClick={() => reportData.doc.save(reportData.filename)}>📥 {lang === 'tr' ? 'İndir' : 'Download'}</button>
              <button className="close-modal" onClick={() => setReportData(null)} style={{ position: 'static', background: '#ef4444' }}>{t.close} ✕</button>
=======
              <button className="primary-btn" style={{ width: 'auto', padding: '8px 20px' }} onClick={() => reportData.doc.save(reportData.filename)}>📥 İndir</button>
              <button className="close-modal" onClick={() => setReportData(null)} style={{ position: 'static', background: '#ef4444' }}>Kapat ✕</button>
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a
            </div>
            <iframe src={`${reportData.url}#toolbar=0`} className="pdf-frame" title="Rapor" style={{ width: '100%', height: '100%', border: 'none', background: 'white' }} />
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;