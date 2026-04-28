import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup"; 
import Dashboard from "./pages/Dashboard";
import AdminPanel from "./pages/AdminPanel";
import About from "./pages/About"; 
import "./App.css"; 

function App() {
  return (
    <Router>
      <Routes>
        {/* Ana giriş sayfası */}
        <Route path="/" element={<Login />} />
        
        {/* Kayıt olma sayfası */}
        <Route path="/signup" element={<Signup />} />
        
        {/* Tüm analiz, geçmiş ve sonuç işlemlerinin yapıldığı ana panel */}
        <Route path="/dashboard" element={<Dashboard />} />
        
        {/* Admin Yönetim Paneli */}
        <Route path="/admin-panel" element={<AdminPanel />} />
        
        {/* Hakkında Sayfası */}
        <Route path="/about" element={<About />} />
        
        {/* Not: Upload ve Result rotaları Dashboard içine entegre edildiği için buradan kaldırıldı */}
      </Routes>
    </Router>
  );
}

export default App;