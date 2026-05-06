import { useNavigate, useLocation } from "react-router-dom";
import { translations } from "../translations";

function Sidebar({ activeTab, setActiveTab, userRole, t = {} }) {
    const navigate = useNavigate();
    const location = useLocation();
    
    // Dil değişkenini tanımla
    const lang = localStorage.getItem('lang') || 'tr';

    // Şu an Admin Panel'de miyiz?
    const isAdminPage = location.pathname === "/admin-panel";

    const handleMenuClick = (tabName) => {
        if (tabName === "about") {
            navigate("/about");
        } else if (tabName === "admin") {
            navigate("/admin-panel");
        } else if (tabName === "dashboard_return") {
            navigate("/dashboard");
        } else {
            // Eğer Admin sayfasındaysak sekmeyi Admin sekmelerine göre değiştir
            // Değilsek Dashboard sekmelerine göre değiştir
            if (isAdminPage) {
                setActiveTab(tabName);
            } else {
                if (location.pathname !== "/dashboard") {
                    navigate("/dashboard", { state: { tab: tabName } });
                } else {
                    setActiveTab(tabName);
                }
            }
        }
    };

    return (
        <div className="sidebar" style={{ borderRight: isAdminPage ? '1px solid rgba(248, 113, 113, 0.2)' : 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '40px' }}>
                <div className="logo-icon" style={{
                    width: '25px', height: '25px', fontSize: '0.8rem',
                    background: isAdminPage ? '#f87171' : 'var(--primary-purple)'
                }}>🛡️</div>
                <span style={{ fontWeight: 'bold', letterSpacing: '1px', color: 'var(--text-main)' }}>
                    DeepGuard {isAdminPage && <span style={{ fontSize: '0.7rem', color: '#f87171' }}>ADMIN</span>}
                </span>
            </div>

            <div className="sidebar-menu">
                {isAdminPage ? (
                    /* --- ADMİN PANEL MENÜSÜ --- */
                    <>
                        <p 
                            className="sidebar-label" 
                            style={{ 
                                cursor: 'pointer', 
                                color: activeTab === 'dashboard' ? '#f87171' : 'var(--text-muted)',
                                transition: 'color 0.3s'
                            }}
                            onClick={() => handleMenuClick('dashboard')}
                        >
                            {t.admin_management || "YÖNETİM"}
                        </p>
                        <div className={`menu-item ${activeTab === 'users' ? 'active' : ''}`}
                            style={{ color: activeTab === 'users' ? '#f87171' : 'white', borderColor: activeTab === 'users' ? '#f87171' : 'transparent' }}
                            onClick={() => handleMenuClick('users')}>
                            👥 {t.admin_users || "Kullanıcılar"}
                        </div>
                        <div className={`menu-item ${activeTab === 'analyses' ? 'active' : ''}`}
                            style={{ color: activeTab === 'analyses' ? '#f87171' : 'white', borderColor: activeTab === 'analyses' ? '#f87171' : 'transparent' }}
                            onClick={() => handleMenuClick('analyses')}>
                            🔍 {t.admin_analyses || "Sistem Analizleri"}
                        </div>
                        <div className={`menu-item ${activeTab === 'inbox' ? 'active' : ''}`}
                            style={{ color: activeTab === 'inbox' ? '#f87171' : 'white', borderColor: activeTab === 'inbox' ? '#f87171' : 'transparent' }}
                            onClick={() => handleMenuClick('inbox')}>
                            📩 {t.admin_inbox || "Gelen Kutusu"}
                        </div>
                        <div className="menu-item" onClick={() => handleMenuClick('dashboard_return')}>🔙 {t.admin_return || "Dashboard'a Dön"}</div>

                        <p className="sidebar-label" style={{ marginTop: '30px' }}>{t.system || "SİSTEM"}</p>
                        <div className={`menu-item ${activeTab === 'settings' ? 'active' : ''}`}
                            style={{ color: activeTab === 'settings' ? '#f87171' : 'white', borderColor: activeTab === 'settings' ? '#f87171' : 'transparent' }}
                            onClick={() => handleMenuClick('settings')}>
                            ⚙️ {t.settings || "Sistem Ayarları"}
                        </div>
                        <div className={`menu-item ${activeTab === 'status' ? 'active' : ''}`}
                            style={{ color: activeTab === 'status' ? '#f87171' : 'white', borderColor: activeTab === 'status' ? '#f87171' : 'transparent' }}
                            onClick={() => handleMenuClick('status')}>
                            📊 {t.admin_status || "Sunucu Durumu"}
                        </div>
                    </>
                ) : (
                    /* --- STANDART DASHBOARD MENÜSÜ --- */
                    <>
                        <div className="sidebar-label">{t.main_menu || "ANA MENÜ"}</div>
                        <div className={`menu-item ${activeTab === 'analiz' ? 'active' : ''}`} onClick={() => handleMenuClick('analiz')}>🔍 {t.analysis || "Analiz"}</div>
                        <div className={`menu-item ${activeTab === 'gecmis' ? 'active' : ''}`} onClick={() => handleMenuClick('gecmis')}>📊 {t.history || "Geçmiş"}</div>
                        <div className={`menu-item ${activeTab === 'favoriler' ? 'active' : ''}`} onClick={() => handleMenuClick('favoriler')}>💖 {t.favorites || "Favoriler"}</div>
                        <div className={`menu-item ${activeTab === 'inbox' ? 'active' : ''}`} onClick={() => handleMenuClick('inbox')}>📩 {t.inbox || "Mesajlar"}</div>
                        <div className={`menu-item ${activeTab === 'cop' ? 'active' : ''}`} onClick={() => handleMenuClick('cop')}>🗑️ {t.trash || "Son Silinenler"}</div>

                        <div className="sidebar-label" style={{ marginTop: '30px' }}>{t.system || "SİSTEM"}</div>
                        {userRole === 'admin' && (
                            <div className="menu-item" style={{ color: '#f87171', fontWeight: 'bold' }} onClick={() => handleMenuClick('admin')}>🛡️ {t.admin_panel || "Yönetim Paneli"}</div>
                        )}
                        <div className={`menu-item ${activeTab === 'ayarlar' ? 'active' : ''}`} onClick={() => handleMenuClick('ayarlar')}>⚙️ {t.settings || "Ayarlar"}</div>
                    </>
                )}

                {/* Ortak Hakkında Butonu - Admin Panelinde Gizle */}
                {!isAdminPage && (
                    <div className={`menu-item ${activeTab === 'about' ? 'active' : ''}`} onClick={() => handleMenuClick('about')}>
                        ℹ️ {t.about || "Hakkında"}
                    </div>
                )}
            </div>
        </div>
    );
}

export default Sidebar;