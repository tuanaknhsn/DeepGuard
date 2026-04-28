import { useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import Dashboard from "./pages/Dashboard";
import "./App.css"; // Global stillerin her yerde geçerli olması için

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

        {/* Not: Upload ve Result rotaları Dashboard içine entegre edildiği için buradan kaldırıldı */}
      </Routes>
    </Router>
  );
}

export default App;