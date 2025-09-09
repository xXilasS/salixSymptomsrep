import { get } from './api';

export interface TenantConfig {
  id: string;
  name: string;
  displayName: string;
  logo: string;
  logoUrl?: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  contact: {
    phone: string;
    email: string;
    website?: string;
  };
  branding: {
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    fontFamily: string;
  };
  certifications: string[];
  licenses: string[];
  settings: {
    dateFormat: string;
    timezone: string;
    currency: string;
    language: string;
  };
}

class TenantService {
  private currentTenant: TenantConfig | null = null;
  private tenantCache: Map<string, TenantConfig> = new Map();

  /**
   * Get current tenant configuration
   */
  getCurrentTenant(): TenantConfig {
    if (this.currentTenant) {
      return this.currentTenant;
    }

    // Try to get from localStorage first
    const storedTenant = localStorage.getItem('currentTenant');
    if (storedTenant) {
      try {
        this.currentTenant = JSON.parse(storedTenant);
        return this.currentTenant!;
      } catch (error) {
        console.error('Error parsing stored tenant:', error);
      }
    }

    // Fallback to default tenant (Salix)
    return this.getDefaultTenant();
  }

  /**
   * Set current tenant
   */
  setCurrentTenant(tenant: TenantConfig): void {
    this.currentTenant = tenant;
    localStorage.setItem('currentTenant', JSON.stringify(tenant));
    this.tenantCache.set(tenant.id, tenant);
  }

  /**
   * Fetch tenant configuration from backend
   */
  async fetchTenantConfig(tenantId?: string): Promise<TenantConfig> {
    try {
      const id = tenantId || this.getCurrentTenantId();
      
      // Check cache first
      if (this.tenantCache.has(id)) {
        return this.tenantCache.get(id)!;
      }

      // Fetch from backend
      const tenant = await get<TenantConfig>(`/tenants/${id}/config`);

      this.tenantCache.set(id, tenant);
        this.setCurrentTenant(tenant);
        return tenant;
    } catch (error) {
      console.error('Error fetching tenant config:', error);
      return this.getDefaultTenant();
    }
  }

  /**
   * Get current tenant ID from JWT token or URL
   */
  private getCurrentTenantId(): string {
    // Try to get from JWT token
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        if (payload.tenantId) {
          return payload.tenantId;
        }
      } catch (error) {
        console.error('Error parsing JWT token:', error);
      }
    }

    // Try to get from URL subdomain
    const hostname = window.location.hostname;
    const subdomain = hostname.split('.')[0];
    if (subdomain && subdomain !== 'www' && subdomain !== 'localhost') {
      return subdomain;
    }

    // Default tenant
    return 'salix';
  }

  /**
   * Get default tenant configuration (Salix)
   */
  private getDefaultTenant(): TenantConfig {
    return {
      id: 'salix',
      name: 'Salix SOP System',
      displayName: 'Salix SOP System',
      logo: '/final_logo.png',
      logoUrl: '/final_logo.png',
      address: {
        street: '123 Technology Drive',
        city: 'Innovation City',
        state: 'CA',
        zipCode: '94000',
        country: 'USA'
      },
      contact: {
        phone: '(402) 555-0123',
        email: 'info@salix.com',
        website: 'https://salix.com'
      },
      branding: {
        primaryColor: '#1f2937',
        secondaryColor: '#3b82f6',
        accentColor: '#10b981',
        fontFamily: 'Inter, system-ui, sans-serif'
      },
      certifications: [
        'USDA Certified',
        'HACCP Compliant',
        'ISO 22000:2018'
      ],
      licenses: [
        'USDA Est. 12345',
        'State License #NE-2024-001'
      ],
      settings: {
        dateFormat: 'MM/DD/YYYY',
        timezone: 'America/Chicago',
        currency: 'USD',
        language: 'en-US'
      }
    };
  }

  /**
   * Get tenant-specific print header
   */
  getPrintHeader(): string {
    const tenant = this.getCurrentTenant();
    return `
      <div class="print-header" style="
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 20px 0;
        border-bottom: 2px solid ${tenant.branding.primaryColor};
        margin-bottom: 30px;
      ">
        <div style="display: flex; align-items: center;">
          <img src="${tenant.logoUrl || tenant.logo}" alt="${tenant.name}" style="
            height: 60px;
            width: auto;
            margin-right: 20px;
          " />
          <div>
            <h1 style="
              margin: 0;
              font-size: 24px;
              font-weight: bold;
              color: ${tenant.branding.primaryColor};
              font-family: ${tenant.branding.fontFamily};
            ">${tenant.displayName}</h1>
            <p style="
              margin: 5px 0 0 0;
              font-size: 14px;
              color: #666;
              font-family: ${tenant.branding.fontFamily};
            ">${tenant.address.street}, ${tenant.address.city}, ${tenant.address.state} ${tenant.address.zipCode}</p>
          </div>
        </div>
        <div style="text-align: right;">
          <p style="margin: 0; font-size: 14px; color: #666; font-family: ${tenant.branding.fontFamily};">
            Phone: ${tenant.contact.phone}
          </p>
          <p style="margin: 5px 0 0 0; font-size: 14px; color: #666; font-family: ${tenant.branding.fontFamily};">
            Email: ${tenant.contact.email}
          </p>
        </div>
      </div>
    `;
  }

  /**
   * Get tenant-specific print footer
   */
  getPrintFooter(): string {
    const tenant = this.getCurrentTenant();
    const currentDate = new Date().toLocaleDateString(tenant.settings.language, {
      timeZone: tenant.settings.timezone
    });

    return `
      <div class="print-footer" style="
        margin-top: 40px;
        padding-top: 20px;
        border-top: 1px solid #ddd;
        font-size: 12px;
        color: #666;
        font-family: ${tenant.branding.fontFamily};
      ">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div>
            <p style="margin: 0;">Certifications: ${tenant.certifications.join(', ')}</p>
            <p style="margin: 5px 0 0 0;">Licenses: ${tenant.licenses.join(', ')}</p>
          </div>
          <div style="text-align: right;">
            <p style="margin: 0;">Generated on: ${currentDate}</p>
            <p style="margin: 5px 0 0 0;">Page <span class="page-number"></span> of <span class="total-pages"></span></p>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Get tenant-specific CSS styles for printing
   */
  getPrintStyles(): string {
    const tenant = this.getCurrentTenant();
    return `
      <style>
        @media print {
          * {
            font-family: ${tenant.branding.fontFamily} !important;
          }
          
          .print-header h1 {
            color: ${tenant.branding.primaryColor} !important;
          }
          
          .status-badge {
            background-color: ${tenant.branding.secondaryColor} !important;
            color: white !important;
          }
          
          .accent-color {
            color: ${tenant.branding.accentColor} !important;
          }
          
          .primary-border {
            border-color: ${tenant.branding.primaryColor} !important;
          }
          
          @page {
            margin: 1in;
            size: letter;
          }
          
          .page-break {
            page-break-before: always;
          }
          
          .no-print {
            display: none !important;
          }
        }
      </style>
    `;
  }

  /**
   * Update tenant branding dynamically
   */
  updateTenantBranding(branding: Partial<TenantConfig['branding']>): void {
    const tenant = this.getCurrentTenant();
    tenant.branding = { ...tenant.branding, ...branding };
    this.setCurrentTenant(tenant);
  }
}

// Export singleton instance
export const tenantService = new TenantService();
export default tenantService;
