import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../App';

export default function CourseDetail() {
  const { id } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [enrollmentStatus, setEnrollmentStatus] = useState('');
  
  // Review posting states
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const [postingReview, setPostingReview] = useState(false);
  const [reviewError, setReviewError] = useState('');

  // Fetch course and enrollment state on load
  useEffect(() => {
    const fetchCourseDetails = async () => {
      try {
        setLoading(true);
        const headers = token ? { 'Authorization': `Bearer ${token}` } : {};

        // Fetch Course Details
        const response = await fetch(`/api/courses/${id}`);
        const data = await response.json();
        setCourse(data);

        // Fetch Enrollments to verify state
        if (token) {
          const enrollResponse = await fetch('/api/enrollments', { headers });
          const enrollData = await enrollResponse.json();
          if (Array.isArray(enrollData)) {
            const found = enrollData.find(e => e.course.id === id);
            if (found) {
              setIsEnrolled(true);
              setEnrollmentStatus(found.status);
            }
          }

          // Log implicit view interaction
          await fetch('/api/interactions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...headers },
            body: JSON.stringify({ courseId: id, event: 'view' })
          });
        }
      } catch (err) {
        console.error('Failed to load course details:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchCourseDetails();
  }, [id, token]);

  // One-click enrollment trigger
  const handleEnroll = async () => {
    if (!token) {
      navigate('/auth');
      return;
    }

    try {
      const response = await fetch(`/api/courses/${id}/enroll`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Enrollment transaction aborted.');
      }

      setIsEnrolled(true);
      setEnrollmentStatus('ACTIVE');
      
      // Auto route to player upon enrollment!
      navigate(`/player/${id}`);
    } catch (err) {
      alert(err.message);
    }
  };

  // Review posting handler
  const handlePostReview = async (e) => {
    e.preventDefault();
    if (!token) return;
    setReviewError('');
    setPostingReview(true);

    try {
      const response = await fetch(`/api/courses/${id}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ stars, comment })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to submit review.');
      }

      // Re-fetch course ratings state
      setCourse(prev => ({
        ...prev,
        ratings: data.ratings
      }));

      setComment('');
      setStars(5);
    } catch (err) {
      setReviewError(err.message);
    } finally {
      setPostingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[75vh] bg-[#030712]">
        <div className="w-12 h-12 border-4 border-t-blue-500 border-r-transparent border-b-violet-500 border-l-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-gray-400 font-display animate-pulse text-sm">Decoding syllabus architecture...</p>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="max-w-xl mx-auto p-8 text-center glass-panel rounded-2xl space-y-4 mt-12">
        <span className="text-4xl">⚠️</span>
        <h2 className="text-lg font-bold text-white">Course Channel Offline</h2>
        <p className="text-xs text-gray-400">The requested course listing cannot be mapped. It may have been deprecated.</p>
        <Link to="/courses" className="inline-block glow-btn-primary text-xs">Return to explore channels</Link>
      </div>
    );
  }

  // Calculate average rating stars
  const averageRating = course.ratings.length > 0 
    ? (course.ratings.reduce((acc, curr) => acc + curr.stars, 0) / course.ratings.length).toFixed(1)
    : '4.8'; // Default aesthetic fallback rating

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-12 animate-fade-in">
      
      {/* 1. HERO DESCRIPTION GRID */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* LEFT TWO-THIRDS: COURSE SUMMARY DETAILS */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center gap-3">
            <span className="glass-badge-purple uppercase font-bold text-[10px] tracking-wider">{course.level}</span>
            <span className="text-xs text-gray-400 font-semibold">🧑‍🏫 {course.authorName}</span>
          </div>

          <h1 className="text-3xl font-display font-extrabold text-white leading-tight tracking-tight">{course.title}</h1>
          <p className="text-sm text-blue-400 font-medium font-display leading-snug">{course.subtitle}</p>
          
          <div className="border-t border-b border-white/5 py-4 flex items-center gap-8">
            <div>
              <span className="text-xs text-gray-500 block uppercase tracking-wider font-semibold">Average Rating</span>
              <span className="text-lg font-bold text-white mt-1 block">⭐ {averageRating} <span className="text-xs font-normal text-gray-500">({course.ratings.length} ratings)</span></span>
            </div>
            <div>
              <span className="text-xs text-gray-500 block uppercase tracking-wider font-semibold">Active Scholars</span>
              <span className="text-lg font-bold text-white mt-1 block">🧑‍🎓 {course.enrolledCount} enrolled</span>
            </div>
            <div>
              <span className="text-xs text-gray-500 block uppercase tracking-wider font-semibold">Lessons Sequence</span>
              <span className="text-lg font-bold text-white mt-1 block">🎥 {course.lessons.length} parts</span>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold font-display text-white uppercase tracking-wider">About Course</h3>
            <p className="text-xs text-gray-300 leading-relaxed font-sans" style={{ whiteSpace: 'pre-wrap' }}>{course.description}</p>
          </div>

          {/* EXPECTED TANGIBLE SKILLS */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold font-display text-white uppercase tracking-wider">Expected Competencies Acquired</h3>
            <div className="flex flex-wrap gap-2">
              {course.skills.map((s, idx) => (
                <span key={idx} className="bg-white/5 text-gray-300 border border-white/5 text-xs font-semibold px-3 py-1 rounded-lg">
                  🎯 {s}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: DIRECT ACTION INTERFACE */}
        <div className="glass-panel p-5 rounded-2xl space-y-5">
          <img 
            src={course.thumbnailUrl} 
            alt={course.title}
            className="w-full h-40 rounded-xl object-cover border border-white/5 shadow-inner"
          />

          <div className="space-y-4">
            {isEnrolled ? (
              <div className="space-y-3 text-center">
                <div className="p-3 bg-blue-500/10 border border-blue-500/20 text-xs text-blue-400 font-semibold rounded-lg">
                  You are actively enrolled in this pathway.
                </div>
                <Link 
                  to={`/player/${id}`} 
                  className="w-full glow-btn-primary py-3 font-semibold text-center block"
                >
                  Resume Learning Player →
                </Link>
              </div>
            ) : (
              <button
                onClick={handleEnroll}
                className="w-full glow-btn-primary py-3 font-semibold text-center block"
              >
                Enroll In Course Now
              </button>
            )}
            
            <p className="text-[10px] text-gray-500 text-center leading-relaxed">
              Enrollment awards complete, lifetime access to syllabus assets, interactive coding checkpoints, and automated certification workflows.
            </p>
          </div>
        </div>
      </section>

      {/* ====================================================
          2. DETAILED SYLLABUS LESSONS TIMELINE
         ==================================================== */}
      <section className="space-y-6">
        <h2 className="text-xl font-display font-bold text-white tracking-tight border-b border-white/5 pb-3">Syllabus Breakdown</h2>
        
        <div className="glass-panel rounded-2xl overflow-hidden divide-y divide-white/5">
          {course.lessons.map((lesson) => (
            <div key={lesson._id} className="p-5 flex items-center justify-between gap-6 hover:bg-white/5 transition-colors">
              <div className="flex items-center gap-4">
                <span className="w-8 h-8 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center font-bold text-xs text-gray-400 font-display">
                  {lesson.order}
                </span>
                <div>
                  <h3 className="font-semibold text-sm text-white leading-snug">{lesson.title}</h3>
                  <p className="text-[11px] text-gray-400 mt-1">Video Resource Sequence</p>
                </div>
              </div>

              <span className="text-xs text-gray-500 font-semibold whitespace-nowrap">
                ⏱️ {Math.round(lesson.durationS / 60)} mins
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* ====================================================
          3. COMMUNITY FEEDBACK SECTOR (RATINGS)
         ==================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8 border-t border-white/5 pt-10">
        
        {/* RENDER ACTIVE STUDENT RATINGS */}
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-display font-bold text-white tracking-tight">Student Feedback & Reviews</h2>

          {course.ratings.length === 0 ? (
            <div className="p-6 bg-white/5 border border-white/5 text-xs text-gray-400 text-center rounded-xl">
              No ratings uploaded yet. Be the first to provide feedback on this channel!
            </div>
          ) : (
            <div className="space-y-4">
              {course.ratings.map((rating) => (
                <div key={rating._id} className="glass-panel p-5 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">🧑‍🎓 {rating.userName}</span>
                    <span className="text-xs font-bold text-blue-400">{'⭐'.repeat(rating.stars)}</span>
                  </div>
                  <p className="text-xs text-gray-400 leading-relaxed font-sans">{rating.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* POST REVIEW INTERFACE FOR ENROLLED STUDENTS */}
        <div>
          {isEnrolled ? (
            <div className="glass-panel p-5 rounded-2xl space-y-4">
              <h3 className="text-sm font-bold font-display text-white uppercase tracking-wider">Leave a Review</h3>
              
              {reviewError && <p className="text-xs text-red-400">{reviewError}</p>}

              <form onSubmit={handlePostReview} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Rating Score</label>
                  <select
                    value={stars}
                    onChange={(e) => setStars(parseInt(e.target.value))}
                    className="w-full glass-input text-xs bg-[#111827]"
                  >
                    <option value="5">⭐⭐⭐⭐⭐ Excellent (5/5)</option>
                    <option value="4">⭐⭐⭐⭐ Highly satisfied (4/5)</option>
                    <option value="3">⭐⭐⭐ Neutral (3/5)</option>
                    <option value="2">⭐⭐ Underperforming (2/5)</option>
                    <option value="1">⭐ Poor (1/5)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Commentary</label>
                  <textarea
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Enter your experience taking this course..."
                    rows="3"
                    className="w-full glass-input text-xs"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={postingReview}
                  className="w-full glow-btn-primary !py-2.5 text-xs font-semibold"
                >
                  {postingReview ? 'Posting Review...' : 'Submit Review'}
                </button>
              </form>
            </div>
          ) : (
            <div className="p-5 bg-white/5 border border-white/5 rounded-2xl text-center text-xs text-gray-400 leading-relaxed">
              Unlock the community feedback post panel by completing your course enrollment today.
            </div>
          )}
        </div>
      </section>

    </div>
  );
}
