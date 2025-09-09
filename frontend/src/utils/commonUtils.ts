// Common Utility Functions
// Centralized utilities to eliminate code duplication

/**
 * Date and Time Utilities
 */
export const dateUtils = {
  /**
   * Format date for display
   */
  formatDate(date: string | Date, options?: Intl.DateTimeFormatOptions): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const defaultOptions: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    };
    return dateObj.toLocaleDateString('en-US', { ...defaultOptions, ...options });
  },

  /**
   * Format date and time for display
   */
  formatDateTime(date: string | Date, options?: Intl.DateTimeFormatOptions): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const defaultOptions: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    };
    return dateObj.toLocaleString('en-US', { ...defaultOptions, ...options });
  },

  /**
   * Get relative time (e.g., "2 hours ago")
   */
  getRelativeTime(date: string | Date): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - dateObj.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 86400)} days ago`;
    
    return this.formatDate(dateObj);
  },

  /**
   * Check if date is overdue
   */
  isOverdue(date: string | Date): boolean {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj < new Date();
  },

  /**
   * Get current week number
   */
  getWeekNumber(date: Date = new Date()): number {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  },

  /**
   * Get current quarter
   */
  getCurrentQuarter(date: Date = new Date()): number {
    return Math.ceil((date.getMonth() + 1) / 3);
  }
};

/**
 * String Utilities
 */
export const stringUtils = {
  /**
   * Capitalize first letter of each word
   */
  titleCase(str: string): string {
    return str.replace(/\w\S*/g, (txt) => 
      txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
    );
  },

  /**
   * Convert camelCase to Title Case
   */
  camelToTitle(str: string): string {
    return str
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (str) => str.toUpperCase())
      .trim();
  },

  /**
   * Truncate string with ellipsis
   */
  truncate(str: string, length: number = 50): string {
    return str.length > length ? `${str.substring(0, length)}...` : str;
  },

  /**
   * Generate initials from name
   */
  getInitials(name: string): string {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  },

  /**
   * Generate slug from string
   */
  slugify(str: string): string {
    return str
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
};

/**
 * Number and Formatting Utilities
 */
export const formatUtils = {
  /**
   * Format number as percentage
   */
  percentage(value: number, decimals: number = 1): string {
    return `${value.toFixed(decimals)}%`;
  },

  /**
   * Format large numbers with K, M, B suffixes
   */
  compactNumber(value: number): string {
    if (value >= 1000000000) return `${(value / 1000000000).toFixed(1)}B`;
    if (value >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
    if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
    return value.toString();
  },

  /**
   * Format currency
   */
  currency(value: number, currency: string = 'USD'): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(value);
  }
};

/**
 * Validation Utilities
 */
export const validationUtils = {
  /**
   * Validate email format
   */
  isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  /**
   * Validate required field
   */
  isRequired(value: any): boolean {
    if (typeof value === 'string') return value.trim().length > 0;
    if (Array.isArray(value)) return value.length > 0;
    return value !== null && value !== undefined;
  },

  /**
   * Validate number range
   */
  isInRange(value: number, min: number, max: number): boolean {
    return value >= min && value <= max;
  },

  /**
   * Validate temperature range (for SOP forms)
   */
  isValidTemperature(temp: number, min: number = -20, max: number = 200): boolean {
    return this.isInRange(temp, min, max);
  }
};

/**
 * User Permission Utilities
 */
export const permissionUtils = {
  /**
   * Check if user has required role
   */
  hasRole(user: any, requiredRoles: string | string[]): boolean {
    if (!user || !user.role) return false;
    
    const roles = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];
    return roles.some(role => 
      user.role.toLowerCase() === role.toLowerCase()
    );
  },

  /**
   * Check if user can approve SOPs
   */
  canApprove(user: any): boolean {
    return this.hasRole(user, ['admin', 'usda', 'qa']);
  },

  /**
   * Check if user can view reports
   */
  canViewReports(user: any): boolean {
    return this.hasRole(user, ['admin', 'usda']);
  },

  /**
   * Check if user can access admin panel
   */
  canAccessAdmin(user: any): boolean {
    return this.hasRole(user, 'admin');
  },

  /**
   * Check if user owns the resource
   */
  isOwner(user: any, resource: any): boolean {
    if (!user || !resource) return false;
    return user._id === resource.submittedBy || user._id === resource.createdBy;
  }
};

/**
 * Status and Badge Utilities
 */
export const statusUtils = {
  /**
   * Get status color class
   */
  getStatusColor(status: string): string {
    const statusColors: Record<string, string> = {
      'draft': 'bg-gray-100 text-gray-800',
      'submitted': 'bg-blue-100 text-blue-800',
      'in-review': 'bg-yellow-100 text-yellow-800',
      'approved': 'bg-green-100 text-green-800',
      'rejected': 'bg-red-100 text-red-800',
      'requires-correction': 'bg-orange-100 text-orange-800',
      'pending': 'bg-purple-100 text-purple-800',
    };
    
    return statusColors[status.toLowerCase()] || 'bg-gray-100 text-gray-800';
  },

  /**
   * Get priority color class
   */
  getPriorityColor(priority: string): string {
    const priorityColors: Record<string, string> = {
      'low': 'bg-green-100 text-green-800',
      'medium': 'bg-yellow-100 text-yellow-800',
      'high': 'bg-orange-100 text-orange-800',
      'critical': 'bg-red-100 text-red-800',
    };
    
    return priorityColors[priority.toLowerCase()] || 'bg-gray-100 text-gray-800';
  },

  /**
   * Get compliance level color
   */
  getComplianceColor(rate: number): string {
    if (rate >= 90) return 'bg-green-100 text-green-800';
    if (rate >= 80) return 'bg-yellow-100 text-yellow-800';
    if (rate >= 70) return 'bg-orange-100 text-orange-800';
    return 'bg-red-100 text-red-800';
  }
};

/**
 * Local Storage Utilities
 */
export const storageUtils = {
  /**
   * Get item from localStorage with JSON parsing
   */
  get<T = any>(key: string, defaultValue?: T): T | null {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue || null;
    } catch {
      return defaultValue || null;
    }
  },

  /**
   * Set item in localStorage with JSON stringification
   */
  set(key: string, value: any): void {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error('Failed to save to localStorage:', error);
    }
  },

  /**
   * Remove item from localStorage
   */
  remove(key: string): void {
    localStorage.removeItem(key);
  },

  /**
   * Clear all localStorage
   */
  clear(): void {
    localStorage.clear();
  }
};

/**
 * Array Utilities
 */
export const arrayUtils = {
  /**
   * Group array by key
   */
  groupBy<T>(array: T[], key: keyof T): Record<string, T[]> {
    return array.reduce((groups, item) => {
      const group = String(item[key]);
      groups[group] = groups[group] || [];
      groups[group].push(item);
      return groups;
    }, {} as Record<string, T[]>);
  },

  /**
   * Sort array by key
   */
  sortBy<T>(array: T[], key: keyof T, direction: 'asc' | 'desc' = 'asc'): T[] {
    return [...array].sort((a, b) => {
      const aVal = a[key];
      const bVal = b[key];
      
      if (aVal < bVal) return direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return direction === 'asc' ? 1 : -1;
      return 0;
    });
  },

  /**
   * Remove duplicates from array
   */
  unique<T>(array: T[], key?: keyof T): T[] {
    if (key) {
      const seen = new Set();
      return array.filter(item => {
        const value = item[key];
        if (seen.has(value)) return false;
        seen.add(value);
        return true;
      });
    }
    return [...new Set(array)];
  }
};

// Export all utilities as a single object for convenience
export default {
  dateUtils,
  stringUtils,
  formatUtils,
  validationUtils,
  permissionUtils,
  statusUtils,
  storageUtils,
  arrayUtils,
};
