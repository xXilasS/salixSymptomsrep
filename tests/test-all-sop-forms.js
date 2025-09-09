#!/usr/bin/env node

const axios = require('axios');

const BASE_URL = 'http://localhost:3001/api';

// Test data for each form type
const testForms = [
  {
    name: 'Heat Pack Temperature Log',
    formType: 'heat-pack-temperature-log',
    data: {
      formType: 'heat-pack-temperature-log',
      submitterName: 'Test User',
      submissionDate: '2025-07-20',
      shift: 'Day',
      supervisor: 'Test Supervisor',
      entries: [
        {
          heat_pack_id: 'HP001',
          initial_temperature: 35,
          target_temperature: 165,
          final_temperature: 163,
          heating_duration: 45,
          temperature_stable: 'yes',
          time_recorded: '10:30',
          operator_initials: 'TU',
          notes: 'Test entry'
        }
      ],
      metadata: {
        location: 'Test Location',
        equipment: 'Heat Pack Unit 1'
      }
    }
  },
  {
    name: 'Cooler Temperature Monitoring',
    formType: 'cooler-temperature-monitoring',
    data: {
      formType: 'cooler-temperature-monitoring',
      submitterName: 'Test User',
      submissionDate: '2025-07-20',
      shift: 'Day',
      supervisor: 'Test Supervisor',
      entries: [
        {
          cooler_id: 'C001',
          temperature: 38,
          time_recorded: '10:30',
          inspector_name: 'Test Inspector',
          notes: 'Temperature within range'
        }
      ],
      metadata: {
        location: 'Test Location',
        equipment: 'Cooler Unit 1'
      }
    }
  },
  {
    name: 'Product Receiving Temperature Log',
    formType: 'product-receiving-temperature-log',
    data: {
      formType: 'product-receiving-temperature-log',
      submitterName: 'Test User',
      submissionDate: '2025-07-20',
      shift: 'Day',
      supervisor: 'Test Supervisor',
      entries: [
        {
          product_id: 'P001',
          supplier: 'Test Supplier',
          receiving_temperature: 36,
          target_temperature: 38,
          time_received: '09:15',
          inspector_name: 'Test Inspector',
          acceptance_status: 'Accept',
          notes: 'Product received in good condition'
        }
      ],
      metadata: {
        location: 'Test Location',
        dock: 'Dock 1'
      }
    }
  },
  {
    name: 'Weight Formulation Record',
    formType: 'weight-formulation-record-log',
    data: {
      formType: 'weight-formulation-record-log',
      submitterName: 'Test User',
      submissionDate: '2025-07-20',
      shift: 'Day',
      supervisor: 'Test Supervisor',
      entries: [
        {
          batch_number: 'B001',
          product_type: 'Ground Beef',
          target_weight: 100,
          actual_weight: 99.5,
          formulation_date: '2025-07-20',
          operator_name: 'Test Operator',
          quality_check: 'yes',
          notes: 'Batch within tolerance'
        }
      ],
      metadata: {
        location: 'Test Location',
        line: 'Production Line 1'
      }
    }
  }
];

async function getAuthToken() {
  try {
    const response = await axios.post(`${BASE_URL}/auth/login`, {
      email: 'admin@salix.com',
      password: 'admin123'
    });
    return response.data.token;
  } catch (error) {
    console.error('❌ Failed to get auth token:', error.message);
    throw error;
  }
}

async function testFormSubmission(formData, token) {
  try {
    console.log(`\n🧪 Testing: ${formData.name}`);
    console.log(`📝 Form Type: ${formData.formType}`);
    
    const response = await axios.post(`${BASE_URL}/sop-submissions`, formData.data, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    if (response.status === 201) {
      console.log(`✅ ${formData.name}: SUCCESS (${response.status})`);
      console.log(`📄 Submission ID: ${response.data.data._id}`);
      return true;
    } else {
      console.log(`⚠️ ${formData.name}: Unexpected status ${response.status}`);
      return false;
    }
  } catch (error) {
    console.log(`❌ ${formData.name}: FAILED`);
    if (error.response) {
      console.log(`   Status: ${error.response.status}`);
      console.log(`   Error: ${error.response.data.message || error.response.data.error || 'Unknown error'}`);
    } else {
      console.log(`   Error: ${error.message}`);
    }
    return false;
  }
}

async function runAllTests() {
  console.log('🚀 Starting SOP Form Tests...\n');
  
  try {
    // Get authentication token
    console.log('🔑 Getting authentication token...');
    const token = await getAuthToken();
    console.log('✅ Authentication successful');
    
    // Test each form
    let successCount = 0;
    for (const formData of testForms) {
      const success = await testFormSubmission(formData, token);
      if (success) successCount++;
      
      // Small delay between tests
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    // Summary
    console.log('\n📊 TEST SUMMARY:');
    console.log(`✅ Successful: ${successCount}/${testForms.length}`);
    console.log(`❌ Failed: ${testForms.length - successCount}/${testForms.length}`);
    
    if (successCount === testForms.length) {
      console.log('\n🎉 ALL SOP FORMS ARE WORKING! 🎉');
    } else {
      console.log('\n⚠️ Some forms need attention');
    }
    
  } catch (error) {
    console.error('💥 Test suite failed:', error.message);
  }
}

// Run the tests
runAllTests();
