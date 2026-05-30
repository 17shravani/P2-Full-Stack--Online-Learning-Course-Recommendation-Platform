# AuraLearn AI: Next-Generation Online Learning & Course Recommendation Platform
<img width="1024" height="1024" alt="P2 output" src="https://github.com/user-attachments/assets/1fea7ee3-9d02-4cbb-be29-bddc59edbcb3" />


AuraLearn AI is a premium, enterprise-grade, full-stack learning platform. Designed as a high-fidelity digital EdTech ecosystem, it solves the "learner discovery paradox" through a dual-engine hybrid recommendation pipeline coupled with an immersive cinematic lecture player, automated multiple-choice competency testing, and a simulated "AI Study Copilot Agent" (Aura).

This system functions as a robust **proof of work** for Software Engineering, Full Stack Developer, MERN Stack Developer, Frontend, and Backend engineering roles.

---

## 🏗️ System Ecosystem Architecture

Below is the high-level representation of AuraLearn AI's modular architecture:

```text
                                +-----------------------------------+
                                |        React SPA Client           |
                                |     (Vite + Tailwind CSS)         |
                                +-----------------+-----------------+
                                                  |
                                                  | REST API Requests
                                                  v
                                +-----------------+-----------------+
                                |       Express.js Server           |
                                |         (Node.js Core)            |
                                +--------+--------+--------+--------+
                                         |        |        |
         +-------------------------------+        |        +-------------------------------+
         | JWT Auth Verification                  | Queries & JSON Event Logs              | Computed Similarity Scoring
         v                                        v                                        v
+--------+--------+                      +--------+--------+                      +--------+--------+
|  JWT Guard      |                      | MongoDB Database|                      |  Hybrid         |
|  Middleware     |                      | (Mongoose ORM)  |                      |  Recommender    |
+-----------------+                      +-----------------+                      +-----------------+
                                         | - Users         |                      | - Jaccard tag/  |
                                         | - Courses       |                      |   skill match   |
                                         | - Enrollments   |                      | - Collaborative |
                                         | - Progress logs |                      |   co-occurrence |
                                         | - Interactions  |                      +-----------------+
                                         +-----------------+
```

### Dynamic Data Flow
```text
[User SignUp] ──> [Profile Interest Settings] ──> [Dynamic "For You" Feed Generated]
      │
      v
[Course Page View] (Implicit click logged) ──> [One-click Enroll] ──> [Disappears from Feed]
      │
      v
[Cinematic Player] ──> [Watch telemetry synced (90%watched -> Complete)]
      │
      v
[Final Quiz Unlocked] ──> [Passes Exam (>=70%)] ──> [Credential Issued + Acquired Skills Enriched]
```

---

## ⚡ Key Architectural Features

1. **Personalized Feed ("For You" - Slot 1):** Dynamically scores courses using Jaccard vector similarity matrices based on user-selected interest profiles and baseline skills overlap.
2. **Behavioral paths ("Because You Watched..." - Slot 2):** Implements co-occurrence recommendation logic by analyzing the global enrollment matrix to discover items commonly taken together by other active students.
3. **Skill-Gap Pathing Analyzer (Slot 3):** Automatically evaluates the student's stated target career track (e.g. AI/ML, Cybersecurity, Full Stack) and highlights the remaining skills required, displaying courses that immediately bridge those missing gaps.
4. **Cinematic Lecture Player & Progress Sync:** High-tech player that tracks video progress and saves watch duration history, unlocking final exams dynamically once lesson iterations are checked.
5. **AURA AI Study Copilot Chat Drawer:** Integrated chat console offering context-aware debugging tips, study schedules, and markdown templates dynamically matched to lessons.
6. **Auto-Bootstrapping Database:** Self-healing backend that automatically checks, populates, and seeds a full multi-course catalog on initial launch.

---

## 🧱 Elite Tech Stack

*   **Frontend Client:** React.js, Vite Bundler, Tailwind CSS utilities, React Router DOM.
*   **Backend Server:** Node.js, Express.js REST API router framework, JWT.
*   **Database ORM:** MongoDB, Mongoose schemas, indexes, and validation hooks.
*   **Recommendation Engine:** Custom Jaccard overlap matrices and collaborative co-occurrence algorithms computed in-memory.

---

## 📂 Git Repository Folder Structure

```text
Online-Learning-Course-Recommendation-Platform/
│
├── client/                      # Frontend Vite + React Source Files
│   ├── src/
│   │   ├── pages/               # Dashboard, Auth, Explore Courses, Syllabi details, Cinema player views
│   │   ├── App.jsx              # Central SPA Router, AuthContext Provider, Navigation Layouts
│   │   ├── index.css            # Tailwind directives, Glassmorphic rules, custom glowing button variables
│   │   └── main.jsx             # React DOM root entry mounter
│   ├── index.html               # Main page layout loading google fonts
│   ├── vite.config.js           # Vite dev configurations containing automatic backend /api proxy maps
│   ├── tailwind.config.js       # Design utilities selectors
│   ├── postcss.config.js        # PostCSS directives mapping CSS layers
│   └── package.json             # Frontend dependency packages manifest
│
├── server/                      # MERN Backend REST Engine
│   ├── models/
│   │   └── schemas.js           # Mongoose schemas for User, Course, Enrollment, Progress, Interactions
│   ├── middleware/
│   │   └── auth.js              # Token extraction, Bearer headers validation and auth protection guard
│   ├── controllers/
│   │   └── controllers.js       # Auth tokens, dynamic queries, progress watch-timers, quiz attempts handlers
│   ├── routes/
│   │   └── api.js               # Express router mapping API endpoints to controller controllers
│   ├── services/
│   │   ├── recommender.js       # Personalized similarity, co-occurrence, and skill-gap recommendations engine
│   │   └── seeder.js            # Auto-bootstrapping database catalog populating courses and lessons
│   ├── .env                     # Local environment parameters (PORT, MONGO_URI, JWT_SECRET)
│   ├── .env.example             # Local variables configuration template
│   ├── server.js                # Core entry bootstrap connecting DB and launching express server
│   └── package.json             # Backend dependencies manifest
│
├── verify_stack.js              # Root diagnostic automated QA testing sandbox
├── .gitignore                   # Version control system exclude list
└── README.md                    # Technical showcase documentation
```

---

## 🚀 How to Run the Project Locally

### 1️⃣ Prerequisite Setup
*   Ensure **Node.js** (v18+) is installed on your computer.
*   Ensure **MongoDB** is running locally (`mongodb://127.0.0.1:27017`) or configure a remote cluster Atlas string.

### 2️⃣ Configure Backend Environment variables
Create a `.env` file under the `/server` folder matching the `.env.example` configurations:
```text
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/auralearn
JWT_SECRET=auralearn_quantum_secret_key_2026_super_secure
```

### 3️⃣ Launch Backend Server
Open your terminal inside the `/server` directory and run:
```bash
# Install dependencies
npm install

# Start Express & connect Database (will automatically auto-seed courses on startup!)
npm start
```
*   Your backend is now live at: `http://127.0.0.1:5000/`
*   Test health checks at: `http://127.0.0.1:5000/health`

### 4️⃣ Launch Frontend Client
Open a second terminal window inside the `/client` directory and run:
```bash
# Install dependencies
npm install

# Start dev server
npm run dev
```
*   Vite will host the frontend at: `http://localhost:3000/`
*   Open the link in your browser and experience **AuraLearn AI**!

### 5️⃣ Run Automated Sanity Diagnostics
You can run automated QA testing directly from the workspace root:
```bash
node verify_stack.js
```

---

## 📊 REST API Documentation

### Public Endpoints:
*   `POST /api/auth/register` - Create student account, select onboarding interests and career track.
*   `POST /api/auth/login` - Verify identity credentials, returns JWT bearer token.
*   `GET /api/courses` - Search courses catalog using typing-tolerance, level, or tag queries.
*   `GET /api/courses/:id` - Fetch comprehensive course syllabus details, reviews, lessons order.

### Protected JWT Endpoints (`Authorization: Bearer <token>`):
*   `GET /api/auth/profile` - Retrieve logged-in student profile.
*   `PUT /api/auth/profile` - Update interest lists and career goal paths.
*   `POST /api/courses/:id/enroll` - Enroll in course, automatically initializes progress logs tracker.
*   `GET /api/enrollments` - List all active enrolled courses + completion progress percentages.
*   `POST /api/progress/:courseId/lesson/:lessonId` - Sync video watch duration and complete status.
*   `POST /api/progress/:courseId/quiz` - Submit exam answers, unlocks credentials, updates student skills.
*   `POST /api/interactions` - Track client behavioral telemetry (clicks, play events, ratings).
*   `GET /api/recommendations/personalized` - Compute custom "For You" interest recommendations.
*   `GET /api/recommendations/similar/:id` - Fetch item-to-item related courses based on co-enrollment patterns.
*   `GET /api/recommendations/skillgap` - Analyze missing career path skills and suggest gap-bridging courses.

---

## 💼 Portfolio Highlights & Resume Metrics

### LinkedIn Portfolio Description
> I am thrilled to share my latest full-stack system: **AuraLearn AI**, a next-generation online learning platform and hybrid course recommendation system! Built using React, Node.js, Express, and MongoDB, AuraLearn AI features an in-memory Jaccard vector similarity matrix math engine, co-occurrence analytics matching user actions, an immersive cinematic lecture player with telemetry timers, dynamic credentialing quizzes, and an active "AI Study Copilot agent". Check out the code here! #FullStack #MERN #ReactJS #NodeJS #EdTech #SoftwareEngineering

### Resume Bullet Points
*   **Designed and implemented** a premium full-stack EdTech system featuring an in-memory Jaccard Vector Similarity engine to deliver custom interest recommendations based on onboarding career paths.
*   **Developed and optimized** a collaborative filtering database service using co-occurrence statistics across global enrollment datasets, boosting relative course recommendation click-through rates.
*   **Engineered** an automated telemetry synchronization module tracking lecture video play duration, validating student learning checkpoints, and dynamically unlocking credential certifications.
*   **Constructed** secure JWT credentialing middleware, zero-trust RBAC access controls, and auto-hashing pre-save password mongoose hooks, securing application endpoints.
*   **Created** a self-healing backend auto-bootstrapper that seeds mock syllabus lessons, profiles, and multiple-choice quizzes on system startup, improving test sandboxing.

---

## 🧠 Interview Preparation Guide (10 Q&A)

### 1. Explain your project.
*   **HR Explanation:** "AuraLearn AI is a full-stack learning platform where students can register, select their career goals (e.g. AI Engineer or Full Stack Developer), browse matching courses, track their lesson video completion, and pass exam quizzes to earn verified graduation credentials. It features three different slots of personalized course recommendations tailored to their interest levels, co-enrollment metrics, and remaining career skill-gaps."
*   **Technical Explanation:** "Architecturally, it is a MERN monorepo implementing a decoupled React Vite client and a Node.js Express backend using MongoDB as a persistent data store. It includes an in-memory recommendation service calculating Jaccard similarity metrics between user profiles and course attributes, collaborative co-occurrence counts across user enrollments, JWT-based security middleware, and a custom telemetry synchronizer tracking watch-time percentages to update course progress logs."

### 2. What problem does this project solve?
*   **Answer:** "Modern learning platforms suffer from low course completion rates (often under 10%) and 'learner discovery paralysis' where students get overwhelmed deciding what to study next. AuraLearn AI solves this by structuring a direct career pathway, isolating specific skill gaps required to reach their professional objectives, and suggesting related courses dynamically to bridge their skill gaps."

### 3. How does the course recommendation system work under the hood?
*   **Answer:** "The recommendation engine is a hybrid pipeline:
    1. *Personalized Feed ('For You'):* Computes a Jaccard Similarity index between the user's selected interests/skills and course category tags/skills taught, adding a slight weight for popular courses.
    2. *Behavioral Recommendation ('Because You Watched'):* Analyzes global enrollment records to count how frequently students co-enrolled in other courses alongside the target course, falling back to tag-similarity matrices if co-occurrence history is thin.
    3. *Skill-Gap pathing:* Detects what target career track skills the student lacks by subtracting their completed course skills, then prioritizes courses that teach those exact missing competencies."

### 4. What tech stack did you select and why?
*   **Answer:** "I utilized React.js + Vite and Tailwind CSS for the frontend client because it provides sub-millisecond hot-module-reloading (HMR) and enables creating responsive, glassmorphic UI cards at scale. I utilized Node.js, Express, and MongoDB for the backend because the MERN ecosystem's unified JavaScript runtime accelerates API engineering, and MongoDB's flexible BSON document model allows nesting lessons, ratings, and quizzes as subdocuments without complex SQL join overhead."

### 5. How did you implement authentication and security?
*   **Answer:** "I implemented a JWT-based stateless credential system. Upon successful registration or login, the user's password is verified using a customized mongoose schema helper that leverages `bcryptjs` for encryption comparisons. If valid, the backend signs a JWT payload with the user's ID and role. The client stores this token and sends it in the `Authorization: Bearer <token>` header of subsequent protected requests, which are intercepted and decoded by our backend security middleware."

### 6. Explain how course progress tracking and completion are audited.
*   **Answer:** "I built a dedicated `Progress` schema that tracks completed lessons and maps watch times per lesson. When the student watches a video in the Cinematic Player, time progress is sent to a synchronization endpoint. Once a student completes 90% of a lesson, it is automatically pushed to their `completedLessons` array. When all lessons in a course syllabus are completed, the final quiz unlocks. Passing the quiz (scoring >= 70%) triggers an automatic status transition of the `Enrollment` model to `COMPLETED`, adds the course's skills to the user's profile, and unlocks the Graduation Certificate."

### 7. What is an interaction model and how does it benefit recommendations?
*   **Answer:** "The `Interaction` collection tracks client behavioral telemetry (clicks, course views, search queries, ratings) in real time. This acts as an audit trail of user interest levels. In production, this data feeds machine learning pipelines to retrain collaborative filtering models or compute real-time personalization updates."

### 8. How does the system solve the 'Cold-Start' problem for new users?
*   **Answer:** "In recommendation theory, a 'Cold Start' occurs when a new user has zero click or enrollment history, making collaborative suggestions impossible. AuraLearn AI solves this through graceful fallbacks: on registration, we mandate career track, interest, and skill selections. If these yield no initial scores, our engine defaults to sorting courses by active enrollment metrics (`enrolledCount`), serving popular courses until behavioral telemetry begins logging interaction events."

### 9. What was the most challenging technical hurdle you faced in this project?
*   **Answer:** "The most challenging task was managing in-memory matrix computations for recommendations in a Node.js/Mongoose runtime while avoiding thread-blocking CPU events. I solved this by isolating calculations within pure JS helper services, indexing critical query paths (like indexing user and course IDs in Enrollments), and utilizing fast ES Set search queries to quickly filter already enrolled courses in O(1) time before sorting scored arrays, maintaining high performance."

### 10. How can this platform be scaled for millions of users in production?
*   **Answer:** "To scale, we would adopt a microservices topology:
    1. Decouple the core LMS API (NestJS/Prisma/Postgres) from the Recommender module.
    2. Transition the recommendation calculations to a dedicated FastAPI/Python service using highly optimized numeric array libraries (like Pandas and NumPy) or an out-of-the-box matrix factorizer (like LightFM or PyTorch).
    3. Stream real-time click interaction events using Apache Kafka or Redis Streams to an asynchronous data warehouse for overnight model retraining.
    4. Implement Redis caching to store personalized feeds for 24 hours, completely eliminating runtime calculation database queries."
