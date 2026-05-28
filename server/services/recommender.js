const { Course, Enrollment, User } = require('../models/schemas');

/**
 * Helper to calculate Jaccard Similarity between two arrays of strings
 */
function jaccardSimilarity(arr1, arr2) {
  if (!arr1 || !arr2 || arr1.length === 0 || arr2.length === 0) return 0;
  const set1 = new Set(arr1.map(s => s.toLowerCase().trim()));
  const set2 = new Set(arr2.map(s => s.toLowerCase().trim()));
  
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  
  return intersection.size / union.size;
}

/**
 * 1. PERSONALIZED FEED ("FOR YOU") RECOMMENDER
 * Combines Interest Similarity and Skill matching.
 */
async function getPersonalizedRecommendations(userId, limit = 6) {
  try {
    const user = await User.findById(userId);
    if (!user) return [];

    // Get all courses
    const allCourses = await Course.find({});
    
    // Get user's active enrollments to exclude them
    const userEnrollments = await Enrollment.find({ userId, status: { $ne: 'DROPPED' } });
    const enrolledCourseIds = new Set(userEnrollments.map(e => e.courseId.toString()));

    const scoredCourses = allCourses
      .filter(course => !enrolledCourseIds.has(course._id.toString()))
      .map(course => {
        // Interest match score: how well do course tags match user's chosen interests?
        const interestScore = jaccardSimilarity(user.interests, course.tags);
        
        // Skill match score: how well does the course match the skills the user wants?
        const skillScore = jaccardSimilarity(user.skills, course.skills);
        
        // Popularity boost factor (slight weight to popular courses)
        const popularityFactor = Math.min(course.enrolledCount / 100, 0.2);

        // Combined score
        const totalScore = (interestScore * 0.5) + (skillScore * 0.3) + popularityFactor;

        return {
          course,
          score: totalScore
        };
      });

    // Sort by score in descending order
    scoredCourses.sort((a, b) => b.score - a.score);

    // If we have no/low scores, fall back to top popular courses not enrolled
    const threshold = 0.01;
    let finalRecs = scoredCourses.filter(sc => sc.score > threshold).map(sc => sc.course);
    
    if (finalRecs.length < limit) {
      const remainingPopular = scoredCourses
        .filter(sc => sc.score <= threshold)
        .sort((a, b) => b.course.enrolledCount - a.course.enrolledCount)
        .map(sc => sc.course);
      
      finalRecs = [...finalRecs, ...remainingPopular].slice(0, limit);
    } else {
      finalRecs = finalRecs.slice(0, limit);
    }

    return finalRecs;
  } catch (err) {
    console.error('Error in getPersonalizedRecommendations:', err);
    return [];
  }
}

/**
 * 2. BEHAVIORAL ITEM-ITEM ("BECAUSE YOU WATCHED...") RECOMMENDER
 * Uses co-occurrence (collaborative filtering principle) + tag similarity fallback.
 */
async function getSimilarCourseRecommendations(courseId, userId = null, limit = 4) {
  try {
    const targetCourse = await Course.findById(courseId);
    if (!targetCourse) return [];

    // Exclude currently enrolled courses if user is logged in
    const enrolledIds = new Set();
    if (userId) {
      const userEnrollments = await Enrollment.find({ userId, status: { $ne: 'DROPPED' } });
      userEnrollments.forEach(e => enrolledIds.add(e.courseId.toString()));
    }
    enrolledIds.add(courseId.toString()); // Also exclude current course

    // Find all users who enrolled in the target course
    const coEnrollments = await Enrollment.find({ courseId, status: { $ne: 'DROPPED' } });
    const userIds = coEnrollments.map(e => e.userId);

    // Find other enrollments by these same users (co-occurrence)
    const otherEnrollments = await Enrollment.find({
      userId: { $in: userIds },
      courseId: { $ne: courseId },
      status: { $ne: 'DROPPED' }
    });

    // Count occurrence of other courses
    const coOccurrenceCounts = {};
    otherEnrollments.forEach(e => {
      const cidStr = e.courseId.toString();
      if (!enrolledIds.has(cidStr)) {
        coOccurrenceCounts[cidStr] = (coOccurrenceCounts[cidStr] || 0) + 1;
      }
    });

    // Fetch details of high-ranking co-occurrence courses
    const sortedCoOccurrenceIds = Object.keys(coOccurrenceCounts).sort(
      (a, b) => coOccurrenceCounts[b] - coOccurrenceCounts[a]
    );

    let recommendations = [];
    if (sortedCoOccurrenceIds.length > 0) {
      recommendations = await Course.find({ _id: { $in: sortedCoOccurrenceIds.slice(0, limit) } });
    }

    // Fallback: If co-occurrence yield is insufficient, populate using content similarity (Jaccard similarity on tags/skills)
    if (recommendations.length < limit) {
      const needed = limit - recommendations.length;
      const alreadyRecommended = new Set(recommendations.map(r => r._id.toString()));
      
      const allCourses = await Course.find({ 
        _id: { $nin: Array.from(enrolledIds).concat(Array.from(alreadyRecommended)) } 
      });

      const contentSimilarCourses = allCourses.map(c => {
        const tagSimilarity = jaccardSimilarity(targetCourse.tags, c.tags);
        const skillSimilarity = jaccardSimilarity(targetCourse.skills, c.skills);
        return { course: c, score: (tagSimilarity * 0.6) + (skillSimilarity * 0.4) };
      });

      contentSimilarCourses.sort((a, b) => b.score - a.score);
      const contentRecs = contentSimilarCourses.slice(0, needed).map(csc => csc.course);
      recommendations = [...recommendations, ...contentRecs];
    }

    return recommendations.slice(0, limit);
  } catch (err) {
    console.error('Error in getSimilarCourseRecommendations:', err);
    return [];
  }
}

/**
 * 3. SKILL-GAP PATHING RECOMMENDER
 * Identifies skills required for the user's career path that they haven't acquired yet,
 * and recommends courses that teach those exact missing skills.
 */
async function getSkillGapRecommendations(userId, limit = 4) {
  try {
    const user = await User.findById(userId);
    if (!user) return [];

    // Get user's active/completed enrollments and corresponding progress/acquired skills
    const enrollments = await Enrollment.find({ userId, status: { $ne: 'DROPPED' } });
    const enrolledIds = new Set(enrollments.map(e => e.courseId.toString()));

    // Define mock skill requirements for common tech career profiles
    const careerPaths = {
      'Full Stack Engineer': ['HTML/CSS', 'JavaScript', 'React', 'Node.js', 'Express', 'MongoDB', 'REST APIs', 'Git'],
      'AI & Machine Learning Engineer': ['Python', 'Linear Algebra', 'PyTorch', 'Supervised Learning', 'NLP', 'Vector Databases', 'Deep Learning'],
      'Cybersecurity Specialist': ['Linux', 'Networking', 'Penetration Testing', 'Cryptography', 'SIEM Tools', 'OWASP Top 10', 'Cloud Security'],
      'Data Scientist': ['Python', 'SQL', 'Pandas', 'Data Visualization', 'Statistics', 'R Programming', 'Predictive AI']
    };

    const targetCareer = user.targetCareer || 'Full Stack Engineer';
    const targetSkills = careerPaths[targetCareer] || careerPaths['Full Stack Engineer'];

    // Identify user's currently acquired skills
    // We assume they acquire course skills once they reach 80% progress or complete a course
    const completedEnrollments = enrollments.filter(e => e.status === 'COMPLETED');
    const completedCourseIds = completedEnrollments.map(e => e.courseId);
    
    const completedCourses = await Course.find({ _id: { $in: completedCourseIds } });
    const acquiredSkills = new Set(user.skills || []);
    completedCourses.forEach(c => c.skills.forEach(s => acquiredSkills.add(s.toLowerCase().trim())));

    // Identify missing skills
    const missingSkills = targetSkills.filter(ts => !acquiredSkills.has(ts.toLowerCase().trim()));

    // If user has zero skill gaps, return popular courses
    if (missingSkills.length === 0) {
      return Course.find({ _id: { $nin: Array.from(enrolledIds) } })
        .sort({ enrolledCount: -1 })
        .limit(limit);
    }

    // Score courses based on how many missing skills they teach
    const allCourses = await Course.find({ _id: { $nin: Array.from(enrolledIds) } });
    
    const scoredCourses = allCourses.map(course => {
      const courseSkillsLower = course.skills.map(s => s.toLowerCase().trim());
      const skillsGapCovered = missingSkills.filter(ms => courseSkillsLower.includes(ms.toLowerCase().trim()));
      
      // Course matches skills gap
      const score = skillsGapCovered.length; 
      return { course, score, covered: skillsGapCovered };
    });

    // Sort by score in descending order
    scoredCourses.sort((a, b) => b.score - a.score);

    // Keep courses covering at least one gap, otherwise fill up with popular
    let recommendations = scoredCourses.filter(sc => sc.score > 0).map(sc => sc.course);
    
    if (recommendations.length < limit) {
      const remainder = scoredCourses
        .filter(sc => sc.score === 0)
        .sort((a, b) => b.course.enrolledCount - a.course.enrolledCount)
        .map(sc => sc.course);
      recommendations = [...recommendations, ...remainder];
    }

    return recommendations.slice(0, limit);
  } catch (err) {
    console.error('Error in getSkillGapRecommendations:', err);
    return [];
  }
}

module.exports = {
  getPersonalizedRecommendations,
  getSimilarCourseRecommendations,
  getSkillGapRecommendations
};
