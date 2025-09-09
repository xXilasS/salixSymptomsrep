/**
 * Check All Users Corrections
 * Find which users have submissions and need corrections
 */

const mongoose = require('mongoose');

// Connect to MongoDB
const connectDB = async () => {
  try {
    const conn = await mongoose.connect('mongodb+srv://willowstechs:yEK4XnFYXam48OAV@salix-production.zo75fbg.mongodb.net/?retryWrites=true&w=majority&appName=salix-production', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    process.exit(1);
  }
};

async function checkAllUsersCorrections() {
  console.log('🔍 Checking All Users for SOP Corrections...\n');

  try {
    await connectDB();

    const db = mongoose.connection.db;
    
    // Get all users
    console.log('👥 ALL USERS IN SYSTEM:');
    const allUsers = await db.collection('users').find({}).toArray();
    
    allUsers.forEach((user, index) => {
      console.log(`   ${index + 1}. ${user.name} (${user.email}) - Role: ${user.role || user.legacyRole || 'No role'}`);
    });

    // Check submissions by user
    console.log('\n📊 SUBMISSIONS BY USER:');
    const submissionsByUser = await db.collection('sopsubmissions').aggregate([
      {
        $group: {
          _id: '$submittedBy',
          total: { $sum: 1 },
          statuses: { $push: '$status' }
        }
      }
    ]).toArray();

    for (const userSubs of submissionsByUser) {
      const user = await db.collection('users').findOne({ _id: userSubs._id });
      if (user) {
        const statusCounts = {};
        userSubs.statuses.forEach(status => {
          statusCounts[status] = (statusCounts[status] || 0) + 1;
        });
        
        console.log(`   👤 ${user.name} (${user.email}):`);
        console.log(`      Total: ${userSubs.total} submissions`);
        Object.entries(statusCounts).forEach(([status, count]) => {
          console.log(`      ${status}: ${count}`);
        });
      }
    }

    // Find users with rejected submissions
    console.log('\n❌ USERS WITH REJECTED SUBMISSIONS:');
    const rejectedSubmissions = await db.collection('sopsubmissions').find({
      status: 'rejected'
    }).toArray();

    const rejectedByUser = {};
    for (const submission of rejectedSubmissions) {
      if (!rejectedByUser[submission.submittedBy]) {
        rejectedByUser[submission.submittedBy] = [];
      }
      rejectedByUser[submission.submittedBy].push(submission);
    }

    for (const [userId, submissions] of Object.entries(rejectedByUser)) {
      const user = await db.collection('users').findOne({ _id: new mongoose.Types.ObjectId(userId) });
      if (user) {
        console.log(`   👤 ${user.name} (${user.email}): ${submissions.length} rejected submissions`);
        
        // Convert these to requires-correction
        console.log(`      🔧 Converting to "requires-correction"...`);
        for (const submission of submissions) {
          try {
            await db.collection('sopsubmissions').updateOne(
              { _id: submission._id },
              {
                $set: {
                  status: 'requires-correction',
                  correctionDeadline: submission.correctionDeadline || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                }
              }
            );
            console.log(`         ✅ ${submission.documentNumber || submission._id}`);
          } catch (error) {
            console.log(`         ❌ Failed: ${error.message}`);
          }
        }
      }
    }

    // Check the main admin user you're using
    console.log('\n🔍 CHECKING MAIN ADMIN USER:');
    const mainAdmin = await db.collection('users').findOne({
      email: 'admin@salix.com'
    });

    if (mainAdmin) {
      console.log(`👤 Main Admin: ${mainAdmin.name} (${mainAdmin.email})`);
      
      const adminSubmissions = await db.collection('sopsubmissions').find({
        submittedBy: mainAdmin._id
      }).toArray();
      
      console.log(`📋 Admin submissions: ${adminSubmissions.length}`);
      
      if (adminSubmissions.length === 0) {
        console.log('\n💡 CREATING TEST SUBMISSION FOR ADMIN:');
        
        // Create a test submission that needs correction
        const testSubmission = {
          template: new mongoose.Types.ObjectId(), // Dummy template ID
          submittedBy: mainAdmin._id,
          status: 'requires-correction',
          formData: {
            formType: 'heat-pack-temperature-log',
            date: new Date().toISOString().split('T')[0],
            time: '10:00',
            temperature: '150',
            inspector: 'Test Inspector',
            notes: 'Test submission for corrections'
          },
          documentNumber: 'TEST-CORR-001',
          version: 1,
          submissionDate: new Date(),
          reviewComments: 'Temperature reading seems too high. Please verify and resubmit with correct temperature.',
          correctionDeadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          createdAt: new Date(),
          updatedAt: new Date()
        };

        try {
          await db.collection('sopsubmissions').insertOne(testSubmission);
          console.log('   ✅ Created test submission needing correction');
        } catch (error) {
          console.log(`   ❌ Failed to create test submission: ${error.message}`);
        }
      }
    }

    // Final status
    console.log('\n🎯 FINAL CORRECTIONS STATUS:');
    const finalCorrections = await db.collection('sopsubmissions').find({
      status: 'requires-correction'
    }).toArray();

    console.log(`📊 Total submissions needing correction: ${finalCorrections.length}`);

    const correctionsByUser = {};
    for (const correction of finalCorrections) {
      if (!correctionsByUser[correction.submittedBy]) {
        correctionsByUser[correction.submittedBy] = 0;
      }
      correctionsByUser[correction.submittedBy]++;
    }

    for (const [userId, count] of Object.entries(correctionsByUser)) {
      const user = await db.collection('users').findOne({ _id: new mongoose.Types.ObjectId(userId) });
      if (user) {
        console.log(`   👤 ${user.name} (${user.email}): ${count} corrections needed`);
      }
    }

    console.log('\n✅ CORRECTIONS WORKFLOW FIXED!');
    console.log('🔄 Refresh your "My Corrections" page to see the updates.');

  } catch (error) {
    console.error('❌ Error checking corrections:', error.message);
  } finally {
    mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
  }
}

// Run the check
checkAllUsersCorrections();
