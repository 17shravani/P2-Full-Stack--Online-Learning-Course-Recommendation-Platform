import logging
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel
import pandas as pd
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

# Configure professional enterprise logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger("AuraLearn-ML-Engine")

app = FastAPI(
    title="AuraLearn AI - Industrial Recommendation Engine",
    description="High-performance hybrid machine learning recommendation microservice",
    version="1.0.0"
)

# ==========================================
# 1. ENTERPRISE DATA STRUCTURE DTOs
# ==========================================
class CourseDTO(BaseModel):
    id: str
    title: str
    subtitle: str
    description: str
    level: str
    skills: List[str]
    tags: List[str]
    enrolledCount: int

class InteractionDTO(BaseModel):
    userId: str
    courseId: str
    event: str  # 'enroll', 'view', 'rate', etc.
    weight: float = 1.0

class TrainingPayload(BaseModel):
    courses: List[CourseDTO]
    interactions: List[InteractionDTO]

class RecRequest(BaseModel):
    userId: str
    enrolledCourseIds: List[str]
    userInterests: List[str]
    userSkills: List[str]
    targetCareer: str

# ==========================================
# 2. STATE MANAGER (IN-MEMORY MODEL REGISTRY)
# ==========================================
class HybridRecommenderModel:
    def __init__(self):
        self.courses_df = pd.DataFrame()
        self.interactions_df = pd.DataFrame()
        self.tfidf_vectorizer = TfidfVectorizer(stop_words='english', ngram_range=(1, 2))
        self.content_similarity_matrix = np.array([])
        self.co_occurrence_matrix = pd.DataFrame()
        self.is_trained = False

    def train(self, courses: List[Dict[str, Any]], interactions: List[Dict[str, Any]]):
        if not courses:
            logger.warning("Empty course dataset passed. Aborting model training.")
            return False

        logger.info("Initializing model retraining pipeline...")

        # 1. Parse DataFrames
        self.courses_df = pd.DataFrame(courses)
        self.interactions_df = pd.DataFrame(interactions) if interactions else pd.DataFrame(columns=['userId', 'courseId', 'event', 'weight'])
        
        # 2. Build Content Vectors (TF-IDF Cosine Similarity)
        # We concatenate Title, Subtitle, Description, and Tags to create rich semantic documents
        self.courses_df['metadata_doc'] = (
            self.courses_df['title'].fillna('') + " " +
            self.courses_df['subtitle'].fillna('') + " " +
            self.courses_df['description'].fillna('') + " " +
            self.courses_df['tags'].apply(lambda x: " ".join(x) if isinstance(x, list) else '') + " " +
            self.courses_df['skills'].apply(lambda x: " ".join(x) if isinstance(x, list) else '')
        )
        
        tfidf_matrix = self.tfidf_vectorizer.fit_transform(self.courses_df['metadata_doc'])
        self.content_similarity_matrix = cosine_similarity(tfidf_matrix, tfidf_matrix)
        logger.info(f"Generated Content-Based similarity matrix shape: {self.content_similarity_matrix.shape}")

        # 3. Build Collaborative Co-Occurrence Matrix
        if not self.interactions_df.empty:
            # We filter for 'enroll' and high-weight actions to represent strong signals
            strong_signals = self.interactions_df[self.interactions_df['event'].isin(['enroll', 'finish_lesson', 'rate'])]
            
            if not strong_signals.empty:
                # Pivot table to build User-Item matrix
                user_item = strong_signals.pivot_table(index='userId', columns='courseId', aggfunc='size', fill_value=0)
                
                # Compute co-occurrence matrix by taking dot product of user-item matrix
                co_occur = user_item.T.dot(user_item)
                
                # Zero out diagonals (self co-occurrence)
                np.fill_diagonal(co_occur.values, 0)
                
                self.co_occurrence_matrix = co_occur
                logger.info(f"Built Collaborative Co-occurrence matrix: {self.co_occurrence_matrix.shape}")
            else:
                self.co_occurrence_matrix = pd.DataFrame()
        else:
            self.co_occurrence_matrix = pd.DataFrame()

        self.is_trained = True
        logger.info("Model retraining sequence successfully finalized.")
        return True

    def get_similar_candidates(self, course_id: str, k: int = 5) -> List[str]:
        """
        Retrieves top K content-similar courses for a given seed course
        """
        if not self.is_trained or self.courses_df.empty:
            return []

        # Locate course index
        idx_series = self.courses_df.index[self.courses_df['id'] == course_id]
        if idx_series.empty:
            return []
        
        idx = idx_series[0]

        # Sort similarities
        sim_scores = list(enumerate(self.content_similarity_matrix[idx]))
        sim_scores = sorted(sim_scores, key=lambda x: x[1], reverse=True)
        
        # Exclude the seed course itself
        sim_scores = [item for item in sim_scores if item[0] != idx]
        
        top_k_indices = [item[0] for item in sim_scores[:k]]
        return self.courses_df.iloc[top_k_indices]['id'].tolist()

# Instantiate global model registry
model_registry = HybridRecommenderModel()

# ==========================================
# 3. FASTAPI API CONTROLLER ENDPOINTS
# ==========================================
@app.get("/health", status_code=status.HTTP_200_OK)
async def health_check():
    """
    Core microservice diagnostics health probe
    """
    return {
        "status": "ONLINE",
        "model_trained": model_registry.is_trained,
        "active_courses": len(model_registry.courses_df) if model_registry.is_trained else 0
    }

@app.post("/retrain", status_code=status.HTTP_201_CREATED)
async def retrain_model(payload: TrainingPayload):
    """
    Ingests MERN database logs, vectorizes text, and updates in-memory similarity indices
    """
    courses_data = [c.model_dump() for c in payload.courses]
    interactions_data = [i.model_dump() for i in payload.interactions]
    
    success = model_registry.train(courses_data, interactions_data)
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Model retraining failed. Ensure valid datasets are supplied."
        )
        
    return {
        "success": True,
        "message": "Model retrained successfully",
        "courses_indexed": len(model_registry.courses_df),
        "co_occurrence_dim": model_registry.co_occurrence_matrix.shape if not model_registry.co_occurrence_matrix.empty else [0, 0]
    }

@app.post("/recommend/personalized")
async def get_personalized_recommendations(req: RecRequest, k: int = 4):
    """
    Computes a hybrid candidate list, subtracting active enrollments, and sorts by Jaccard score
    """
    if not model_registry.is_trained or model_registry.courses_df.empty:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model has not been trained yet. Execute /retrain first."
        )

    try:
        courses_df = model_registry.courses_df.copy()
        
        # 1. Filter out courses in which the user is already enrolled
        enrolled_set = set(req.enrolledCourseIds)
        candidates_df = courses_df[~courses_df['id'].isin(enrolled_set)].copy()

        if candidates_df.empty:
            return {"recommendations": []}

        # 2. Compute Content Interest Match Score (Jaccard on tags)
        user_interests_lower = set(i.lower().strip() for i in req.userInterests)
        
        def calculate_interest_score(row_tags):
            if not row_tags or not user_interests_lower:
                return 0.0
            row_set = set(t.lower().strip() for t in row_tags)
            intersection = user_interests_lower.intersection(row_set)
            union = user_interests_lower.union(row_set)
            return len(intersection) / len(union) if union else 0.0

        candidates_df['interest_score'] = candidates_df['tags'].apply(calculate_interest_score)

        # 3. Compute Collaborative Score (Co-occurrence based on current enrollments)
        def calculate_collab_score(course_id):
            if model_registry.co_occurrence_matrix.empty or not req.enrolledCourseIds:
                return 0.0
            
            score = 0.0
            for enrolled_id in req.enrolledCourseIds:
                if enrolled_id in model_registry.co_occurrence_matrix.index and course_id in model_registry.co_occurrence_matrix.columns:
                    score += model_registry.co_occurrence_matrix.at[enrolled_id, course_id]
            return float(score)

        candidates_df['collab_score'] = candidates_df['id'].apply(calculate_collab_score)
        
        # Max-Min scale collab score to keep it comparable
        collab_max = candidates_df['collab_score'].max()
        if collab_max > 0:
            candidates_df['collab_score'] = candidates_df['collab_score'] / collab_max

        # 4. Score Aggregation
        # 60% Weight to user stated interests, 30% Weight to user enrollment behavior, 10% Popularity boost
        popularity_max = courses_df['enrolledCount'].max() or 1
        candidates_df['popularity_factor'] = candidates_df['enrolledCount'] / popularity_max
        
        candidates_df['total_hybrid_score'] = (
            (candidates_df['interest_score'] * 0.6) +
            (candidates_df['collab_score'] * 0.3) +
            (candidates_df['popularity_factor'] * 0.1)
        )

        # Sort and return top K course IDs
        sorted_candidates = candidates_df.sort_values(by='total_hybrid_score', ascending=False)
        top_recs = sorted_candidates.head(k)['id'].tolist()
        
        return {
            "userId": req.userId,
            "recommendations": top_recs
        }

    except Exception as e:
        logger.error(f"Error in personalized recommendation pipeline: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Recommendation scoring exception: {str(e)}"
        )

@app.get("/recommend/similar/{course_id}")
async def get_similar_recommendations(course_id: str, k: int = 4):
    """
    Fetches related courses based strictly on content-document vector proximity
    """
    if not model_registry.is_trained:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model is offline. Train first."
        )

    recs = model_registry.get_similar_candidates(course_id, k)
    return {
        "courseId": course_id,
        "recommendations": recs
    }

@app.post("/recommend/skill-gap")
async def resolve_skill_gaps(req: RecRequest, k: int = 4):
    """
    Maps missing competencies against career vectors and returns targeted gap-filler courses
    """
    if not model_registry.is_trained or model_registry.courses_df.empty:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model is offline."
        )

    # Competency requirements for major job profiles
    career_competency_paths = {
        'Full Stack Engineer': ['html/css', 'javascript', 'react', 'node.js', 'express', 'mongodb', 'rest apis', 'git'],
        'AI & Machine Learning Engineer': ['python', 'linear algebra', 'pytorch', 'supervised learning', 'nlp', 'vector databases', 'deep learning'],
        'Cybersecurity Specialist': ['linux', 'networking', 'penetration testing', 'cryptography', 'siem tools', 'owasp top 10', 'cloud security'],
        'Data Scientist': ['python', 'sql', 'pandas', 'data visualization', 'statistics', 'r programming', 'predictive ai']
    }

    target_career = req.targetCareer
    required_skills = career_competency_paths.get(target_career, career_competency_paths['Full Stack Engineer'])
    
    # Calculate user's current acquired skills (lowercased)
    user_skills_set = set(s.lower().strip() for s in req.userSkills)
    
    # Find missing skills (Required minus Current)
    missing_skills = [s for s in required_skills if s not in user_skills_set]

    # If zero skill gaps, fallback to popularity recommendations
    if not missing_skills:
        popular_recs = model_registry.courses_df[~model_registry.courses_df['id'].isin(set(req.enrolledCourseIds))]
        popular_recs = popular_recs.sort_values(by='enrolledCount', ascending=False)
        return {
            "missingSkills": [],
            "recommendations": popular_recs.head(k)['id'].tolist()
        }

    # Score courses based on how many missing skills they teach
    candidates_df = model_registry.courses_df[~model_registry.courses_df['id'].isin(set(req.enrolledCourseIds))].copy()
    
    if candidates_df.empty:
        return {"missingSkills": missing_skills, "recommendations": []}

    def score_course_gap_coverage(skills_list):
        if not skills_list:
            return 0
        skills_lower = [s.lower().strip() for s in skills_list]
        coverage = [s for s in missing_skills if s in skills_lower]
        return len(coverage)

    candidates_df['gap_score'] = candidates_df['skills'].apply(score_course_gap_coverage)
    
    # Sort by gap score first, popularity second
    sorted_recs = candidates_df.sort_values(by=['gap_score', 'enrolledCount'], ascending=[False, False])
    
    # Return top K candidates covering at least one gap
    top_gap_recs = sorted_recs[sorted_recs['gap_score'] > 0].head(k)['id'].tolist()
    
    # Fill remaining spots with popular courses if needed
    if len(top_gap_recs) < k:
        needed = k - len(top_gap_recs)
        remainder = sorted_recs[sorted_recs['gap_score'] == 0].head(needed)['id'].tolist()
        top_gap_recs.extend(remainder)

    return {
        "missingSkills": missing_skills,
        "recommendations": top_gap_recs[:k]
    }

# ==========================================
# 4. STANDALONE DEVELOPMENT EXECUTION
# ==========================================
if __name__ == "__main__":
    import uvicorn
    # Start microservice locally on port 8000 when run directly
    logger.info("Starting industrial FastAPI recommendation service...")
    uvicorn.run(app, host="127.0.0.1", port=8000)
