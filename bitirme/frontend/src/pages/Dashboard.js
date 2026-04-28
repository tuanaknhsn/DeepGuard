import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import "../App.css";

function Dashboard() {
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("analiz");
  const [analysisResult, setAnalysisResult] = useState(null);
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [reportData, setReportData] = useState(null);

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

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleDelete = async (id, isCurrentResult = false) => {
    if (!id) {
      if (isCurrentResult) setAnalysisResult(null);
      return;
    }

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
  };

  const handleReportPreview = (data) => {
    if (!data) return;
    const doc = new jsPDF();
    const date = data.created_at ? new Date(data.created_at).toLocaleString('tr-TR') : new Date().toLocaleString('tr-TR');
    const prediction = data.result || data.prediction;

    const rawScore = data.confidence_score !== undefined ? data.confidence_score : data.average_score;
    const scoreText = isNaN(rawScore) ? "0.00" : (rawScore * 100).toFixed(2);

    const rawPath = data.file_path || "";
    const fileName = rawPath.split(/[\\/]/).pop() || "Analiz_Edilen_Dosya";

    doc.setFont("helvetica", "bold");
    doc.setFontSize(22);
    doc.setTextColor(99, 102, 241);
    doc.text("DeepGuard Analiz Raporu", 105, 20, { align: "center" });
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Analiz Tarihi: ${date}`, 105, 28, { align: "center" });

    autoTable(doc, {
      startY: 35,
      head: [['Kategori', 'Analiz Detaylari']],
      body: [
        ['Analizi Yapan', userName],
        ['Dosya Adi', fileName],
        ['Model Versiyonu', data.model_version || 'DeepGuard AI v1.0.0'],
        ['Tespit Edilen Yuz Sayisi', data.faces_detected || '1'],
        ['Islem Suresi', data.processing_time ? `${data.processing_time} sn` : '0.85 sn'],
        ['Sonuc Karari', prediction],
        ['Guven Skoru', `%${scoreText}`],
      ],
      theme: 'grid',
      headStyles: { fillColor: [99, 102, 241] },
      styles: { font: "helvetica", fontSize: 10 }
    });

    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text("Bu rapor DeepGuard Yapay Zeka Tespit Sistemi tarafindan otomatik olarak olusturulmustur.", 105, 285, { align: "center" });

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
      fetchHistory();
    } catch (err) {
      alert("Analiz sırasında bir hata oluştu.");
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
          </div>
        </header>

        {activeTab === 'analiz' ? (
          <>
            {!analysisResult && (
              <div className="stats-grid">
                <div className="stat-card"><p className="stat-label">TOPLAM ANALİZ</p><h2 className="stat-value">{stats.total}</h2></div>
                <div className="stat-card"><p className="stat-label">GERÇEK</p><h2 className="stat-value" style={{ color: '#4ade80' }}>{stats.real}</h2></div>
                <div className="stat-card"><p className="stat-label">DEEPFAKE</p><h2 className="stat-value" style={{ color: '#f87171' }}>{stats.fake}</h2></div>
              </div>
            )}

            <div className="history-container">
              {loading ? (
                <div className="stat-card" style={{ textAlign: 'center', padding: '100px' }}>
                  <div className="loader" style={{ margin: '0 auto 20px' }}></div>
                  <h3 style={{ color: 'var(--primary-purple)' }}>Yapay Zeka Analiz Ediyor...</h3>
                </div>
              ) : analysisResult ? (
                <div className="stat-card" style={{ position: 'relative', padding: '40px', animation: 'fadeIn 0.5s ease' }}>
                  <div style={{ position: 'absolute', top: '20px', right: '20px', display: 'flex', gap: '10px' }}>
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
                    </div>
                  </div>
                </div>
              ) : (
                <div className="dropzone" onClick={() => document.getElementById('fileInput').click()}>
                  <div style={{ fontSize: '3.5rem', marginBottom: '15px', opacity: '0.8' }}>📂</div>
                  <h3>Dosya seçin veya sürükleyin</h3>
                  <div className="file-types" style={{ marginTop: '20px' }}>{['JPG', 'PNG', 'MP4', 'AVI', 'MOV'].map(ext => <span key={ext}>{ext}</span>)}</div>
                  <input id="fileInput" type="file" hidden onChange={handleFileUpload} accept="image/*,video/*" />
                </div>
              )}
            </div>
          </>
        ) : (
          /* --- GEÇMİŞ PANELİ (TIKLAMA ÖZELLİĞİ BUTONLARA VERİLDİ) --- */
          <div className="history-container">
            {history.length === 0 ? (
              <div className="stat-card" style={{ textAlign: 'center', padding: '40px' }}><p style={{ color: 'var(--text-muted)' }}>Henüz analiz geçmişiniz bulunmuyor.</p></div>
            ) : (
              history.map((item) => (
                <div key={item.id} className="stat-card history-item" style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'default' }}>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: '0 0 5px 0' }}>🎬 {item.file_path.split(/[\\/]/).pop()}</h4>
                    <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--text-muted)' }}>{new Date(item.created_at).toLocaleString('tr-TR')}</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ color: item.result === 'REAL' ? '#4ade80' : '#f87171', fontWeight: 'bold', background: item.result === 'REAL' ? 'rgba(74, 222, 128, 0.1)' : 'rgba(248, 113, 113, 0.1)', padding: '4px 10px', borderRadius: '10px', fontSize: '0.8rem' }}>%{(item.confidence_score * 100).toFixed(1)} {item.result}</span>
                    <button className="primary-btn" style={{ width: 'auto', padding: '5px 12px', fontSize: '0.7rem', background: '#374151' }} onClick={() => handleReportPreview(item)}>📄 Raporu Gör</button>
                    {/* MEDYAYI AÇAN BUTON BURASI */}
                    <button className="primary-btn" style={{ width: 'auto', padding: '5px 12px', fontSize: '0.7rem' }} onClick={() => openMedia(item)}>İncele</button>
                    <button className="primary-btn" style={{ width: 'auto', padding: '5px 12px', fontSize: '0.7rem', background: '#b91c1c' }} onClick={() => handleDelete(item.id)}>🗑️ Sil</button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* MEDYA MODAL */}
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

      {/* RAPOR MODAL */}
      {reportData && (
        <div className="modal-overlay" onClick={() => setReportData(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ width: '85vw', height: '90vh', padding: '20px' }}>
            <div className="report-modal-header" style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginBottom: '15px' }}>
              <button className="primary-btn" style={{ width: 'auto', padding: '8px 20px' }} onClick={() => reportData.doc.save(reportData.filename)}>📥 İndir</button>
              <button className="close-modal" onClick={() => setReportData(null)} style={{ position: 'static', background: '#ef4444' }}>Kapat ✕</button>
            </div>
            <iframe src={`${reportData.url}#toolbar=0`} className="pdf-frame" title="Rapor" style={{ width: '100%', height: '100%', border: 'none', background: 'white' }} />
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;