import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../App';

export default function Player() {
  const { courseId } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);

  // Video playback states
  const [activeLessonIdx, setActiveLessonIdx] = useState(0);
  const [watchTimeSyncInterval, setWatchTimeSyncInterval] = useState(null);
  const videoRef = useRef(null);

  // Tabs toggle inside sidebar (syllabus list vs study copilot agent)
  const [activeTab, setActiveTab] = useState('syllabus'); // 'syllabus' | 'copilot'
  
  // AI Copilot inline chatbot states
  const [messages, setMessages] = useState([]);
  const [inputMsg, setInputMsg] = useState('');
  const [aiTyping, setAiTyping] = useState(false);

  // Final Quiz states
  const [showQuiz, setShowQuiz] = useState(false);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizScore, setQuizScore] = useState(null);
  const [quizPassed, setQuizPassed] = useState(false);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);

  // Fetch course and progress state
  useEffect(() => {
    if (!token) return;

    const fetchPlayerState = async () => {
      try {
        setLoading(true);
        const headers = { 'Authorization': `Bearer ${token}` };

        // 1. Fetch course details
        const courseRes = await fetch(`/api/courses/${courseId}`);
        const courseData = await courseRes.json();
        setCourse(courseData);

        // Initialize inline copilot messages context
        setMessages([
          { sender: 'ai', text: `Welcome to the study terminal for **${courseData.title}**. Ask me any theoretical or programming questions related to our active lessons!` }
        ]);

        // 2. Fetch student's progress details
        const progRes = await fetch(`/api/progress/${courseId}`, { headers });
        const progData = await progRes.json();
        setProgress(progData);

        // Set active lesson to first uncompleted lesson
        if (progData && progData.completedLessons && courseData.lessons) {
          const firstUncompletedIdx = courseData.lessons.findIndex(
            l => !progData.completedLessons.includes(l._id)
          );
          if (firstUncompletedIdx !== -1) {
            setActiveLessonIdx(firstUncompletedIdx);
          }
        }
      } catch (err) {
        console.error('Failed to sync player console state:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchPlayerState();
  }, [courseId, token]);

  // Synchronize watch duration timeline telemetry
  const handleVideoTimeUpdate = () => {
    if (!videoRef.current || !progress) return;
    const currentTime = Math.round(videoRef.current.currentTime);
    const duration = videoRef.current.duration;
    
    // Auto mark complete once 90% is watched
    if (duration && (currentTime / duration) >= 0.9) {
      const activeLessonId = course.lessons[activeLessonIdx]._id;
      if (!progress.completedLessons.includes(activeLessonId)) {
        triggerSyncProgress(activeLessonId, currentTime, true);
      }
    }
  };

  // Trigger REST sync call for progress
  const triggerSyncProgress = async (lessonId, secondsWatched, isCompleted) => {
    if (!token) return;
    try {
      const response = await fetch(`/api/progress/${courseId}/lesson/${lessonId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ secondsWatched, isCompleted })
      });
      const data = await response.json();

      if (response.ok) {
        setProgress(prev => ({
          ...prev,
          percentComplete: data.percentComplete,
          completedLessons: data.completedLessons
        }));

        // Log interaction views telemetry
        if (isCompleted) {
          fetch('/api/interactions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
            body: JSON.stringify({ courseId, event: 'finish_lesson', meta: { lessonId } })
          }).catch(() => {});
        }
      }
    } catch (err) {
      console.warn('Telemetry progress sync interrupted (silenced):', err);
    }
  };

  // Toggle checklist complete
  const handleToggleLessonComplete = (lessonId, isCurrentlyCompleted) => {
    triggerSyncProgress(lessonId, 0, !isCurrentlyCompleted);
  };

  // Quiz submission calculations
  const handleQuizSubmit = async (e) => {
    e.preventDefault();
    if (!token || submittingQuiz) return;
    
    setSubmittingQuiz(true);
    let correctCount = 0;
    
    course.quizzes.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.answerIndex) {
        correctCount += 1;
      }
    });

    const scorePct = Math.round((correctCount / course.quizzes.length) * 100);

    try {
      const response = await fetch(`/api/progress/${courseId}/quiz`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ scorePct })
      });
      const data = await response.json();

      setQuizScore(data.quizScore);
      setQuizPassed(data.quizPassed);
      setProgress(prev => ({
        ...prev,
        quizPassed: data.quizPassed,
        quizScore: data.quizScore
      }));

    } catch (err) {
      alert('Quiz transaction failed: ' + err.message);
    } finally {
      setSubmittingQuiz(false);
    }
  };

  // Inline AI Study Copilot Chat Handlers
  const handleSendInlineMsg = (e) => {
    e.preventDefault();
    if (!inputMsg.trim()) return;

    const query = inputMsg.trim();
    setMessages(prev => [...prev, { sender: 'user', text: query }]);
    setInputMsg('');
    setAiTyping(true);

    setTimeout(() => {
      let reply = '';
      const queryLower = query.toLowerCase();
      const activeLesson = course?.lessons[activeLessonIdx];

      if (queryLower.includes('explain') || queryLower.includes('help') || queryLower.includes('stuck')) {
        reply = `Certainly! We are currently studying: **${activeLesson?.title}**. In the context of this lesson, you should focus on understanding the key markdown structures outlined in the notes tab below the video, focusing on concrete parameters. Let me know if a specific coding concept is blocking you!`;
      } else if (queryLower.includes('code') || queryLower.includes('example') || queryLower.includes('javascript') || queryLower.includes('python')) {
        reply = "Here is an elite, fully functional coding snippet relevant to your learning pathway:\n\n```javascript\n// Async telemetry tracker\nasync function syncTerminal(route, payload) {\n  const res = await fetch(`/api/progress/\${route}`, {\n    method: 'POST',\n    headers: { 'Content-Type': 'application/json' },\n    body: JSON.stringify(payload)\n  });\n  return res.json();\n}\n```";
      } else {
        reply = `Awesome question regarding **${activeLesson?.title}**! To master this, I suggest compiling the code locally on your environment and noting down key runtime observations. Let me know how else I can support your career pathing!`;
      }

      setMessages(prev => [...prev, { sender: 'ai', text: reply }]);
      setAiTyping(false);
    }, 1000);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#030712]">
        <div className="w-12 h-12 border-4 border-t-blue-500 border-r-transparent border-b-violet-500 border-l-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-gray-400 font-display animate-pulse text-sm">Opening full screen cinema terminal...</p>
      </div>
    );
  }

  const activeLesson = course.lessons[activeLessonIdx];
  const percentComplete = progress?.percentComplete || 0;
  const isFinishedAllVideos = percentComplete === 100;

  return (
    <div className="min-h-screen bg-[#030712] text-gray-200 flex flex-col lg:flex-row h-screen overflow-hidden">
      
      {/* ====================================================
          COLUMN 1: THEATER SCREEN PLAYER (LEFT COLUMN - SCROLLS)
         ==================================================== */}
      <div className="flex-1 flex flex-col overflow-y-auto h-full scrollbar-thin">
        {/* Cinema Video Header */}
        <div className="bg-[#090d16] px-6 py-4 flex items-center justify-between border-b border-white/5 shrink-0">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="text-gray-400 hover:text-white font-semibold text-xs flex items-center gap-1">
              ← Exit Terminal
            </Link>
            <span className="text-gray-600">|</span>
            <h1 className="font-display font-extrabold text-sm text-white tracking-tight truncate max-w-[300px] md:max-w-[450px]">
              {course.title}
            </h1>
          </div>
          <span className="text-xs text-blue-400 font-semibold">{percentComplete}% Watched</span>
        </div>

        {/* Cinematic Video container */}
        <div className="relative aspect-video w-full bg-black shrink-0 border-b border-white/5">
          {activeLesson ? (
            <video
              ref={videoRef}
              src={activeLesson.videoUrl}
              controls
              onTimeUpdate={handleVideoTimeUpdate}
              className="w-full h-full object-contain"
            ></video>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center space-y-3 bg-[#080c14]">
              <span className="text-3xl">🎥</span>
              <p className="text-xs text-gray-400">All lectures complete. Start your final quiz in the sidebar!</p>
            </div>
          )}
        </div>

        {/* Lesson descriptions and Notes tab */}
        <div className="p-6 space-y-6">
          {activeLesson ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <span className="text-[10px] font-bold text-blue-400 uppercase tracking-widest block mb-1">PART {activeLesson.order} OF {course.lessons.length}</span>
                  <h2 className="text-xl font-display font-bold text-white tracking-tight">{activeLesson.title}</h2>
                </div>
                <button
                  onClick={() => handleToggleLessonComplete(activeLesson._id, progress?.completedLessons.includes(activeLesson._id))}
                  className={`glow-btn-secondary !py-2 !px-4 text-xs font-semibold whitespace-nowrap ${
                    progress?.completedLessons.includes(activeLesson._id) 
                      ? 'border-emerald-500/30 text-emerald-400 hover:text-emerald-300' 
                      : 'hover:border-blue-500/30 hover:text-blue-400'
                  }`}
                >
                  {progress?.completedLessons.includes(activeLesson._id) ? '✓ Completed' : 'Mark Completed'}
                </button>
              </div>

              {/* MD NOTES RENDER */}
              <div className="p-5 bg-white/[0.02] border border-white/5 rounded-2xl space-y-4 leading-relaxed font-sans text-xs text-gray-300">
                <h3 className="text-sm font-bold font-display text-white uppercase tracking-wider border-b border-white/5 pb-2">Lecture Reference Notes</h3>
                <div 
                  className="prose prose-invert max-w-none space-y-3"
                  dangerouslySetInnerHTML={{ __html: activeLesson.contentMd.replace(/\n/g, '<br/>') }}
                ></div>
              </div>
            </div>
          ) : (
            <div className="p-6 bg-white/[0.02] border border-white/5 rounded-2xl text-center space-y-3">
              <span className="text-4xl block">🎓</span>
              <h3 className="font-semibold text-white">Course Video Iterations Exhausted.</h3>
              <p className="text-xs text-gray-400">You have completed 100% of the video syllabus modules. Proceed to the Final Exam Quiz in the sidebar to release your Graduation Certification!</p>
            </div>
          )}
        </div>
      </div>

      {/* ====================================================
          COLUMN 2: DETAILED SYLLABUS, QUIZZES, CERTIFICATES (RIGHT COLUMN)
         ==================================================== */}
      <div className="w-full lg:w-96 bg-[#090d16] border-t lg:border-t-0 lg:border-l border-white/5 flex flex-col h-full overflow-hidden shrink-0">
        
        {/* Toggle headers tabs */}
        <div className="flex border-b border-white/5 shrink-0">
          <button
            onClick={() => { setActiveTab('syllabus'); setShowQuiz(false); }}
            className={`flex-1 py-4 text-xs font-bold font-display uppercase tracking-wider text-center border-b-2 transition-all ${
              activeTab === 'syllabus' && !showQuiz
                ? 'border-blue-500 text-white bg-white/[0.02]'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            Syllabus
          </button>
          <button
            onClick={() => { setActiveTab('copilot'); setShowQuiz(false); }}
            className={`flex-1 py-4 text-xs font-bold font-display uppercase tracking-wider text-center border-b-2 transition-all ${
              activeTab === 'copilot'
                ? 'border-blue-500 text-white bg-white/[0.02]'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            AURA AI
          </button>
        </div>

        {/* ==========================================
            TAB VIEW 1: SYLLABUS SECTOR & EXAM UNLOCKER
           ========================================== */}
        {activeTab === 'syllabus' && (
          <div className="flex-1 overflow-y-auto p-5 space-y-6 scrollbar-thin">
            
            {/* GRADUATION CERTIFICATE POPUP (IF QUIZ PASSED) */}
            {progress?.quizPassed ? (
              <div className="glass-panel p-5 rounded-2xl bg-gradient-to-br from-violet-950/20 to-blue-950/20 border border-violet-500/35 space-y-4 text-center animate-bounce-short shadow-2xl shadow-violet-500/10">
                <span className="text-4xl block animate-pulse">🏆</span>
                <h3 className="font-display font-extrabold text-sm text-white tracking-tight uppercase">COURSE GRADUATE UNLOCKED</h3>
                <p className="text-[10px] text-gray-400 leading-relaxed">
                  Congratulations! You passed the credential test with a score of **{progress.quizScore}%**. Below is your official learning record.
                </p>

                {/* Micro Certificate Display */}
                <div className="p-4 bg-black/60 border border-white/10 rounded-xl space-y-2 text-left relative overflow-hidden font-display">
                  <div className="absolute -top-6 -right-6 w-16 h-16 rounded-full bg-violet-500/10 blur-xl"></div>
                  <span className="text-[8px] uppercase tracking-widest text-violet-400 font-bold">AuraLearn AI Credential</span>
                  <h4 className="text-[10px] font-extrabold text-white leading-tight uppercase mt-1">{course.title}</h4>
                  <div className="flex justify-between items-center text-[7px] text-gray-500 pt-2 border-t border-white/5 mt-2">
                    <span>GRADUATE: {user?.name.toUpperCase()}</span>
                    <span>VERIFIED 2026</span>
                  </div>
                </div>

                <button
                  onClick={() => window.print()}
                  className="w-full glow-btn-primary !py-2 text-[10px] uppercase font-bold"
                >
                  Print Certificate
                </button>
              </div>
            ) : isFinishedAllVideos ? (
              /* EXAM UNLOCK PANEL WRAPPER */
              <div className="glass-panel p-5 rounded-2xl bg-gradient-to-br from-blue-950/20 to-violet-950/20 border border-blue-500/30 text-center space-y-3">
                <span className="text-4xl block">📝</span>
                <h3 className="font-semibold text-sm text-white">Final Credential Test Unlocked!</h3>
                <p className="text-[10px] text-gray-400 leading-relaxed">You have finalized all syllabus video assets. Unlock your graduation record by taking the contextual Multiple Choice test.</p>
                <button
                  onClick={() => setShowQuiz(true)}
                  className="w-full glow-btn-primary !py-2 text-xs font-semibold"
                >
                  Start Final Quiz Exam
                </button>
              </div>
            ) : (
              /* SYLLABUS METRIC TRACKER */
              <div className="p-4 bg-white/5 border border-white/5 rounded-2xl space-y-2">
                <span className="block text-xs font-bold text-gray-400 uppercase tracking-wider">Video Milestones Progression</span>
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span>{progress?.completedLessons.length} of {course.lessons.length} complete</span>
                  <span>{percentComplete}%</span>
                </div>
                <div className="w-full bg-gray-800 h-1.5 rounded-full overflow-hidden mt-1">
                  <div 
                    className="bg-blue-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${percentComplete}%` }}
                  ></div>
                </div>
              </div>
            )}

            {/* SHOW ACTIVE MC QUIZ COMPONENT */}
            {showQuiz && course.quizzes.length > 0 ? (
              <form onSubmit={handleQuizSubmit} className="glass-panel p-5 rounded-2xl space-y-6 animate-slide-up">
                <div className="flex items-center justify-between pb-2 border-b border-white/5">
                  <h3 className="font-semibold text-xs text-white uppercase tracking-wider">Course Credential Exam</h3>
                  <button 
                    type="button" 
                    onClick={() => setShowQuiz(false)} 
                    className="text-xs text-gray-500 hover:text-white"
                  >
                    Cancel
                  </button>
                </div>

                {course.quizzes.map((q, qIdx) => (
                  <div key={qIdx} className="space-y-2">
                    <p className="text-xs font-semibold text-white leading-normal">{qIdx + 1}. {q.question}</p>
                    <div className="space-y-1.5">
                      {q.options.map((opt, oIdx) => (
                        <label 
                          key={oIdx} 
                          className={`flex items-center gap-2.5 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                            selectedAnswers[qIdx] === oIdx
                              ? 'bg-blue-500/10 border-blue-500 text-white'
                              : 'bg-white/5 border-transparent text-gray-400 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`quiz-q-${qIdx}`}
                            checked={selectedAnswers[qIdx] === oIdx}
                            onChange={() => setSelectedAnswers(prev => ({ ...prev, [qIdx]: oIdx }))}
                            className="hidden"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}

                <button
                  type="submit"
                  disabled={submittingQuiz}
                  className="w-full glow-btn-primary !py-2.5 text-xs font-semibold"
                >
                  {submittingQuiz ? 'Evaluating Answers...' : 'Submit Answers'}
                </button>
              </form>
            ) : (
              /* LESSON LIST CHECKLIST */
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest block mb-1">LECTURES SEQUENCE</h3>
                <div className="space-y-2.5">
                  {course.lessons.map((lesson, idx) => {
                    const isCompleted = progress?.completedLessons.includes(lesson._id);
                    const isActive = idx === activeLessonIdx;

                    return (
                      <div 
                        key={lesson._id}
                        onClick={() => { setActiveLessonIdx(idx); setShowQuiz(false); }}
                        className={`p-3.5 rounded-xl border flex items-center justify-between gap-4 cursor-pointer transition-all ${
                          isActive 
                            ? 'bg-blue-600/10 border-blue-500/60 shadow-lg shadow-blue-500/5' 
                            : 'bg-white/5 border-transparent hover:border-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          {/* Complete Checkbox */}
                          <div 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleLessonComplete(lesson._id, isCompleted);
                            }}
                            className={`w-4 h-4 rounded flex items-center justify-center border transition-all ${
                              isCompleted 
                                ? 'bg-emerald-500 border-emerald-400 text-white' 
                                : 'border-gray-600 hover:border-white'
                            }`}
                          >
                            {isCompleted && <span className="text-[10px] font-bold">✓</span>}
                          </div>
                          <div>
                            <span className="text-[9px] text-gray-500 font-bold block">PART {lesson.order}</span>
                            <span className="text-xs font-semibold text-white leading-tight line-clamp-1">{lesson.title}</span>
                          </div>
                        </div>

                        <span className="text-[10px] text-gray-500 font-semibold">{Math.round(lesson.durationS / 60)}m</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          </div>
        )}

        {/* ==========================================
            TAB VIEW 2: AI STUDY AGENT CHAT
           ========================================== */}
        {activeTab === 'copilot' && (
          <div className="flex-1 flex flex-col overflow-hidden p-5 h-full">
            {/* Chat Messages */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-1 scrollbar-thin">
              {messages.map((m, idx) => (
                <div 
                  key={idx} 
                  className={`flex flex-col max-w-[85%] ${m.sender === 'user' ? 'ml-auto items-end' : 'items-start'}`}
                >
                  <div 
                    className={`p-3 rounded-2xl text-[11px] leading-relaxed ${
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
                <div className="flex items-center gap-1.5 p-2 bg-white/5 border border-white/5 rounded-xl rounded-tl-none max-w-[45px]">
                  <div className="w-1 h-1 bg-blue-400 rounded-full animate-bounce"></div>
                  <div className="w-1 h-1 bg-blue-400 rounded-full animate-bounce delay-100"></div>
                  <div className="w-1 h-1 bg-blue-400 rounded-full animate-bounce delay-200"></div>
                </div>
              )}
            </div>

            {/* Input field */}
            <form onSubmit={handleSendInlineMsg} className="mt-3 flex gap-2">
              <input
                type="text"
                value={inputMsg}
                onChange={(e) => setInputMsg(e.target.value)}
                placeholder="Ask about active concepts..."
                className="flex-1 glass-input !py-2 !px-3 text-[11px]"
              />
              <button type="submit" className="glow-btn-primary !py-2 !px-3 text-xs font-semibold">
                Send
              </button>
            </form>
          </div>
        )}

      </div>
    </div>
  );
}
