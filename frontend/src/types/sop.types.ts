// User types
export interface User {
  _id: string;
  name: string;
  email: string;
  role: 'admin' | 'qa' | 'usda';
}

// Validation types
export interface ValidationRule {
  type: 'required' | 'min' | 'max' | 'pattern' | 'custom';
  value: any;
  message: string;
  condition?: any;
}

// Style types
export interface Style {
  backgroundColor?: string;
  textColor?: string;
  fontWeight?: string;
  fontSize?: string;
  border?: string;
  padding?: string;
  alignment?: 'left' | 'center' | 'right';
  width?: string;
  height?: string;
  customClass?: string;
}

// Field option type
export interface FieldOption {
  label: string;
  value: string;
  color?: string;
}

// Field types
export interface Field {
  _id?: string;
  name: string;
  label: string;
  type: 
    | 'text' 
    | 'textarea' 
    | 'number' 
    | 'date' 
    | 'time' 
    | 'datetime' 
    | 'checkbox' 
    | 'select' 
    | 'radio' 
    | 'temperature' 
    | 'initials' 
    | 'signature' 
    | 'yesno' 
    | 'passfail' 
    | 'weight' 
    | 'lotNumber'
    | 'table' 
    | 'heading' 
    | 'divider' 
    | 'species' 
    | 'fileUpload';
  required: boolean;
  options?: FieldOption[];
  placeholder?: string;
  helpText?: string;
  defaultValue?: any;
  validation?: ValidationRule[];
  style?: Style;
  width?: number;
  colSpan?: number;
  rowSpan?: number;
  position?: {
    row?: number;
    column?: number;
  };
  conditionalDisplay?: any;
  isCriticalControlPoint?: boolean;
  ccpDetails?: any;
}

// Table column type
export interface TableColumn {
  header: string;
  field: string;
  width?: string;
  type: 'text' | 'number' | 'date' | 'time' | 'checkbox' | 'select' | 'temperature' | 'initials' | 'yesno';
  options?: FieldOption[];
  validation?: ValidationRule[];
  style?: Style;
}

// Table type
export interface Table {
  columns: TableColumn[];
  minRows?: number;
  maxRows?: number;
  defaultRows?: number;
  style?: Style;
  allowAddRows?: boolean;
  allowDeleteRows?: boolean;
}

// Section type
export interface Section {
  _id?: string;
  title: string;
  description?: string;
  layout?: 'standard' | 'grid' | 'table' | 'columns' | 'tabs';
  fields: Field[];
  table?: Table;
  columns?: number;
  style?: Style;
  conditionalDisplay?: any;
}

// SOP Template type
export interface SOPTemplate {
  _id: string;
  title: string;
  description: string;
  documentNumber: string;
  version: number;
  category?: 'sanitation' | 'haccp' | 'receiving' | 'processing' | 'packaging' | 'shipping' | 'other';
  formType?: 'standard' | 'table' | 'grid' | 'dynamic' | 'complex';
  sections: Section[];
  isActive: boolean;
  createdBy: string | User;
  updatedBy?: string | User;
  approvedBy?: string | User;
  approvalDate?: Date;
  effectiveDate?: Date;
  expirationDate?: Date;
  reviewFrequency?: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'annually' | 'as-needed';
  reviewDueDate?: Date;
  originalHtmlTemplate?: string;
  style?: Style;
  metadata?: any;
  usda?: {
    required: boolean;
    regulationReference?: string;
    complianceNotes?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

// SOP Form Template type
export interface SOPFormTemplate {
  _id: string;
  title: string;
  description?: string;
  filename: string;
  htmlContent: string;
  cssContent?: string;
  formType: 'standard' | 'table' | 'grid' | 'dynamic' | 'complex';
  category: 'sanitation' | 'haccp' | 'receiving' | 'processing' | 'packaging' | 'shipping' | 'other';
  documentNumber: string;
  version: number;
  isActive: boolean;
  isImported: boolean;
  importedTemplateId?: string;
  createdBy: string | User;
  updatedBy?: string | User;
  importedBy?: string | User;
  importDate?: Date;
  structure?: any;
  fields?: Field[];
  metadata?: any;
  createdAt: Date;
  updatedAt: Date;
}

// SOP Form Type (standardized naming)
export type SOPFormType =
  | 'pest-control-log'
  | 'sop-check-1-species-verification'
  | 'heat-pack-temperature-log'
  | 'cooler-temperature-monitoring'
  | 'product-receiving-temperature-log'
  | 'weight-formulation-record-log'
  | 'haccp-process-verification-log'
  | 'haccp-fully-cooked-nss'
  | 'haccp-heat-treated-nfc';

// Legacy form type aliases for backward compatibility
export type LegacySOPFormType =
  | 'sop-check-1'
  | 'heat-pack'
  | 'cooler-temps'
  | 'receiving-log'
  | 'weight-formulation';

// Form builder types
export type FormBuilderType =
  | 'standard'
  | 'table'
  | 'grid'
  | 'dynamic'
  | 'complex';

// CCP Validation type
export interface CCPValidation {
  _id?: string;
  field: string;
  value: any;
  limit: any;
  status: 'pass' | 'fail' | 'warning';
  validatedBy?: string | User;
  validationDate?: Date;
  comments?: string;
}

// Corrective Action type
export interface CorrectiveAction {
  _id?: string;
  description: string;
  takenBy: string | User;
  date: Date;
  result?: string;
  verifiedBy?: string | User;
  verificationDate?: Date;
  attachments?: Attachment[];
}

// Attachment type
export interface Attachment {
  name: string;
  path: string;
  type: string;
  size: number;
  uploadedBy?: string | User;
  uploadDate?: Date;
}

// Signature type
export interface Signature {
  role: 'submitter' | 'reviewer' | 'approver' | 'inspector';
  user: string | User;
  date: Date;
  signatureData?: string;
  ipAddress?: string;
  comments?: string;
}

// SOP Submission type
export interface SOPSubmission {
  _id: string;
  template: string | SOPTemplate;
  submittedBy: string | User;
  status: 'draft' | 'submitted' | 'in-review' | 'approved' | 'rejected' | 'requires-correction';
  formData: any;
  reviewedBy?: string | User;
  reviewDate?: Date;
  reviewComments?: string;
  version: number;
  documentNumber: string;
  completionDate?: Date;
  submissionDate?: Date;
  location?: string;
  department?: string;
  attachments?: Attachment[];
  ccpValidations?: CCPValidation[];
  correctiveActions?: CorrectiveAction[];
  signatures?: Signature[];
  previousVersions?: string[] | SOPSubmission[];
  metadata?: any;
  createdAt: Date;
  updatedAt: Date;
}

// Removed duplicate SOPFormType - using the one defined above

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  count: number;
  pagination: {
    total: number;
    page: number;
    pages: number;
  };
  data: T[];
  message?: string;
  error?: string;
}
