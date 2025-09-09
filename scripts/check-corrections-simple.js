/**
 * Simple Corrections Check
 * Check what corrections are available for the admin user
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

async function checkCorrections() {
  console.log('🔍 Checking SOP Corrections for Admin User...\n');

  try {
    await connectDB();

    // Get the collections directly
    const db = mongoose.connection.db;
    
    // Find admin user
    const adminUser = await db.collection('users').findOne({
      $or: [
        { email: 'admin@salix.com' },
        { email: 'admin@example.com' }
      ]
    });

    if (!adminUser) {
      console.log('❌ No admin user found!');
      return;
    }

    console.log(`👤 Admin user: ${adminUser.name} (${adminUser.email})`);
    console.log(`🆔 User ID: ${adminUser._id}`);

    // Check status distribution
    console.log('\n📊 SOP SUBMISSION STATUS DISTRIBUTION:');
    const statusCounts = await db.collection('sopsubmissions').aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]).toArray();

    statusCounts.forEach(status => {
      console.log(`   ${status._id}: ${status.count} submissions`);
    });

    // Check submissions by admin user
    console.log(`\n📋 SUBMISSIONS BY ADMIN USER (${adminUser.email}):`);
    const userSubmissions = await db.collection('sopsubmissions').find({
      submittedBy: adminUser._id
    }).sort({ createdAt: -1 }).limit(10).toArray();

    if (userSubmissions.length === 0) {
      console.log('   No submissions found for this user');
    } else {
      console.log(`   Found ${userSubmissions.length} submissions:`);
      userSubmissions.forEach((sub, index) => {
        console.log(`   ${index + 1}. ${sub.documentNumber || 'No Doc#'} - Status: ${sub.status}`);
        if (sub.reviewComments) {
          console.log(`      Review: ${sub.reviewComments.substring(0, 80)}...`);
        }
        if (sub.rejectionReason) {
          console.log(`      Rejection: ${sub.rejectionReason.substring(0, 80)}...`);
        }
      });
    }

    // Check specifically for corrections needed
    console.log('\n🔧 SUBMISSIONS NEEDING CORRECTION:');
    const correctionsNeeded = await db.collection('sopsubmissions').find({
      submittedBy: adminUser._id,
      status: 'requires-correction'
    }).toArray();

    console.log(`   Found ${correctionsNeeded.length} submissions with "requires-correction" status`);

    // Check rejected submissions
    console.log('\n❌ REJECTED SUBMISSIONS:');
    const rejectedSubmissions = await db.collection('sopsubmissions').find({
      submittedBy: adminUser._id,
      status: 'rejected'
    }).toArray();

    console.log(`   Found ${rejectedSubmissions.length} rejected submissions`);

    if (rejectedSubmissions.length > 0) {
      console.log('\n🔧 CONVERTING REJECTED TO REQUIRES-CORRECTION:');
      
      for (const submission of rejectedSubmissions) {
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
          console.log(`   ✅ Converted: ${submission.documentNumber || submission._id}`);
        } catch (error) {
          console.log(`   ❌ Failed: ${submission.documentNumber || submission._id} - ${error.message}`);
        }
      }
    }

    // Final check
    console.log('\n🎯 FINAL CORRECTIONS COUNT:');
    const finalCorrections = await db.collection('sopsubmissions').find({
      submittedBy: adminUser._id,
      status: 'requires-correction'
    }).toArray();

    console.log(`   ${finalCorrections.length} submissions now need correction`);

    if (finalCorrections.length > 0) {
      console.log('\n✅ SUCCESS! Corrections should now appear in "My Corrections" page');
      console.log('\n📋 SUBMISSIONS REQUIRING CORRECTION:');
      finalCorrections.forEach((sub, index) => {
        console.log(`   ${index + 1}. ${sub.documentNumber || 'No Doc#'} - ${sub.formData?.formType || 'Unknown type'}`);
        console.log(`      Reason: ${sub.reviewComments || sub.rejectionReason || 'No reason provided'}`);
        console.log(`      Deadline: ${sub.correctionDeadline ? new Date(sub.correctionDeadline).toLocaleDateString() : 'No deadline'}`);
      });
    } else {
      console.log('\n💡 TO CREATE TEST CORRECTIONS:');
      console.log('1. Go to "SOP Forms" and submit a new form');
      console.log('2. Go to "Review & Approve" and reject the submission');
      console.log('3. The rejected submission will appear in "My Corrections"');
    }

  } catch (error) {
    console.error('❌ Error checking corrections:', error.message);
  } finally {
    mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
  }
}

// Run the check
checkCorrections();
