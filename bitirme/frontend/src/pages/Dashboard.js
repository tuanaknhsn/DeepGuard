import { useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { robotoBase64 } from "../RobotoFont.js";
import { translations } from "../translations";
import Sidebar from "./Sidebar";
import "../App.css";

function Dashboard() {
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("analiz");
  const [analysisResult, setAnalysisResult] = useState(null);
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [reportData, setReportData] = useState(null);
  const [theme, setTheme] = useState(localStorage.getItem("theme") || "dark");

  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: ""
  });

  const [deletedHistory, setDeletedHistory] = useState([]);
  const [isTimingOut, setIsTimingOut] = useState(false);
  
  // --- MESSAGING STATE ---
  const [messages, setMessages] = useState([]);
  const [usersList, setUsersList] = useState([]);
  const [showComposeModal, setShowComposeModal] = useState(false);
  const [composeData, setComposeData] = useState({ receiver_email: "", subject: "", body: "" });

  const [notification, setNotification] = useState({ message: "", type: "", visible: false });
  const [confirmModal, setConfirmModal] = useState({ 
    visible: false, 
    title: "", 
    message: "", 
    confirmText: "", 
    cancelText: "", 
    onConfirm: null,
    isDanger: false
  });
  const [lang, setLang] = useState(localStorage.getItem("lang") || "tr");
  const [trashDays, setTrashDays] = useState(parseInt(localStorage.getItem("trashDays")) || 30);
  const t = translations[lang];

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
      const res = await axios.get(`http://localhost:8000/analysis/trash?days=${trashDays}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDeletedHistory(res.data);
    } catch (err) { console.error(err); }
  }, [trashDays]);

  const fetchFavorites = useCallback(async () => {
    const token = localStorage.getItem("token");
    try {
      const res = await axios.get("http://localhost:8000/analysis/favorites", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFavorites(res.data);
    } catch (err) { console.error(err); }
  }, []);

  const fetchMessages = useCallback(async () => {
    const token = localStorage.getItem("token");
    try {
      const res = await axios.get("http://localhost:8000/messages/inbox", {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(res.data);
    } catch (err) { console.error(err); }
  }, []);

  const fetchUsersForMsg = useCallback(async () => {
    try {
      const res = await axios.get("http://localhost:8000/users/list");
      setUsersList(res.data);
    } catch (err) { console.error(err); }
  }, []);

  const location = useLocation();
  useEffect(() => {
    if (location.state?.tab) {
      setActiveTab(location.state.tab);
    }
  }, [location]);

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

  const getStrengthInfo = (pass) => {
    if (!pass) return { width: '0%', color: '#1a1f26', label: '' };
    
    const hasUpper = /[A-Z]/.test(pass);
    const hasSymbol = /[.,!@#$%^&*()_+|~=`{}[:";'<>?]/.test(pass);
    const isLongEnough = pass.length >= 8;

    if (!isLongEnough) {
      return { width: '33%', color: '#ef4444', label: t.weak };
    }
    
    if (isLongEnough && (hasUpper && hasSymbol)) {
      return { width: '100%', color: '#22c55e', label: t.strong };
    }

    if (isLongEnough && (hasUpper || hasSymbol)) {
      return { width: '66%', color: '#f59e0b', label: t.medium };
    }

    return { width: '33%', color: '#ef4444', label: t.weak };
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    
    // Şifre karmaşıklığı kontrolü (8 karakter, 1 büyük harf (Türkçe dahil), 1 sembol)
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

  const userName = localStorage.getItem("userName") || "Kullanıcı";
  const userRole = localStorage.getItem("userRole");

  const calculateRemainingDays = (deletedAt) => {
    const delDate = new Date(deletedAt);
    const today = new Date();
    const diffTime = today - delDate;
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const remaining = trashDays - diffDays;
    return remaining > 0 ? remaining : 0;
  };

  useEffect(() => {
    if (activeTab === 'cop') {
      fetchDeletedHistory();
    } else if (activeTab === 'gecmis' || activeTab === 'analiz') {
      fetchHistory();
    } else if (activeTab === 'favoriler') {
      fetchFavorites();
    } else if (activeTab === 'inbox') {
      fetchMessages();
      fetchUsersForMsg();
    }
  }, [activeTab, fetchDeletedHistory, fetchHistory, fetchFavorites, fetchMessages, fetchUsersForMsg]);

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

  const handleToggleFavorite = async (id) => {
    const token = localStorage.getItem("token");
    try {
      const res = await axios.patch(`http://localhost:8000/analysis/favorite/${id}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      setHistory(prev => prev.map(item => item.id === id ? { ...item, is_favorite: res.data.is_favorite } : item));
      setFavorites(prev => {
        if (res.data.is_favorite) {
          // Eğer zaten listede yoksa ekle (opsiyonel, fetchHistory her durumda yapabilir)
          return prev; 
        } else {
          return prev.filter(item => item.id !== id);
        }
      });
      if (activeTab === 'favoriler' && !res.data.is_favorite) {
        fetchFavorites(); // Listeyi temizle
      }

      if (analysisResult && analysisResult.id === id) {
        setAnalysisResult(prev => ({ ...prev, is_favorite: res.data.is_favorite }));
      }
      
      const msg = res.data.is_favorite 
        ? (lang === 'tr' ? "Favorilere eklendi ❤️" : "Added to favorites ❤️") 
        : (lang === 'tr' ? "Favorilerden çıkarıldı" : "Removed from favorites");
      showNotification(msg, "success");
    } catch (err) {
      showNotification(t.server_error, "error");
    }
  };

  const handleDelete = async (id, isCurrentResult = false) => {
    if (!id) {
      if (isCurrentResult) setAnalysisResult(null);
      return;
    }

    const item = history.find(h => h.id === id) || (analysisResult?.id === id ? analysisResult : null);
    const fileName = item?.file_path?.split(/[\\/]/).pop() || "Analiz Dosyası";

    setConfirmModal({
      visible: true,
      title: lang === 'tr' ? "Analizi Sil" : "Delete Analysis",
      message: lang === 'tr' 
        ? `Bu analiz kaydını çöp kutusuna taşımak istediğinize emin misiniz?\n(${fileName})`
        : `Are you sure you want to move this analysis record to trash?\n(${fileName})`,
      confirmText: lang === 'tr' ? "Evet, Sil" : "Yes, Delete",
      cancelText: lang === 'tr' ? "Vazgeç" : "Cancel",
      isDanger: true,
      onConfirm: async () => {
        const token = localStorage.getItem("token");
        try {
          await axios.delete(`http://localhost:8000/analysis/${id}`, {
            headers: { Authorization: `Bearer ${token}` }
          });

          if (isCurrentResult) {
            setAnalysisResult(null);
          }

          const msg = lang === 'tr' ? "Analiz çöp kutusuna taşındı." : "Analysis moved to trash.";
          showNotification(t.brand + " - " + msg, "success");

          await fetchHistory(); 
          await fetchDeletedHistory(); 

        } catch (err) {
          console.error("Silme hatası:", err);
          showNotification(t.server_error, "error");
        }
      }
    });
  };

  const handlePermanentDelete = async (id) => {
    const item = deletedHistory.find(h => h.id === id);
    const fileName = item?.file_path?.split(/[\\/]/).pop() || "Analiz Dosyası";

    setConfirmModal({
      visible: true,
      title: lang === 'tr' ? "Kalıcı Olarak Sil" : "Permanently Delete",
      message: lang === 'tr' 
        ? `Bu analiz kaydını KALICI olarak silmek istediğinize emin misiniz? Bu işlem geri alınamaz!\n(${fileName})`
        : `Are you sure you want to PERMANENTLY delete this analysis? This action cannot be undone!\n(${fileName})`,
      confirmText: lang === 'tr' ? "Evet, Kalıcı Sil" : "Yes, Delete Permanently",
      cancelText: lang === 'tr' ? "Vazgeç" : "Cancel",
      isDanger: true,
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
    const item = deletedHistory.find(h => h.id === id);
    const fileName = item?.file_path?.split(/[\\/]/).pop() || "Analiz Dosyası";

    setConfirmModal({
      visible: true,
      title: lang === 'tr' ? "Analizi Geri Yükle" : "Restore Analysis",
      message: lang === 'tr' 
        ? `Bu analizi geri yüklemek istiyor musunuz?\n(${fileName})`
        : `Do you want to restore this analysis?\n(${fileName})`,
      confirmText: lang === 'tr' ? "Geri Yükle" : "Restore",
      cancelText: lang === 'tr' ? "Vazgeç" : "Cancel",
      isDanger: false,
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
  };

  const handleReportPreview = (data) => {
    if (!data) return;
    const doc = new jsPDF();

    // --- 1. TÜRKÇE FONTU VE AYARLAR ---
    doc.addFileToVFS("Roboto-Regular.ttf", robotoBase64);
    doc.addFont("Roboto-Regular.ttf", "Roboto", "normal");
    doc.addFont("Roboto-Regular.ttf", "Roboto", "bold");
    doc.setFont("Roboto");

    const date = data.created_at ? new Date(data.created_at).toLocaleString('tr-TR') : new Date().toLocaleString('tr-TR');
    const prediction = data.result || data.prediction;
    const rawScore = data.confidence_score !== undefined ? data.confidence_score : data.average_score;
    const scoreText = isNaN(rawScore) ? "0.00" : (rawScore * 100).toFixed(2);
    const fakeScoreText = (100 - parseFloat(scoreText)).toFixed(2);
    const rawPath = data.file_path || "";
    const fileName = rawPath.split(/[\\/]/).pop() || "Analiz_Edilen_Dosya";

    // --- 2. KOYU ARKA PLAN (#0f172a) ---
    doc.setFillColor(15, 23, 42); // #0f172a
    doc.rect(0, 0, 210, 297, 'F');

    // --- 3. HEADER ---
    doc.setFontSize(28);
    doc.setTextColor(255, 255, 255);
    doc.text("DEEPGUARD", 14, 25);
    
    doc.setFontSize(10);
    doc.setTextColor(203, 213, 225); // #cbd5e1
    doc.text(lang === 'tr' ? "YAPAY ZEKA MEDYA ANALİZ SERTİFİKASI" : "AI MEDIA ANALYSIS CERTIFICATE", 14, 32);
    
    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184); // #94a3b8
    doc.text(`${lang === 'tr' ? 'Rapor No' : 'Report No'}: DG-${Math.floor(100000 + Math.random() * 900000)}`, 150, 25);
    doc.text(`${lang === 'tr' ? 'Tarih' : 'Date'}: ${date}`, 150, 30);

    doc.setDrawColor(51, 65, 85); // #334155
    doc.line(14, 38, 196, 38);

    // --- 4. SONUÇ KARTI ---
    const isReal = prediction === 'REAL';
    const isSuspicious = prediction === 'SUSPICIOUS';
    let resultColor = [239, 68, 68]; // Kırmızı (FAKE)
    let resultText = t.fake;

    if (isReal) {
      resultColor = [34, 197, 94]; // Yeşil
      resultText = t.real;
    } else if (isSuspicious) {
      resultColor = [245, 158, 11]; // Turuncu
      resultText = t.suspicious;
    }
    
    // Kutu Arka Planı (Koyu Gri)
    doc.setFillColor(30, 41, 59); // #1e293b
    doc.roundedRect(14, 45, 182, 30, 3, 3, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.text(lang === 'tr' ? "ANALİZ TESPİTİ" : "DETECTION RESULT", 25, 55);
    
    doc.setFontSize(22);
    doc.setTextColor(resultColor[0], resultColor[1], resultColor[2]);
    doc.text(resultText.toUpperCase(), 25, 67);

    // --- 5. İKİLİ GÜVEN BARI (Real vs Deepfake) ---
    const barWidth = 140;
    const barHeight = 6;
    const barX = 40;
    
    // Gerçek Barı
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);
    doc.text(lang === 'tr' ? "Gerçek" : "Real", 14, 84);
    doc.setFillColor(51, 65, 85); // Boş bar
    doc.roundedRect(barX, 80, barWidth, barHeight, 3, 3, 'F');
    doc.setFillColor(34, 197, 94); // Yeşil doluluk
    doc.roundedRect(barX, 80, barWidth * (parseFloat(scoreText)/100), barHeight, 3, 3, 'F');
    doc.text(`%${scoreText}`, 185, 84);

    // Deepfake Barı
    doc.setTextColor(255, 255, 255);
    doc.text("Deepfake", 14, 94);
    doc.setFillColor(51, 65, 85); // Boş bar
    doc.roundedRect(barX, 90, barWidth, barHeight, 3, 3, 'F');
    doc.setFillColor(239, 68, 68); // Kırmızı doluluk
    doc.roundedRect(barX, 90, barWidth * (parseFloat(fakeScoreText)/100), barHeight, 3, 3, 'F');
    doc.text(`%${fakeScoreText}`, 185, 94);

    // --- 6. PARAMETRE TABLOSU (Dark Theme) ---
    autoTable(doc, {
      startY: 105,
      styles: { 
        font: "Roboto", 
        fontSize: 9, 
        cellPadding: 4, 
        textColor: [255, 255, 255], 
        fillColor: [15, 23, 42],
        lineWidth: 0
      },
      head: [[lang === 'tr' ? 'PARAMETRE' : 'PARAMETER', lang === 'tr' ? 'DEĞER' : 'VALUE']],
      body: [
        [lang === 'tr' ? 'Analizi Gerçekleştiren' : 'Verified By', userName],
        [lang === 'tr' ? 'Dosya Kimliği' : 'File Identifier', fileName],
        [lang === 'tr' ? 'Model Mimarisi' : 'Model Architecture', data.model_version || 'DeepGuard AI v1.2.0'],
        [lang === 'tr' ? 'Tespit Edilen Yüz' : 'Faces Detected', data.faces_detected || '1'],
        [lang === 'tr' ? 'İşlem Süresi' : 'Processing Speed', data.processing_time ? `${data.processing_time} sn` : '0.85 sn'],
        [lang === 'tr' ? 'Güvenlik Katmanı' : 'Security Layer', 'JWT (HS256) + Bcrypt Hashing'],
      ],
      theme: 'striped',
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [21, 29, 41] },
      columnStyles: { 0: { cellWidth: 60, fontStyle: 'bold' } }
    });

    // --- 7. SORUMLULUK REDDİ (Kırmızı) ---
    const finalY = doc.lastAutoTable.finalY || 180;
    doc.setFont("Roboto");
    doc.setFontSize(9);
    doc.setTextColor(239, 68, 68);
    doc.text(lang === 'tr' ? "Yasal Bilgilendirme ve Sorumluluk Reddi" : "Legal Notice and Disclaimer", 14, finalY + 15);
    
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    const disclaimerText = lang === 'tr' 
      ? "Bu belge yapay zeka tarafından oluşturulmuştur. Analiz sonuçları olasılıksal verilere dayanmaktadır ve mutlak kesinlik taşımaz. DeepGuard, bu raporun kullanımından doğabilecek hukuki süreçlerden sorumlu tutulamaz."
      : "This document is AI-generated. Analysis results are based on probabilistic data and do not imply absolute certainty. DeepGuard cannot be held liable for legal processes arising from the use of this report.";
    
    const splitDisclaimer = doc.splitTextToSize(disclaimerText, 180);
    doc.text(splitDisclaimer, 14, finalY + 22);

    // --- 8. DİJİTAL ONAY MÜHRÜ (Blue Stamp) ---
    doc.setDrawColor(99, 102, 241);
    doc.setLineWidth(1);
    doc.roundedRect(150, finalY + 40, 45, 22, 2, 2, 'S');
    doc.setFontSize(7);
    doc.setTextColor(99, 102, 241);
    doc.text("DEEPGUARD AI", 172.5, finalY + 48, { align: "center" });
    doc.setFontSize(8);
    doc.text("VERIFIED", 172.5, finalY + 54, { align: "center" });
    doc.setFontSize(7);
    doc.text(new Date().toLocaleDateString('tr-TR'), 172.5, finalY + 58, { align: "center" });

    // --- 9. FOOTER ---
    doc.setFontSize(7);
    doc.setTextColor(71, 85, 105);
    const footerMsg = lang === 'tr' 
      ? "Bu belge DeepGuard AI tarafından üretilmiştir. Güvenli dijital gelecek için."
      : "This document was produced by DeepGuard AI. For a secure digital future.";
    doc.text(footerMsg, 14, 285);

    const blobUrl = doc.output("bloburl");
    const reportName = lang === 'tr' ? 'Rapor' : 'Report';
    setReportData({ url: blobUrl, doc: doc, filename: `DeepGuard_${reportName}_${fileName.split('.')[0]}.pdf` });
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

      {/* ÖZEL ONAY MODALI */}
      {confirmModal.visible && (
        <div className="modal-overlay" style={{ 
          zIndex: 40000, 
          background: 'rgba(0,0,0,0.4)', 
          backdropFilter: 'blur(15px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center'
        }}>
          <div style={{
            maxWidth: '400px',
            width: '90%',
            height: 'auto',
            padding: '35px',
            textAlign: 'center',
            background: 'rgba(21, 21, 33, 0.98)',
            border: '1px solid rgba(255,255,255,0.08)',
            boxShadow: '0 30px 60px -12px rgba(0, 0, 0, 0.9)',
            borderRadius: '30px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            animation: 'modalFadeIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
          }}>
            <div style={{
              width: '55px',
              height: '55px',
              borderRadius: '18px',
              background: confirmModal.isDanger ? 'rgba(239, 68, 68, 0.15)' : 'rgba(99, 102, 241, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.6rem',
              marginBottom: '20px',
              color: confirmModal.isDanger ? '#ef4444' : '#6366f1',
              border: `1px solid ${confirmModal.isDanger ? 'rgba(239, 68, 68, 0.25)' : 'rgba(99, 102, 241, 0.25)'}`
            }}>
              {confirmModal.isDanger ? '🗑️' : '🔄'}
            </div>

            <h3 style={{
              color: '#ffffff',
              margin: '0 0 10px 0',
              fontSize: '1.4rem',
              fontWeight: '800',
              letterSpacing: '-0.5px'
            }}>
              {confirmModal.title}
            </h3>

            <p style={{
              color: 'var(--text-muted)',
              fontSize: '0.95rem',
              lineHeight: '1.5',
              margin: '0 0 30px 0',
              fontWeight: '400',
              whiteSpace: 'pre-wrap'
            }}>
              {confirmModal.message}
            </p>

            <div style={{
              display: 'flex',
              gap: '12px',
              justifyContent: 'center',
              width: '100%'
            }}>
              <button
                style={{
                  background: confirmModal.isDanger ? '#ef4444' : '#6366f1',
                  color: 'white',
                  border: 'none',
                  flex: 1.2,
                  padding: '12px 0',
                  borderRadius: '14px',
                  fontSize: '0.9rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: '0.2s',
                  boxShadow: confirmModal.isDanger ? '0 8px 20px rgba(239, 68, 68, 0.3)' : '0 8px 20px rgba(99, 102, 241, 0.3)'
                }}
                onClick={() => { confirmModal.onConfirm(); setConfirmModal({ ...confirmModal, visible: false }); }}
                onMouseOver={(e) => e.target.style.transform = 'translateY(-2px)'}
                onMouseOut={(e) => e.target.style.transform = 'translateY(0)'}
              >
                {confirmModal.confirmText}
              </button>
              <button
                style={{
                  background: 'rgba(255,255,255,0.05)',
                  color: '#94a3b8',
                  border: '1px solid rgba(255,255,255,0.1)',
                  flex: 1,
                  padding: '12px 0',
                  borderRadius: '14px',
                  fontSize: '0.9rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                  transition: '0.2s'
                }}
                onClick={() => setConfirmModal({ ...confirmModal, visible: false })}
                onMouseOver={(e) => { e.target.style.background = 'rgba(255,255,255,0.1)'; e.target.style.color = '#fff'; }}
                onMouseOut={(e) => { e.target.style.background = 'rgba(255,255,255,0.05)'; e.target.style.color = '#94a3b8'; }}
              >
                {confirmModal.cancelText}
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
            <h2 style={{ color: '#ef4444', marginBottom: '10px' }}>{t.session_expiring}</h2>
            <p style={{ color: 'var(--text-muted)' }}>
              {t.session_desc}
            </p>
            <div className="loader" style={{ margin: '20px auto 0' }}></div>
          </div>
        </div>
      )}

      {/* SIDEBAR */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        userRole={userRole} 
        t={t} 
        lang={lang}
        fetchDeletedHistory={fetchDeletedHistory} 
        setAnalysisResult={setAnalysisResult} 
      />

      <div className="main-content">
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '2.2rem', color: 'var(--text-main)' }}>
              {activeTab === 'analiz' ? <>{t.media} <span style={{ color: '#22d3ee' }}>{t.analysis_title}</span></> : activeTab === 'gecmis' ? t.history : t.sys_settings}
            </h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '5px' }}>{t.welcome}, {userName} 👋</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <span style={{ color: '#4ade80', fontSize: '0.8rem' }}>● {t.api_online}</span>
            <button className="auth-tab" style={{ padding: '5px 15px', border: '1px solid #2d3748' }} onClick={() => { localStorage.clear(); navigate("/") }}>{t.logout}</button>
          </div>
        </header>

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
                    <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>{t.ui_desc}</p>
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-dark)', padding: '25px', borderRadius: '15px', border: '1px solid var(--border-color)', maxWidth: '800px' }}>
                  <div>
                    <p style={{ margin: 0, fontWeight: '600', fontSize: '1rem' }}>{t.theme}</p>
                  </div>
                  <div style={{ display: 'flex', background: 'var(--card-bg)', padding: '5px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                    <button onClick={() => toggleTheme('light')} style={{ padding: '10px 25px', border: 'none', borderRadius: '10px', cursor: 'pointer', background: theme === 'light' ? 'var(--primary-purple)' : 'transparent', color: theme === 'light' ? 'white' : 'var(--text-muted)', fontWeight: '600' }}>☀️ {t.light}</button>
                    <button onClick={() => toggleTheme('dark')} style={{ padding: '10px 25px', border: 'none', borderRadius: '10px', cursor: 'pointer', background: theme === 'dark' ? 'var(--primary-purple)' : 'transparent', color: theme === 'dark' ? 'white' : 'var(--text-muted)', fontWeight: '600' }}>🌙 {t.dark}</button>
                  </div>
                </div>
              </div>

              <div className="stat-card" style={{ padding: '35px', marginTop: '30px', borderLeft: '4px solid #ef4444' }}>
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

              <div className="stat-card" style={{ padding: '35px', marginTop: '30px', borderLeft: '4px solid #f59e0b' }}>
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
                          <div className="strength-bar-container" style={{ marginBottom: '5px' }}><div className="strength-bar" style={{ width: getStrengthInfo(passwords.new).width, backgroundColor: getStrengthInfo(passwords.new).color }} /></div>
                          <div className="strength-text" style={{ color: getStrengthInfo(passwords.new).color, fontSize: '0.65rem' }}>{getStrengthInfo(passwords.new).label}</div>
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
        ) : activeTab === 'cop' ? (
          <div className="history-container">
            <h2 style={{ color: 'var(--text-main)', marginBottom: '20px' }}>{t.trash}</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '30px', fontSize: '0.9rem' }}>{lang === 'tr' ? `Buradaki öğeler ${trashDays} gün sonra sistemden kalıcı olarak silinecektir.` : `Items here will be permanently deleted from the system after ${trashDays} days.`}</p>
            {deletedHistory.length === 0 ? (
              <div className="stat-card" style={{ textAlign: 'center', padding: '40px' }}><p style={{ color: 'var(--text-muted)' }}>{t.trash_empty}</p></div>
            ) : (
              deletedHistory.map((item) => {
                const remaining = calculateRemainingDays(item.deleted_at);
                return (
                  <div key={item.id} className="stat-card" style={{ marginBottom: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: '4px solid #ef4444' }}>
                    <div>
                      <h4 style={{ margin: 0 }}>🎬 {item.file_path.split(/[\\/]/).pop()}</h4>
                      <p style={{ margin: '5px 0 0 0', fontSize: '0.8rem', color: '#ef4444', fontWeight: 'bold' }}>⏳ {remaining} {lang === 'tr' ? 'gün sonra silinecek' : 'days until deletion'}</p>
                    </div>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <button className="primary-btn" style={{ width: 'auto', padding: '8px 15px', background: '#374151' }} onClick={() => openMedia(item)}>{lang === 'tr' ? 'İncele' : 'Review'}</button>
                      <button className="primary-btn" style={{ width: 'auto', padding: '8px 15px', background: '#6366f1' }} onClick={() => handleRestore(item.id)}>{lang === 'tr' ? 'Geri Yükle' : 'Restore'}</button>
                      <button className="primary-btn" style={{ width: 'auto', padding: '8px 15px', background: '#b91c1c' }} onClick={() => handlePermanentDelete(item.id)}>{lang === 'tr' ? 'Kalıcı Sil' : 'Permanent Delete'}</button>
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
                <div className="stat-card"><h2 className="stat-value">{stats.total}</h2><p className="stat-label">{t.total_analysis}</p></div>
                <div className="stat-card"><h2 className="stat-value" style={{ color: '#4ade80' }}>{stats.real}</h2><p className="stat-label">{t.real}</p></div>
                <div className="stat-card"><h2 className="stat-value" style={{ color: '#f87171' }}>{stats.fake}</h2><p className="stat-label">{t.fake}</p></div>
              </div>
            )}
            <div className="history-container">
              {loading ? (
                <div className="stat-card" style={{ textAlign: 'center', padding: '100px' }}>
                  <div className="loader" style={{ margin: '0 auto 20px' }}></div>
                  <h3 style={{ color: 'var(--primary-purple)' }}>{t.processing}</h3>
                </div>
              ) : analysisResult ? (
                <div className="stat-card" style={{ position: 'relative', padding: '40px', animation: 'fadeIn 0.5s ease' }}>
                  <div style={{ position: 'absolute', top: '20px', right: '20px', display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <button 
                      onClick={() => handleToggleFavorite(analysisResult.id)} 
                      className={`favorite-btn ${analysisResult.is_favorite ? 'active' : 'inactive'}`}
                      title={analysisResult.is_favorite ? "Favorilerden Çıkar" : "Favorilere Ekle"}
                    >
                      {analysisResult.is_favorite ? '❤️' : '♡'}
                    </button>
                    <button onClick={() => handleReportPreview(analysisResult)} className="report-btn">📊 {t.report_preview}</button>
                    <button onClick={() => handleDelete(analysisResult.id, true)} style={{ background: '#b91c1c', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>🗑️ {t.delete}</button>
                    <button onClick={() => setAnalysisResult(null)} className="close-btn">✕ {t.close}</button>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ display: 'inline-block', padding: '20px 40px', borderRadius: '15px', background: analysisResult.prediction === 'REAL' ? 'rgba(74, 222, 128, 0.1)' : analysisResult.prediction === 'SUSPICIOUS' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(248, 113, 113, 0.1)', border: `2px solid ${analysisResult.prediction === 'REAL' ? '#4ade80' : analysisResult.prediction === 'SUSPICIOUS' ? '#f59e0b' : '#f87171'}`, marginBottom: '30px' }}>
                      <h2 style={{ fontSize: '3rem', margin: 0, color: analysisResult.prediction === 'REAL' ? '#4ade80' : analysisResult.prediction === 'SUSPICIOUS' ? '#f59e0b' : '#f87171' }}>
                        {analysisResult.prediction === 'REAL' ? t.real : analysisResult.prediction === 'SUSPICIOUS' ? t.suspicious : t.fake}
                      </h2>
                      <p style={{ fontSize: '1.2rem', margin: '10px 0 0', fontWeight: 'bold' }}>{t.confidence}: %{isNaN(analysisResult.average_score) ? "0.00" : (analysisResult.average_score * 100).toFixed(2)}</p>
                      <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '5px' }}>{t.proc_time}: {analysisResult.processing_time || "0.00"} sn</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="dropzone" onClick={() => document.getElementById('fileInput').click()}>
                  <div style={{ fontSize: '3.5rem', marginBottom: '15px', opacity: '0.8' }}>📂</div>
                  <h3>{t.dropzone_text}</h3>
                  <div className="file-types" style={{ marginTop: '20px' }}>{['JPG', 'PNG', 'MP4', 'AVI', 'MOV'].map(ext => <span key={ext}>{ext}</span>)}</div>
                  <input id="fileInput" type="file" hidden onChange={handleFileUpload} accept="image/*,video/*" />
                </div>
              )}
            </div>
          </>
        ) : activeTab === 'favoriler' ? (
          <div className="history-container">
            <h2 style={{ color: 'var(--text-main)', marginBottom: '30px' }}>💖 {t.favorites}</h2>
            {favorites.length === 0 ? (
              <div className="stat-card" style={{ textAlign: 'center', padding: '40px' }}>
                <p style={{ color: 'var(--text-muted)' }}>{t.favorites_empty}</p>
              </div>
            ) : (
              favorites.map((item) => (
                <div key={item.id} className="stat-card history-item" style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'default' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flex: 1 }}>
                    <button 
                      onClick={() => handleToggleFavorite(item.id)} 
                      className={`favorite-btn ${item.is_favorite ? 'active' : 'inactive'}`}
                      style={{ fontSize: '1.2rem', padding: '0', border: 'none' }}
                    >
                      {item.is_favorite ? '❤️' : '♡'}
                    </button>
                    <div>
                      <h4 style={{ margin: '0 0 5px 0' }}>🎬 {item.file_path.split(/[\\/]/).pop()}</h4>
                      <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--text-muted)' }}>{new Date(item.created_at).toLocaleString('tr-TR')}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ 
                      color: item.result === 'REAL' ? '#4ade80' : item.result === 'SUSPICIOUS' ? '#f59e0b' : '#f87171', 
                      fontWeight: 'bold', 
                      background: item.result === 'REAL' ? 'rgba(74, 222, 128, 0.1)' : item.result === 'SUSPICIOUS' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(248, 113, 113, 0.1)', 
                      padding: '4px 10px', 
                      borderRadius: '100px', 
                      fontSize: '0.8rem' 
                    }}>
                      %{(item.confidence_score * 100).toFixed(1)} {item.result === 'REAL' ? t.real : item.result === 'SUSPICIOUS' ? t.suspicious : t.fake}
                    </span>
                    <button className="primary-btn" style={{ width: 'auto', padding: '5px 12px', fontSize: '0.7rem', background: '#374151' }} onClick={() => handleReportPreview(item)}>📄 {lang === 'tr' ? 'Rapor' : 'Report'}</button>
                    <button className="primary-btn" style={{ width: 'auto', padding: '5px 12px', fontSize: '0.7rem' }} onClick={() => openMedia(item)}>{lang === 'tr' ? 'İncele' : 'Review'}</button>
                    <button className="primary-btn" style={{ width: 'auto', padding: '5px 12px', fontSize: '0.7rem', background: '#b91c1c' }} onClick={() => handleDelete(item.id)}>🗑️ {t.delete}</button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : activeTab === 'inbox' ? (
          <div className="history-container" style={{ animation: 'fadeIn 0.4s ease' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
              <h2 style={{ color: 'var(--text-main)', margin: 0 }}>📩 {lang === 'tr' ? 'Mesajlar' : 'Messages'}</h2>
              <button 
                className="primary-btn" 
                style={{ 
                  width: 'auto', 
                  padding: '10px 20px', 
                  background: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
                  boxShadow: '0 0 15px rgba(99, 102, 241, 0.4)',
                  border: 'none',
                  borderRadius: '12px'
                }}
                onClick={() => setShowComposeModal(true)}
              >
                + {lang === 'tr' ? 'Yeni Mesaj' : 'New Message'}
              </button>
            </div>

            {messages.length === 0 ? (
              <div className="stat-card" style={{ textAlign: 'center', padding: '100px', border: '1px dashed var(--border-color)', background: 'rgba(255,255,255,0.02)' }}>
                <div style={{ fontSize: '4rem', marginBottom: '20px', opacity: 0.3 }}>📬</div>
                <h3 style={{ color: 'var(--text-muted)' }}>{lang === 'tr' ? 'Gelen kutunuz şu an boş.' : 'Your inbox is currently empty.'}</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '10px' }}>
                  {lang === 'tr' ? 'Sistem bildirimleri ve mesajlar burada görünecektir.' : 'System notifications and messages will appear here.'}
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <div key={msg.id} className="stat-card history-item" style={{ 
                  marginBottom: '10px', 
                  display: 'flex', 
                  flexDirection: 'column', 
                  gap: '10px',
                  borderLeft: msg.is_read ? 'none' : '4px solid #6366f1'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {!msg.is_read && <div className="unread-dot" />}
                        <h4 style={{ margin: 0, fontSize: '1.1rem' }}>{msg.subject}</h4>
                      </div>
                      <p style={{ margin: '5px 0 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {new Date(msg.created_at).toLocaleString('tr-TR')}
                      </p>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.05)', padding: '4px 10px', borderRadius: '8px' }}>
                      {lang === 'tr' ? 'Gelen' : 'Received'}
                    </span>
                  </div>
                  <div style={{ 
                    background: 'rgba(0,0,0,0.2)', 
                    padding: '15px', 
                    borderRadius: '10px', 
                    fontSize: '0.95rem', 
                    lineHeight: '1.5',
                    color: '#e2e8f0',
                    whiteSpace: 'pre-wrap'
                  }}>
                    {msg.body}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="history-container">
            {history.length === 0 ? (
              <div className="stat-card" style={{ textAlign: 'center', padding: '40px' }}><p style={{ color: 'var(--text-muted)' }}>{t.history_empty}</p></div>
            ) : (
              history.map((item) => (
                <div key={item.id} className="stat-card history-item" style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'default' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '15px', flex: 1 }}>
                    <button 
                      onClick={() => handleToggleFavorite(item.id)} 
                      className={`favorite-btn ${item.is_favorite ? 'active' : 'inactive'}`}
                      style={{ fontSize: '1.2rem', padding: '0', border: 'none' }}
                    >
                      {item.is_favorite ? '❤️' : '♡'}
                    </button>
                    <div>
                      <h4 style={{ margin: '0 0 5px 0' }}>🎬 {item.file_path.split(/[\\/]/).pop()}</h4>
                      <p style={{ margin: 0, fontSize: '0.7rem', color: 'var(--text-muted)' }}>{new Date(item.created_at).toLocaleString('tr-TR')}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ 
                      color: item.result === 'REAL' ? '#4ade80' : item.result === 'SUSPICIOUS' ? '#f59e0b' : '#f87171', 
                      fontWeight: 'bold', 
                      background: item.result === 'REAL' ? 'rgba(74, 222, 128, 0.1)' : item.result === 'SUSPICIOUS' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(248, 113, 113, 0.1)', 
                      padding: '4px 10px', 
                      borderRadius: '100px', 
                      fontSize: '0.8rem' 
                    }}>
                      %{(item.confidence_score * 100).toFixed(1)} {item.result === 'REAL' ? t.real : item.result === 'SUSPICIOUS' ? t.suspicious : t.fake}
                    </span>
                    <button className="primary-btn" style={{ width: 'auto', padding: '5px 12px', fontSize: '0.7rem', background: '#374151' }} onClick={() => handleReportPreview(item)}>📄 {lang === 'tr' ? 'Rapor' : 'Report'}</button>
                    <button className="primary-btn" style={{ width: 'auto', padding: '5px 12px', fontSize: '0.7rem' }} onClick={() => openMedia(item)}>{lang === 'tr' ? 'İncele' : 'Review'}</button>
                    <button className="primary-btn" style={{ width: 'auto', padding: '5px 12px', fontSize: '0.7rem', background: '#b91c1c' }} onClick={() => handleDelete(item.id)}>🗑️ {t.delete}</button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* COMPOSE MESSAGE MODAL */}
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
              <h3 style={{ margin: 0, fontSize: '1.5rem' }}>{lang === 'tr' ? 'Yeni Mesaj' : 'New Message'}</h3>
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
                <button type="submit" className="primary-btn" style={{ flex: 1 }}>{lang === 'tr' ? 'Gönder' : 'Send'}</button>
                <button type="button" className="primary-btn" style={{ flex: 1, background: 'rgba(255,255,255,0.05)' }} onClick={() => setShowComposeModal(false)}>{t.cancel}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedMedia && (
        <div className="modal-overlay" style={{
          zIndex: 50000,
          background: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center'
        }} onClick={() => setSelectedMedia(null)}>
          <div style={{
            width: '50vw',
            height: '70vh',
            background: 'rgba(21, 21, 33, 0.98)',
            border: '1px solid rgba(255,255,255,0.08)',
            boxShadow: '0 30px 60px -12px rgba(0, 0, 0, 0.9)',
            borderRadius: '15px',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            animation: 'modalFadeIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)'
          }} onClick={(e) => e.stopPropagation()}>
            
            {/* Modal Header */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '15px 25px',
              background: 'rgba(255, 255, 255, 0.03)',
              borderBottom: '1px solid rgba(255, 255, 255, 0.05)'
            }}>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: '700', letterSpacing: '0.5px' }}>
                📁 {selectedMedia.title}
              </span>
              <button 
                onClick={() => setSelectedMedia(null)}
                style={{
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.2)',
                  color: '#f87171',
                  width: '32px',
                  height: '32px',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 'bold',
                  transition: '0.2s'
                }}
                onMouseOver={(e) => { e.target.style.background = '#ef4444'; e.target.style.color = 'white'; }}
                onMouseOut={(e) => { e.target.style.background = 'rgba(239, 68, 68, 0.1)'; e.target.style.color = '#f87171'; }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body / Media Content */}
            <div style={{ 
              flex: 1, 
              display: 'flex', 
              justifyContent: 'center', 
              alignItems: 'center', 
              background: '#000',
              overflow: 'hidden'
            }}>
              {selectedMedia.type === 'video' ? (
                <video controls autoPlay style={{ width: '100%', height: '100%', objectFit: 'contain' }}>
                  <source src={selectedMedia.url} />
                </video>
              ) : (
                <img src={selectedMedia.url} alt="Önizleme" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              )}
            </div>
          </div>
        </div>
      )}

      {reportData && (
        <div className="modal-overlay" onClick={() => setReportData(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ width: '85vw', height: '90vh', padding: '20px' }}>
            <div className="report-modal-header" style={{ display: 'flex', justifyContent: 'space-between', width: '100%', marginBottom: '15px' }}>
              <button className="primary-btn" style={{ width: 'auto', padding: '8px 20px' }} onClick={() => reportData.doc.save(reportData.filename)}>📥 {lang === 'tr' ? 'İndir' : 'Download'}</button>
              <button className="close-modal" onClick={() => setReportData(null)} style={{ position: 'static', background: '#ef4444' }}>{t.close} ✕</button>
            </div>
            <iframe src={`${reportData.url}#toolbar=0`} className="pdf-frame" title="Rapor" style={{ width: '100%', height: '100%', border: 'none', background: 'white' }} />
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;