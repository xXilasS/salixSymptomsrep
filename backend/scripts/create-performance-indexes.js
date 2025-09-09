#!/usr/bin/env node

/**
 * 🚀 PERFORMANCE INDEX CREATION SCRIPT
 * Creates missing database indexes for optimal query performance
 */

const mongoose = require('mongoose');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/salix-sop';

// Index definitions for optimal performance
const indexes = [
  // SOP Submissions - Critical for dashboard and listing queries
  {
    collection: 'sopsubmissions',
    indexes: [
      {
        fields: { submittedBy: 1, status: 1, submissionDate: -1 },
        name: 'submittedBy_status_submissionDate',
        background: true
      },
      {
        fields: { template: 1, status: 1, submissionDate: -1 },
        name: 'template_status_submissionDate',
        background: true
      },
      {
        fields: { location: 1, submissionDate: -1 },
        name: 'location_submissionDate',
        background: true
      },
      {
        fields: { status: 1, submissionDate: -1 },
        name: 'status_submissionDate',
        background: true
      },
      {
        fields: { documentNumber: 1 },
        name: 'documentNumber_unique',
        unique: true,
        background: true
      }
    ]
  },

  // Notifications - Critical for real-time updates
  {
    collection: 'notifications',
    indexes: [
      {
        fields: { 'recipients.user': 1, 'recipients.readAt': 1, createdAt: -1 },
        name: 'recipients_user_readAt_createdAt',
        background: true
      },
      {
        fields: { type: 1, createdAt: -1 },
        name: 'type_createdAt',
        background: true
      },
      {
        fields: { entityId: 1, entityType: 1, createdAt: -1 },
        name: 'entity_createdAt',
        background: true
      }
    ]
  },

  // Users - Critical for authentication and authorization
  {
    collection: 'users',
    indexes: [
      {
        fields: { email: 1 },
        name: 'email_unique',
        unique: true,
        background: true
      },
      {
        fields: { tenant: 1, legacyRole: 1, isActive: 1 },
        name: 'tenant_role_active',
        background: true
      },
      {
        fields: { passwordResetToken: 1, passwordResetExpires: 1 },
        name: 'passwordReset_token_expires',
        background: true,
        sparse: true
      },
      {
        fields: { 'locations.location': 1 },
        name: 'user_locations',
        background: true
      }
    ]
  },

  // Audit Logs - Critical for compliance and monitoring
  {
    collection: 'auditlogs',
    indexes: [
      {
        fields: { entityId: 1, entityType: 1, timestamp: -1 },
        name: 'entity_timestamp',
        background: true
      },
      {
        fields: { userId: 1, timestamp: -1 },
        name: 'user_timestamp',
        background: true
      },
      {
        fields: { action: 1, timestamp: -1 },
        name: 'action_timestamp',
        background: true
      },
      {
        fields: { timestamp: -1 },
        name: 'timestamp_desc',
        background: true
      }
    ]
  },

  // SOP Templates - Critical for form rendering
  {
    collection: 'soptemplates',
    indexes: [
      {
        fields: { category: 1, isActive: 1, createdAt: -1 },
        name: 'category_active_created',
        background: true
      },
      {
        fields: { documentNumber: 1 },
        name: 'documentNumber_unique',
        unique: true,
        background: true
      },
      {
        fields: { isActive: 1, version: -1 },
        name: 'active_version',
        background: true
      }
    ]
  },

  // Locations - Critical for multi-location support
  {
    collection: 'locations',
    indexes: [
      {
        fields: { code: 1 },
        name: 'code_unique',
        unique: true,
        background: true
      },
      {
        fields: { type: 1, 'operations.isActive': 1 },
        name: 'type_active',
        background: true
      }
    ]
  },

  // Messages - Critical for communication
  {
    collection: 'messages',
    indexes: [
      {
        fields: { to: 1, read: 1, createdAt: -1 },
        name: 'to_read_created',
        background: true
      },
      {
        fields: { from: 1, createdAt: -1 },
        name: 'from_created',
        background: true
      }
    ]
  }
];

async function createIndexes() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    const db = mongoose.connection.db;
    let totalIndexes = 0;
    let createdIndexes = 0;
    let skippedIndexes = 0;

    for (const collectionDef of indexes) {
      const { collection, indexes: collectionIndexes } = collectionDef;
      
      console.log(`\n📋 Processing collection: ${collection}`);
      
      // Check if collection exists
      const collections = await db.listCollections({ name: collection }).toArray();
      if (collections.length === 0) {
        console.log(`⚠️  Collection ${collection} does not exist, skipping...`);
        continue;
      }

      const coll = db.collection(collection);

      for (const indexDef of collectionIndexes) {
        totalIndexes++;
        const { fields, name, ...options } = indexDef;

        try {
          // Check if index already exists
          const existingIndexes = await coll.listIndexes().toArray();
          const indexExists = existingIndexes.some(idx => idx.name === name);

          if (indexExists) {
            console.log(`  ⏭️  Index ${name} already exists, skipping...`);
            skippedIndexes++;
            continue;
          }

          // Create the index
          console.log(`  🔨 Creating index: ${name}`);
          await coll.createIndex(fields, { name, ...options });
          console.log(`  ✅ Created index: ${name}`);
          createdIndexes++;

        } catch (error) {
          console.error(`  ❌ Failed to create index ${name}:`, error.message);
        }
      }
    }

    console.log('\n📊 Index Creation Summary:');
    console.log(`  Total indexes processed: ${totalIndexes}`);
    console.log(`  Indexes created: ${createdIndexes}`);
    console.log(`  Indexes skipped: ${skippedIndexes}`);

    // Analyze index usage (optional)
    console.log('\n🔍 Analyzing index usage...');
    await analyzeIndexUsage(db);

  } catch (error) {
    console.error('❌ Error creating indexes:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔗 Disconnected from MongoDB');
  }
}

async function analyzeIndexUsage(db) {
  try {
    const collections = ['sopsubmissions', 'users', 'notifications', 'auditlogs'];
    
    for (const collectionName of collections) {
      try {
        const coll = db.collection(collectionName);
        const stats = await coll.stats();
        
        console.log(`\n📈 ${collectionName}:`);
        console.log(`  Documents: ${stats.count.toLocaleString()}`);
        console.log(`  Size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
        console.log(`  Indexes: ${stats.nindexes}`);
        console.log(`  Index size: ${(stats.totalIndexSize / 1024 / 1024).toFixed(2)} MB`);
        
      } catch (error) {
        console.log(`  ⚠️  Could not analyze ${collectionName}: ${error.message}`);
      }
    }
  } catch (error) {
    console.log('⚠️  Could not perform index analysis:', error.message);
  }
}

// Run the script
if (require.main === module) {
  console.log('🚀 Starting Performance Index Creation...');
  createIndexes()
    .then(() => {
      console.log('✅ Performance indexes created successfully!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Failed to create performance indexes:', error);
      process.exit(1);
    });
}

module.exports = { createIndexes, indexes };
