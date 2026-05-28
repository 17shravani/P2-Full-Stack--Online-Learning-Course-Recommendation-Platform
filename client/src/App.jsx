import React, { createContext, useState, useEffect, useContext } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation, useNavigate } from 'react-router-dom';

// Pages lazy/standard imports - we will create these files next
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Courses from './pages/Courses';
import CourseDetail from './pages/CourseDetail';
import Player from './pages/Player';

// ==========================================
// 1. AUTHENTICATION GLOBAL CONTEXT
// ==========================================
export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Restore authentication details from localStorage on initial render
    const storedUser = localStorage.getItem('auralearn_user');
    const storedToken = localStorage.getItem('auralearn_token');
    
    if (storedUser && storedToken) {
      setUser(JSON.parse(storedUser));
      setToken(storedToken);
    }
    setLoading(false);
  }, []);

  const login = (userData, userToken) => {
    setUser(userData);
    setToken(userToken);
    localStorage.setItem('auralearn_user', JSON.stringify(userData));
    localStorage.setItem('auralearn_token', userToken);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('auralearn_user');
    localStorage.removeItem('auralearn_token');
  };

  const updateProfile = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('auralearn_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook to consume AuthContext cleanly in sub-components
export const useAuth = () => useContext(AuthContext);

// ==========================================
// 2. ROUTE GUARD PROTECTION WRAPPER
// ==========================================
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#030712]">
        <div className="w-12 h-12 border-4 border-t-blue-500 border-r-transparent border-b-violet-500 border-l-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-gray-400 font-medium font-display animate-pulse">Syncing AuraLearn Core Engine...</p>
      </div>
    );
  }

  if (!user) {
    // Redirect unauthenticated guest to /auth portal
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  return children;
};

// ==========================================
// 3. GLOW NAV HEADER WRAPPER
// ==========================================
const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  // Hide Navbar when user is inside the fullscreen Cinema Player
  const isPlayerView = location.pathname.includes('/player/');

  return (
    <div className="min-h-screen flex flex-col justify-between">
      {!isPlayerView && (
        <header className="sticky top-0 z-40 w-full glass-panel border-b border-white/5 backdrop-blur-md px-6 py-4 flex items-center justify-between">
          {/* Logo Brand Title */}
          <Link to="/" className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-500 to-violet-600 flex items-center justify-center font-display font-extrabold text-white text-lg tracking-wider shadow-lg shadow-blue-500/20">
              A
            </span>
            <span className="font-display font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-gray-100 to-gray-400 bg-clip-text text-transparent">
              AURA<span className="text-blue-500 font-medium">LEARN AI</span>
            </span>
          </Link>

          {/* Core Navigation Links */}
          {user ? (
            <nav className="hidden md:flex items-center gap-8">
              <Link 
                to="/dashboard" 
                className={`font-medium transition-colors text-sm ${location.pathname === '/dashboard' ? 'text-blue-400' : 'text-gray-300 hover:text-white'}`}
              >
                Dashboard
              </Link>
              <Link 
                to="/courses" 
                className={`font-medium transition-colors text-sm ${location.pathname === '/courses' ? 'text-blue-400' : 'text-gray-300 hover:text-white'}`}
              >
                Explore Courses
              </Link>
            </nav>
          ) : null}

          {/* User Session Profile & Navigation triggers */}
          <div className="flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-4">
                {/* Profile Badge */}
                <div className="hidden lg:flex flex-col text-right">
                  <span className="text-sm font-semibold text-white">{user.name}</span>
                  <span className="text-[10px] text-blue-400 font-semibold tracking-wider uppercase">{user.targetCareer}</span>
                </div>
                
                {/* Initials Avatar */}
                <div className="w-9 h-9 rounded-full bg-violet-600/30 border border-violet-500/30 flex items-center justify-center font-bold text-violet-300 font-display">
                  {user.name.slice(0, 2).toUpperCase()}
                </div>

                {/* Logout Button */}
                <button 
                  onClick={() => { logout(); navigate('/auth'); }}
                  className="glow-btn-secondary !py-1.5 !px-3.5 !text-xs font-semibold hover:border-red-500/30 hover:text-red-400"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <Link to="/auth" className="glow-btn-primary !py-2 !px-5 text-sm">
                Get Started
              </Link>
            )}
          </div>
        </header>
      )}

      <main className="flex-1 w-full relative">
        {children}
      </main>

      {!isPlayerView && (
        <footer className="w-full border-t border-white/5 bg-[#030712] py-8 text-center text-xs text-gray-500">
          <p>© {new Date().getFullYear()} AuraLearn AI Inc. Designed as a premium edtech proof of work pipeline.</p>
        </footer>
      )}
    </div>
  );
};

// ==========================================
// 4. PARENT APP BOOTSTRAPPER ROUTER
// ==========================================
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            {/* Entrance Route Gatekeeper */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            
            {/* Unified Auth Portal */}
            <Route path="/auth" element={<Auth />} />
            
            {/* Protected Routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            <Route path="/courses" element={
              <ProtectedRoute>
                <Courses />
              </ProtectedRoute>
            } />
            <Route path="/courses/:id" element={
              <ProtectedRoute>
                <CourseDetail />
              </ProtectedRoute>
            } />
            <Route path="/player/:courseId" element={
              <ProtectedRoute>
                <Player />
              </ProtectedRoute>
            } />

            {/* Fallback 404 Route */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}
