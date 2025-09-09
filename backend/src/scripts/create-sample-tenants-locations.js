const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Tenant = require('../models/Tenant');
const Location = require('../models/Location');

// Load environment variables
dotenv.config();

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(async () => {
    console.log('MongoDB connected for sample tenant and location creation');
    
    try {
      // Create sample tenant
      let tenant = await Tenant.findOne({ subdomain: 'demo-meat-processing' });
      
      if (!tenant) {
        tenant = await Tenant.create({
          companyName: 'Demo Meat Processing Co.',
          subdomain: 'demo-meat-processing',
          contact: {
            primaryEmail: 'admin@demo-meat-processing.com',
            phone: '555-0123',
            address: {
              street: '123 Processing Plant Rd',
              city: 'Meatville',
              state: 'TX',
              zipCode: '12345',
              country: 'USA'
            }
          },
          subscription: {
            plan: 'professional',
            status: 'active',
            startDate: new Date(),
            features: ['multi_location', 'advanced_analytics', 'api_access']
          },
          settings: {
            timezone: 'America/Chicago',
            dateFormat: 'MM/DD/YYYY',
            currency: 'USD'
          },
          isActive: true
        });
        console.log(`Tenant created: ${tenant.companyName}`);
      } else {
        console.log(`Tenant already exists: ${tenant.companyName}`);
      }

      // Create sample locations
      const locations = [
        {
          name: 'Main Processing Plant',
          code: 'MAIN001',
          type: 'meat_processing',
          tenant: tenant._id,
          address: {
            street: '123 Processing Plant Rd',
            city: 'Meatville',
            state: 'TX',
            zipCode: '12345',
            country: 'USA'
          },
          contact: {
            phone: '555-0123',
            email: 'main@demo-meat-processing.com'
          },
          operationalHours: {
            monday: { open: '06:00', close: '18:00' },
            tuesday: { open: '06:00', close: '18:00' },
            wednesday: { open: '06:00', close: '18:00' },
            thursday: { open: '06:00', close: '18:00' },
            friday: { open: '06:00', close: '18:00' },
            saturday: { open: '08:00', close: '16:00' },
            sunday: { open: null, close: null }
          },
          capacity: {
            dailyProcessing: 5000,
            storage: 10000,
            employees: 25
          },
          certifications: ['HACCP', 'USDA', 'ISO 22000'],
          isActive: true
        },
        {
          name: 'Cold Storage Facility',
          code: 'COLD001',
          type: 'storage',
          tenant: tenant._id,
          address: {
            street: '456 Cold Storage Ave',
            city: 'Meatville',
            state: 'TX',
            zipCode: '12346',
            country: 'USA'
          },
          contact: {
            phone: '555-0124',
            email: 'cold@demo-meat-processing.com'
          },
          operationalHours: {
            monday: { open: '24/7', close: '24/7' },
            tuesday: { open: '24/7', close: '24/7' },
            wednesday: { open: '24/7', close: '24/7' },
            thursday: { open: '24/7', close: '24/7' },
            friday: { open: '24/7', close: '24/7' },
            saturday: { open: '24/7', close: '24/7' },
            sunday: { open: '24/7', close: '24/7' }
          },
          capacity: {
            storage: 50000,
            employees: 8
          },
          certifications: ['HACCP', 'USDA'],
          isActive: true
        }
      ];

      for (const locationData of locations) {
        const existingLocation = await Location.findOne({ code: locationData.code });
        
        if (!existingLocation) {
          const newLocation = await Location.create(locationData);
          console.log(`Location created: ${newLocation.name} (${newLocation.code})`);
        } else {
          console.log(`Location already exists: ${existingLocation.name} (${existingLocation.code})`);
        }
      }
      
      console.log('Sample tenants and locations created successfully');
    } catch (error) {
      console.error('Error creating sample tenants and locations:', error);
    }
    
    // Disconnect from MongoDB
    mongoose.disconnect();
  })
  .catch(err => {
    console.error('Error connecting to MongoDB:', err);
    process.exit(1);
  });