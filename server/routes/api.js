const express = require('express');
const router = express.Router();
const controllers = require('../controllers/controllers');
const auth = require('../middleware/auth');
const jwt = require('jsonwebtoken');

// A helper middleware to optional-auth for similar courses recommendations
const optionalAuth = (req, res, next) => {
  const authHeader = req.header('Authorization');
  if (!authHeader) return next();

  const parts = authHeader.split(' ');
  if (parts.length === 2 && parts[0] === 'Bearer') {
    try {
      const decoded = jwt.verify(parts[1], process.env.JWT_SECRET || 'auralearn_quantum_secret_key_2026_super_secure');
      req.user = decoded;
    } catch (err) {
      // Ignore token decode error and proceed as guest
    }
  }
  next();
};

// ==========================================
// 1. AUTHENTICATION & PROFILE ROUTES
// ==========================================
router.post('/auth/register', controllers.register);
router.post('/auth/login', controllers.login);
router.get('/auth/profile', auth, controllers.getProfile);
router.put('/auth/profile', auth, controllers.updateProfile);

// ==========================================
// 2. COURSE CATALOG ROUTES
// ==========================================
router.get('/courses', controllers.getCourses);
router.get('/courses/:id', controllers.getCourseById);
router.post('/courses/:id/review', auth, controllers.addCourseReview);

// ==========================================
// 3. ENROLLMENT ROUTES
// ==========================================
router.post('/courses/:id/enroll', auth, controllers.enrollInCourse);
router.get('/enrollments', auth, controllers.getEnrolledCourses);
router.delete('/enrollments/:id', auth, controllers.dropCourse);

// ==========================================
// 4. PROGRESS SYNCHRONIZATION ROUTES
// ==========================================
router.get('/progress/:courseId', auth, controllers.getProgressDetail);
router.post('/progress/:courseId/lesson/:lessonId', auth, controllers.updateLessonProgress);
router.post('/progress/:courseId/quiz', auth, controllers.submitQuizScore);

// ==========================================
// 5. BEHAVIORAL ANALYTICS ENGINE
// ==========================================
router.post('/interactions', auth, controllers.trackInteraction);

// ==========================================
// 6. RECOMMENDATION ENGINE ENDPOINTS
// ==========================================
router.get('/recommendations/personalized', auth, controllers.getPersonalizedRecs);
router.get('/recommendations/similar/:id', optionalAuth, controllers.getSimilarCourseRecs);
router.get('/recommendations/skillgap', auth, controllers.getSkillGapRecs);

module.exports = router;
