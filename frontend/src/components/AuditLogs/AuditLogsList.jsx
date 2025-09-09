import React, { useState, useEffect } from 'react';
import { Table, Card, Form, Select, DatePicker, Button, Space, Tag } from 'antd';
import { SearchOutlined, ReloadOutlined } from '@ant-design/icons';
import api from '../../services/api';
import moment from 'moment';

const { RangePicker } = DatePicker;
const { Option } = Select;

const AuditLogsList = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 50,
    total: 0
  });
  
  const [filters, setFilters] = useState({
    action: undefined,
    resourceType: undefined,
    dateRange: undefined
  });
  
  const fetchLogs = async (page = 1, pageSize = 50) => {
    setLoading(true);
    
    try {
      // Build query params
      const params = {
        page,
        limit: pageSize
      };
      
      if (filters.action) params.action = filters.action;
      if (filters.resourceType) params.resourceType = filters.resourceType;
      if (filters.dateRange && filters.dateRange.length === 2) {
        params.startDate = filters.dateRange[0].startOf('day').toISOString();
        params.endDate = filters.dateRange[1].endOf('day').toISOString();
      }
      
      // Fetch logs
      const response = await api.get('/api/audit', { params });
      
      setLogs(response.data.data);
      setPagination({
        current: page,
        pageSize,
        total: response.data.pagination.total
      });
    } catch (error) {
      console.error('Error fetching audit logs:', error);
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    fetchLogs();
  }, []);
  
  const handleTableChange = (pagination) => {
    fetchLogs(pagination.current, pagination.pageSize);
  };
  
  const handleFilterChange = (values) => {
    setFilters(values);
    fetchLogs(1, pagination.pageSize);
  };
  
  const handleReset = () => {
    setFilters({
      action: undefined,
      resourceType: undefined,
      dateRange: undefined
    });
    fetchLogs();
  };
  
  // Action color mapping
  const getActionColor = (action) => {
    const colors = {
      create: 'green',
      update: 'blue',
      delete: 'red',
      approve: 'purple',
      reject: 'orange',
      login: 'cyan',
      logout: 'geekblue',
      export: 'magenta'
    };
    
    return colors[action] || 'default';
  };
  
  const formatDateTime = (dateString) => {
    return moment(dateString).format('YYYY-MM-DD HH:mm:ss');
  };
  
  const columns = [
    {
      title: 'Timestamp',
      dataIndex: 'timestamp',
      key: 'timestamp',
      render: timestamp => formatDateTime(timestamp),
      sorter: true
    },
    {
      title: 'User',
      dataIndex: ['userId', 'name'],
      key: 'user',
      render: (name, record) => (
        <span>
          {name} <br />
          <small>{record.userId?.email}</small>
        </span>
      )
    },
    {
      title: 'Action',
      dataIndex: 'action',
      key: 'action',
      render: action => <Tag color={getActionColor(action)}>{action.toUpperCase()}</Tag>
    },
    {
      title: 'Resource Type',
      dataIndex: 'resourceType',
      key: 'resourceType',
      render: type => type.replace('_', ' ')
    },
    {
      title: 'Changes',
      key: 'changes',
      render: (_, record) => {
        if (!record.changes) return <span>No changes</span>;
        
        return (
          <ul className="changes-list">
            {Object.entries(record.changes).map(([field, change]) => (
              <li key={field}>
                <strong>{field}:</strong> {' '}
                <span className="old-value">{JSON.stringify(change.from)}</span>
                {' → '}
                <span className="new-value">{JSON.stringify(change.to)}</span>
              </li>
            ))}
          </ul>
        );
      }
    },
    {
      title: 'IP Address',
      dataIndex: 'ipAddress',
      key: 'ipAddress'
    }
  ];
  
  return (
    <div className="audit-logs-container">
      <Card title="Audit Logs" className="audit-logs-card">
        <Form
          layout="inline"
          onFinish={handleFilterChange}
          initialValues={filters}
          className="audit-filter-form"
        >
          <Form.Item name="action" label="Action">
            <Select style={{ width: 120 }} allowClear placeholder="Action">
              <Option value="create">Create</Option>
              <Option value="update">Update</Option>
              <Option value="delete">Delete</Option>
              <Option value="approve">Approve</Option>
              <Option value="reject">Reject</Option>
              <Option value="login">Login</Option>
              <Option value="logout">Logout</Option>
              <Option value="export">Export</Option>
            </Select>
          </Form.Item>
          
          <Form.Item name="resourceType" label="Resource Type">
            <Select style={{ width: 150 }} allowClear placeholder="Resource Type">
              <Option value="sop_template">SOP Template</Option>
              <Option value="sop_submission">SOP Submission</Option>
              <Option value="user">User</Option>
              <Option value="settings">Settings</Option>
              <Option value="report">Report</Option>
            </Select>
          </Form.Item>
          
          <Form.Item name="dateRange" label="Date Range">
            <RangePicker />
          </Form.Item>
          
          <Form.Item>
            <Space>
              <Button 
                type="primary" 
                htmlType="submit"
                icon={<SearchOutlined />}
              >
                Filter
              </Button>
              <Button 
                onClick={handleReset}
                icon={<ReloadOutlined />}
              >
                Reset
              </Button>
            </Space>
          </Form.Item>
        </Form>
        
        <Table
          columns={columns}
          dataSource={logs}
          rowKey="_id"
          pagination={pagination}
          loading={loading}
          onChange={handleTableChange}
          className="audit-logs-table"
          expandable={{
            expandedRowRender: record => (
              <div className="expanded-details">
                <p><strong>Resource ID:</strong> {record.resourceId}</p>
                {record.previousState && (
                  <div>
                    <p><strong>Previous State:</strong></p>
                    <pre>{JSON.stringify(record.previousState, null, 2)}</pre>
                  </div>
                )}
                {record.newState && (
                  <div>
                    <p><strong>New State:</strong></p>
                    <pre>{JSON.stringify(record.newState, null, 2)}</pre>
                  </div>
                )}
              </div>
            )
          }}
        />
      </Card>
    </div>
  );
};

export default AuditLogsList;