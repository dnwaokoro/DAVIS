import React from 'react';
import DocumentUploader from '../components/DocumentUploader';
import { Link } from 'react-router-dom';
import { Gavel, BookOpen, Shield, ChevronRight } from 'lucide-react';

const Home: React.FC = () => {
  const handleUpload = (file: File) => {
    console.log('File uploaded:', file.name);
    // In a real app, this would trigger the upload and redirect to review
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-navy-600 bg-navy-900/80 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
            {/* Left: Copy */}
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-gold/20 bg-gold/10 px-3 py-1 text-xs font-medium uppercase tracking-wider text-gold">
                AI-Powered Citation Review
              </div>
              <h1 className="font-serif text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl">
                Review Legal Citations
                <span className="block text-gold">With Confidence</span>
              </h1>
              <p className="mt-6 max-w-lg text-lg text-cream/70">
                Upload your legal document and let AI extract, verify, and analyze every citation.
                Get transparent explanations, confidence scores, and relevant excerpts — so you
                can focus on the arguments that matter.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <Link to="/knowledge" className="btn-secondary">
                  <BookOpen className="h-4 w-4" />
                  Explore Knowledge Bank
                </Link>
              </div>
            </div>

            {/* Right: Upload Card */}
            <div className="card">
              <h2 className="font-serif text-xl font-bold text-white">Upload Your Document</h2>
              <p className="mt-1 text-sm text-cream/60">PDF, DOCX, or TXT files supported</p>
              <div className="mt-6">
                <DocumentUploader onUpload={handleUpload} />
              </div>
              <div className="mt-4 flex items-center gap-4 text-xs text-cream/50">
                <div className="flex items-center gap-1">
                  <Shield className="h-3 w-3 text-gold" />
                  <span>Secure & Private</span>
                </div>
                <div className="flex items-center gap-1">
                  <Gavel className="h-3 w-3 text-gold" />
                  <span>Bluebook Compliant</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h2 className="font-serif text-3xl font-bold text-white">How SoundCite Works</h2>
            <p className="mt-3 text-cream/60">Three steps to more accurate legal writing</p>
          </div>

          <div className="mt-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {/* Step 1 */}
            <div className="card text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold/10">
                <span className="font-serif text-xl font-bold text-gold">1</span>
              </div>
              <h3 className="mt-4 font-serif text-lg font-bold text-white">Upload Document</h3>
              <p className="mt-2 text-sm text-cream/60">
                Drop your legal brief, memo, or article into SoundCite. We accept PDF, DOCX, and TXT formats.
              </p>
            </div>

            {/* Step 2 */}
            <div className="card text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold/10">
                <span className="font-serif text-xl font-bold text-gold">2</span>
              </div>
              <h3 className="mt-4 font-serif text-lg font-bold text-white">AI Analysis</h3>
              <p className="mt-2 text-sm text-cream/60">
                Our platform extracts citations, verifies formatting, retrieves cited authorities,
                and analyzes whether cases support your arguments.
              </p>
            </div>

            {/* Step 3 */}
            <div className="card text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold/10">
                <span className="font-serif text-xl font-bold text-gold">3</span>
              </div>
              <h3 className="mt-4 font-serif text-lg font-bold text-white">Review Results</h3>
              <p className="mt-2 text-sm text-cream/60">
                Get transparent explanations, confidence scores, and relevant excerpts to identify
                citations that need further review.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-t border-navy-600 py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="font-serif text-3xl font-bold text-white">
            Ready to Improve Your Legal Writing?
          </h2>
          <p className="mt-4 text-lg text-cream/60">
            SoundCite makes high-quality legal citation review accessible for students and court staff.
          </p>
          <div className="mt-8">
            <button className="btn-primary text-lg px-8 py-4">
              Get Started Free
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
