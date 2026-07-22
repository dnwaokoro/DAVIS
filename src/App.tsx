import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import Review from './pages/Review';
import KnowledgeBase from './pages/KnowledgeBase';

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-white flex flex-col font-sans text-brand-dark overflow-x-hidden">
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