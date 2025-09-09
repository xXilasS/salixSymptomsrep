import api from './api';

export interface Location {
  _id: string;
  id: string;
  name: string;
  code: string;
  type: 'meat_processing' | 'storage' | 'distribution' | 'retail' | 'office';
  status: 'active' | 'inactive' | 'maintenance';
  address?: string;
  description?: string;
  capacity?: number;
  manager?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateLocationRequest {
  name: string;
  code: string;
  type: string;
  address?: string;
  description?: string;
  capacity?: number;
  manager?: string;
}

export interface UpdateLocationRequest {
  name?: string;
  code?: string;
  type?: string;
  status?: 'active' | 'inactive' | 'maintenance';
  address?: string;
  description?: string;
  capacity?: number;
  manager?: string;
}

class LocationManagementService {
  /**
   * Get all locations
   */
  async getLocations(): Promise<Location[]> {
    try {
      const response = await api.get('/locations');
      return response.data.locations || this.getDefaultLocations();
    } catch (error) {
      console.warn('Failed to fetch locations, using fallback data:', error);
      return this.getDefaultLocations();
    }
  }

  /**
   * Get location by ID
   */
  async getLocationById(id: string): Promise<Location | null> {
    try {
      const response = await api.get(`/locations/${id}`);
      return response.data.location;
    } catch (error) {
      console.error('Failed to fetch location:', error);
      return null;
    }
  }

  /**
   * Create new location
   */
  async createLocation(locationData: CreateLocationRequest): Promise<{ success: boolean; location?: Location; message: string }> {
    try {
      const response = await api.post('/locations', locationData);
      return {
        success: true,
        location: response.data.location,
        message: 'Location created successfully'
      };
    } catch (error: any) {
      console.error('Failed to create location:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to create location'
      };
    }
  }

  /**
   * Update location
   */
  async updateLocation(id: string, locationData: UpdateLocationRequest): Promise<{ success: boolean; location?: Location; message: string }> {
    try {
      const response = await api.put(`/locations/${id}`, locationData);
      return {
        success: true,
        location: response.data.location,
        message: 'Location updated successfully'
      };
    } catch (error: any) {
      console.error('Failed to update location:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to update location'
      };
    }
  }

  /**
   * Delete location
   */
  async deleteLocation(id: string): Promise<{ success: boolean; message: string }> {
    try {
      await api.delete(`/locations/${id}`);
      return {
        success: true,
        message: 'Location deleted successfully'
      };
    } catch (error: any) {
      console.error('Failed to delete location:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to delete location'
      };
    }
  }

  /**
   * Toggle location status
   */
  async toggleLocationStatus(id: string): Promise<{ success: boolean; location?: Location; message: string }> {
    try {
      const response = await api.patch(`/locations/${id}/toggle-status`);
      return {
        success: true,
        location: response.data.location,
        message: 'Location status updated successfully'
      };
    } catch (error: any) {
      console.error('Failed to toggle location status:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to update location status'
      };
    }
  }

  /**
   * Get location statistics
   */
  async getLocationStats(): Promise<{
    total: number;
    active: number;
    inactive: number;
    maintenance: number;
    byType: Record<string, number>;
  }> {
    try {
      const response = await api.get('/locations/stats');
      return response.data.stats;
    } catch (error) {
      console.warn('Failed to fetch location stats, using defaults:', error);
      return {
        total: 4,
        active: 3,
        inactive: 1,
        maintenance: 0,
        byType: {
          meat_processing: 1,
          storage: 1,
          distribution: 1,
          retail: 1
        }
      };
    }
  }

  /**
   * Default locations for fallback
   */
  private getDefaultLocations(): Location[] {
    return [
      {
        _id: '1',
        id: '1',
        name: 'Main Facility',
        code: 'MAIN',
        type: 'meat_processing',
        status: 'active',
        address: '123 Industrial Blvd, Meat City, MC 12345',
        description: 'Primary meat processing facility',
        capacity: 10000,
        manager: 'John Doe'
      },
      {
        _id: '2',
        id: '2',
        name: 'Warehouse',
        code: 'WH',
        type: 'storage',
        status: 'active',
        address: '456 Storage Ave, Warehouse District, WD 67890',
        description: 'Main storage and inventory facility',
        capacity: 50000,
        manager: 'Jane Smith'
      },
      {
        _id: '3',
        id: '3',
        name: 'Distribution Center',
        code: 'DIST',
        type: 'distribution',
        status: 'active',
        address: '789 Logistics Rd, Distribution Hub, DH 11111',
        description: 'Central distribution and shipping facility',
        capacity: 25000,
        manager: 'Bob Johnson'
      },
      {
        _id: '4',
        id: '4',
        name: 'Retail Store',
        code: 'RETAIL',
        type: 'retail',
        status: 'inactive',
        address: '321 Main St, Downtown, DT 22222',
        description: 'Customer-facing retail location',
        capacity: 1000,
        manager: 'Alice Brown'
      }
    ];
  }
}

export const locationManagementService = new LocationManagementService();