import { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import Dashboard from "./pages/Dashboard";
import AdminPanel from "./pages/AdminPanel";
import About from "./pages/About"; 
import "./App.css"; 

function App() {
  // Uygulama ilk açıldığında localStorage'daki temayı uygula
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "light") {
      document.body.classList.add("light-mode");
    } else {
      document.body.classList.remove("light-mode");
    }
  }, []);

  return (
    <Router>
      <Routes>
        {/* Ana giriş sayfası */}
        <Route path="/" element={<Login />} />

        {/* Kayıt olma sayfası */}
        <Route path="/signup" element={<Signup />} />

        {/* Şifremi Unuttum sayfası */}
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* Tüm analiz, geçmiş ve sonuç işlemlerinin yapıldığı ana panel */}
        <Route path="/dashboard" element={<Dashboard />} />
<<<<<<< HEAD

=======
        
        {/* Admin Yönetim Paneli */}
        <Route path="/admin-panel" element={<AdminPanel />} />
        
        {/* Hakkında Sayfası */}
        <Route path="/about" element={<About />} />
        
>>>>>>> f6f91125155331b7305a3cfabb0004abef477c3a
        {/* Not: Upload ve Result rotaları Dashboard içine entegre edildiği için buradan kaldırıldı */}
      </Routes>
    </Router>
  );
}

export default App;