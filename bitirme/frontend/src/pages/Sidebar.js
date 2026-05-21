import { useNavigate, useLocation } from "react-router-dom";

function Sidebar({ activeTab, setActiveTab, userRole, t = {} }) {
    const navigate = useNavigate();
    const location = useLocation();
    const isAdminPage = location.pathname === "/admin-panel";

    const menuItems = isAdminPage ? [
        { id: 'dashboard', label: t.admin_management || "YÖNETİM", icon: '📊' },
        { id: 'users', label: t.admin_users || "Kullanıcılar", icon: '👥' },
        { id: 'analyses', label: t.admin_analyses || "Sistem Analizleri", icon: '🔍' },
        { id: 'inbox', label: t.admin_inbox || "Gelen Kutusu", icon: '📩' },
        { id: 'status', label: t.admin_status || "Sunucu Durumu", icon: '⚡' },
        { id: 'settings', label: t.settings || "Sistem Ayarları", icon: '⚙️' },
    ] : [
        { id: 'analiz', label: t.analysis || "Analiz", icon: '🛡️' },
        { id: 'gecmis', label: t.history || "Geçmiş", icon: '📜' },
        { id: 'favoriler', label: t.favorites || "Favoriler", icon: '❤️' },
        { id: 'inbox', label: t.inbox || "Mesajlar", icon: '📩' },
        { id: 'cop', label: t.trash || "Son Silinenler", icon: '🗑️' },
        { id: 'about', label: t.about || "Hakkında", icon: 'ℹ️' },
        ...(userRole === 'admin' ? [{ id: 'admin', label: t.admin_panel || "Yönetim Paneli", icon: '🛡️' }] : []),
        { id: 'ayarlar', label: t.settings || "Ayarlar", icon: '⚙️' },
    ];

    const handleMenuClick = (tabName) => {
        if (tabName === "about") {
            navigate("/about");
        } else if (tabName === "admin") {
            navigate("/admin-panel");
        } else if (tabName === "dashboard_return") {
            navigate("/dashboard");
        } else {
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
        <div className="sidebar">
            <div className="logo-section" style={{ marginBottom: '50px', padding: '0 10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div className="logo-icon" style={{ 
                        background: isAdminPage ? 'var(--admin-accent)' : 'var(--primary)',
                        padding: '10px', borderRadius: '12px', fontSize: '1.2rem',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        width: '40px', height: '40px', boxSizing: 'border-box'
                    }}>🛡️</div>
                    <div>
                        <div style={{ fontWeight: '800', fontSize: '1.1rem', letterSpacing: '1px' }}>DEEPGUARD</div>
                        <div style={{ fontSize: '0.65rem', color: isAdminPage ? 'var(--admin-accent)' : 'var(--primary)', fontWeight: 'bold' }}>
                            {isAdminPage ? 'ADMIN PORTAL' : 'AI ANALYSIS'}
                        </div>
                    </div>
                </div>
            </div>

            <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {menuItems.map(item => (
                    <div 
                        key={item.id}
                        className={`menu-item ${activeTab === item.id ? 'active' : ''}`}
                        onClick={() => handleMenuClick(item.id)}
                        style={{
                            padding: '14px 18px',
                            borderRadius: '12px',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            transition: '0.3s',
                            background: activeTab === item.id ? 'rgba(99, 102, 241, 0.1)' : 'transparent',
                            color: activeTab === item.id ? (isAdminPage ? 'var(--admin-accent)' : 'var(--primary)') : 'var(--text-muted)',
                            borderLeft: activeTab === item.id ? `4px solid ${isAdminPage ? 'var(--admin-accent)' : 'var(--primary)'}` : '4px solid transparent'
                        }}
                    >
                        <span>{item.icon}</span>
                        <span style={{ fontWeight: activeTab === item.id ? '700' : '500' }}>{item.label}</span>
                    </div>
                ))}
            </nav>

            {isAdminPage && (
                <button 
                    onClick={() => handleMenuClick('dashboard_return')}
                    style={{ marginTop: 'auto', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border)', color: 'white', padding: '12px', borderRadius: '12px', cursor: 'pointer' }}
                >
                    🔙 {t.admin_return || "Dashboard'a Dön"}
                </button>
            )}
        </div>
    );
}

export default Sidebar;