const mongoose = require('mongoose');
require('dotenv').config();
const User = require('../src/models/User');

async function checkAndCreateAdmin() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');
    
    const users = await User.find({}).select('name email legacyRole');
    console.log(`Found ${users.length} users:`);
    users.forEach(u => console.log(`- ${u.email} (${u.legacyRole})`));
    
    // Check if admin exists
    const adminUser = await User.findOne({ legacyRole: 'admin' });
    if (adminUser) {
      console.log('✅ Admin user exists:', adminUser.email);
      return adminUser._id;
    }
    
    // Create admin if none exists
    console.log('Creating admin user...');
    const admin = new User({
      name: 'System Admin',
      email: 'admin@salix-sop.com',
      password: 'admin123',
      legacyRole: 'admin',
      isActive: true
    });
    await admin.save();
    console.log('✅ Admin created:', admin.email);
    return admin._id;
    
  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await mongoose.disconnect();
  }
}

checkAndCreateAdmin();
