# SOP Form Design System

## Overview

This document outlines the unified design system for all SOP (Standard Operating Procedure) forms in the Salix system. The design system ensures consistency, maintainability, and a professional appearance across all form types.

## Design Principles

### 1. **Consistency**
- All forms follow the same layout structure
- Consistent spacing, typography, and color usage
- Unified component behavior and styling

### 2. **Form-Specific Identity**
- Each form type has a unique color theme
- Consistent iconography per form type
- Themed focus states and accents

### 3. **Professional Appearance**
- Clean, modern interface design
- Proper visual hierarchy
- Responsive design for all screen sizes

### 4. **Accessibility**
- Clear contrast ratios
- Proper focus indicators
- Semantic HTML structure

## Color Themes

Each SOP form type has a dedicated color theme:

### SOP Check 1 - Species Verification
- **Primary**: Blue (`blue-600` to `blue-800`)
- **Accent**: `blue-500`
- **Background**: `blue-100`
- **Text**: `blue-800`
- **Icon**: `fas fa-check-circle`

### Heat Pack Temperature Log
- **Primary**: Red (`red-600` to `red-800`)
- **Accent**: `red-500`
- **Background**: `red-100`
- **Text**: `red-800`
- **Icon**: `fas fa-thermometer-half`

### Cooler Temperature Monitoring
- **Primary**: Blue (`blue-600` to `blue-800`)
- **Accent**: `blue-500`
- **Background**: `blue-100`
- **Text**: `blue-800`
- **Icon**: `fas fa-snowflake`

### Product Receiving Temperature Log
- **Primary**: Green (`green-600` to `green-800`)
- **Accent**: `green-500`
- **Background**: `green-100`
- **Text**: `green-800`
- **Icon**: `fas fa-truck-loading`

### Weight Formulation Record Log
- **Primary**: Purple (`purple-600` to `purple-800`)
- **Accent**: `purple-500`
- **Background**: `purple-100`
- **Text**: `purple-800`
- **Icon**: `fas fa-weight`

### HACCP Process Verification (RTE)
- **Primary**: Red (`red-600` to `red-800`)
- **Accent**: `red-500`
- **Background**: `red-100`
- **Text**: `red-800`
- **Icon**: `fas fa-shield-alt`

## Layout Structure

### Form Container
```css
.form-container {
  @apply space-y-6;
}
```

### Form Header
```css
.form-header {
  @apply bg-white rounded-xl shadow-lg overflow-hidden;
}

.form-header-gradient {
  @apply bg-gradient-to-r px-6 py-4;
}

.form-header-content {
  @apply p-6 space-y-6;
}
```

### Section Cards
```css
.section-card {
  @apply bg-white rounded-lg shadow-sm border border-gray-200 p-6;
}
```

## Typography

### Headers
- **Form Title**: `text-xl font-bold text-white`
- **Form Description**: `text-white/90 text-sm mt-1`
- **Section Title**: `text-lg font-semibold text-gray-900 mb-4`

### Labels
- **Field Label**: `text-sm font-medium text-gray-700 mb-2`
- **Required Indicator**: `text-red-500`

### Body Text
- **Helper Text**: `text-sm text-gray-600`
- **Error Text**: `text-red-600 text-sm mt-1`

## Component Specifications

### Input Fields
```css
.form-input {
  @apply w-full px-3 py-2 border border-gray-300 rounded-md 
         focus:outline-none focus:ring-2 focus:ring-{theme}-500;
}
```

### Select Dropdowns
```css
.form-select {
  @apply w-full px-3 py-2 border border-gray-300 rounded-md 
         focus:outline-none focus:ring-2 focus:ring-{theme}-500;
}
```

### Buttons

#### Primary Action Button
```css
.btn-primary {
  @apply flex items-center px-4 py-2 bg-{theme}-600 text-white 
         rounded-md hover:bg-{theme}-700 transition-colors duration-200;
}
```

#### Secondary Action Button
```css
.btn-secondary {
  @apply flex items-center px-4 py-2 bg-green-600 text-white 
         rounded-md hover:bg-green-700 transition-colors duration-200;
}
```

#### Danger Button
```css
.btn-danger {
  @apply text-red-600 hover:text-red-800 transition-colors;
}
```

### Tables

#### Table Container
```css
.table-container {
  @apply overflow-x-auto;
}
```

#### Table Structure
```css
.form-table {
  @apply min-w-full border border-gray-300;
}

.table-header {
  @apply bg-gray-50;
}

.table-header-cell {
  @apply px-4 py-3 text-left text-xs font-semibold text-gray-700 
         uppercase tracking-wider border-b border-r border-gray-300;
}

.table-row {
  @apply border-b border-gray-200 hover:bg-gray-50;
}

.table-cell {
  @apply px-3 py-2 border-r border-gray-200;
}
```

### Entry Management

#### Entry Counter Badge
```css
.entry-counter {
  @apply px-3 py-1 bg-{theme}-100 text-{theme}-800 
         rounded-full text-sm font-medium;
}
```

#### Quick Actions Section
```css
.quick-actions {
  @apply mt-4 p-4 bg-{theme}-50 border border-{theme}-200 rounded-lg;
}
```

## Spacing System

### Container Spacing
- **Form sections**: `space-y-6`
- **Section content**: `space-y-4`
- **Grid gaps**: `gap-4`

### Padding
- **Form header**: `px-6 py-4`
- **Section cards**: `p-6`
- **Input fields**: `px-3 py-2`
- **Buttons**: `px-4 py-2`

### Margins
- **Label bottom**: `mb-2`
- **Error text top**: `mt-1`
- **Section title bottom**: `mb-4`

## Responsive Design

### Grid Layouts
- **Mobile**: `grid-cols-1`
- **Tablet**: `md:grid-cols-2`
- **Desktop**: `lg:grid-cols-4` (for 4-column layouts)

### Breakpoints
- **Small**: `sm:` (640px+)
- **Medium**: `md:` (768px+)
- **Large**: `lg:` (1024px+)
- **Extra Large**: `xl:` (1280px+)

## Form States

### View Mode
- All inputs disabled
- No action buttons visible
- Read-only styling

### Edit Mode
- All inputs enabled
- Action buttons visible
- Interactive elements active

### Loading States
- Button text changes to "Submitting..."
- Disabled state applied
- Loading indicators where appropriate

## Validation and Error Handling

### Error Display
- Inline error messages below fields
- Red color scheme for errors
- Clear, actionable error text

### Required Fields
- Red asterisk (*) indicator
- Proper validation messaging
- Focus management on errors

## Implementation Guidelines

### Using the Design System

1. **Import shared components**:
   ```typescript
   import { FormHeader, StyledInput, ActionButton } from '../shared/FormDesignSystem';
   ```

2. **Apply consistent theming**:
   ```typescript
   const formType = 'haccp-process-verification-log';
   ```

3. **Follow layout patterns**:
   ```typescript
   <FormWrapper formType={formType}>
     <FormHeader formType={formType}>
       {/* Form content */}
     </FormHeader>
   </FormWrapper>
   ```

### Best Practices

1. **Always use theme-specific colors**
2. **Maintain consistent spacing**
3. **Follow responsive design patterns**
4. **Implement proper error handling**
5. **Ensure accessibility compliance**

## Before/After Comparison

### RTE (HACCP) Form Improvements

#### Before (Issues Identified)
```css
/* Old header styling - inconsistent */
.bg-gradient-to-r.from-red-50.to-rose-50 {
  /* Light background instead of gradient */
  /* Missing proper theming */
}

/* Generic table styling */
.min-w-full.divide-y.divide-gray-200 {
  /* Basic table without borders */
  /* Inconsistent with other forms */
}

/* Missing entry management */
/* No quick actions section */
/* Inconsistent spacing */
```

#### After (Modern Design Applied)
```css
/* Updated header - consistent with other forms */
.bg-white.rounded-xl.shadow-lg.overflow-hidden {
  /* Proper card container */
}

.bg-gradient-to-r.from-red-600.to-red-800 {
  /* Consistent gradient theming */
  /* Proper red theme application */
}

/* Modern table styling */
.min-w-full.border.border-gray-300 {
  /* Bordered table design */
  /* Consistent with other forms */
}

/* Added entry management */
.entry-counter /* Entry count badge */
.quick-actions /* Quick add functionality */
```

### Key Improvements Made

1. **Header Consistency**
   - ✅ Gradient background matching theme
   - ✅ Proper icon placement
   - ✅ Consistent typography

2. **Form Structure**
   - ✅ Unified spacing system
   - ✅ Consistent section cards
   - ✅ Proper responsive grid

3. **Table Design**
   - ✅ Bordered table structure
   - ✅ Consistent header styling
   - ✅ Proper hover states

4. **Interactive Elements**
   - ✅ Entry counter badge
   - ✅ Quick actions section
   - ✅ Consistent button styling

## Future Enhancements

### Planned Improvements
- Dark mode support
- Enhanced accessibility features
- Animation and transition improvements
- Mobile-first responsive optimizations

### Maintenance
- Regular design system audits
- Component library updates
- Performance optimizations
- User feedback integration
