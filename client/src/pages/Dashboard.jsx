import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../App';

export default function Dashboard() {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [enrolled, setEnrolled] = useState([]);
  const [personalizedRecs, setPersonalizedRecs] = useState([]);
  const [similarRecs, setSimilarRecs] = useState([]);
  const [skillGapRecs, setSkillGapRecs] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [similarSeedTitle, setSimilarSeedTitle] = useState('');

  // AI Study Copilot states
  const [messages, setMessages] = useState([
    { sender: 'ai', text: `Greetings, ${user?.name || 'Scholar'}! I am Aura, your active AI Study Copilot. How can I accelerate your pathway to becoming a ${user?.targetCareer || 'Full Stack Engineer'} today?` }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [aiTyping, setAiTyping] = useState(false);

  // Fetch dashboard APIs
  useEffect(() => {
    if (!token) return;

    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        const headers = { 'Authorization': `Bearer ${token}` };

        // 1. Fetch Enrolled Courses
        const enrollResponse = await fetch('/api/enrollments', { headers });
        const enrollData = await enrollResponse.json();
        setEnrolled(Array.isArray(enrollData) ? enrollData : []);

        // 2. Fetch Personalized Recommendations (Slot 1)
        const persResponse = await fetch('/api/recommendations/personalized?limit=4', { headers });
        const persData = await persResponse.json();
        setPersonalizedRecs(Array.isArray(persData) ? persData : []);

        // 3. Fetch Skill Gap Recommendations (Slot 3)
        const gapResponse = await fetch('/api/recommendations/skillgap?limit=4', { headers });
        const gapData = await gapResponse.json();
        setSkillGapRecs(Array.isArray(gapData) ? gapData : []);

        // 4. Fetch Similar Recommendations (Slot 2) based on the course they made the most progress in
        let similarSeedId = null;
        if (Array.isArray(enrollData) && enrollData.length > 0) {
          // Find active course with highest progress percent
          const sortedByProgress = [...enrollData].sort((a, b) => b.progress.percentComplete - a.progress.percentComplete);
          similarSeedId = sortedByProgress[0]?.course?.id;
          setSimilarSeedTitle(sortedByProgress[0]?.course?.title || '');
        }

        // If no enrollments exist, let's use the first personalized recommendation as the seed course for similar recs
        if (!similarSeedId && Array.isArray(persData) && persData.length > 0) {
          similarSeedId = persData[0]?._id;
          setSimilarSeedTitle(persData[0]?.title || '');
        }

        if (similarSeedId) {
          const simResponse = await fetch(`/api/recommendations/similar/${similarSeedId}?limit=4`, { headers });
          const simData = await simResponse.json();
          setSimilarRecs(Array.isArray(simData) ? simData : []);
        }

      } catch (err) {
        console.error('Error fetching dashboard endpoints:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [token]);

  // AI Study Copilot chat trigger
  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const userQuery = inputMessage.trim();
    setMessages(prev => [...prev, { sender: 'user', text: userQuery }]);
    setInputMessage('');
    setAiTyping(true);

    // Simulate AI thinking and responsive logic
    setTimeout(() => {
      let replyText = '';
      const queryLower = userQuery.toLowerCase();

      if (queryLower.includes('skill') || queryLower.includes('gap') || queryLower.includes('career')) {
        replyText = `Based on your profile target of **${user?.targetCareer}**, you are currently tracking key skills like: **${user?.skills.slice(0, 4).join(', ') || 'HTML/CSS, JS'}**. I recommend enrolling in courses under our *Skill Gap* analysis panel (e.g. cloud networks or prompt structures) to cover your outstanding competencies!`;
      } else if (queryLower.includes('react') || queryLower.includes('css') || queryLower.includes('frontend') || queryLower.includes('ui')) {
        replyText = "Excellent inquiry! To master frontend architecture, check out our **'Mastering React.js, Vite & Ultra Glassmorphism UI/UX'** course. It teaches modern React hooks, local state managers, and fluid micro-animations.";
      } else if (queryLower.includes('ai') || queryLower.includes('prompt') || queryLower.includes('llm') || queryLower.includes('gpt')) {
        replyText = "Fascinating domain! Master Large Language Models by studying **'Generative AI & LLM Prompt Engineering'**. It covers Attention matrices, few-shot tuning, RAG systems, and vector databases.";
      } else if (queryLower.includes('security') || queryLower.includes('cyber') || queryLower.includes('hack')) {
        replyText = "Network defense is paramount. I highly recommend enrolling in **'Cloud Infrastructure Security, Hardening & Zero-Trust'** or **'Cybersecurity Penetration Testing & Defense'** to learn about firewall logs, OWASP Top 10, and cryptography.";
      } else if (queryLower.includes('data') || queryLower.includes('pandas') || queryLower.includes('python')) {
        replyText = "Data analytics is the engine of AI. You should check out **'Applied Data Science, Pandas & Predictive AI Algorithms'** to master Pandas wrangling, statistics, and regressions.";
      } else {
        replyText = `That is a solid question! To solve this in the context of your **${user?.targetCareer}** roadmap, I suggest combining rigorous lesson watching with practical project implementation. Check out the custom courses recommended on your feed!`;
      }

      setMessages(prev => [...prev, { sender: 'ai', text: replyText }]);
      setAiTyping(false);
    }, 1200);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[75vh] bg-[#030712]">
        <div className="w-12 h-12 border-4 border-t-blue-500 border-r-transparent border-b-violet-500 border-l-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-gray-400 font-display animate-pulse text-sm">Synthesizing personal study space...</p>
      </div>
    );
  }

  const completedCount = enrolled.filter(e => e.status === 'COMPLETED').length;

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-12 relative">
      {/* ====================================================
          1. HEADER STUDENT COMPETENCY OVERVIEW
         ==================================================== */}
      <section className="glass-panel p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-500 to-violet-600 flex items-center justify-center font-display font-extrabold text-white text-2xl shadow-xl shadow-blue-500/10">
            {user?.name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-display font-extrabold text-white tracking-tight">Welcome, {user?.name}</h1>
              <span className="glass-badge-purple">Active Profile</span>
            </div>
            <p className="text-sm text-gray-400 mt-1">Target Path: <strong className="text-blue-400">{user?.targetCareer}</strong></p>
          </div>
        </div>

        {/* Global Competency Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6 text-center md:text-left border-t md:border-t-0 md:border-l border-white/5 pt-4 md:pt-0 md:pl-8">
          <div>
            <span className="block text-xs font-semibold text-gray-500 uppercase tracking-wider">Courses Enrolled</span>
            <span className="text-2xl font-display font-bold text-white mt-1 block">{enrolled.length}</span>
          </div>
          <div>
            <span className="block text-xs font-semibold text-gray-500 uppercase tracking-wider">Completed Pathways</span>
            <span className="text-2xl font-display font-bold text-emerald-400 mt-1 block">{completedCount}</span>
          </div>
          <div className="col-span-2 md:col-span-1">
            <span className="block text-xs font-semibold text-gray-500 uppercase tracking-wider">Acquired Competencies</span>
            <span className="text-sm font-semibold text-blue-400 mt-2 block truncate max-w-[180px]">{user?.skills.slice(0, 3).join(', ') || 'Basal Levels'}</span>
          </div>
        </div>
      </section>

      {/* ====================================================
          2. CORE LEARNING & COPILOT TWO-COLUMN LAYOUT
         ==================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT COLUMN: ACTIVE COURSE TRACKER */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-display font-bold text-white tracking-tight">Your Enrolled Courses</h2>
            <Link to="/courses" className="text-xs font-semibold text-blue-400 hover:underline">Explore More →</Link>
          </div>

          {enrolled.length === 0 ? (
            <div className="glass-panel p-10 rounded-2xl text-center space-y-4">
              <span className="text-4xl">📚</span>
              <h3 className="font-semibold text-white">No active enrollments detected.</h3>
              <p className="text-xs text-gray-400 max-w-sm mx-auto">Select interests and check out recommended channels on your feed to bootstrap your learning progress.</p>
              <Link to="/courses" className="inline-block glow-btn-primary text-xs mt-2">Explore Course Catalog</Link>
            </div>
          ) : (
            <div className="space-y-4">
              {enrolled.map((item) => (
                <div key={item.enrollmentId} className="glass-panel p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-5 glass-panel-hover">
                  <div className="flex items-center gap-4 w-full sm:w-auto">
                    <img 
                      src={item.course.thumbnailUrl} 
                      alt={item.course.title}
                      className="w-16 h-16 rounded-xl object-cover border border-white/5"
                    />
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-violet-400 uppercase tracking-wider">{item.course.level}</span>
                        {item.status === 'COMPLETED' && <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">PASSED</span>}
                      </div>
                      <h3 className="font-semibold text-sm text-white leading-snug">{item.course.title}</h3>
                      <p className="text-xs text-gray-400">{item.course.authorName}</p>
                    </div>
                  </div>

                  {/* Progress bar tracking and navigation */}
                  <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto border-t sm:border-t-0 border-white/5 pt-3 sm:pt-0">
                    <div className="text-left sm:text-right min-w-[100px]">
                      <span className="text-xs font-semibold text-gray-400">{item.progress.percentComplete}% Complete</span>
                      <div className="w-24 bg-gray-800 h-1.5 rounded-full mt-1.5 overflow-hidden">
                        <div 
                          className="bg-gradient-to-r from-blue-500 to-violet-500 h-full rounded-full transition-all duration-300"
                          style={{ width: `${item.progress.percentComplete}%` }}
                        ></div>
                      </div>
                    </div>

                    <Link 
                      to={`/player/${item.course.id}`} 
                      className={`glow-btn-primary !py-2 !px-4 text-xs font-semibold whitespace-nowrap ${item.status === 'COMPLETED' ? 'from-emerald-500 to-teal-500 hover:shadow-emerald-500/20' : ''}`}
                    >
                      {item.status === 'COMPLETED' ? 'Review Lessons' : item.progress.percentComplete === 0 ? 'Start Learning' : 'Resume Lesson'}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: AI STUDY COPILOT AGENT TERMINAL */}
        <div className="glass-panel p-5 rounded-2xl flex flex-col h-[400px] lg:h-[480px]">
          <div className="flex items-center justify-between pb-3 border-b border-white/5 mb-3">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 bg-blue-500 rounded-full animate-ping"></span>
              <h3 className="font-display font-extrabold text-sm text-white tracking-tight">AURA AI COPILOT</h3>
            </div>
            <span className="glass-badge text-[10px]">Study Agent</span>
          </div>

          {/* Messages Scroller */}
          <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin">
            {messages.map((m, idx) => (
              <div 
                key={idx} 
                className={`flex flex-col max-w-[85%] ${m.sender === 'user' ? 'ml-auto items-end' : 'items-start'}`}
              >
                <div 
                  className={`p-3 rounded-2xl text-xs leading-relaxed ${
                    m.sender === 'user' 
                      ? 'bg-blue-600 text-white rounded-tr-none' 
                      : 'bg-white/5 text-gray-200 border border-white/5 rounded-tl-none'
                  }`}
                  style={{ whiteSpace: 'pre-wrap' }}
                >
                  {m.text}
                </div>
              </div>
            ))}
            
            {aiTyping && (
              <div className="flex items-center gap-2 p-2.5 bg-white/5 border border-white/5 rounded-2xl rounded-tl-none max-w-[50px]">
                <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce"></div>
                <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce delay-100"></div>
                <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce delay-200"></div>
              </div>
            )}
          </div>

          {/* Text entry field */}
          <form onSubmit={handleSendMessage} className="mt-3 flex gap-2">
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Ask about AI, React, skill gap..."
              className="flex-1 glass-input !py-2 !px-3 text-xs"
            />
            <button type="submit" className="glow-btn-primary !py-2 !px-4 text-xs font-semibold">
              Send
            </button>
          </form>
        </div>
      </div>

      {/* ====================================================
          3. TRIPLE-TIER SYSTEM RECOMMENDATION ZONES
         ==================================================== */}
      
      {/* SLOT 1: PERSONALIZED CHANNELS ("FOR YOU FEED") */}
      <section className="space-y-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-display font-bold text-white tracking-tight">Personalized Channels</h2>
            <span className="glass-badge">Slot 1: Content Match</span>
          </div>
          <p className="text-xs text-gray-400">Courses tailored to match your selected interests: <strong className="text-blue-400">{user?.interests.join(', ')}</strong>.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {personalizedRecs.map((course) => (
            <CourseCard key={course._id} course={course} />
          ))}
        </div>
      </section>

      {/* SLOT 2: BEHAVIORAL PATHS ("BECAUSE YOU WATCHED...") */}
      {similarRecs.length > 0 && (
        <section className="space-y-6 border-t border-white/5 pt-8">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-display font-bold text-white tracking-tight">Because You Explored: <span className="text-violet-400 font-semibold">{similarSeedTitle}</span></h2>
              <span className="glass-badge-purple">Slot 2: Co-occurrence</span>
            </div>
            <p className="text-xs text-gray-400">Recommendations based on courses commonly co-enrolled by scholars looking at related topics.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {similarRecs.map((course) => (
              <CourseCard key={course._id} course={course} />
            ))}
          </div>
        </section>
      )}

      {/* SLOT 3: CAREER SYSTEM ALIGNMENT ("SKILL-GAP RECOMMENDATIONS") */}
      <section className="space-y-6 border-t border-white/5 pt-8">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-display font-bold text-white tracking-tight">Competency Gap Fillers</h2>
            <span className="bg-red-500/10 text-red-400 border border-red-500/20 glass-badge">Slot 3: Skill Gap</span>
          </div>
          <p className="text-xs text-gray-400">Courses suggested specifically to acquire the remaining target skills needed for a <strong className="text-blue-400">{user?.targetCareer}</strong> career path.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {skillGapRecs.map((course) => (
            <CourseCard key={course._id} course={course} />
          ))}
        </div>
      </section>

    </div>
  );
}

// Internal reusable Course Card component styled with luxury glassmorphism
function CourseCard({ course }) {
  return (
    <div className="glass-panel rounded-2xl overflow-hidden glass-panel-hover flex flex-col justify-between">
      <div>
        {/* Course Thumbnail Image */}
        <div className="relative h-36 w-full overflow-hidden border-b border-white/5">
          <img 
            src={course.thumbnailUrl} 
            alt={course.title}
            className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
          />
          <div className="absolute top-3 left-3">
            <span className="glass-badge-purple !bg-black/55 backdrop-blur-md">{course.level}</span>
          </div>
        </div>

        {/* Text descriptions */}
        <div className="p-4 space-y-2">
          <h3 className="font-semibold text-sm text-white line-clamp-2 leading-snug hover:text-blue-400 transition-colors">
            <Link to={`/courses/${course._id}`}>{course.title}</Link>
          </h3>
          <p className="text-[11px] text-gray-400 line-clamp-2 leading-relaxed">{course.subtitle || course.description}</p>
        </div>
      </div>

      {/* Skills list and Navigation buttons */}
      <div className="p-4 pt-0 space-y-3">
        <div className="flex flex-wrap gap-1">
          {course.skills.slice(0, 2).map((s, idx) => (
            <span key={idx} className="bg-white/5 text-gray-400 text-[9px] px-1.5 py-0.5 rounded border border-white/5 font-medium">{s}</span>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-white/5 pt-3">
          <span className="text-[10px] text-gray-500 font-medium">🧑‍🎓 {course.enrolledCount} enrolled</span>
          <Link to={`/courses/${course._id}`} className="text-xs text-blue-400 font-semibold hover:underline">
            View Syllabus →
          </Link>
        </div>
      </div>
    </div>
  );
}
