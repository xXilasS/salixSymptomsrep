const mongoose = require('mongoose');
const Tenant = require('../models/Tenant');

/**
 * Initialize default tenant if it doesn't exist
 */
async function initializeDefaultTenant() {
  try {
    // Check if default tenant exists
    let defaultTenant = await Tenant.findOne({ isDefault: true });
    
    if (!defaultTenant) {
      // Create default tenant
      defaultTenant = new Tenant({
        name: 'Salix SOP System',
        companyName: 'Salix Technologies',
        displayName: 'Salix SOP',
        subdomain: 'default',
        domain: 'salix.com',
        isDefault: true,
        isActive: true,
        contact: {
          primaryEmail: 'admin@salix.com',
          phone: '555-123-4567'
        },
        settings: {
          allowRegistration: true,
          requireEmailVerification: false,
          maxUsers: 1000,
          features: {
            sopManagement: true,
            analytics: true,
            auditLogs: true,
            notifications: true,
            messaging: true
          }
        },
        branding: {
          primaryColor: '#059669',
          secondaryColor: '#6b7280',
          logoUrl: '/assets/salix-logo.png'
        },
        compliance: {
          usdaCompliant: true,
          haccp: true,
          iso22000: false
        }
      });
      
      await defaultTenant.save();
      console.log('✅ Default tenant created successfully');
    } else {
      console.log('✅ Default tenant already exists');
    }
    
    return defaultTenant;
  } catch (error) {
    console.error('❌ Error initializing default tenant:', error);
    throw error;
  }
}

module.exports = { initializeDefaultTenant };

// Run if called directly
if (require.main === module) {
  const connectDB = require('../config/db');

  connectDB().then(async () => {
    await initializeDefaultTenant();
    process.exit(0);
  }).catch(error => {
    console.error('Database connection failed:', error);
    process.exit(1);
  });
}
