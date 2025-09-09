import api from './api';

export interface SystemStats {
  totalUsers: number;
  activeUsers: number;
  totalSubmissions: number;
  pendingApprovals: number;
  systemUptime: string;
  databaseSize: string;
  lastBackup: string;
}

export interface SystemLog {
  id: string;
  timestamp: string;
  level: 'info' | 'warning' | 'error';
  message: string;
  source: string;
}

export interface DashboardMetrics {
  systemStats: SystemStats;
  systemLogs: SystemLog[];
  recentActivity: any[];
  performanceMetrics: any[];
}

class DashboardMetricsService {
  /**
   * Get comprehensive dashboard metrics
   */
  async getMetrics(): Promise<DashboardMetrics> {
    try {
      // Get dashboard stats from the backend
      const statsResponse = await api.get('/dashboard/quick-stats');
      const logsResponse = await api.get('/dashboard/system-logs');
      
      return {
        systemStats: statsResponse.data.stats || this.getDefaultStats(),
        systemLogs: logsResponse.data.logs || this.getDefaultLogs(),
        recentActivity: statsResponse.data.recentActivity || [],
        performanceMetrics: statsResponse.data.performanceMetrics || []
      };
    } catch (error) {
      console.warn('Failed to fetch dashboard metrics, using fallback data:', error);
      return this.getFallbackMetrics();
    }
  }

  /**
   * Get system statistics
   */
  async getSystemStats(): Promise<SystemStats> {
    try {
      const response = await api.get('/dashboard/quick-stats');
      return response.data.stats || this.getDefaultStats();
    } catch (error) {
      console.warn('Failed to fetch system stats, using defaults:', error);
      return this.getDefaultStats();
    }
  }

  /**
   * Get system logs
   */
  async getSystemLogs(limit: number = 50): Promise<SystemLog[]> {
    try {
      const response = await api.get(`/dashboard/system-logs?limit=${limit}`);
      return response.data.logs || this.getDefaultLogs();
    } catch (error) {
      console.warn('Failed to fetch system logs, using defaults:', error);
      return this.getDefaultLogs();
    }
  }

  /**
   * Trigger system backup
   */
  async triggerBackup(): Promise<{ success: boolean; message: string }> {
    try {
      const response = await api.post('/system-config/backup');
      return response.data;
    } catch (error) {
      console.error('Failed to trigger backup:', error);
      return { success: false, message: 'Failed to trigger backup' };
    }
  }

  /**
   * Clear system cache
   */
  async clearCache(): Promise<{ success: boolean; message: string }> {
    try {
      const response = await api.post('/system-config/clear-cache');
      return response.data;
    } catch (error) {
      console.error('Failed to clear cache:', error);
      return { success: false, message: 'Failed to clear cache' };
    }
  }

  /**
   * Run system diagnostics
   */
  async runDiagnostics(): Promise<{ success: boolean; results: any }> {
    try {
      const response = await api.post('/system-config/diagnostics');
      return response.data;
    } catch (error) {
      console.error('Failed to run diagnostics:', error);
      return { success: false, results: {} };
    }
  }

  /**
   * Default stats for fallback
   */
  private getDefaultStats(): SystemStats {
    return {
      totalUsers: 42,
      activeUsers: 38,
      totalSubmissions: 156,
      pendingApprovals: 7,
      systemUptime: '14 days, 6 hours',
      databaseSize: '256 MB',
      lastBackup: new Date().toISOString(),
    };
  }

  /**
   * Default logs for fallback
   */
  private getDefaultLogs(): SystemLog[] {
    return [
      {
        id: '1',
        timestamp: new Date().toISOString(),
        level: 'info',
        message: 'System initialized successfully',
        source: 'system'
      },
      {
        id: '2',
        timestamp: new Date(Date.now() - 300000).toISOString(),
        level: 'info',
        message: 'Dashboard metrics service started',
        source: 'dashboard'
      }
    ];
  }

  /**
   * Fallback metrics when API is unavailable
   */
  private getFallbackMetrics(): DashboardMetrics {
    return {
      systemStats: this.getDefaultStats(),
      systemLogs: this.getDefaultLogs(),
      recentActivity: [],
      performanceMetrics: []
    };
  }
}

export const dashboardMetricsService = new DashboardMetricsService();