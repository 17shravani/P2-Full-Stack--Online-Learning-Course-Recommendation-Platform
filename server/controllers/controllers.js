const jwt = require('jsonwebtoken');
const { User, Course, Enrollment, Progress, Interaction } = require('../models/schemas');
const recommender = require('../services/recommender');

const JWT_SECRET = process.env.JWT_SECRET || 'auralearn_quantum_secret_key_2026_super_secure';

// ==========================================================
// 1. AUTHENTICATION & PROFILE CONTROLLERS
// ==========================================================
exports.register = async (req, res) => {
  try {
    const { name, email, password, interests, skills, targetCareer } = req.body;
    
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'A user with this email already exists.' });
    }

    // Create user. Pre-save hook automatically hashes password.
    const user = new User({
      name,
      email,
      password,
      interests: interests || [],
      skills: skills || [],
      targetCareer: targetCareer || 'Full Stack Engineer'
    });

    await user.save();

    // Sign token
    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        interests: user.interests,
        skills: user.skills,
        targetCareer: user.targetCareer
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Registration failed. Server error.', error: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    
    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials. User not found.' });
    }

    // Check password using custom schema method
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials. Password incorrect.' });
    }

    // Sign token
    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        interests: user.interests,
        skills: user.skills,
        targetCareer: user.targetCareer
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Login failed. Server error.', error: err.message });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve profile.', error: err.message });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { interests, skills, targetCareer } = req.body;
    
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    if (interests) user.interests = interests;
    if (skills) user.skills = skills;
    if (targetCareer) user.targetCareer = targetCareer;

    await user.save();
    
    res.json({
      message: 'Profile settings updated successfully.',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        interests: user.interests,
        skills: user.skills,
        targetCareer: user.targetCareer
      }
    });
  } catch (err) {
    res.status(500).json({ message: 'Update failed.', error: err.message });
  }
};

// ==========================================================
// 2. COURSE & REVIEW CONTROLLERS
// ==========================================================
exports.getCourses = async (req, res) => {
  try {
    const { q, level, tag, skill } = req.query;
    
    // Build query dynamically
    const filter = {};
    
    if (q) {
      filter.$or = [
        { title: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { subtitle: { $regex: q, $options: 'i' } }
      ];
    }
    
    if (level) {
      filter.level = level.toUpperCase();
    }
    
    if (tag) {
      filter.tags = tag;
    }
    
    if (skill) {
      filter.skills = skill;
    }

    const courses = await Course.find(filter).select('-lessons.contentMd -quizzes');
    res.json(courses);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch courses.', error: err.message });
  }
};

exports.getCourseById = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found.' });
    }
    res.json(course);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch course details.', error: err.message });
  }
};

exports.addCourseReview = async (req, res) => {
  try {
    const { stars, comment } = req.body;
    const courseId = req.params.id;
    const userId = req.user.id;

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });

    const user = await User.findById(userId);

    // Push new rating
    course.ratings.push({
      userId,
      userName: user ? user.name : 'Anonymous Student',
      stars: parseInt(stars),
      comment: comment || ''
    });

    await course.save();
    
    // Log behavioral review interaction
    await new Interaction({
      userId,
      courseId,
      event: 'rate',
      meta: { stars }
    }).save();

    res.status(201).json({ message: 'Review posted successfully.', ratings: course.ratings });
  } catch (err) {
    res.status(500).json({ message: 'Failed to post review.', error: err.message });
  }
};

// ==========================================================
// 3. ENROLLMENT CONTROLLERS
// ==========================================================
exports.enrollInCourse = async (req, res) => {
  try {
    const courseId = req.params.id;
    const userId = req.user.id;

    // Check if course exists
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });

    // Check if enrollment already exists
    const existingEnrollment = await Enrollment.findOne({ userId, courseId });
    if (existingEnrollment) {
      if (existingEnrollment.status === 'DROPPED') {
        existingEnrollment.status = 'ACTIVE';
        existingEnrollment.startedAt = Date.now();
        await existingEnrollment.save();
        
        // Reactivate progress
        await Progress.findOneAndUpdate({ userId, courseId }, { percentComplete: 0, completedLessons: [] });
        
        return res.json({ message: 'Re-enrolled in course successfully.', enrollment: existingEnrollment });
      }
      return res.status(400).json({ message: 'You are already enrolled in this course.' });
    }

    // Create Enrollment
    const enrollment = new Enrollment({ userId, courseId });
    await enrollment.save();

    // Create companion Progress tracker
    const progress = new Progress({
      userId,
      courseId,
      enrollmentId: enrollment._id,
      completedLessons: [],
      percentComplete: 0
    });
    await progress.save();

    // Increment course enroll count
    course.enrolledCount += 1;
    await course.save();

    // Log behavioral event
    await new Interaction({
      userId,
      courseId,
      event: 'enroll'
    }).save();

    res.status(201).json({ message: 'Enrolled successfully.', enrollment });
  } catch (err) {
    res.status(500).json({ message: 'Enrollment failed.', error: err.message });
  }
};

exports.getEnrolledCourses = async (req, res) => {
  try {
    const enrollments = await Enrollment.find({ userId: req.user.id, status: { $ne: 'DROPPED' } })
      .populate({
        path: 'courseId',
        select: 'title subtitle level thumbnailUrl authorName skills tags lessons'
      });

    // Fetch corresponding progress values
    const progressLogs = await Progress.find({ userId: req.user.id });
    const progressMap = {};
    progressLogs.forEach(p => {
      progressMap[p.courseId.toString()] = p;
    });

    const enrolledList = enrollments
      .filter(e => e.courseId !== null) // filter out deleted courses
      .map(e => {
        const cIdStr = e.courseId._id.toString();
        const progress = progressMap[cIdStr] || { percentComplete: 0, completedLessons: [] };
        
        return {
          enrollmentId: e._id,
          status: e.status,
          startedAt: e.startedAt,
          completedAt: e.completedAt,
          course: {
            id: e.courseId._id,
            title: e.courseId.title,
            subtitle: e.courseId.subtitle,
            level: e.courseId.level,
            thumbnailUrl: e.courseId.thumbnailUrl,
            authorName: e.courseId.authorName,
            skills: e.courseId.skills,
            tags: e.courseId.tags,
            totalLessonsCount: e.courseId.lessons ? e.courseId.lessons.length : 0
          },
          progress: {
            percentComplete: progress.percentComplete,
            completedLessonsCount: progress.completedLessons ? progress.completedLessons.length : 0,
            quizPassed: progress.quizPassed,
            quizScore: progress.quizScore
          }
        };
      });

    res.json(enrolledList);
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve enrollments.', error: err.message });
  }
};

exports.dropCourse = async (req, res) => {
  try {
    const enrollment = await Enrollment.findOne({ userId: req.user.id, courseId: req.params.id });
    if (!enrollment) {
      return res.status(404).json({ message: 'Enrollment record not found.' });
    }

    enrollment.status = 'DROPPED';
    await enrollment.save();

    res.json({ message: 'Course successfully dropped.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to drop course.', error: err.message });
  }
};

// ==========================================================
// 4. PROGRESS & QUIZ CONTROLLERS
// ==========================================================
exports.getProgressDetail = async (req, res) => {
  try {
    const { courseId } = req.params;
    const userId = req.user.id;

    const progress = await Progress.findOne({ userId, courseId });
    if (!progress) {
      return res.status(404).json({ message: 'Progress details not found.' });
    }

    res.json(progress);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch progress details.', error: err.message });
  }
};

exports.updateLessonProgress = async (req, res) => {
  try {
    const { courseId, lessonId } = req.params;
    const { secondsWatched, isCompleted } = req.body;
    const userId = req.user.id;

    // Retrieve course
    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found.' });

    // Retrieve progress
    const progress = await Progress.findOne({ userId, courseId });
    if (!progress) return res.status(404).json({ message: 'Progress profile not found.' });

    // Update watch timer Map
    if (secondsWatched !== undefined) {
      progress.secondsWatched.set(lessonId, secondsWatched);
    }

    // Toggle lesson completion status
    const lessonIdx = progress.completedLessons.indexOf(lessonId);
    let justFinished = false;

    if (isCompleted) {
      if (lessonIdx === -1) {
        progress.completedLessons.push(lessonId);
        justFinished = true;
      }
    } else {
      if (lessonIdx !== -1) {
        progress.completedLessons.splice(lessonIdx, 1);
      }
    }

    // Calculate percentage complete
    const totalLessons = course.lessons.length;
    const completedCount = progress.completedLessons.length;
    progress.percentComplete = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;
    progress.updatedAt = Date.now();

    await progress.save();

    // Log behavioral event
    if (justFinished) {
      await new Interaction({
        userId,
        courseId,
        event: 'finish_lesson',
        meta: { lessonId }
      }).save();
    } else {
      await new Interaction({
        userId,
        courseId,
        event: 'start_lesson',
        meta: { lessonId, secondsWatched }
      }).save();
    }

    // If all lessons completed (100% video progress), and course doesn't have a final quiz,
    // we can automatically mark enrollment completed!
    if (progress.percentComplete === 100 && course.quizzes.length === 0) {
      await Enrollment.findOneAndUpdate(
        { userId, courseId },
        { status: 'COMPLETED', completedAt: Date.now() }
      );
    }

    res.json({
      message: 'Progress synchronized successfully.',
      percentComplete: progress.percentComplete,
      completedLessons: progress.completedLessons,
      secondsWatched: progress.secondsWatched
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to sync progress.', error: err.message });
  }
};

exports.submitQuizScore = async (req, res) => {
  try {
    const { courseId } = req.params;
    const { scorePct } = req.body;
    const userId = req.user.id;

    const progress = await Progress.findOne({ userId, courseId });
    if (!progress) return res.status(404).json({ message: 'Progress record not found.' });

    progress.quizScore = scorePct;
    progress.quizPassed = scorePct >= 70; // 70% is passing threshold
    await progress.save();

    // If passed AND course lessons are all completed, transition enrollment state to COMPLETED
    if (progress.quizPassed && progress.percentComplete === 100) {
      await Enrollment.findOneAndUpdate(
        { userId, courseId },
        { status: 'COMPLETED', completedAt: Date.now() }
      );

      // Extract skills from course and enrich user's acquired skill profiles!
      const course = await Course.findById(courseId);
      const user = await User.findById(userId);
      if (course && user) {
        let skillsEnriched = false;
        course.skills.forEach(s => {
          if (!user.skills.includes(s)) {
            user.skills.push(s);
            skillsEnriched = true;
          }
        });
        if (skillsEnriched) await user.save();
      }
    }

    res.json({
      message: 'Quiz attempt processed successfully.',
      quizPassed: progress.quizPassed,
      quizScore: progress.quizScore
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to process quiz.', error: err.message });
  }
};

// ==========================================================
// 5. INTERACTION TRACKING
// ==========================================================
exports.trackInteraction = async (req, res) => {
  try {
    const { courseId, event, meta } = req.body;
    const userId = req.user.id;

    const interaction = new Interaction({
      userId,
      courseId,
      event,
      meta: meta || {}
    });

    await interaction.save();
    res.status(201).json({ success: true });
  } catch (err) {
    res.status(500).json({ message: 'Failed to track behavioral event.', error: err.message });
  }
};

// ==========================================================
// 6. RECOMMENDATION ENGINE ENDPOINTS
// ==========================================================
exports.getPersonalizedRecs = async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = req.query.limit ? parseInt(req.query.limit) : 6;
    const recommendations = await recommender.getPersonalizedRecommendations(userId, limit);
    res.json(recommendations);
  } catch (err) {
    res.status(500).json({ message: 'Failed to compute personalized feed.', error: err.message });
  }
};

exports.getSimilarCourseRecs = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user ? req.user.id : null; // Safe for unauthenticated viewers
    const limit = req.query.limit ? parseInt(req.query.limit) : 4;
    const recommendations = await recommender.getSimilarCourseRecommendations(id, userId, limit);
    res.json(recommendations);
  } catch (err) {
    res.status(500).json({ message: 'Failed to compute related courses.', error: err.message });
  }
};

exports.getSkillGapRecs = async (req, res) => {
  try {
    const userId = req.user.id;
    const limit = req.query.limit ? parseInt(req.query.limit) : 4;
    const recommendations = await recommender.getSkillGapRecommendations(userId, limit);
    res.json(recommendations);
  } catch (err) {
    res.status(500).json({ message: 'Failed to compile career skill recommendations.', error: err.message });
  }
};
