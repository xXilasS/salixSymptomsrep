import { useState } from 'react';

interface ProductReceivingFormProps {
  onSubmit: (data: any) => void;
  onCancel: () => void;
  user: any;
}

interface ReceivingEntry {
  id: string;
  time: string;
  supplier: string;
  product: string;
  lotNumber: string;
  temperature: string;
  acceptable: string;
  corrective: string;
  initials: string;
}

const ProductReceivingForm: React.FC<ProductReceivingFormProps> = ({ onSubmit, onCancel, user }) => {
  const [entries, setEntries] = useState<ReceivingEntry[]>([
    { id: '1', time: '', supplier: '', product: '', lotNumber: '', temperature: '', acceptable: '', corrective: '', initials: '' }
  ]);
  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    inspector: user?.name || '',
    shift: 'morning'
  });

  const addEntry = () => {
    const newEntry: ReceivingEntry = {
      id: Date.now().toString(),
      time: '',
      supplier: '',
      product: '',
      lotNumber: '',
      temperature: '',
      acceptable: '',
      corrective: '',
      initials: ''
    };
    setEntries([...entries, newEntry]);
  };

  const updateEntry = (id: string, field: keyof ReceivingEntry, value: string) => {
    setEntries(entries.map(entry => 
      entry.id === id ? { ...entry, [field]: value } : entry
    ));
  };

  const removeEntry = (id: string) => {
    if (entries.length > 1) {
      setEntries(entries.filter(entry => entry.id !== id));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const submissionData = {
      formType: 'product-receiving',
      formData,
      entries: entries.filter(entry => entry.product || entry.supplier),
      submittedBy: user?.name,
      submittedAt: new Date().toISOString()
    };
    onSubmit(submissionData);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600 to-green-800 rounded-xl shadow-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Product Receiving Temperature Log</h1>
            <p className="text-green-100 mt-1">CCP-1B: Temperature verification for incoming products</p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
            <i className="fas fa-truck-loading text-3xl text-white"></i>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Form Header Information */}
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Inspection Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({...formData, date: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Inspector</label>
              <input
                type="text"
                value={formData.inspector}
                onChange={(e) => setFormData({...formData, inspector: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Shift</label>
              <select
                value={formData.shift}
                onChange={(e) => setFormData({...formData, shift: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              >
                <option value="morning">Morning</option>
                <option value="afternoon">Afternoon</option>
                <option value="evening">Evening</option>
              </select>
            </div>
          </div>
        </div>

        {/* Critical Control Point Information */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
          <div className="flex items-center mb-3">
            <i className="fas fa-exclamation-triangle text-yellow-600 mr-2"></i>
            <h3 className="text-lg font-semibold text-yellow-800">Critical Control Point (CCP-1B)</h3>
          </div>
          <div className="text-sm text-yellow-700">
            <p><strong>Critical Limit:</strong> Frozen products ≤ 0°F (-18°C), Refrigerated products ≤ 40°F (4°C)</p>
            <p><strong>Monitoring:</strong> Temperature of each delivery upon receipt</p>
            <p><strong>Corrective Action:</strong> Reject products exceeding critical limits</p>
          </div>
        </div>

        {/* Receiving Entries */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-gray-50 to-gray-100 px-6 py-4 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-900">Product Receiving Log</h2>
              <button
                type="button"
                onClick={addEntry}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center"
              >
                <i className="fas fa-plus mr-2"></i>
                Add Entry
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Time</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Supplier</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Product</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Lot #</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Temp (°F)</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Acceptable</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Corrective Action</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Initials</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-gray-50">
                    <td className="px-4 py-4 whitespace-nowrap">
                      <input
                        type="time"
                        value={entry.time}
                        onChange={(e) => updateEntry(entry.id, 'time', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-green-500"
                      />
                    </td>
                    <td className="px-4 py-4">
                      <input
                        type="text"
                        value={entry.supplier}
                        onChange={(e) => updateEntry(entry.id, 'supplier', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-green-500"
                        placeholder="Supplier name"
                      />
                    </td>
                    <td className="px-4 py-4">
                      <input
                        type="text"
                        value={entry.product}
                        onChange={(e) => updateEntry(entry.id, 'product', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-green-500"
                        placeholder="Product description"
                      />
                    </td>
                    <td className="px-4 py-4">
                      <input
                        type="text"
                        value={entry.lotNumber}
                        onChange={(e) => updateEntry(entry.id, 'lotNumber', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-green-500"
                        placeholder="Lot number"
                      />
                    </td>
                    <td className="px-4 py-4">
                      <input
                        type="number"
                        step="0.1"
                        value={entry.temperature}
                        onChange={(e) => updateEntry(entry.id, 'temperature', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-green-500"
                        placeholder="32.0"
                      />
                    </td>
                    <td className="px-4 py-4">
                      <select
                        value={entry.acceptable}
                        onChange={(e) => updateEntry(entry.id, 'acceptable', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-green-500"
                      >
                        <option value="">Select</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </td>
                    <td className="px-4 py-4">
                      <input
                        type="text"
                        value={entry.corrective}
                        onChange={(e) => updateEntry(entry.id, 'corrective', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-green-500"
                        placeholder="If No, describe action"
                      />
                    </td>
                    <td className="px-4 py-4">
                      <input
                        type="text"
                        value={entry.initials}
                        onChange={(e) => updateEntry(entry.id, 'initials', e.target.value)}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm focus:ring-2 focus:ring-green-500"
                        placeholder="ABC"
                        maxLength={3}
                      />
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      {entries.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeEntry(entry.id)}
                          className="text-red-600 hover:text-red-900 transition-colors duration-200"
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Form Actions */}
        <div className="flex justify-end space-x-4">
          <button
            type="button"
            onClick={onCancel}
            className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors duration-200"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors duration-200 flex items-center"
          >
            <i className="fas fa-save mr-2"></i>
            Submit Form
          </button>
        </div>
      </form>
    </div>
  );
};

export default ProductReceivingForm;
