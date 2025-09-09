const mongoose = require('mongoose');

/**
 * DASHBOARD METRICS & ANALYTICS SCHEMA
 * 
 * Enterprise-grade analytics and metrics collection for real-time dashboards.
 * Supports KPI tracking, trend analysis, and compliance reporting.
 * 
 * Based on 40 years of business intelligence experience.
 */

// Schema for metric data points
const MetricDataPointSchema = new mongoose.Schema({
  timestamp: {
    type: Date,
    required: true,
    index: true
  },
  value: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  metadata: mongoose.Schema.Types.Mixed
}, { _id: false });

// Schema for aggregated metrics
const AggregatedMetricSchema = new mongoose.Schema({
  period: {
    type: String,
    enum: ['hour', 'day', 'week', 'month', 'quarter', 'year'],
    required: true
  },
  periodStart: {
    type: Date,
    required: true
  },
  periodEnd: {
    type: Date,
    required: true
  },
  count: Number,
  sum: Number,
  average: Number,
  minimum: Number,
  maximum: Number,
  median: Number,
  standardDeviation: Number,
  percentiles: {
    p25: Number,
    p50: Number,
    p75: Number,
    p90: Number,
    p95: Number,
    p99: Number
  }
}, { _id: false });

// Main Dashboard Metrics Schema
const DashboardMetricsSchema = new mongoose.Schema({
  // Metric identification
  metricId: {
    type: String,
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true
  },
  description: String,
  
  // Metric categorization
  category: {
    type: String,
    enum: [
      'performance', 'compliance', 'quality', 'efficiency', 'safety',
      'user_activity', 'system_health', 'business_kpi', 'operational',
      'financial', 'regulatory', 'environmental'
    ],
    required: true,
    index: true
  },
  
  // Metric type and configuration
  metricType: {
    type: String,
    enum: ['counter', 'gauge', 'histogram', 'summary', 'rate', 'percentage'],
    required: true
  },
  dataType: {
    type: String,
    enum: ['number', 'boolean', 'string', 'object', 'array'],
    default: 'number'
  },
  unit: String, // e.g., 'count', 'seconds', 'bytes', 'percentage', 'temperature'
  
  // Data collection
  collectionMethod: {
    type: String,
    enum: ['push', 'pull', 'calculated', 'aggregated'],
    default: 'push'
  },
  collectionFrequency: {
    type: String,
    enum: ['realtime', 'minute', 'hour', 'day', 'week', 'month'],
    default: 'hour'
  },
  
  // Current value and data points
  currentValue: mongoose.Schema.Types.Mixed,
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  dataPoints: [MetricDataPointSchema],
  
  // Aggregated data for different time periods
  hourly: [AggregatedMetricSchema],
  daily: [AggregatedMetricSchema],
  weekly: [AggregatedMetricSchema],
  monthly: [AggregatedMetricSchema],
  
  // Thresholds and alerts
  thresholds: {
    critical: {
      min: Number,
      max: Number
    },
    warning: {
      min: Number,
      max: Number
    },
    target: Number,
    baseline: Number
  },
  
  // Trend analysis
  trend: {
    direction: {
      type: String,
      enum: ['up', 'down', 'stable', 'volatile'],
      default: 'stable'
    },
    changePercent: Number,
    changeValue: Number,
    trendPeriod: {
      type: String,
      enum: ['hour', 'day', 'week', 'month'],
      default: 'day'
    },
    confidence: Number // 0-100
  },
  
  // Forecasting
  forecast: {
    enabled: {
      type: Boolean,
      default: false
    },
    algorithm: {
      type: String,
      enum: ['linear', 'exponential', 'seasonal', 'arima'],
      default: 'linear'
    },
    predictions: [{
      timestamp: Date,
      value: Number,
      confidence: Number
    }],
    accuracy: Number,
    lastForecast: Date
  },
  
  // Context and dimensions
  dimensions: {
    location: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Location'
    },
    department: String,
    formType: String,
    userRole: String,
    shift: String,
    equipment: String,
    product: String,
    custom: mongoose.Schema.Types.Mixed
  },
  
  // Multi-tenant support
  tenant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tenant',
    required: true,
    index: true
  },
  
  // Access control
  visibility: {
    type: String,
    enum: ['public', 'internal', 'restricted', 'private'],
    default: 'internal'
  },
  allowedRoles: [String],
  allowedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // Data retention
  retentionPeriod: {
    type: Number,
    default: 365 // days
  },
  archiveAfter: {
    type: Number,
    default: 90 // days
  },
  
  // Status and lifecycle
  status: {
    type: String,
    enum: ['active', 'inactive', 'archived', 'deprecated'],
    default: 'active',
    index: true
  },
  
  // Quality metrics
  dataQuality: {
    completeness: Number, // 0-100
    accuracy: Number, // 0-100
    timeliness: Number, // 0-100
    consistency: Number, // 0-100
    lastQualityCheck: Date
  },
  
  // Performance metrics
  performance: {
    collectionTime: Number, // milliseconds
    processingTime: Number, // milliseconds
    storageSize: Number, // bytes
    queryCount: {
      type: Number,
      default: 0
    },
    lastQueried: Date
  },
  
  // Compliance and audit
  complianceRelevant: {
    type: Boolean,
    default: false
  },
  regulationReference: String,
  auditTrail: [{
    action: String,
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    details: mongoose.Schema.Types.Mixed
  }],
  
  // Metadata and configuration
  configuration: mongoose.Schema.Types.Mixed,
  tags: [String],
  metadata: mongoose.Schema.Types.Mixed,
  
  // Creation and modification
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

// Compound indexes for efficient querying
DashboardMetricsSchema.index({ tenant: 1, category: 1, status: 1 });
DashboardMetricsSchema.index({ metricId: 1, tenant: 1 }, { unique: true });
DashboardMetricsSchema.index({ name: 1 });
DashboardMetricsSchema.index({ 'dimensions.location': 1, category: 1 });
DashboardMetricsSchema.index({ lastUpdated: -1 });
DashboardMetricsSchema.index({ 'dataPoints.timestamp': -1 });

// TTL index for data retention
DashboardMetricsSchema.index(
  { 'dataPoints.timestamp': 1 },
  { 
    expireAfterSeconds: 0,
    partialFilterExpression: { 
      'dataPoints.timestamp': { $lt: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) }
    }
  }
);

// Pre-save middleware
DashboardMetricsSchema.pre('save', function(next) {
  // Limit data points to prevent excessive growth
  if (this.dataPoints && this.dataPoints.length > 10000) {
    this.dataPoints = this.dataPoints.slice(-10000);
  }
  
  // Update performance metrics
  if (this.isModified('dataPoints')) {
    this.performance.storageSize = JSON.stringify(this.dataPoints).length;
  }
  
  // Calculate trend if we have enough data points
  if (this.dataPoints && this.dataPoints.length >= 2) {
    this.calculateTrend();
  }
  
  next();
});

// Methods
DashboardMetricsSchema.methods.addDataPoint = function(value, timestamp = new Date(), metadata = {}) {
  this.dataPoints.push({
    timestamp,
    value,
    metadata
  });
  
  // Sort by timestamp
  this.dataPoints.sort((a, b) => a.timestamp - b.timestamp);
  
  // Update current value
  this.currentValue = value;
  this.lastUpdated = timestamp;
  
  // Trigger aggregation if needed
  this.aggregateData();
  
  return this.save();
};

DashboardMetricsSchema.methods.calculateTrend = function() {
  if (this.dataPoints.length < 2) return;
  
  const recent = this.dataPoints.slice(-10); // Last 10 points
  const values = recent.map(dp => Number(dp.value)).filter(v => !isNaN(v));
  
  if (values.length < 2) return;
  
  const first = values[0];
  const last = values[values.length - 1];
  
  const changeValue = last - first;
  const changePercent = first !== 0 ? (changeValue / first) * 100 : 0;
  
  let direction = 'stable';
  if (Math.abs(changePercent) > 5) {
    direction = changePercent > 0 ? 'up' : 'down';
  }
  
  // Calculate volatility
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;
  const stdDev = Math.sqrt(variance);
  const volatility = (stdDev / mean) * 100;
  
  if (volatility > 20) {
    direction = 'volatile';
  }
  
  this.trend = {
    direction,
    changePercent,
    changeValue,
    trendPeriod: 'day',
    confidence: Math.max(0, 100 - volatility)
  };
};

DashboardMetricsSchema.methods.aggregateData = function() {
  // This would implement data aggregation logic
  // For now, just a placeholder
  const now = new Date();
  const hourStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours());
  
  // Aggregate hourly data
  const hourlyData = this.dataPoints.filter(dp => 
    dp.timestamp >= hourStart && dp.timestamp < new Date(hourStart.getTime() + 60 * 60 * 1000)
  );
  
  if (hourlyData.length > 0) {
    const values = hourlyData.map(dp => Number(dp.value)).filter(v => !isNaN(v));
    
    if (values.length > 0) {
      const sum = values.reduce((a, b) => a + b, 0);
      const avg = sum / values.length;
      const min = Math.min(...values);
      const max = Math.max(...values);
      
      // Update or add hourly aggregation
      const existingHourly = this.hourly.find(h => 
        h.periodStart.getTime() === hourStart.getTime()
      );
      
      if (existingHourly) {
        existingHourly.count = values.length;
        existingHourly.sum = sum;
        existingHourly.average = avg;
        existingHourly.minimum = min;
        existingHourly.maximum = max;
      } else {
        this.hourly.push({
          period: 'hour',
          periodStart: hourStart,
          periodEnd: new Date(hourStart.getTime() + 60 * 60 * 1000),
          count: values.length,
          sum,
          average: avg,
          minimum: min,
          maximum: max
        });
      }
    }
  }
};

DashboardMetricsSchema.methods.getValueAtTime = function(timestamp) {
  const dataPoint = this.dataPoints.find(dp => 
    Math.abs(dp.timestamp.getTime() - timestamp.getTime()) < 60000 // Within 1 minute
  );
  
  return dataPoint ? dataPoint.value : null;
};

DashboardMetricsSchema.methods.getAggregatedData = function(period, startDate, endDate) {
  const aggregationField = period === 'hour' ? 'hourly' : 
                          period === 'day' ? 'daily' :
                          period === 'week' ? 'weekly' : 'monthly';
  
  return this[aggregationField].filter(agg => 
    agg.periodStart >= startDate && agg.periodEnd <= endDate
  );
};

// Static methods
DashboardMetricsSchema.statics.getMetricsByCategory = function(tenantId, category) {
  return this.find({
    tenant: tenantId,
    category,
    status: 'active'
  }).sort({ name: 1 });
};

DashboardMetricsSchema.statics.getKPIDashboard = function(tenantId, locationId = null) {
  const match = {
    tenant: mongoose.Types.ObjectId(tenantId),
    status: 'active',
    category: { $in: ['performance', 'compliance', 'quality', 'business_kpi'] }
  };
  
  if (locationId) {
    match['dimensions.location'] = mongoose.Types.ObjectId(locationId);
  }
  
  return this.find(match)
    .select('metricId name currentValue unit trend thresholds category')
    .sort({ category: 1, name: 1 });
};

DashboardMetricsSchema.statics.getComplianceMetrics = function(tenantId, startDate, endDate) {
  return this.find({
    tenant: tenantId,
    complianceRelevant: true,
    status: 'active',
    lastUpdated: { $gte: startDate, $lte: endDate }
  });
};

DashboardMetricsSchema.statics.updateMetric = async function(metricId, tenantId, value, metadata = {}) {
  const metric = await this.findOne({ metricId, tenant: tenantId });
  
  if (metric) {
    return metric.addDataPoint(value, new Date(), metadata);
  }
  
  return null;
};

module.exports = mongoose.model('DashboardMetrics', DashboardMetricsSchema);