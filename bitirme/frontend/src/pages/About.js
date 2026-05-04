import React from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import { translations } from "../translations";
import "../App.css";

function About() {
  const navigate = useNavigate();
  const lang = localStorage.getItem("lang") || "tr";
  const t = translations[lang];
  const userRole = localStorage.getItem("userRole");
  const userName = localStorage.getItem("userName") || "Kullanıcı";

  const techStack = [
    { name: "FastAPI", desc: t.tech_fastapi, icon: "⚡" },
    { name: "React", desc: t.tech_react, icon: "⚛️" },
    { name: "MTCNN", desc: t.tech_mtcnn, icon: "👤" },
    { name: "TensorFlow", desc: t.tech_tf, icon: "🧠" },
    { name: "PostgreSQL", desc: t.tech_pg, icon: "🐘" },
  ];

  const steps = [
    { id: 1, title: t.step1_title, desc: t.step1_desc, icon: "📤" },
    { id: 2, title: t.step2_title, desc: t.step2_desc, icon: "🤖" },
    { id: 3, title: t.step3_title, desc: t.step3_desc, icon: "📄" },
  ];

  const team = [
    { name: "Tuana KINAHASAN", role: "Full Stack Developer", icon: "👩‍💻" },
    { name: "Feyza KARAOĞLU", role: "AI Specialist", icon: "👩‍💻" },
    { name: "Burcu AYGÜN", role: "Backend Developer", icon: "👩‍💻" },
  ];

  return (
    <div className="dashboard-layout">
      {/* SIDEBAR */}
      <Sidebar 
        activeTab="about" 
        userRole={userRole} 
        t={t} 
      />

      <div className="main-content">
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '2.2rem', color: 'var(--text-main)' }}>{t.about_title} <span style={{ color: '#a855f7' }}>{t.about_subtitle}</span></h1>
            <p style={{ color: 'var(--text-muted)', marginTop: '5px' }}>{t.welcome}, {userName} 👋</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <span style={{ color: '#4ade80', fontSize: '0.8rem' }}>● {t.api_online}</span>
            <button className="auth-tab" style={{ padding: '5px 15px', border: '1px solid #2d3748' }} onClick={() => { localStorage.clear(); navigate("/") }}>{t.logout}</button>
          </div>
        </header>

        {/* PROJE AMACI */}
        <section style={{ marginBottom: '60px' }}>
          <div className="stat-card" style={{ 
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(168, 85, 247, 0.1) 100%)',
            border: '1px solid rgba(168, 85, 247, 0.2)',
            padding: '40px'
          }}>
            <h2 style={{ color: '#a855f7', marginBottom: '20px' }}>{t.vision_title}</h2>
            <p style={{ fontSize: '1.1rem', lineHeight: '1.8', color: '#e2e8f0' }}>
              {t.vision_text}
            </p>
          </div>
        </section>

        {/* TEKNİK ALTYAPI */}
        <section style={{ marginBottom: '60px' }}>
          <h2 style={{ marginBottom: '30px', display: 'flex', alignItems: 'center', gap: '15px' }}>
            <span style={{ background: '#22d3ee', width: '10px', height: '30px', borderRadius: '5px' }}></span>
            {t.tech_title}
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
            {techStack.map((tech) => (
              <div key={tech.name} className="stat-card" style={{ 
                textAlign: 'center', 
                transition: '0.3s',
                background: 'rgba(21, 25, 33, 0.7)',
                backdropFilter: 'blur(10px)'
              }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '15px' }}>{tech.icon}</div>
                <h3 style={{ color: '#22d3ee', marginBottom: '10px' }}>{tech.name}</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{tech.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* NASIL ÇALIŞIR? */}
        <section style={{ marginBottom: '60px' }}>
          <h2 style={{ marginBottom: '30px', display: 'flex', alignItems: 'center', gap: '15px' }}>
            <span style={{ background: '#a855f7', width: '10px', height: '30px', borderRadius: '5px' }}></span>
            {t.how_it_works}
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', justifyContent: 'center', position: 'relative' }}>
            {steps.map((step, index) => (
              <React.Fragment key={step.id}>
                <div className="stat-card" style={{ 
                  flex: '1', 
                  minWidth: '250px', 
                  textAlign: 'center', 
                  padding: '30px',
                  position: 'relative',
                  borderTop: `4px solid ${index === 0 ? '#6366f1' : index === 1 ? '#a855f7' : '#ec4899'}`
                }}>
                  <div style={{ 
                    position: 'absolute', top: '-15px', left: '50%', transform: 'translateX(-50%)',
                    background: '#1e293b', border: '2px solid #374151', borderRadius: '50%',
                    width: '30px', height: '30px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 'bold', color: 'white'
                  }}>
                    {step.id}
                  </div>
                  <div style={{ fontSize: '2.5rem', margin: '15px 0' }}>{step.icon}</div>
                  <h3 style={{ marginBottom: '10px' }}>{step.title}</h3>
                  <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>{step.desc}</p>
                </div>
                {index < steps.length - 1 && (
                  <div style={{ display: 'flex', alignItems: 'center', fontSize: '2rem', color: '#374151', opacity: 0.5 }} className="step-arrow">
                    →
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </section>

        {/* GELİŞTİRİCİ EKİP */}
        <section style={{ marginBottom: '60px' }}>
          <h2 style={{ marginBottom: '30px', display: 'flex', alignItems: 'center', gap: '15px' }}>
            <span style={{ background: '#ec4899', width: '10px', height: '30px', borderRadius: '5px' }}></span>
            {t.dev_team}
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '30px' }}>
            {team.map((member) => (
              <div key={member.name} className="stat-card" style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '20px', 
                padding: '25px',
                borderLeft: '4px solid #ec4899'
              }}>
                <div style={{ 
                  width: '60px', height: '60px', borderRadius: '50%', background: '#1e293b', 
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' 
                }}>
                  {member.icon}
                </div>
                <div>
                  <h3 style={{ margin: 0 }}>{member.name}</h3>
                  <p style={{ margin: '5px 0 0 0', color: '#ec4899', fontWeight: 'bold', fontSize: '0.9rem' }}>{member.role}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SORUMLULUK REDDİ */}
        <footer style={{ marginTop: '40px' }}>
          <div style={{ 
            background: 'rgba(248, 113, 113, 0.05)', 
            border: '1px solid rgba(248, 113, 113, 0.2)', 
            borderRadius: '12px', 
            padding: '20px',
            display: 'flex',
            gap: '15px',
            alignItems: 'flex-start'
          }}>
            <span style={{ fontSize: '1.2rem' }}>⚠️</span>
            <div>
              <h4 style={{ margin: '0 0 5px 0', color: '#f87171' }}>{t.disclaimer_title}</h4>
              <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                {t.disclaimer_text}
              </p>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default About;
