import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../App';

export default function Courses() {
  const { token } = useAuth();

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filtering states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedTag, setSelectedTag] = useState('');

  const levels = ['Beginner', 'Intermediate', 'Advanced'];
  const tagPresets = ['AI', 'Web Development', 'Cybersecurity', 'Data Science', 'Machine Learning', 'Frontend', 'Backend'];

  // Query database on filter modifications
  useEffect(() => {
    const fetchFilteredCourses = async () => {
      try {
        setLoading(true);
        
        let url = '/api/courses?';
        if (searchQuery.trim()) url += `q=${encodeURIComponent(searchQuery)}&`;
        if (selectedLevel) url += `level=${selectedLevel}&`;
        if (selectedTag) url += `tag=${encodeURIComponent(selectedTag)}&`;

        const response = await fetch(url);
        const data = await response.json();
        setCourses(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Failed to load courses:', err);
      } finally {
        setLoading(false);
      }
    };

    // Implement a 300ms debounce for typing queries
    const delayDebounce = setTimeout(() => {
      fetchFilteredCourses();
    }, 250);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery, selectedLevel, selectedTag]);

  // Log clicking on cards to feed behavioral recommendation models
  const handleCourseClick = async (courseId) => {
    if (!token) return;
    try {
      await fetch('/api/interactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          courseId,
          event: 'search_click',
          meta: { searchQuery, selectedLevel, selectedTag }
        })
      });
    } catch (err) {
      console.warn('Interactions log failed (silenced):', err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-8 animate-fade-in">
      
      {/* 1. SECTOR HEADER & DYNAMIC SEARCH BAR */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-display font-extrabold text-white tracking-tight">Explore Knowledge Channels</h1>
          <p className="text-sm text-gray-400">Discover and enroll in advanced courses crafted by global domain specialists.</p>
        </div>

        {/* Unified Search and filter triggers */}
        <div className="flex flex-col md:flex-row gap-4 items-center">
          <div className="relative w-full md:flex-1">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 text-lg">🔍</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by titles, concepts, tags, or skills taught..."
              className="w-full glass-input pl-11 py-3"
            />
          </div>

          {/* Difficulty Level Dropdown */}
          <div className="flex gap-2 w-full md:w-auto">
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="glass-input !py-3 !px-4 text-xs font-semibold bg-[#111827] w-full md:w-48 cursor-pointer"
            >
              <option value="">Difficulty: All levels</option>
              {levels.map(l => (
                <option key={l} value={l.toUpperCase()}>{l}</option>
              ))}
            </select>

            {/* Reset Button */}
            {(searchQuery || selectedLevel || selectedTag) && (
              <button
                onClick={() => { setSearchQuery(''); setSelectedLevel(''); setSelectedTag(''); }}
                className="glow-btn-secondary !text-xs font-semibold py-3 px-4 flex items-center gap-1.5 whitespace-nowrap hover:border-red-500/20 hover:text-red-400"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 2. SUBJECT PRESET QUICK FILTER BADGES */}
      <section className="flex flex-wrap gap-2.5 pb-2 border-b border-white/5">
        <button
          onClick={() => setSelectedTag('')}
          className={`text-xs font-semibold px-4 py-1.5 rounded-full border transition-all ${
            !selectedTag 
              ? 'bg-blue-500 text-white border-blue-400 shadow-md shadow-blue-500/10'
              : 'bg-white/5 text-gray-400 border-white/5 hover:border-white/10 hover:text-white'
          }`}
        >
          All Topics
        </button>
        {tagPresets.map(tag => (
          <button
            key={tag}
            onClick={() => setSelectedTag(tag)}
            className={`text-xs font-semibold px-4 py-1.5 rounded-full border transition-all ${
              selectedTag === tag 
                ? 'bg-blue-500 text-white border-blue-400 shadow-md shadow-blue-500/10'
                : 'bg-white/5 text-gray-400 border-white/5 hover:border-white/10 hover:text-white'
            }`}
          >
            {tag}
          </button>
        ))}
      </section>

      {/* 3. COURSES RENDER GRID */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass-panel h-80 rounded-2xl animate-pulse flex flex-col justify-between p-4">
              <div className="space-y-3">
                <div className="h-32 bg-white/5 rounded-xl"></div>
                <div className="h-4 bg-white/5 rounded w-3/4"></div>
                <div className="h-3 bg-white/5 rounded w-1/2"></div>
              </div>
              <div className="h-6 bg-white/5 rounded w-1/4"></div>
            </div>
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="glass-panel p-16 rounded-2xl text-center space-y-4 max-w-xl mx-auto">
          <span className="text-5xl block animate-bounce">🔍</span>
          <h2 className="text-lg font-bold text-white">No Matching Channels Located.</h2>
          <p className="text-xs text-gray-400 leading-relaxed">
            We couldn't locate any courses matching your filters. Try modifying your search keywords or resetting categories.
          </p>
          <button 
            onClick={() => { setSearchQuery(''); setSelectedLevel(''); setSelectedTag(''); }}
            className="glow-btn-primary !text-xs mt-2"
          >
            Reset Catalog Search
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-slide-up">
          {courses.map((course) => (
            <div 
              key={course._id} 
              onClick={() => handleCourseClick(course._id)}
              className="glass-panel rounded-2xl overflow-hidden glass-panel-hover flex flex-col justify-between"
            >
              <div>
                {/* Course Thumbnail Image */}
                <div className="relative h-44 w-full overflow-hidden border-b border-white/5">
                  <img 
                    src={course.thumbnailUrl} 
                    alt={course.title}
                    className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  />
                  <div className="absolute top-3 left-3">
                    <span className="glass-badge-purple !bg-black/60 backdrop-blur-md">{course.level}</span>
                  </div>
                </div>

                {/* Text descriptions */}
                <div className="p-5 space-y-2">
                  <h3 className="font-semibold text-base text-white leading-snug hover:text-blue-400 transition-colors">
                    <Link to={`/courses/${course._id}`}>{course.title}</Link>
                  </h3>
                  <p className="text-xs text-gray-400 leading-relaxed line-clamp-3">{course.description}</p>
                </div>
              </div>

              {/* Skills list and Navigation buttons */}
              <div className="p-5 pt-0 space-y-4">
                <div className="flex flex-wrap gap-1">
                  {course.skills.map((s, idx) => (
                    <span key={idx} className="bg-white/5 text-gray-400 text-[10px] px-2 py-0.5 rounded border border-white/5 font-medium">{s}</span>
                  ))}
                </div>

                <div className="flex items-center justify-between border-t border-white/5 pt-3.5">
                  <span className="text-xs text-gray-500 font-medium">🧑‍🎓 {course.enrolledCount} enrolled</span>
                  <Link 
                    to={`/courses/${course._id}`} 
                    className="glow-btn-primary !py-1.5 !px-3 text-xs font-semibold"
                  >
                    View Syllabus →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}
