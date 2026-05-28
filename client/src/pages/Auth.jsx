import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../App';

export default function Auth() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isLogin, setIsLogin] = useState(true);
  const [step, setStep] = useState(1); // For registration multi-step workflow (1: Basic fields, 2: Profile settings)
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Core Authentication states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Personalization settings states
  const [targetCareer, setTargetCareer] = useState('Full Stack Engineer');
  const [selectedInterests, setSelectedInterests] = useState([]);
  const [selectedSkills, setSelectedSkills] = useState([]);

  // Onboarding presets
  const careerOptions = [
    { title: 'Full Stack Engineer', icon: '💻', desc: 'React, Node.js, Express, MongoDB, REST APIs' },
    { title: 'AI & Machine Learning Engineer', icon: '🤖', desc: 'Python, PyTorch, Transformers, Deep Learning, Vector Stores' },
    { title: 'Cybersecurity Specialist', icon: '🛡️', desc: 'Linux, Networking, Pen-Testing, Cryptography, Cloud Audit' },
    { title: 'Data Scientist', icon: '📊', desc: 'SQL, Python Pandas, Statistics, Predictive Analytics' }
  ];

  const interestOptions = ['AI', 'Web Development', 'Cybersecurity', 'Data Science', 'Machine Learning', 'Prompt Engineering', 'Frontend', 'Backend', 'Ethical Hacking', 'Networking', 'Cloud'];
  const skillOptions = ['HTML/CSS', 'JavaScript', 'React', 'Node.js', 'Express', 'MongoDB', 'Python', 'SQL', 'Pandas', 'Linux', 'Networking', 'Cryptography'];

  const toggleInterest = (interest) => {
    setSelectedInterests(prev => 
      prev.includes(interest) ? prev.filter(i => i !== interest) : [...prev, interest]
    );
  };

  const toggleSkill = (skill) => {
    setSelectedSkills(prev => 
      prev.includes(skill) ? prev.filter(s => s !== skill) : [...prev, skill]
    );
  };

  // Submit operations
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const redirectPath = location.state?.from?.pathname || '/dashboard';

    if (isLogin) {
      // 1. Process Login REST Call
      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Authentication failed. Please verify credentials.');
        }

        login(data.user, data.token);
        navigate(redirectPath);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    } else {
      // Registration first step completion
      if (step === 1) {
        if (!name || !email || !password) {
          setError('Please fill in all standard identity fields.');
          setLoading(false);
          return;
        }
        setError('');
        setStep(2); // Progress to profiling customization selection
        setLoading(false);
      } else {
        // 2. Process Registration Complete REST Call
        try {
          const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name,
              email,
              password,
              targetCareer,
              interests: selectedInterests,
              skills: selectedSkills
            })
          });
          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || 'Registration failed. Try again.');
          }

          login(data.user, data.token);
          navigate(redirectPath);
        } catch (err) {
          setError(err.message);
        } finally {
          setLoading(false);
        }
      }
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center p-6 relative">
      {/* Visual Ambient Decorative Blob */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[350px] h-[350px] rounded-full bg-blue-500/10 blur-[80px] pointer-events-none animate-pulse-glow z-0"></div>

      <div className="w-full max-w-2xl glass-panel p-8 rounded-2xl relative z-10 shadow-2xl">
        {/* Header brand details */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-display font-extrabold tracking-tight bg-gradient-to-r from-white via-gray-100 to-gray-400 bg-clip-text text-transparent">
            {isLogin ? 'WELCOME BACK' : 'CREATE SCHOLAR PROFILE'}
          </h2>
          <p className="text-sm text-gray-400 mt-2">
            {isLogin 
              ? 'Access your personal AI-powered study dashboard and continue your path.' 
              : 'Deploy a customized recommender profile targeting high-demand career tracks.'}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-950/30 border border-red-500/30 text-red-400 text-sm font-semibold rounded-lg flex items-center gap-2">
            <span className="text-lg">⚠️</span> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* ====================================================
              1. LOGIN VIEW OR REGISTRATION BASIC STEP
             ==================================================== */}
          {isLogin || (!isLogin && step === 1) ? (
            <div className="space-y-5">
              {!isLogin && (
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full glass-input"
                  />
                </div>
              )}
              
              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@domain.com"
                  className="w-full glass-input"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full glass-input"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full glow-btn-primary py-3 font-semibold mt-4 text-center block"
              >
                {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Continue to Personalization Settings →'}
              </button>
            </div>
          ) : (
            /* ====================================================
                2. REGISTRATION STEP 2: INTEREST & CAREER PATHING
               ==================================================== */
            <div className="space-y-6">
              {/* 2A. TARGET CAREER PROFILE SELECTOR */}
              <div>
                <h3 className="text-sm font-bold font-display text-white uppercase tracking-wider mb-3">1. Select Target Career Track</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {careerOptions.map((c) => (
                    <div
                      key={c.title}
                      onClick={() => setTargetCareer(c.title)}
                      className={`p-4 rounded-xl border cursor-pointer transition-all ${
                        targetCareer === c.title
                          ? 'bg-blue-600/10 border-blue-500 shadow-md shadow-blue-500/10'
                          : 'bg-white/5 border-white/5 hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center gap-3 mb-1">
                        <span className="text-xl">{c.icon}</span>
                        <h4 className="font-semibold text-sm text-white">{c.title}</h4>
                      </div>
                      <p className="text-[10px] text-gray-400 leading-relaxed">{c.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2B. TOPIC INTEREST MULTI-BADGE SELECTOR */}
              <div>
                <h3 className="text-sm font-bold font-display text-white uppercase tracking-wider mb-3">2. Select Interests</h3>
                <div className="flex flex-wrap gap-2">
                  {interestOptions.map((interest) => (
                    <button
                      key={interest}
                      type="button"
                      onClick={() => toggleInterest(interest)}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all ${
                        selectedInterests.includes(interest)
                          ? 'bg-blue-500 text-white border-blue-400'
                          : 'bg-white/5 text-gray-400 border-white/5 hover:border-white/10 hover:text-white'
                      }`}
                    >
                      {interest}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2C. BASAL SKILLS PROFILE */}
              <div>
                <h3 className="text-sm font-bold font-display text-white uppercase tracking-wider mb-3">3. Acquired Skills Baselines</h3>
                <p className="text-[11px] text-gray-400 mb-2 leading-relaxed">Select any skills you are already familiar with. The recommender uses this to isolate and solve for missing Skill-Gaps.</p>
                <div className="flex flex-wrap gap-2">
                  {skillOptions.map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      onClick={() => toggleSkill(skill)}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all ${
                        selectedSkills.includes(skill)
                          ? 'bg-violet-600 text-white border-violet-500'
                          : 'bg-white/5 text-gray-400 border-white/5 hover:border-white/10 hover:text-white'
                      }`}
                    >
                      {skill}
                    </button>
                  ))}
                </div>
              </div>

              {/* Back & Submit triggers */}
              <div className="flex gap-4 pt-4 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="flex-1 glow-btn-secondary py-3 text-center"
                >
                  ← Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-[2] glow-btn-primary py-3 text-center"
                >
                  {loading ? 'Deploying Model...' : 'Finish Setup & Generate Dashboard'}
                </button>
              </div>
            </div>
          )}
        </form>

        {/* Toggle between Register and Login interfaces */}
        <div className="mt-8 pt-6 border-t border-white/5 text-center text-sm text-gray-400">
          {isLogin ? (
            <p>
              New scholar?{' '}
              <button
                type="button"
                onClick={() => { setIsLogin(false); setStep(1); setError(''); }}
                className="text-blue-400 hover:text-blue-300 font-semibold underline underline-offset-4"
              >
                Assemble a new account
              </button>
            </p>
          ) : (
            <p>
              Already registered?{' '}
              <button
                type="button"
                onClick={() => { setIsLogin(true); setError(''); }}
                className="text-blue-400 hover:text-blue-300 font-semibold underline underline-offset-4"
              >
                Sign in to your account
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
