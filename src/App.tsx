import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Review from './pages/Review';
import KnowledgeBase from './pages/KnowledgeBase';

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-navy-900 bg-grid-pattern bg-grid">
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/review" element={<Review />} />
            <Route path="/knowledge" element={<KnowledgeBase />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
};

export default App;
