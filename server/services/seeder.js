const mongoose = require('mongoose');
const { Course } = require('../models/schemas');
require('dotenv').config({ path: '../.env' }); // Load env variables if available

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auralearn';

const coursesData = [
  {
    title: 'Generative AI & LLM Prompt Engineering',
    subtitle: 'Harness the power of foundational LLMs, prompt patterns, and vector search structures.',
    description: 'Learn the architectural foundations of modern Large Language Models and master highly advanced Prompt Engineering design patterns. You will design, build, and optimize context windows, explore retrieval augmented generation workflows, detect bias, and establish safe Guardrail configurations. Includes hands-on Python notebooks.',
    level: 'BEGINNER',
    skills: ['Python', 'Supervised Learning', 'NLP', 'Deep Learning', 'Vector Databases'],
    tags: ['AI', 'Prompt Engineering', 'Machine Learning', 'Data Science'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1677442136019-21780efad99a?auto=format&fit=crop&w=600&q=80',
    authorName: 'Dr. Evelyn Sterling, AI Lead',
    enrolledCount: 1420,
    lessons: [
      {
        title: 'Introduction to Attention Architectures & Transformer Mechanics',
        durationS: 420,
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        contentMd: '### Theoretical Transformers\nMastering modern AI starts with the attention mechanism. Introduced in the landmark 2017 paper *"Attention Is All You Need"*, transformer models bypass traditional recurrence (LSTMs) altogether, enabling massive parallelization over graphics hardware.\n\n#### Core Pillars:\n- **Self-Attention Matrix**: Computes dynamic query, key, and value vectors for context relevance.\n- **Positional Encodings**: Resolves spatial sequence alignment without sequential iteration.',
        order: 1
      },
      {
        title: 'Mastering Prompt Design Patterns: Chain of Thought & Few-Shot Tuning',
        durationS: 580,
        videoUrl: 'https://www.w3schools.com/html/movie.mp4',
        contentMd: '### Prompt Architecture Blueprint\nPrompts are structured instruction layers. Instead of naive text input, master patterns that instruct the model *how* to decompose problems.\n\n#### Key Strategies:\n1. **Chain-of-Thought (CoT)**: Force step-by-step rationalization before emitting answers.\n2. **Few-Shot Conditioning**: Inject structural outputs inside system contexts as templates.',
        order: 2
      },
      {
        title: 'RAG Pipeline Implementation & Vector Store Optimization',
        durationS: 750,
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        contentMd: '### Retrieval-Augmented Generation (RAG)\nPrevent model hallucinations by coupling foundational knowledge bases with dynamic Vector Database lookups.\n\n#### Process Flow:\n- **Chunking**: Fragment PDFs/Documentation into semantically rich snippets.\n- **Embedding**: Generate dense spatial vectors via model encoders.\n- **Cosine Lookup**: Query vectorized index indices on runtime prompts.',
        order: 3
      }
    ],
    quizzes: [
      {
        question: 'Which neural mechanism enabled parallelized learning across text tokens, replacing RNNs?',
        options: ['Recurrent Backpropagation', 'Self-Attention Transformers', 'Feedforward Convolution', 'Stochastic Pooling'],
        answerIndex: 1
      },
      {
        question: 'What is the primary function of Retrieval-Augmented Generation (RAG)?',
        options: ['To fine-tune LLM parameter weights', 'To translate text faster', 'To ground prompts in external vectorized data files', 'To generate synthetic images'],
        answerIndex: 2
      }
    ]
  },
  {
    title: 'Mastering React.js, Vite & Ultra Glassmorphism UI/UX',
    subtitle: 'Create blazing-fast frontend client experiences with sleek Tailwind styles and rich visuals.',
    description: 'Elevate your frontend code from standard components to breathtaking digital masterpieces. This course covers high-performance React architectures under the Vite compiler, robust custom hooks, contextual state management, and modern Tailwind configurations including custom animations, glowing drop-shadows, and luxury glassmorphic card overlays.',
    level: 'BEGINNER',
    skills: ['HTML/CSS', 'JavaScript', 'React', 'Git'],
    tags: ['Web Development', 'Frontend', 'React', 'UI/UX'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=600&q=80',
    authorName: 'Lukas Vance, Principal UI/UX Architect',
    enrolledCount: 2890,
    lessons: [
      {
        title: 'Bootstrapping React Apps with Vite & Tailwind Design Systems',
        durationS: 360,
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        contentMd: '### Setup Foundations\nGone are the days of slow Webpack setups via `create-react-app`. Vite uses native ES Modules to serve files with sub-millisecond hot module replacement (HMR).\n\n#### Styling System:\nInject a robust design utility library like Tailwind CSS to gain uniform layout properties without writing custom CSS classes from scratch.',
        order: 1
      },
      {
        title: 'Custom Hooks Engineering & Core React Component Life Cycle',
        durationS: 620,
        videoUrl: 'https://www.w3schools.com/html/movie.mp4',
        contentMd: '### React Custom Hooks\nAbstract your business logic away from layout components by packaging state transitions inside pure reusable JS functions.\n\n```js\nfunction useFetch(url) {\n  const [data, setData] = useState(null);\n  useEffect(() => {\n    fetch(url).then(res => res.json()).then(setData);\n  }, [url]);\n  return data;\n}\n```',
        order: 2
      },
      {
        title: 'Crafting Premium Glassmorphism Panels & Glowing Backdrops',
        durationS: 480,
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        contentMd: '### Luxury CSS Glassmorphism Rules\nCreate state-of-the-art UI cards utilizing standard CSS styling properties combined with backdrop filters:\n\n```css\n.glass-card {\n  background: rgba(255, 255, 255, 0.05);\n  backdrop-filter: blur(12px);\n  border: 1px solid rgba(255, 255, 255, 0.1);\n}\n```',
        order: 3
      }
    ],
    quizzes: [
      {
        question: 'Which CSS property enables the blur effect behind translucent glassmorphic components?',
        options: ['blur-radius', 'backdrop-filter', 'background-blur', 'filter: gaussian'],
        answerIndex: 1
      },
      {
        question: 'How does Vite improve development hot-module reloading compared to traditional builders?',
        options: ['By utilizing native ES Modules', 'By converting code to C++', 'By running exclusively in the cloud', 'By pre-rendering static HTML on server'],
        answerIndex: 0
      }
    ]
  },
  {
    title: 'Advanced Node.js, Express & Scalable Microservices',
    subtitle: 'Construct high-availability, fault-tolerant backend architectures and RESTful engines.',
    description: 'Go deep under the hood of Node.js. Learn how to optimize the event loop, handle high-throughput network streams, manage multi-layered Express middleware, and build secured REST endpoints. This course also introduces key microservice paradigms, JWT credentials systems, clustering models, and production database connection strategies.',
    level: 'INTERMEDIATE',
    skills: ['Node.js', 'Express', 'REST APIs', 'MongoDB'],
    tags: ['Web Development', 'Backend', 'APIs', 'Node.js'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=600&q=80',
    authorName: 'Sarah Jenkins, Lead Backend Engineer',
    enrolledCount: 1980,
    lessons: [
      {
        title: 'Node.js Internals: Event Loop & Asynchronous Architectures',
        durationS: 510,
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        contentMd: '### Asynchronous Node.js Foundations\nNode.js executes JavaScript on a single-threaded main thread. Its high-performance capabilities come from the Libuv thread pool which offloads heavy operations dynamically.\n\n#### The Phase Progression:\n1. **Timers**: Executes setTimeout callbacks.\n2. **Poll**: Retrieves active HTTP connections and reads file buffers.',
        order: 1
      },
      {
        title: 'Building Multi-Layered Express Middleware & Error Frameworks',
        durationS: 450,
        videoUrl: 'https://www.w3schools.com/html/movie.mp4',
        contentMd: '### Bulletproof Express Middleware\nMiddleware intercepts requests. Express chains tasks sequentially. Correct architecture includes strict error handling layers:\n\n```js\napp.use((err, req, res, next) => {\n  console.error(err.stack);\n  res.status(500).json({ error: "System Error" });\n});\n```',
        order: 2
      }
    ],
    quizzes: [
      {
        question: 'Which dependency library handles multi-threaded heavy file processing inside Node.js?',
        options: ['React-Dom', 'Express Router', 'Libuv', 'Mongoose Core'],
        answerIndex: 2
      }
    ]
  },
  {
    title: 'Cloud Infrastructure Security, Hardening & Zero-Trust',
    subtitle: 'Secure production environments, deploy RBAC structures, and monitor threats.',
    description: 'A comprehensive operational masterclass on security engineering. Learn how to architect zero-trust cloud network parameters, deploy ironclad Role-Based Access Controls (RBAC), structure JWT configurations safely, harden Linux servers, track unauthorized intrusion events, and integrate compliance-ready continuous integration workflows.',
    level: 'ADVANCED',
    skills: ['Linux', 'Networking', 'OWASP Top 10', 'Cloud Security', 'Cryptography'],
    tags: ['Cybersecurity', 'Cloud', 'DevOps', 'Infrastructure'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=600&q=80',
    authorName: 'Victor Cross, SecOps Principal',
    enrolledCount: 890,
    lessons: [
      {
        title: 'Zero-Trust Architecture: Network Security & Firewall Configurations',
        durationS: 640,
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        contentMd: '### Zero-Trust Paradigm\nThe foundational rule of modern cloud networking: **Never trust, always verify.** Traditional network perimeters are obsolete. Every API caller, internal service container, and database pool must authenticate at every gateway.\n\n#### Operational Steps:\n- Deploy strictly limited network security firewalls.\n- Enable mandatory SSL/TLS encryption for all inter-service traffic.',
        order: 1
      },
      {
        title: 'Hardening Cryptographic Operations & Securing API Credential Vectors',
        durationS: 720,
        videoUrl: 'https://www.w3schools.com/html/movie.mp4',
        contentMd: '### Safe Cryptography Implementation\nEnsure you never store credentials, tokens, or environment keys directly in version control.\n\n#### Guidelines:\n- Always read secrets at runtime via environments.\n- Use bcrypt with high work factor indexes for custom database hashing.',
        order: 2
      }
    ],
    quizzes: [
      {
        question: 'What is the core baseline strategy of Zero-Trust Security architectures?',
        options: ['Trust all internal subnet users', 'De-escalate firewall regulations', 'Never trust, always verify every incoming request', 'Block all external search engines'],
        answerIndex: 2
      }
    ]
  },
  {
    title: 'Applied Data Science, Pandas & Predictive AI Algorithms',
    subtitle: 'Process big datasets, build statistical models, and deploy forecasting logic.',
    description: 'Unlock business intelligence with this high-level data science program. Master data ingestion pipelines using Python Pandas and Numpy, structure clean database querying patterns via advanced SQL, visualize trends using Seaborn, and construct custom machine learning classification models to predict user trends and event flows.',
    level: 'INTERMEDIATE',
    skills: ['Python', 'SQL', 'Pandas', 'Statistics', 'Predictive AI'],
    tags: ['Data Science', 'Python', 'Analytics', 'Machine Learning'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=600&q=80',
    authorName: 'Elena Rostova, Chief Data Scientist',
    enrolledCount: 1750,
    lessons: [
      {
        title: 'Structured Wrangling: Efficient Data Manipulation with Python Pandas',
        durationS: 540,
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        contentMd: '### Ingesting & Filtering Data Frame structures\nLearn how to load large multi-megabyte dataset CSV/JSON arrays, detect missing null properties, filter values, and apply dynamic transformations.\n\n```python\nimport pandas as pd\ndf = pd.read_csv("user_events.csv")\nactive_users = df[df["event"] == "enroll"]\n```',
        order: 1
      }
    ],
    quizzes: [
      {
        question: 'Which Python library provides highly optimized tabular DataFrames for structured data manipulation?',
        options: ['Flask', 'Pandas', 'Seaborn', 'Django'],
        answerIndex: 1
      }
    ]
  },
  {
    title: 'Cybersecurity Penetration Testing & Defense Systems',
    subtitle: 'Audit networks, perform secure penetration testing, and write defensive fixes.',
    description: 'Learn the exact strategies used by elite white-hat hackers to evaluate network posture and locate software vulnerabilities. You will perform OWASP Top 10 auditing, configure firewall rules, understand symmetric/asymmetric cryptographic handshakes, and build custom secure validation mechanisms in backend software.',
    level: 'INTERMEDIATE',
    skills: ['Linux', 'Networking', 'Penetration Testing', 'Cryptography', 'OWASP Top 10'],
    tags: ['Cybersecurity', 'Ethical Hacking', 'Networking', 'Security'],
    thumbnailUrl: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=600&q=80',
    authorName: 'Marcus Kane, Offensive SecOps Specialist',
    enrolledCount: 1150,
    lessons: [
      {
        title: 'Auditing Network Vectors & Mapping Active Ports via Linux Shell',
        durationS: 600,
        videoUrl: 'https://www.w3schools.com/html/mov_bbb.mp4',
        contentMd: '### Offensive Auditing Basics\nTo build ironclad systems, you must understand how adversaries evaluate vulnerability footprints. Master terminal commands to analyze open socket points and review patch compliance protocols.',
        order: 1
      }
    ],
    quizzes: [
      {
        question: 'Which set of standards represents the top consensus security threats for modern web applications?',
        options: ['TCP/IP Stack', 'OWASP Top 10', 'POSIX standardizations', 'ISO-8601 timestamps'],
        answerIndex: 1
      }
    ]
  }
];

async function seedDatabase() {
  try {
    // Force connect if not connected
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(MONGO_URI);
      console.log('MongoDB connection established successfully for seeding.');
    }

    // Clean old courses
    await Course.deleteMany({});
    console.log('Cleared existing courses collection.');

    // Seed data
    await Course.insertMany(coursesData);
    console.log('Seeded database with 6 premium, diverse industrial courses successfully!');

    // Close connection if script run standalone
    if (require.main === module) {
      await mongoose.connection.close();
      console.log('Database connection closed.');
    }
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
}

// Execute immediately if run directly from command line
if (require.main === module) {
  seedDatabase();
}

module.exports = seedDatabase;
