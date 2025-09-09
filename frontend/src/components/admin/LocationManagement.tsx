import React, { useState, useEffect } from 'react';

interface Location {
  _id: string;
  name: string;
  code: string;
  type: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  contact: {
    manager: {
      name: string;
      email: string;
    };
    phone: string;
    email: string;
  };
  operations: {
    isActive: boolean;
    capacity: number;
    operatingHours: {
      monday: { open: string; close: string; };
      tuesday: { open: string; close: string; };
      wednesday: { open: string; close: string; };
      thursday: { open: string; close: string; };
      friday: { open: string; close: string; };
      saturday: { open: string; close: string; };
      sunday: { open: string; close: string; };
    };
  };
  compliance: {
    usdaEstablishment: string;
    haccp: boolean;
    iso22000: boolean;
  };
  stats: {
    totalSOPs: number;
    pendingSOPs: number;
    approvedSOPs: number;
    complianceScore: number;
  };
  createdAt: string;
}

interface LocationType {
  value: string;
  label: string;
}

const LocationManagement: React.FC = () => {
  const [locations, setLocations] = useState<Location[]>([]);
  const [locationTypes, setLocationTypes] = useState<LocationType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // New location form data
  const [newLocation, setNewLocation] = useState({
    name: '',
    code: '',
    type: '',
    address: {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: 'USA'
    },
    contact: {
      phone: '',
      email: ''
    },
    operations: {
      isActive: true,
      capacity: 100
    },
    compliance: {
      usdaEstablishment: '',
      haccp: false,
      iso22000: false
    }
  });

  // API helper
  const apiCall = async (endpoint: string, options: RequestInit = {}) => {
    const token = localStorage.getItem('token');
    const apiUrl = import.meta.env.VITE_API_URL;
    const response = await fetch(`${apiUrl}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : '',
        ...options.headers,
      },
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'Request failed');
    }
    
    return data;
  };

  // Load locations
  const loadLocations = async () => {
    try {
      setLoading(true);
      const response = await apiCall('/locations');
      setLocations(response.data || []);
    } catch (error: any) {
      setMessage({ type: 'error', text: `Failed to load locations: ${error.message}` });
    } finally {
      setLoading(false);
    }
  };

  // Load location types
  const loadLocationTypes = async () => {
    try {
      const response = await apiCall('/locations/types');
      setLocationTypes(response.data || []);
    } catch (error: any) {
      console.error('Failed to load location types:', error);
    }
  };

  // Create new location
  const createLocation = async () => {
    try {
      setLoading(true);
      await apiCall('/locations', {
        method: 'POST',
        body: JSON.stringify(newLocation)
      });
      
      setMessage({ type: 'success', text: 'Location created successfully!' });
      setShowCreateModal(false);
      setNewLocation({
        name: '',
        code: '',
        type: '',
        address: { street: '', city: '', state: '', zipCode: '', country: 'USA' },
        contact: { phone: '', email: '' },
        operations: { isActive: true, capacity: 100 },
        compliance: { usdaEstablishment: '', haccp: false, iso22000: false }
      });
      
      // Reload locations
      await loadLocations();
    } catch (error: any) {
      setMessage({ type: 'error', text: `Failed to create location: ${error.message}` });
    } finally {
      setLoading(false);
    }
  };

  // Delete location
  const deleteLocation = async (locationId: string) => {
    if (!confirm('Are you sure you want to delete this location?')) return;
    
    try {
      await apiCall(`/locations/${locationId}`, {
        method: 'DELETE'
      });
      
      setMessage({ type: 'success', text: 'Location deleted successfully!' });
      await loadLocations();
    } catch (error: any) {
      setMessage({ type: 'error', text: `Failed to delete location: ${error.message}` });
    }
  };

  useEffect(() => {
    loadLocations();
    loadLocationTypes();
  }, []);

  // Clear message after 5 seconds
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  const getLocationTypeLabel = (type: string) => {
    const locationTypeObj = locationTypes.find(t => t.value === type);
    return locationTypeObj ? locationTypeObj.label : type;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">🏭 Location Management</h2>
          <p className="text-gray-600 mt-1">
            Manage multiple facilities, processing plants, and distribution centers
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-teal-600 text-white px-4 py-2 rounded-md hover:bg-teal-700 flex items-center"
        >
          <i className="fas fa-plus mr-2"></i>
          Add New Location
        </button>
      </div>

      {/* Message */}
      {message && (
        <div className={`p-4 rounded-md ${
          message.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 
          'bg-red-50 text-red-800 border border-red-200'
        }`}>
          <div className="flex">
            <i className={`${
              message.type === 'success' ? 'fas fa-check-circle' : 'fas fa-exclamation-circle'
            } mt-0.5 mr-2`}></i>
            <span>{message.text}</span>
          </div>
        </div>
      )}

      {/* Locations Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
          <span className="ml-2">Loading locations...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {locations.map((location) => (
            <div key={location._id} className="bg-white rounded-lg shadow border border-gray-200 p-6">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{location.name}</h3>
                  <p className="text-sm text-gray-500">Code: {location.code}</p>
                </div>
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  location.operations?.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}>
                  {location.operations?.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div className="space-y-3">
                <div>
                  <span className="text-sm font-medium text-gray-700">Type:</span>
                  <span className="ml-2 text-sm text-gray-900">{getLocationTypeLabel(location.type)}</span>
                </div>

                <div>
                  <span className="text-sm font-medium text-gray-700">Address:</span>
                  <p className="text-sm text-gray-900 mt-1">
                    {location.address?.street}<br />
                    {location.address?.city}, {location.address?.state} {location.address?.zipCode}
                  </p>
                </div>

                <div>
                  <span className="text-sm font-medium text-gray-700">Contact:</span>
                  <p className="text-sm text-gray-900 mt-1">
                    {location.contact?.phone}<br />
                    {location.contact?.email}
                  </p>
                </div>

                {location.stats && (
                  <div>
                    <span className="text-sm font-medium text-gray-700">SOPs:</span>
                    <div className="flex space-x-4 mt-1">
                      <span className="text-sm text-gray-900">Total: {location.stats.totalSOPs}</span>
                      <span className="text-sm text-gray-900">Pending: {location.stats.pendingSOPs}</span>
                    </div>
                  </div>
                )}

                <div>
                  <span className="text-sm font-medium text-gray-700">Compliance:</span>
                  <div className="flex space-x-2 mt-1">
                    {location.compliance?.haccp && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        HACCP
                      </span>
                    )}
                    {location.compliance?.usdaEstablishment && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        USDA
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center mt-6 pt-4 border-t border-gray-200">
                <button
                  onClick={() => setSelectedLocation(location)}
                  className="text-teal-600 hover:text-teal-800 text-sm font-medium"
                >
                  <i className="fas fa-eye mr-1"></i>
                  View Details
                </button>
                <button
                  onClick={() => deleteLocation(location._id)}
                  className="text-red-600 hover:text-red-800 text-sm font-medium"
                >
                  <i className="fas fa-trash mr-1"></i>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {locations.length === 0 && !loading && (
        <div className="text-center py-12">
          <i className="fas fa-building text-gray-400 text-4xl mb-4"></i>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Locations Found</h3>
          <p className="text-gray-500 mb-4">Create your first location to get started with multi-location management.</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-teal-600 text-white px-4 py-2 rounded-md hover:bg-teal-700"
          >
            <i className="fas fa-plus mr-2"></i>
            Add First Location
          </button>
        </div>
      )}

      {/* Create Location Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-10 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Create New Location</h3>
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              <div className="space-y-4 max-h-96 overflow-y-auto">
                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Location Name *</label>
                    <input
                      type="text"
                      value={newLocation.name}
                      onChange={(e) => setNewLocation({...newLocation, name: e.target.value})}
                      placeholder="Main Processing Plant"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Location Code *</label>
                    <input
                      type="text"
                      value={newLocation.code}
                      onChange={(e) => setNewLocation({...newLocation, code: e.target.value.toUpperCase()})}
                      placeholder="MPP001"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                      maxLength={10}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Location Type *</label>
                  <select
                    value={newLocation.type}
                    onChange={(e) => setNewLocation({...newLocation, type: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    required
                  >
                    <option value="">Select location type...</option>
                    {locationTypes.map((type) => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>
                </div>

                {/* Address */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Address Information</h4>
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={newLocation.address.street}
                      onChange={(e) => setNewLocation({
                        ...newLocation, 
                        address: {...newLocation.address, street: e.target.value}
                      })}
                      placeholder="Street Address"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                    
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        type="text"
                        value={newLocation.address.city}
                        onChange={(e) => setNewLocation({
                          ...newLocation, 
                          address: {...newLocation.address, city: e.target.value}
                        })}
                        placeholder="City"
                        className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                      
                      <input
                        type="text"
                        value={newLocation.address.state}
                        onChange={(e) => setNewLocation({
                          ...newLocation, 
                          address: {...newLocation.address, state: e.target.value}
                        })}
                        placeholder="State"
                        className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                    </div>
                    
                    <input
                      type="text"
                      value={newLocation.address.zipCode}
                      onChange={(e) => setNewLocation({
                        ...newLocation, 
                        address: {...newLocation.address, zipCode: e.target.value}
                      })}
                      placeholder="ZIP Code"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>

                {/* Contact */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Contact Information</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <input
                      type="tel"
                      value={newLocation.contact.phone}
                      onChange={(e) => setNewLocation({
                        ...newLocation, 
                        contact: {...newLocation.contact, phone: e.target.value}
                      })}
                      placeholder="Phone Number"
                      className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                    
                    <input
                      type="email"
                      value={newLocation.contact.email}
                      onChange={(e) => setNewLocation({
                        ...newLocation, 
                        contact: {...newLocation.contact, email: e.target.value}
                      })}
                      placeholder="Email Address"
                      className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>

                {/* Compliance */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Compliance</h4>
                  <div className="space-y-3">
                    <input
                      type="text"
                      value={newLocation.compliance.usdaEstablishment}
                      onChange={(e) => setNewLocation({
                        ...newLocation, 
                        compliance: {...newLocation.compliance, usdaEstablishment: e.target.value}
                      })}
                      placeholder="USDA Establishment Number"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                    
                    <div className="flex space-x-4">
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={newLocation.compliance.haccp}
                          onChange={(e) => setNewLocation({
                            ...newLocation, 
                            compliance: {...newLocation.compliance, haccp: e.target.checked}
                          })}
                          className="mr-2"
                        />
                        HACCP Certified
                      </label>
                      
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={newLocation.compliance.iso22000}
                          onChange={(e) => setNewLocation({
                            ...newLocation, 
                            compliance: {...newLocation.compliance, iso22000: e.target.checked}
                          })}
                          className="mr-2"
                        />
                        ISO 22000 Certified
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-gray-200">
                <button
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={createLocation}
                  disabled={!newLocation.name || !newLocation.code || !newLocation.type}
                  className="px-4 py-2 bg-teal-600 text-white rounded-md text-sm font-medium hover:bg-teal-700 disabled:opacity-50"
                >
                  Create Location
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LocationManagement;
