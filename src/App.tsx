import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Review from './pages/Review';
import KnowledgeBase from './pages/KnowledgeBase';

const App: React.FC = () => {
  return (
    <BrowserRouter>
      {/* Full bleed layout */}
      <div className="min-h-screen bg-white flex flex-col font-sans text-brand-dark overflow-x-hidden">
        <Navbar />
        
        {/* Main Content Area */}
        <main className="flex-1 w-full">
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