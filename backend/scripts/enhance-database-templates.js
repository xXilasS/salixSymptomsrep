const mongoose = require('mongoose');
require('dotenv').config();

const SOPTemplate = require('../src/models/SOPTemplate');

// Enhanced template structures with detailed form definitions
const enhancedTemplateStructures = {
  // Equipment Maintenance (Enhanced)
  'SOP-005': {
    formType: 'standard',
    sections: [
      {
        title: 'Equipment Maintenance',
        description: 'Regular equipment maintenance procedures',
        layout: 'standard',
        fields: [
          {
            name: 'submittedBy',
            label: 'Submitted By',
            type: 'text',
            required: true,
            width: 50,
            validation: [{ type: 'required', message: 'Submitter name is required' }]
          },
          {
            name: 'submissionDate',
            label: 'Submission Date',
            type: 'date',
            required: true,
            width: 50,
            validation: [{ type: 'required', message: 'Submission date is required' }]
          },
          {
            name: 'shift',
            label: 'Shift',
            type: 'select',
            required: true,
            width: 50,
            options: [
              { label: 'Day Shift', value: 'day' },
              { label: 'Night Shift', value: 'night' },
              { label: 'Weekend', value: 'weekend' }
            ]
          },
          {
            name: 'supervisor',
            label: 'Supervisor',
            type: 'text',
            required: true,
            width: 50,
            validation: [{ type: 'required', message: 'Supervisor name is required' }]
          }
        ],
        table: {
          title: 'Equipment Maintenance Entries',
          description: '1 Entry',
          columns: [
            { header: '#', field: 'index', type: 'index', width: '5%' },
            { header: 'EQUIPMENT', field: 'equipment', type: 'text', width: '15%' },
            { header: 'MAINTENANCE TYPE', field: 'maintenanceType', type: 'select', width: '15%',
              options: [
                { label: 'Cleaning', value: 'cleaning' },
                { label: 'Inspection', value: 'inspection' },
                { label: 'Repair', value: 'repair' },
                { label: 'Calibration', value: 'calibration' },
                { label: 'Lubrication', value: 'lubrication' }
              ]
            },
            { header: 'SCHEDULED TIME', field: 'scheduledTime', type: 'time', width: '12%' },
            { header: 'ACTUAL TIME', field: 'actualTime', type: 'time', width: '12%' },
            { header: 'COMPLETED', field: 'completed', type: 'yesno', width: '10%' },
            { header: 'TECHNICIAN', field: 'technician', type: 'text', width: '15%' },
            { header: 'NOTES', field: 'notes', type: 'textarea', width: '16%' }
          ],
          minRows: 1,
          defaultRows: 3,
          allowAddRows: true,
          allowDeleteRows: true
        }
      }
    ]
  },

  // Temperature Monitoring (Enhanced)
  'SOP-002': {
    formType: 'standard',
    sections: [
      {
        title: 'Temperature Monitoring',
        description: 'Daily temperature monitoring procedures',
        layout: 'standard',
        fields: [
          {
            name: 'submittedBy',
            label: 'Submitted By',
            type: 'text',
            required: true,
            width: 50,
            validation: [{ type: 'required', message: 'Submitter name is required' }]
          },
          {
            name: 'submissionDate',
            label: 'Submission Date',
            type: 'date',
            required: true,
            width: 50,
            validation: [{ type: 'required', message: 'Submission date is required' }]
          },
          {
            name: 'facility',
            label: 'Facility',
            type: 'select',
            required: true,
            width: 50,
            options: [
              { label: 'Main Plant', value: 'main-plant' },
              { label: 'Processing Area A', value: 'area-a' },
              { label: 'Processing Area B', value: 'area-b' },
              { label: 'Cold Storage', value: 'cold-storage' }
            ]
          },
          {
            name: 'weatherConditions',
            label: 'Weather Conditions',
            type: 'select',
            required: false,
            width: 50,
            options: [
              { label: 'Normal', value: 'normal' },
              { label: 'Hot', value: 'hot' },
              { label: 'Cold', value: 'cold' },
              { label: 'Humid', value: 'humid' }
            ]
          }
        ],
        table: {
          title: 'Temperature Readings',
          description: '1 Reading',
          columns: [
            { header: '#', field: 'index', type: 'index', width: '5%' },
            { header: 'TIME', field: 'time', type: 'time', width: '12%' },
            { header: 'LOCATION', field: 'location', type: 'select', width: '15%',
              options: [
                { label: 'Cooler 1', value: 'cooler-1' },
                { label: 'Cooler 2', value: 'cooler-2' },
                { label: 'Freezer 1', value: 'freezer-1' },
                { label: 'Freezer 2', value: 'freezer-2' },
                { label: 'Processing Room', value: 'processing' }
              ]
            },
            { header: 'TARGET TEMP', field: 'targetTemp', type: 'temperature', width: '12%' },
            { header: 'ACTUAL TEMP', field: 'actualTemp', type: 'temperature', width: '12%' },
            { header: 'HUMIDITY', field: 'humidity', type: 'number', width: '10%' },
            { header: 'ALARM STATUS', field: 'alarmStatus', type: 'select', width: '12%',
              options: [
                { label: 'Normal', value: 'normal', color: 'green' },
                { label: 'Warning', value: 'warning', color: 'yellow' },
                { label: 'Critical', value: 'critical', color: 'red' }
              ]
            },
            { header: 'CORRECTIVE ACTION', field: 'correctiveAction', type: 'textarea', width: '15%' },
            { header: 'NOTES', field: 'notes', type: 'textarea', width: '12%' }
          ],
          minRows: 1,
          defaultRows: 4,
          allowAddRows: true,
          allowDeleteRows: true
        }
      }
    ]
  },

  // Storage Procedures (Enhanced)
  'SOP-004': {
    formType: 'standard',
    sections: [
      {
        title: 'Storage Procedures',
        description: 'Proper storage and inventory procedures',
        layout: 'standard',
        fields: [
          {
            name: 'submittedBy',
            label: 'Submitted By',
            type: 'text',
            required: true,
            width: 50,
            validation: [{ type: 'required', message: 'Submitter name is required' }]
          },
          {
            name: 'submissionDate',
            label: 'Submission Date',
            type: 'date',
            required: true,
            width: 50,
            validation: [{ type: 'required', message: 'Submission date is required' }]
          },
          {
            name: 'storageArea',
            label: 'Storage Area',
            type: 'select',
            required: true,
            width: 50,
            options: [
              { label: 'Dry Storage', value: 'dry-storage' },
              { label: 'Cold Storage', value: 'cold-storage' },
              { label: 'Freezer Storage', value: 'freezer-storage' },
              { label: 'Chemical Storage', value: 'chemical-storage' }
            ]
          },
          {
            name: 'supervisor',
            label: 'Supervisor',
            type: 'text',
            required: true,
            width: 50,
            validation: [{ type: 'required', message: 'Supervisor name is required' }]
          }
        ],
        table: {
          title: 'Storage Inventory Entries',
          description: '1 Entry',
          columns: [
            { header: '#', field: 'index', type: 'index', width: '5%' },
            { header: 'PRODUCT', field: 'product', type: 'text', width: '20%' },
            { header: 'LOT NUMBER', field: 'lotNumber', type: 'text', width: '15%' },
            { header: 'QUANTITY', field: 'quantity', type: 'number', width: '10%' },
            { header: 'UNIT', field: 'unit', type: 'select', width: '10%',
              options: [
                { label: 'lbs', value: 'lbs' },
                { label: 'kg', value: 'kg' },
                { label: 'cases', value: 'cases' },
                { label: 'pallets', value: 'pallets' }
              ]
            },
            { header: 'STORAGE TEMP', field: 'storageTemp', type: 'temperature', width: '12%' },
            { header: 'EXPIRATION DATE', field: 'expirationDate', type: 'date', width: '12%' },
            { header: 'CONDITION', field: 'condition', type: 'select', width: '10%',
              options: [
                { label: 'Good', value: 'good', color: 'green' },
                { label: 'Fair', value: 'fair', color: 'yellow' },
                { label: 'Poor', value: 'poor', color: 'red' }
              ]
            },
            { header: 'NOTES', field: 'notes', type: 'textarea', width: '16%' }
          ],
          minRows: 1,
          defaultRows: 3,
          allowAddRows: true,
          allowDeleteRows: true
        }
      }
    ]
  },

  // Packaging Standards (Enhanced)
  'SOP-003': {
    formType: 'standard',
    sections: [
      {
        title: 'Packaging Standards',
        description: 'Product packaging and labeling standards',
        layout: 'standard',
        fields: [
          {
            name: 'submittedBy',
            label: 'Submitted By',
            type: 'text',
            required: true,
            width: 50,
            validation: [{ type: 'required', message: 'Submitter name is required' }]
          },
          {
            name: 'submissionDate',
            label: 'Submission Date',
            type: 'date',
            required: true,
            width: 50,
            validation: [{ type: 'required', message: 'Submission date is required' }]
          },
          {
            name: 'packagingLine',
            label: 'Packaging Line',
            type: 'select',
            required: true,
            width: 50,
            options: [
              { label: 'Line 1', value: 'line-1' },
              { label: 'Line 2', value: 'line-2' },
              { label: 'Line 3', value: 'line-3' },
              { label: 'Manual Packaging', value: 'manual' }
            ]
          },
          {
            name: 'qualityInspector',
            label: 'Quality Inspector',
            type: 'text',
            required: true,
            width: 50,
            validation: [{ type: 'required', message: 'Quality inspector name is required' }]
          }
        ],
        table: {
          title: 'Packaging Quality Checks',
          description: '1 Entry',
          columns: [
            { header: '#', field: 'index', type: 'index', width: '5%' },
            { header: 'PRODUCT', field: 'product', type: 'text', width: '18%' },
            { header: 'BATCH #', field: 'batchNumber', type: 'text', width: '12%' },
            { header: 'PACKAGE TYPE', field: 'packageType', type: 'select', width: '12%',
              options: [
                { label: 'Vacuum Sealed', value: 'vacuum' },
                { label: 'Tray Pack', value: 'tray' },
                { label: 'Bulk Pack', value: 'bulk' },
                { label: 'Case Ready', value: 'case-ready' }
              ]
            },
            { header: 'WEIGHT (lbs)', field: 'weight', type: 'number', width: '10%' },
            { header: 'LABEL CHECK', field: 'labelCheck', type: 'yesno', width: '10%' },
            { header: 'SEAL INTEGRITY', field: 'sealIntegrity', type: 'select', width: '12%',
              options: [
                { label: 'Good', value: 'good', color: 'green' },
                { label: 'Acceptable', value: 'acceptable', color: 'yellow' },
                { label: 'Failed', value: 'failed', color: 'red' }
              ]
            },
            { header: 'COMMENTS', field: 'comments', type: 'textarea', width: '16%' },
            { header: 'ACTIONS', field: 'actions', type: 'text', width: '15%' }
          ],
          minRows: 1,
          defaultRows: 3,
          allowAddRows: true,
          allowDeleteRows: true
        }
      }
    ]
  },

  // Meat Processing - Species Verification (Enhanced)
  'SOP-001': {
    formType: 'table',
    sections: [
      {
        title: 'Meat Processing - Species Verification',
        description: 'Critical control point verification for species and age requirements',
        layout: 'table',
        fields: [
          {
            name: 'submitterName',
            label: 'Submitter Name',
            type: 'text',
            required: true,
            validation: [{ type: 'required', message: 'Submitter name is required for audit trail' }]
          },
          {
            name: 'submissionDate',
            label: 'Submission Date',
            type: 'date',
            required: true,
            validation: [{ type: 'required', message: 'Submission date is required' }]
          }
        ],
        table: {
          columns: [
            { header: 'Owner', field: 'owner', type: 'text', width: '10%' },
            {
              header: 'Species',
              field: 'species',
              type: 'select',
              width: '12%',
              options: [
                { label: 'Swine', value: 'swine' },
                { label: 'Buffalo', value: 'buffalo' },
                { label: 'Beef', value: 'beef' }
              ]
            },
            {
              header: 'Over 30 Months',
              field: 'over30Months',
              type: 'yesno',
              width: '12%',
              validation: [{ type: 'required', message: 'Age verification required for BSE compliance' }]
            },
            { header: 'ZT CCP1 Status', field: 'ztCCP1Status', type: 'text', width: '12%' },
            { header: 'ZT CCP1 Time', field: 'ztCCP1Time', type: 'time', width: '10%' },
            { header: 'ZT CCP1 Initials', field: 'ztCCP1Initials', type: 'initials', width: '10%' },
            { header: 'Hot Water Temp', field: 'hotWaterTemp', type: 'temperature', width: '12%' },
            { header: 'Hot Water Time', field: 'hotWaterTime', type: 'time', width: '10%' },
            { header: 'Comments', field: 'comments', type: 'text', width: '12%' }
          ],
          minRows: 1,
          defaultRows: 5,
          allowAddRows: true,
          allowDeleteRows: true
        }
      }
    ]
  },

  // Product Receiving Temperature Log (Enhanced)
  'receiving-log': {
    formType: 'table',
    sections: [
      {
        title: 'Product Receiving Temperature Verification',
        description: 'Temperature verification for incoming products',
        layout: 'table',
        fields: [
          {
            name: 'submitterName',
            label: 'Receiving Inspector',
            type: 'text',
            required: true
          },
          {
            name: 'submissionDate',
            label: 'Date',
            type: 'date',
            required: true
          },
          {
            name: 'shift',
            label: 'Shift',
            type: 'select',
            options: [
              { label: 'Day Shift', value: 'day' },
              { label: 'Night Shift', value: 'night' }
            ]
          }
        ],
        table: {
          columns: [
            { header: 'Time', field: 'time', type: 'time', width: '12%' },
            { header: 'Supplier', field: 'supplier', type: 'text', width: '15%' },
            { header: 'Product', field: 'product', type: 'text', width: '15%' },
            { header: 'Lot Number', field: 'lotNumber', type: 'text', width: '12%' },
            {
              header: 'Temp (°F)',
              field: 'temperature',
              type: 'temperature',
              width: '12%',
              validation: [
                { type: 'min', value: 26, message: 'Product receiving temperature too low' },
                { type: 'max', value: 40, message: 'Product receiving temperature exceeds USDA safety limits' }
              ]
            },
            {
              header: 'Accept/Reject',
              field: 'status',
              type: 'select',
              width: '12%',
              options: [
                { label: 'Accept', value: 'accept', color: 'green' },
                { label: 'Reject', value: 'reject', color: 'red' }
              ]
            },
            { header: 'Inspector Initials', field: 'initials', type: 'initials', width: '12%' },
            { header: 'Notes', field: 'notes', type: 'text', width: '10%' }
          ],
          minRows: 1,
          defaultRows: 6,
          allowAddRows: true,
          allowDeleteRows: true
        }
      }
    ]
  },

  // Weight Formulation Record (Enhanced)
  'weight-formulation': {
    formType: 'standard',
    sections: [
      {
        title: 'Weight Formulation Record',
        description: 'Weight and formulation tracking for processed products',
        layout: 'standard',
        fields: [
          {
            name: 'submitterName',
            label: 'Operator Name',
            type: 'text',
            required: true,
            width: 50
          },
          {
            name: 'submissionDate',
            label: 'Production Date',
            type: 'date',
            required: true,
            width: 50
          },
          {
            name: 'productName',
            label: 'Product Name',
            type: 'text',
            required: true,
            width: 50
          },
          {
            name: 'batchNumber',
            label: 'Batch Number',
            type: 'text',
            required: true,
            width: 50
          },
          {
            name: 'targetWeight',
            label: 'Target Weight (lbs)',
            type: 'weight',
            required: true,
            width: 33,
            validation: [{ type: 'min', value: 0.1, message: 'Target weight must be greater than 0' }]
          },
          {
            name: 'actualWeight',
            label: 'Actual Weight (lbs)',
            type: 'weight',
            required: true,
            width: 33,
            validation: [{ type: 'min', value: 0.1, message: 'Actual weight must be greater than 0' }]
          },
          {
            name: 'variance',
            label: 'Variance (%)',
            type: 'number',
            width: 34,
            helpText: 'Calculated automatically'
          }
        ]
      },
      {
        title: 'Ingredient Formulation',
        description: 'Track individual ingredient weights and percentages',
        layout: 'table',
        table: {
          columns: [
            { header: 'Ingredient', field: 'ingredient', type: 'text', width: '25%' },
            { header: 'Target Weight (lbs)', field: 'targetWeight', type: 'weight', width: '20%' },
            { header: 'Actual Weight (lbs)', field: 'actualWeight', type: 'weight', width: '20%' },
            { header: 'Percentage (%)', field: 'percentage', type: 'number', width: '15%' },
            { header: 'Lot Number', field: 'lotNumber', type: 'text', width: '20%' }
          ],
          minRows: 3,
          defaultRows: 8,
          allowAddRows: true,
          allowDeleteRows: true
        }
      }
    ]
  },

  // Heat Pack Temperature Log (Enhanced)
  'heat-pack': {
    formType: 'table',
    sections: [
      {
        title: 'Heat Pack Temperature Monitoring',
        description: 'Temperature monitoring for heat treatment and packaging processes',
        layout: 'table',
        fields: [
          {
            name: 'submitterName',
            label: 'Submitter Name',
            type: 'text',
            required: true
          },
          {
            name: 'submissionDate',
            label: 'Submission Date',
            type: 'date',
            required: true
          },
          {
            name: 'shift',
            label: 'Shift',
            type: 'select',
            options: [
              { label: 'Day Shift', value: 'day' },
              { label: 'Night Shift', value: 'night' }
            ]
          },
          {
            name: 'supervisor',
            label: 'Supervisor',
            type: 'text'
          }
        ],
        table: {
          columns: [
            { header: 'Time', field: 'time', type: 'time', width: '15%' },
            { 
              header: 'Temperature (°F)', 
              field: 'temperature', 
              type: 'temperature', 
              width: '20%',
              validation: [
                { type: 'min', value: 140, message: 'Temperature must be at least 140°F for food safety' },
                { type: 'max', value: 180, message: 'Temperature must not exceed 180°F' }
              ]
            },
            { header: 'Product Code', field: 'productCode', type: 'text', width: '15%' },
            { header: 'Lot Number', field: 'lotNumber', type: 'text', width: '15%' },
            { header: 'Initials', field: 'initials', type: 'initials', width: '10%' },
            { header: 'Corrective Action', field: 'corrective_action', type: 'text', width: '15%' },
            { header: 'Notes', field: 'notes', type: 'text', width: '10%' }
          ],
          minRows: 1,
          defaultRows: 8,
          allowAddRows: true,
          allowDeleteRows: true
        }
      }
    ]
  },

  // Cooler Temperature Monitoring (Enhanced)
  'cooler-temps': {
    formType: 'grid',
    sections: [
      {
        title: 'Daily Cooler Temperature Monitoring',
        description: 'Daily temperature monitoring for storage coolers',
        layout: 'grid',
        fields: [
          {
            name: 'submitterName',
            label: 'Submitter Name',
            type: 'text',
            required: true,
            width: 50
          },
          {
            name: 'submissionDate',
            label: 'Date',
            type: 'date',
            required: true,
            width: 50
          }
        ],
        table: {
          columns: [
            { header: 'Cooler Unit', field: 'coolerUnit', type: 'select', width: '20%',
              options: [
                { label: 'Cooler A', value: 'cooler-a' },
                { label: 'Cooler B', value: 'cooler-b' },
                { label: 'Cooler C', value: 'cooler-c' }
              ]
            },
            { header: 'AM Temp (°F)', field: 'amTemp', type: 'temperature', width: '15%',
              validation: [
                { type: 'min', value: 32, message: 'Cooler temperature must be at least 32°F' },
                { type: 'max', value: 40, message: 'Cooler temperature must not exceed 40°F' }
              ]
            },
            { header: 'PM Temp (°F)', field: 'pmTemp', type: 'temperature', width: '15%',
              validation: [
                { type: 'min', value: 32, message: 'Cooler temperature must be at least 32°F' },
                { type: 'max', value: 40, message: 'Cooler temperature must not exceed 40°F' }
              ]
            },
            { header: 'AM Initials', field: 'amInitials', type: 'initials', width: '12%' },
            { header: 'PM Initials', field: 'pmInitials', type: 'initials', width: '12%' },
            { header: 'Issues/Actions', field: 'issues', type: 'text', width: '26%' }
          ],
          minRows: 3,
          defaultRows: 6,
          allowAddRows: true,
          allowDeleteRows: false
        }
      }
    ]
  },

  // HACCP Process Type - Fully Cooked NSS (New Enhanced)
  'haccp-rte-001': {
    formType: 'complex',
    sections: [
      {
        title: 'HACCP Process Classification',
        description: 'Ready-To-Eat Fully Cooked Not Shelf Stable Product Classification',
        layout: 'standard',
        fields: [
          {
            name: 'productName',
            label: 'Product Name',
            type: 'text',
            required: true,
            validation: [{ type: 'required', message: 'Product name is required' }]
          },
          {
            name: 'processType',
            label: 'HACCP Process Type',
            type: 'select',
            required: true,
            options: [
              { label: 'RTE - Fully Cooked, Not Shelf Stable', value: 'rte-fully-cooked-nss' },
              { label: 'RTE - Heat Treated, Shelf Stable', value: 'rte-heat-treated-ss' },
              { label: 'Heat Treated, Not Fully Cooked', value: 'heat-treated-nfc' }
            ]
          },
          {
            name: 'usdaCategory',
            label: 'USDA Category',
            type: 'select',
            required: true,
            options: [
              { label: 'Category 1 - RTE, NSS', value: 'cat1-rte-nss' },
              { label: 'Category 2 - RTE, SS', value: 'cat2-rte-ss' },
              { label: 'Category 3 - NRTE', value: 'cat3-nrte' }
            ]
          },
          {
            name: 'shelfLife',
            label: 'Shelf Life (Days)',
            type: 'number',
            required: true,
            validation: [
              { type: 'min', value: 1, message: 'Shelf life must be at least 1 day' },
              { type: 'max', value: 365, message: 'Shelf life cannot exceed 365 days' }
            ]
          },
          {
            name: 'storageTemp',
            label: 'Storage Temperature (°F)',
            type: 'temperature',
            required: true,
            validation: [
              { type: 'min', value: 32, message: 'Storage temperature must be at least 32°F' },
              { type: 'max', value: 40, message: 'Storage temperature must not exceed 40°F' }
            ]
          }
        ]
      },
      {
        title: 'Critical Control Points',
        description: 'Identify and monitor critical control points for this process',
        layout: 'table',
        table: {
          columns: [
            { header: 'CCP Step', field: 'ccpStep', type: 'text', width: '20%' },
            { header: 'Hazard', field: 'hazard', type: 'text', width: '25%' },
            { header: 'Critical Limit', field: 'criticalLimit', type: 'text', width: '20%' },
            { header: 'Monitoring', field: 'monitoring', type: 'text', width: '20%' },
            { header: 'Corrective Action', field: 'correctiveAction', type: 'textarea', width: '15%' }
          ],
          minRows: 2,
          defaultRows: 4,
          allowAddRows: true,
          allowDeleteRows: true
        }
      }
    ]
  },

  // Jerky Process Type (New Enhanced)
  'haccp-jerky-001': {
    formType: 'complex',
    sections: [
      {
        title: 'Jerky Process Control',
        description: 'RTE Heat Treated Shelf Stable - Jerky Process Monitoring',
        layout: 'standard',
        fields: [
          {
            name: 'productType',
            label: 'Jerky Product Type',
            type: 'select',
            required: true,
            options: [
              { label: 'Beef Jerky', value: 'beef-jerky' },
              { label: 'Turkey Jerky', value: 'turkey-jerky' },
              { label: 'Pork Jerky', value: 'pork-jerky' }
            ]
          },
          {
            name: 'batchNumber',
            label: 'Batch Number',
            type: 'text',
            required: true
          },
          {
            name: 'startTime',
            label: 'Process Start Time',
            type: 'datetime',
            required: true
          }
        ]
      },
      {
        title: 'Cook and Cool Monitoring',
        description: 'Temperature and time monitoring for jerky processing',
        layout: 'table',
        table: {
          columns: [
            { header: 'Time', field: 'time', type: 'time', width: '15%' },
            { header: 'Oven Temp (°F)', field: 'ovenTemp', type: 'temperature', width: '15%',
              validation: [
                { type: 'min', value: 155, message: 'Oven temperature must be at least 155°F' },
                { type: 'max', value: 200, message: 'Oven temperature must not exceed 200°F' }
              ]
            },
            { header: 'Product Temp (°F)', field: 'productTemp', type: 'temperature', width: '15%',
              validation: [
                { type: 'min', value: 160, message: 'Product temperature must reach 160°F for safety' }
              ]
            },
            { header: 'Humidity (%)', field: 'humidity', type: 'number', width: '12%' },
            { header: 'Air Velocity', field: 'airVelocity', type: 'text', width: '12%' },
            { header: 'Operator Initials', field: 'initials', type: 'initials', width: '12%' },
            { header: 'Notes', field: 'notes', type: 'textarea', width: '19%' }
          ],
          minRows: 3,
          defaultRows: 8,
          allowAddRows: true,
          allowDeleteRows: true
        }
      }
    ]
  }
};

async function enhanceTemplates() {
  try {
    console.log('✅ MongoDB Connected');
    await mongoose.connect(process.env.MONGODB_URI);
    
    console.log('🚀 Enhancing existing templates with detailed form structures...');
    
    // Update existing templates with enhanced structures
    for (const [templateKey, structure] of Object.entries(enhancedTemplateStructures)) {
      // Find template by matching title patterns
      let template;

      if (templateKey === 'sop-check-1') {
        template = await SOPTemplate.findOne({
          documentNumber: 'SOP-001' // Meat Processing
        });
      } else if (templateKey === 'heat-pack') {
        template = await SOPTemplate.findOne({
          documentNumber: 'SOP-006' // Heat Pack Temperature Log
        });
      } else if (templateKey === 'cooler-temps') {
        template = await SOPTemplate.findOne({
          documentNumber: 'SOP-007' // Cooler Temperature Monitoring
        });
      } else if (templateKey === 'receiving-log') {
        template = await SOPTemplate.findOne({
          documentNumber: 'SOP-008' // Product Receiving Temperature Log
        });
      } else if (templateKey === 'weight-formulation') {
        template = await SOPTemplate.findOne({
          documentNumber: 'SOP-009' // Weight Formulation Record
        });
      } else if (templateKey === 'haccp-rte-001') {
        template = await SOPTemplate.findOne({
          documentNumber: 'HACCP-RTE-001'
        });
      } else if (templateKey === 'haccp-jerky-001') {
        template = await SOPTemplate.findOne({
          documentNumber: 'HACCP-JERKY-001'
        });
      } else if (templateKey === 'SOP-005') {
        template = await SOPTemplate.findOne({
          documentNumber: 'SOP-005' // Equipment Maintenance
        });
      } else if (templateKey === 'SOP-002') {
        template = await SOPTemplate.findOne({
          documentNumber: 'SOP-002' // Temperature Monitoring
        });
      } else if (templateKey === 'SOP-004') {
        template = await SOPTemplate.findOne({
          documentNumber: 'SOP-004' // Storage Procedures
        });
      } else if (templateKey === 'SOP-003') {
        template = await SOPTemplate.findOne({
          documentNumber: 'SOP-003' // Packaging Standards
        });
      } else if (templateKey === 'SOP-001') {
        template = await SOPTemplate.findOne({
          documentNumber: 'SOP-001' // Meat Processing
        });
      }

      if (template) {
        await SOPTemplate.findByIdAndUpdate(template._id, {
          formType: structure.formType,
          sections: structure.sections
        });
        console.log(`✅ Enhanced: ${template.title} (${template.documentNumber})`);
      } else {
        console.log(`⚠️  Template not found for: ${templateKey}`);
      }
    }
    
    console.log('🎉 Template enhancement completed!');
    
  } catch (error) {
    console.error('❌ Error enhancing templates:', error);
  } finally {
    console.log('📡 Disconnected from MongoDB');
    await mongoose.disconnect();
  }
}

enhanceTemplates();
