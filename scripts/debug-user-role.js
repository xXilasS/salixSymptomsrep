/**
 * Debug User Role - Check what role the current user has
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

// User Schema (simplified)
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  role: mongoose.Schema.Types.Mixed, // Could be string or ObjectId
  legacyRole: String,
  tenant: mongoose.Schema.Types.ObjectId,
  isActive: Boolean,
  createdAt: Date
});

const User = mongoose.model('User', userSchema);

async function debugUserRole() {
  console.log('🔍 Debugging User Role for Admin Panel Visibility...\n');

  try {
    await connectDB();

    // Find the test user
    const user = await User.findOne({ email: 'admin@example.com' });
    
    if (!user) {
      console.log('❌ Test user not found!');
      console.log('💡 Run: node create-test-user.js');
      return;
    }

    console.log('👤 USER DETAILS:');
    console.log(`   📧 Email: ${user.email}`);
    console.log(`   👤 Name: ${user.name}`);
    console.log(`   🔐 Role: ${user.role}`);
    console.log(`   🔐 Role Type: ${typeof user.role}`);
    console.log(`   🔐 Legacy Role: ${user.legacyRole}`);
    console.log(`   🏢 Tenant: ${user.tenant}`);
    console.log(`   ✅ Active: ${user.isActive}`);

    // Check role value
    console.log('\n🔍 ROLE ANALYSIS:');
    if (user.role === 'admin') {
      console.log('   ✅ Role is exactly "admin" (string)');
    } else if (user.role && user.role.toString() === 'admin') {
      console.log('   ⚠️  Role converts to "admin" but is not a string');
      console.log(`   📝 Actual value: ${JSON.stringify(user.role)}`);
    } else {
      console.log('   ❌ Role is NOT "admin"');
      console.log(`   📝 Actual value: ${JSON.stringify(user.role)}`);
    }

    // Check lowercase conversion
    const roleLower = user.role ? user.role.toString().toLowerCase() : 'undefined';
    console.log(`   🔤 Lowercase: "${roleLower}"`);

    // Sidebar visibility check
    const adminRoles = ['admin'];
    const isVisible = adminRoles.includes(roleLower);
    console.log(`   👁️  Admin Panel Visible: ${isVisible ? '✅ YES' : '❌ NO'}`);

    // Check all users for comparison
    console.log('\n📊 ALL USERS IN DATABASE:');
    const allUsers = await User.find({}, 'email role legacyRole').limit(10);
    allUsers.forEach((u, index) => {
      console.log(`   ${index + 1}. ${u.email} - Role: ${u.role} (${typeof u.role}) - Legacy: ${u.legacyRole}`);
    });

    // Recommendations
    console.log('\n💡 RECOMMENDATIONS:');
    if (!isVisible) {
      console.log('   🔧 SOLUTION 1: Update user role to "admin"');
      console.log('   🔧 SOLUTION 2: Add current role to admin panel roles');
      console.log('   🔧 SOLUTION 3: Remove role restriction from admin panel');
    } else {
      console.log('   ✅ User role should show Admin Panel');
      console.log('   🔍 Check frontend localStorage for user data');
      console.log('   🔍 Check if user is properly logged in');
    }

  } catch (error) {
    console.error('❌ Error debugging user role:', error.message);
  } finally {
    mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
  }
}

// Run the debug
debugUserRole();
