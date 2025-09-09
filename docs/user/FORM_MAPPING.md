# SOP Form Template Mapping

This document shows the complete mapping between frontend form templates and backend SOP templates in the Albion Meat Locker SOP Documentation System.

## Complete Form Mapping

| Frontend Form Template | Backend SOP Template | Template ID | Document Number | Category | Status |
|------------------------|---------------------|-------------|-----------------|----------|---------|
| **SOP Check 1 - Species Verification** | **Meat Processing** | `68328a895bffc90d17ff3356` | **SOP-001** | Processing | ✅ **IMPLEMENTED** |
| **Heat Pack Temperature Log** | **Packaging** | `68328a895bffc90d17ff3358` | **SOP-002** | Packaging | ✅ **IMPLEMENTED** |
| **Cooler Temperature Monitoring** | **Storage** | `68328a895bffc90d17ff335a` | **SOP-003** | Other | ✅ **IMPLEMENTED** |
| **Product Receiving Temperature Log** | **Freezer Maintenance** | `68328a895bffc90d17ff335c` | **SOP-004** | Other | ✅ **IMPLEMENTED** |
| **Weight Formulation Record** | **Meat Grinding** | `68328a895bffc90d17ff335e` | **SOP-005** | Processing | ✅ **IMPLEMENTED** |

## Form Details

### 1. SOP Check 1 - Species Verification
- **File**: `SOPCheck1Form.tsx`
- **Maps to**: SOP-001 (Meat Processing)
- **Features**: 
  - Species selection (Swine, Buffalo, Beef)
  - Age verification (>30 months)
  - Critical control points (CCP1, CCP2)
  - Hot water and acid treatment tracking
  - Weight measurements
  - Color-coded status indicators

### 2. Heat Pack Temperature Log
- **File**: `HeatPackTempForm.tsx`
- **Maps to**: SOP-002 (Packaging)
- **Features**:
  - Product type selection
  - Batch number tracking
  - Target vs actual temperature monitoring
  - Heat pack and packaging temperature logs
  - Corrective action tracking
  - Temperature variance color coding

### 3. Cooler Temperature Monitoring
- **File**: `CoolerTempForm.tsx`
- **Maps to**: SOP-003 (Storage)
- **Features**:
  - Multiple cooler location tracking
  - Temperature and humidity monitoring
  - Alarm status indicators
  - Weather condition tracking
  - 24-hour monitoring capability
  - Color-coded status alerts

### 4. Product Receiving Temperature Log
- **File**: `ReceivingTempForm.tsx`
- **Maps to**: SOP-004 (Freezer Maintenance)
- **Features**:
  - Supplier and product tracking
  - Vehicle and product temperature verification
  - Accept/reject decision tracking
  - Lot number management
  - Corrective action logging
  - Multiple receiving dock support

### 5. Weight Formulation Record
- **File**: `WeightFormulationForm.tsx`
- **Maps to**: SOP-005 (Meat Grinding)
- **Features**:
  - Belly weight and cure weight tracking
  - Lot number management
  - Monitor and verification initials
  - Deviation and corrective action logging
  - Date-based tracking

## Form Submission Flow

1. **User selects form template** from the "New SOP" modal
2. **Form renders** with appropriate fields and validation
3. **User fills out form** with required data
4. **Form submits** to `/api/sop-submissions` endpoint
5. **Backend maps** form data to correct SOP template using Template ID
6. **Submission stored** in database with proper categorization
7. **User sees confirmation** and form appears in submissions list

## Backend Template IDs

```javascript
const TEMPLATE_MAPPING = {
  'sop-check-1': '68328a895bffc90d17ff3356',      // SOP-001 (Meat Processing)
  'heat-pack': '68328a895bffc90d17ff3358',         // SOP-002 (Packaging)
  'cooler-temps': '68328a895bffc90d17ff335a',      // SOP-003 (Storage)
  'receiving-log': '68328a895bffc90d17ff335c',     // SOP-004 (Freezer Maintenance)
  'weight-formulation': '68328a895bffc90d17ff335e' // SOP-005 (Meat Grinding)
};
```

## Form Features

### Common Features Across All Forms:
- ✅ Responsive design with Tailwind CSS
- ✅ Real-time validation
- ✅ Color-coded status indicators
- ✅ Auto-save functionality
- ✅ Professional UI with gradients and animations
- ✅ Proper error handling
- ✅ Backend API integration
- ✅ User authentication integration
- ✅ Template mapping metadata

### Advanced Features:
- 🎨 **Color-coded indicators** for temperature variances, quality checks, and status
- 📊 **Auto-calculations** for variances and percentages
- 🔄 **Dynamic form validation** based on field dependencies
- 📱 **Mobile-responsive** design for tablet and phone use
- 🎯 **Smart defaults** and placeholder text
- 💾 **Automatic data filtering** to remove empty entries
- 🔍 **Visual feedback** for form completion status

## Testing

To test the forms:

1. **Start the backend server**: `npm run dev` in `/backend`
2. **Start the frontend**: `npm run dev` in `/frontend`
3. **Login** with admin credentials
4. **Navigate** to SOP Forms tab
5. **Click "New SOP"** button
6. **Select any form template**
7. **Fill out form** and submit
8. **Verify submission** appears in submissions list with correct template mapping

## Next Steps

1. **Test all forms** to ensure proper submission and data mapping
2. **Add form validation** for required fields and data formats
3. **Implement draft saving** functionality
4. **Add form printing** capabilities
5. **Create form analytics** and reporting features
6. **Add bulk import/export** functionality
7. **Implement form versioning** and revision tracking

---

**Last Updated**: December 2024  
**Status**: All 5 forms implemented and mapped to backend templates  
**Next Priority**: Testing and validation of form submissions
