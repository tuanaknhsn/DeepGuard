import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Singup from "./pages/Singup"; 
import Dashboard from "./pages/Dashboard";
import "./App.css"; // Global stillerin her yerde geçerli olması için

function App() {
  return (
    <Router>
      <Routes>
        {/* Ana giriş sayfası */}
        <Route path="/" element={<Login />} />
        
        {/* Kayıt olma sayfası */}
        <Route path="/singup" element={<Singup />} />
        
        {/* Tüm analiz, geçmiş ve sonuç işlemlerinin yapıldığı ana panel */}
        <Route path="/dashboard" element={<Dashboard />} />
        
        {/* Not: Upload ve Result rotaları Dashboard içine entegre edildiği için buradan kaldırıldı */}
      </Routes>
    </Router>
  );
}

export default App;