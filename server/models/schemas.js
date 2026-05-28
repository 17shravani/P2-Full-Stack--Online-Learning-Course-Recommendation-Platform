const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// ==========================================
// 1. USER SCHEMA
// ==========================================
const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['STUDENT', 'INSTRUCTOR', 'ADMIN'], default: 'STUDENT' },
  interests: { type: [String], default: [] }, // e.g. ["AI", "Web Development"]
  skills: { type: [String], default: [] },    // e.g. ["JavaScript", "Python"]
  targetCareer: { type: String, default: 'Full Stack Engineer' },
  createdAt: { type: Date, default: Date.now }
});

// Auto-hash password before saving
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Compare password method
UserSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// ==========================================
// 2. COURSE SCHEMA
// ==========================================
const LessonSchema = new mongoose.Schema({
  title: { type: String, required: true },
  durationS: { type: Number, default: 300 }, // in seconds
  videoUrl: { type: String, default: '' },
  contentMd: { type: String, default: '' }, // Markdown notes for the lesson
  order: { type: Number, required: true }
});

const RatingSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userName: { type: String, default: 'Anonymous Scholar' },
  stars: { type: Number, min: 1, max: 5, required: true },
  comment: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

const QuizQuestionSchema = new mongoose.Schema({
  question: { type: String, required: true },
  options: [{ type: String, required: true }],
  answerIndex: { type: Number, required: true }
});

const CourseSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  subtitle: { type: String, default: '' },
  description: { type: String, required: true },
  level: { type: String, enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'], default: 'BEGINNER' },
  skills: { type: [String], default: [] }, // Skills taught in this course, e.g. ["React", "State Management"]
  tags: { type: [String], default: [] },   // Categories/topics, e.g. ["Frontend", "AI"]
  thumbnailUrl: { type: String, default: '' },
  authorName: { type: String, default: 'AuraLearn Core Team' },
  lessons: [LessonSchema],
  quizzes: [QuizQuestionSchema], // Course-level final test questions
  ratings: [RatingSchema],
  enrolledCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

// ==========================================
// 3. ENROLLMENT SCHEMA
// ==========================================
const EnrollmentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  status: { type: String, enum: ['ACTIVE', 'COMPLETED', 'DROPPED'], default: 'ACTIVE' },
  startedAt: { type: Date, default: Date.now },
  completedAt: { type: Date }
});

// Composite unique constraint: One enrollment per user per course
EnrollmentSchema.index({ userId: 1, courseId: 1 }, { unique: true });

// ==========================================
// 4. PROGRESS SCHEMA
// ==========================================
const ProgressSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  enrollmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Enrollment', required: true },
  completedLessons: [{ type: mongoose.Schema.Types.ObjectId }], // Lesson subdocument IDs
  secondsWatched: { type: Map, of: Number, default: {} }, // lessonId -> watchTime
  percentComplete: { type: Number, default: 0 },
  quizScore: { type: Number, default: 0 }, // Final quiz percentage
  quizPassed: { type: Boolean, default: false },
  updatedAt: { type: Date, default: Date.now }
});

ProgressSchema.index({ userId: 1, courseId: 1 }, { unique: true });

// ==========================================
// 5. INTERACTION SCHEMA (BEHAVIOR ENGINE)
// ==========================================
const InteractionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  event: { 
    type: String, 
    enum: ['view', 'wishlist', 'enroll', 'start_lesson', 'finish_lesson', 'rate', 'search_click'], 
    required: true 
  },
  timestamp: { type: Date, default: Date.now },
  meta: { type: mongoose.Schema.Types.Mixed, default: {} } // Extra tracking metadata
});

// Compile and export models
const User = mongoose.model('User', UserSchema);
const Course = mongoose.model('Course', CourseSchema);
const Enrollment = mongoose.model('Enrollment', EnrollmentSchema);
const Progress = mongoose.model('Progress', ProgressSchema);
const Interaction = mongoose.model('Interaction', InteractionSchema);

module.exports = {
  User,
  Course,
  Enrollment,
  Progress,
  Interaction
};
