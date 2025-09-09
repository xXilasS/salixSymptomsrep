/**
 * Fix User Role - Update existing user to have correct role format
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

async function fixUserRole() {
  console.log('🔧 Fixing user role for Admin Panel access...\n');

  try {
    await connectDB();

    // Find and update the test user
    const user = await User.findOne({ email: 'admin@example.com' });
    
    if (!user) {
      console.log('❌ Test user not found!');
      console.log('💡 Run: node create-test-user.js');
      return;
    }

    console.log('👤 BEFORE UPDATE:');
    console.log(`   📧 Email: ${user.email}`);
    console.log(`   👤 Name: ${user.name}`);
    console.log(`   🔐 Role: ${user.role} (${typeof user.role})`);
    console.log(`   🔐 Legacy Role: ${user.legacyRole}`);

    // Update the user to have correct role format
    user.legacyRole = 'admin';
    user.role = undefined; // Clear the conflicting role field
    
    await user.save();

    console.log('\n✅ USER UPDATED:');
    console.log(`   📧 Email: ${user.email}`);
    console.log(`   👤 Name: ${user.name}`);
    console.log(`   🔐 Role: ${user.role}`);
    console.log(`   🔐 Legacy Role: ${user.legacyRole}`);

    // Also check if there's an admin@salix.com user
    const salixUser = await User.findOne({ email: 'admin@salix.com' });
    
    if (salixUser) {
      console.log('\n👤 FOUND SALIX USER:');
      console.log(`   📧 Email: ${salixUser.email}`);
      console.log(`   👤 Name: ${salixUser.name}`);
      console.log(`   🔐 Role: ${salixUser.role} (${typeof salixUser.role})`);
      console.log(`   🔐 Legacy Role: ${salixUser.legacyRole}`);

      // Update salix user too
      salixUser.legacyRole = 'admin';
      if (typeof salixUser.role === 'string') {
        salixUser.role = undefined; // Clear conflicting role
      }
      await salixUser.save();
      
      console.log('\n✅ SALIX USER UPDATED');
    }

    console.log('\n🎯 ADMIN PANEL ACCESS:');
    console.log('1. 🌐 Open: http://localhost:5174');
    console.log('2. 🔐 Login with: admin@example.com / admin123');
    console.log('3. 🛡️ Click "Admin Panel" in sidebar');
    console.log('4. ✅ Should now work!');

    console.log('\n✅ User role fixed! Admin Panel should now be accessible.');

  } catch (error) {
    console.error('❌ Error fixing user role:', error.message);
  } finally {
    mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
  }
}

// Run the fix
fixUserRole();
