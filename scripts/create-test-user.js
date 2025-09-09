/**
 * Create Test User for MFA Testing
 * Creates a test user account to test the MFA system
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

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
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, default: 'admin' },
  tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant' },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

// Tenant Schema (simplified)
const tenantSchema = new mongoose.Schema({
  companyName: { type: String, required: true },
  subdomain: { type: String, required: true },
  contact: {
    primaryEmail: { type: String, required: true }
  },
  status: {
    isActive: { type: Boolean, default: true }
  },
  createdAt: { type: Date, default: Date.now }
});

const Tenant = mongoose.model('Tenant', tenantSchema);

async function createTestUser() {
  console.log('🚀 Creating test user for MFA testing...\n');

  try {
    await connectDB();

    // Check if default tenant exists
    let tenant = await Tenant.findOne({ subdomain: 'default' });
    
    if (!tenant) {
      console.log('📊 Creating default tenant...');
      tenant = await Tenant.create({
        companyName: 'Salix SOP System',
        subdomain: 'default',
        contact: {
          primaryEmail: 'admin@salix-sop.com'
        },
        status: {
          isActive: true
        }
      });
      console.log('✅ Default tenant created');
    } else {
      console.log('✅ Default tenant found');
    }

    // Check if test user already exists
    const existingUser = await User.findOne({ email: 'admin@example.com' });
    
    if (existingUser) {
      console.log('ℹ️  Test user already exists');
      console.log(`   📧 Email: ${existingUser.email}`);
      console.log(`   👤 Name: ${existingUser.name}`);
      console.log(`   🔐 Role: ${existingUser.role}`);
      console.log('\n🎯 You can now test MFA with these credentials:');
      console.log('   📧 Email: admin@example.com');
      console.log('   🔑 Password: admin123');
    } else {
      console.log('👤 Creating test user...');
      
      // Hash password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('admin123', salt);

      // Create test user with both legacy and RBAC role support
      const testUser = await User.create({
        name: 'Test Admin',
        email: 'admin@example.com',
        password: hashedPassword,
        legacyRole: 'admin', // Use legacy role for backward compatibility
        tenant: tenant._id,
        isActive: true
      });

      console.log('✅ Test user created successfully!');
      console.log(`   📧 Email: ${testUser.email}`);
      console.log(`   👤 Name: ${testUser.name}`);
      console.log(`   🔐 Role: ${testUser.role}`);
      console.log(`   🏢 Tenant: ${tenant.companyName}`);
    }

    console.log('\n🎯 MFA TESTING INSTRUCTIONS:');
    console.log('1. 🌐 Open: http://localhost:3000');
    console.log('2. 🔐 Login with:');
    console.log('   📧 Email: admin@example.com');
    console.log('   🔑 Password: admin123');
    console.log('3. 🛡️ Click "Security Settings" in sidebar');
    console.log('4. 🔐 Go to "Multi-Factor Authentication" tab');
    console.log('5. 🚀 Click "Setup MFA" to begin');

    console.log('\n📱 WHAT YOU\'LL NEED:');
    console.log('• Google Authenticator, Authy, or similar app');
    console.log('• Your phone to scan the QR code');
    console.log('• A secure place to store backup codes');

    console.log('\n✅ Ready to test MFA setup!');

  } catch (error) {
    console.error('❌ Error creating test user:', error.message);
    
    if (error.code === 11000) {
      console.log('ℹ️  User already exists - you can use existing credentials');
      console.log('   📧 Email: admin@example.com');
      console.log('   🔑 Password: admin123');
    }
  } finally {
    mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
  }
}

// Run the script
createTestUser();
