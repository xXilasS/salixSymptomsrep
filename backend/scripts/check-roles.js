#!/usr/bin/env node

/**
 * 🔍 ROLE CHECKER
 * 
 * Check what roles exist and which users have which roles
 */

const mongoose = require('mongoose');
require('dotenv').config();

async function checkRoles() {
  try {
    console.log('🔗 Connecting to MongoDB Atlas...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB Atlas');

    const Role = require('../src/models/Role');
    const User = require('../src/models/User');

    // Check all roles
    console.log('\n🔑 Checking Roles...');
    const roles = await Role.find().sort({ level: 1 });
    
    console.log(`Found ${roles.length} roles:`);
    roles.forEach(role => {
      console.log(`  - ${role.name} (${role.displayName}) - Level: ${role.level} - ID: ${role._id}`);
    });

    // Check all users and their roles
    console.log('\n👤 Checking Users and their Roles...');
    const users = await User.find().populate('role');
    
    console.log(`Found ${users.length} users:`);
    users.forEach(user => {
      const roleName = user.role ? user.role.name : 'No role';
      const roleLevel = user.role ? user.role.level : 'N/A';
      console.log(`  - ${user.name} (${user.email})`);
      console.log(`    Role: ${roleName} (Level: ${roleLevel})`);
      console.log(`    Legacy Role: ${user.legacyRole}`);
      console.log(`    Role ID: ${user.role ? user.role._id : 'None'}`);
      console.log('');
    });

    // Find the admin role specifically
    console.log('🔍 Looking for admin role...');
    const adminRole = await Role.findOne({ name: 'admin' });
    if (adminRole) {
      console.log(`✅ Admin role found: ${adminRole._id}`);
      console.log(`   Name: ${adminRole.name}`);
      console.log(`   Display Name: ${adminRole.displayName}`);
      console.log(`   Level: ${adminRole.level}`);
      
      // Find users with admin role
      const adminUsers = await User.find({ role: adminRole._id }).populate('role');
      console.log(`\n👑 Users with admin role (${adminUsers.length}):`);
      adminUsers.forEach(user => {
        console.log(`  - ${user.name} (${user.email})`);
      });
    } else {
      console.log('❌ No admin role found!');
    }

  } catch (error) {
    console.error('❌ Error checking roles:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

checkRoles();
