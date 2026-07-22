import React from 'react';
import HeroSection from '../sections/HeroSection';
import AboutSection from '../sections/AboutSection';
import FeaturesSection from '../sections/FeaturesSection';
import FAQSection from '../sections/FAQSection';

const Home: React.FC = () => {
  return (
    <div className="bg-white text-brand-dark font-sans selection:bg-brand-dark selection:text-white overflow-y-scroll h-screen snap-y snap-mandatory scroll-smooth">
      <HeroSection />
      <AboutSection />
      <FeaturesSection />
      <FAQSection />
    </div>
  );
};

export default Home;