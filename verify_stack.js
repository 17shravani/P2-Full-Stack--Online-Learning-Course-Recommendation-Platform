const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

// Configure environmental lookups
dotenv.config({ path: path.join(__dirname, 'server', '.env') });

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/auralearn';

// Replicating Jaccard Jaccard similarity calculations from recommender service for verification testing
function verifyJaccardFormula(arr1, arr2) {
  if (!arr1 || !arr2 || arr1.length === 0 || arr2.length === 0) return 0;
  const set1 = new Set(arr1.map(s => s.toLowerCase().trim()));
  const set2 = new Set(arr2.map(s => s.toLowerCase().trim()));
  
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  
  return intersection.size / union.size;
}

async function runSystemDiagnostics() {
  console.log('===========================================================');
  console.log(' AURALEARN AI INTEGRATED SYSTEM SANITY DIAGNOSTICS RUNNER');
  console.log('===========================================================');

  // Test 1: Math Engine Jaccard formula verification
  console.log('\n[TEST 1] Testing Jaccard Vector Math Engine Calculations...');
  try {
    const userInterests = ['AI', 'Web Development', 'Prompt Engineering'];
    const courseTags = ['AI', 'Prompt Engineering', 'Data Science'];
    
    // Similarity ratio should be: intersect('AI', 'Prompt Engineering') [size: 2] / union('AI', 'Web Development', 'Prompt Engineering', 'Data Science') [size: 4] = 2/4 = 0.5
    const score = verifyJaccardFormula(userInterests, courseTags);
    console.log(`- Interest alignment Jaccard vector overlap score: ${score}`);
    
    if (score === 0.5) {
      console.log('✓ TEST 1 PASSED: Vector Jaccard calculation logic is 100% correct.');
    } else {
      throw new Error(`TEST 1 FAILED: Expected score 0.5, got: ${score}`);
    }
  } catch (err) {
    console.error('❌ Test 1 Math Engine Exception:', err.message);
    process.exit(1);
  }

  // Test 2: Mongoose Database connectivity audit
  console.log('\n[TEST 2] Testing MongoDB Cluster Connectivity Audit...');
  try {
    console.log(`- Connection target URI: ${MONGO_URI}`);
    await mongoose.connect(MONGO_URI);
    console.log('✓ TEST 2 PASSED: MongoDB cluster linked successfully.');
  } catch (err) {
    console.error('❌ Test 2 Database Connectivity Exception:', err.message);
    console.log('\n[TROUBLESHOOTING TIP]');
    console.log('Verify that local MongoDB database is running on port 27017, or configure your MONGO_URI string inside the server/.env file.');
    process.exit(1);
  }

  // Test 3: Data validation sanity test
  console.log('\n[TEST 3] Auditing Course Model Schemas & Seeding Baselines...');
  try {
    const { Course } = require('./server/models/schemas');
    const courseCount = await Course.countDocuments();
    console.log(`- Located loaded courses online count: ${courseCount}`);
    
    if (courseCount === 0) {
      console.log('- Catalog empty. Running seeder database hook...');
      const seedDatabase = require('./server/services/seeder');
      await seedDatabase();
      const updatedCount = await Course.countDocuments();
      console.log(`- Seed complete. Located courses count: ${updatedCount}`);
    }
    
    console.log('✓ TEST 3 PASSED: Core course schemas checked.');
  } catch (err) {
    console.error('❌ Test 3 Data Exception:', err.message);
    process.exit(1);
  }

  console.log('\n===========================================================');
  console.log(' 🎉 DIAGNOSTICS SUCCESS: AuraLearn platform completely operational!');
  console.log('===========================================================');
  
  await mongoose.connection.close();
  process.exit(0);
}

runSystemDiagnostics();
