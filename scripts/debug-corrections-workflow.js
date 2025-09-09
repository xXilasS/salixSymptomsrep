/**
 * Debug Corrections Workflow
 * Check what SOP statuses exist and fix the corrections workflow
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

// SOP Submission Schema (simplified)
const sopSubmissionSchema = new mongoose.Schema({
  template: { type: mongoose.Schema.Types.ObjectId, ref: 'SOPTemplate' },
  submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: {
    type: String,
    enum: ['draft', 'submitted', 'in-review', 'approved', 'rejected', 'requires-correction']
  },
  formData: mongoose.Schema.Types.Mixed,
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewDate: Date,
  reviewComments: String,
  rejectionReason: String,
  correctionDeadline: Date,
  correctionNotes: String,
  resubmissionDate: Date,
  documentNumber: String,
  version: Number,
  submissionDate: Date,
  completionDate: Date
}, { timestamps: true });

const SOPSubmission = mongoose.model('SOPSubmission', sopSubmissionSchema);

// User Schema (simplified)
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  role: mongoose.Schema.Types.Mixed,
  legacyRole: String
});

const User = mongoose.model('User', userSchema);

async function debugCorrectionsWorkflow() {
  console.log('🔍 Debugging SOP Corrections Workflow...\n');

  try {
    await connectDB();

    // Get status distribution
    console.log('📊 SOP SUBMISSION STATUS DISTRIBUTION:');
    const statusCounts = await SOPSubmission.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    statusCounts.forEach(status => {
      console.log(`   ${status._id}: ${status.count} submissions`);
    });

    // Find admin user for testing
    const adminUser = await User.findOne({
      $or: [
        { role: 'admin' },
        { legacyRole: 'admin' },
        { email: 'admin@salix.com' }
      ]
    });

    if (!adminUser) {
      console.log('❌ No admin user found!');
      return;
    }

    console.log(`\n👤 Admin user: ${adminUser.name} (${adminUser.email})`);

    // Check submissions by this user
    console.log('\n📋 SUBMISSIONS BY ADMIN USER:');
    const userSubmissions = await SOPSubmission.find({ submittedBy: adminUser._id })
      .populate('template', 'title')
      .sort({ createdAt: -1 })
      .limit(10);

    if (userSubmissions.length === 0) {
      console.log('   No submissions found for this user');
    } else {
      userSubmissions.forEach((sub, index) => {
        console.log(`   ${index + 1}. ${sub.documentNumber} - Status: ${sub.status} - Template: ${sub.template?.title || 'Unknown'}`);
        if (sub.reviewComments) {
          console.log(`      Review: ${sub.reviewComments.substring(0, 100)}...`);
        }
      });
    }

    // Check for rejected submissions that should be corrections
    console.log('\n🔍 REJECTED SUBMISSIONS THAT COULD BE CORRECTIONS:');
    const rejectedSubmissions = await SOPSubmission.find({ 
      status: 'rejected',
      submittedBy: adminUser._id 
    })
    .populate('template', 'title')
    .populate('submittedBy', 'name email')
    .sort({ createdAt: -1 })
    .limit(5);

    if (rejectedSubmissions.length === 0) {
      console.log('   No rejected submissions found');
    } else {
      console.log(`   Found ${rejectedSubmissions.length} rejected submissions:`);
      rejectedSubmissions.forEach((sub, index) => {
        console.log(`   ${index + 1}. ${sub.documentNumber} - ${sub.template?.title || 'Unknown'}`);
        console.log(`      Rejected: ${sub.reviewDate ? new Date(sub.reviewDate).toLocaleDateString() : 'Unknown date'}`);
        console.log(`      Reason: ${sub.reviewComments || sub.rejectionReason || 'No reason provided'}`);
        console.log(`      Deadline: ${sub.correctionDeadline ? new Date(sub.correctionDeadline).toLocaleDateString() : 'No deadline'}`);
      });
    }

    // Check for requires-correction submissions
    console.log('\n✅ SUBMISSIONS REQUIRING CORRECTION:');
    const correctionsNeeded = await SOPSubmission.find({ 
      status: 'requires-correction',
      submittedBy: adminUser._id 
    })
    .populate('template', 'title')
    .sort({ createdAt: -1 })
    .limit(5);

    if (correctionsNeeded.length === 0) {
      console.log('   No submissions with "requires-correction" status found');
    } else {
      console.log(`   Found ${correctionsNeeded.length} submissions needing correction:`);
      correctionsNeeded.forEach((sub, index) => {
        console.log(`   ${index + 1}. ${sub.documentNumber} - ${sub.template?.title || 'Unknown'}`);
        console.log(`      Review: ${sub.reviewComments || 'No comments'}`);
        console.log(`      Deadline: ${sub.correctionDeadline ? new Date(sub.correctionDeadline).toLocaleDateString() : 'No deadline'}`);
      });
    }

    // Offer to fix rejected submissions
    if (rejectedSubmissions.length > 0) {
      console.log('\n🔧 FIXING REJECTED SUBMISSIONS:');
      console.log('Converting rejected submissions to "requires-correction" status...');
      
      for (const submission of rejectedSubmissions) {
        try {
          await SOPSubmission.findByIdAndUpdate(submission._id, {
            status: 'requires-correction',
            correctionDeadline: submission.correctionDeadline || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
          });
          console.log(`   ✅ Fixed: ${submission.documentNumber}`);
        } catch (error) {
          console.log(`   ❌ Failed to fix: ${submission.documentNumber} - ${error.message}`);
        }
      }
    }

    // Final status check
    console.log('\n📊 FINAL STATUS DISTRIBUTION:');
    const finalStatusCounts = await SOPSubmission.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    finalStatusCounts.forEach(status => {
      console.log(`   ${status._id}: ${status.count} submissions`);
    });

    // Check corrections for admin user specifically
    const adminCorrections = await SOPSubmission.find({ 
      status: 'requires-correction',
      submittedBy: adminUser._id 
    }).countDocuments();

    console.log(`\n🎯 CORRECTIONS FOR ADMIN USER: ${adminCorrections} submissions`);

    if (adminCorrections > 0) {
      console.log('\n✅ SUCCESS! The "My Corrections" page should now show submissions.');
    } else {
      console.log('\n💡 TO TEST CORRECTIONS:');
      console.log('1. Submit a new SOP form');
      console.log('2. Go to "Review & Approve" and reject it');
      console.log('3. Check "My Corrections" page');
    }

  } catch (error) {
    console.error('❌ Error debugging corrections:', error.message);
  } finally {
    mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
  }
}

// Run the debug
debugCorrectionsWorkflow();
