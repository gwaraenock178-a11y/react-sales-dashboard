import React, { useState, useEffect, useCallback, useMemo } from 'react';
import axios from 'axios';

// Type definitions
interface SalesData {
  id: number;
  month: string;
  revenue: num   ber;
  growth: number;
  target: number;
  variance: number;
  region: string;
  product: string;
}

interface DashboardMetrics {
  totalRevenue: number;
  avgGrowth: number;
  topRegion: string;
  topProduct: string;
  onTargetCount: number;
}

interface FilterState {
  region: string;
  product: string;
  minGrowth: number;
  dateRange: { start: string; end: string };
}

const Dashboard: React.FC = () => {
  const [data, setData] = useState<SalesData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>({
    region: 'all',
    product: 'all',
    minGrowth: 0,
    dateRange: { start: '2026-01-01', end: '2026-12-31' }
  });
  const [selectedChartPoint, setSelectedChartPoint] = useState<SalesData | null>(null);

  // Fetch data with error handling
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/sales', {
        params: filters,
        timeout: 10000
      });
      setData(response.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Memoized calculations for performance
  const metrics = useMemo<DashboardMetrics>(() => {
    const totalRevenue = data.reduce((sum, item) => sum + item.revenue, 0);
    const avgGrowth = data.reduce((sum, item) => sum + item.growth, 0) / data.length;
    
    const regionRevenue: Record<string, number> = {};
    const productRevenue: Record<string, number> = {};
    
    data.forEach(item => {
      regionRevenue[item.region] = (regionRevenue[item.region] || 0) + item.revenue;
      productRevenue[item.product] = (productRevenue[item.product] || 0) + item.revenue;
    });
    
    const topRegion = Object.entries(regionRevenue).sort((a,b) => b[1] - a[1])[0]?.[0] || 'N/A';
    const topProduct = Object.entries(productRevenue).sort((a,b) => b[1] - a[1])[0]?.[0] || 'N/A';
    const onTargetCount = data.filter(item => item.revenue >= item.target).length;
    
    return { totalRevenue, avgGrowth, topRegion, topProduct, onTargetCount };
  }, [data]);

  const handleFilterChange = (key: keyof FilterState, value: string | number) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleChartClick = (point: SalesData) => {
    setSelectedChartPoint(point);
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading dashboard data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-container">
        <h3>Error Loading Dashboard</h3>
        <p>{error}</p>
        <button onClick={fetchData}>Retry</button>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <h1>Sales Performance Dashboard 2026</h1>
        <div className="filter-bar">
          <select 
            value={filters.region} 
            onChange={(e) => handleFilterChange('region', e.target.value)}
          >
            <option value="all">All Regions</option>
            <option value="North">North</option>
            <option value="South">South</option>
            <option value="East">East</option>
            <option value="West">West</option>
          </select>
          <select 
            value={filters.product}
            onChange={(e) => handleFilterChange('product', e.target.value)}
          >
            <option value="all">All Products</option>
            <option value="Laptop">Laptop</option>
            <option value="Phone">Phone</option>
            <option value="Tablet">Tablet</option>
          </select>
          <input 
            type="number" 
            placeholder="Min Growth %"
            value={filters.minGrowth}
            onChange={(e) => handleFilterChange('minGrowth', Number(e.target.value))}
          />
        </div>
      </header>

      <div className="metrics-grid">
        <div className="metric-card" onClick={() => setSelectedChartPoint(null)}>
          <h3>Total Revenue</h3>
          <p className="metric-value">${metrics.totalRevenue.toLocaleString()}</p>
          <span className="trend up">▲ +12.4% vs prior</span>
        </div>
        <div className="metric-card">
          <h3>Average Growth</h3>
          <p className="metric-value">{metrics.avgGrowth.toFixed(1)}%</p>
          <span className="trend up">▲ Exceeding targets</span>
        </div>
        <div className="metric-card">
          <h3>Top Region</h3>
          <p className="metric-value">{metrics.topRegion}</p>
          <span className="trend">🏆 Best performing</span>
        </div>
        <div className="metric-card">
          <h3>On Target</h3>
          <p className="metric-value">{metrics.onTargetCount}/{data.length}</p>
          <span className="trend">✓ Meeting goals</span>
        </div>
      </div>

      <div className="charts-container">
        <div className="chart-card">
          <h3>Revenue by Month</h3>
          <div className="bar-chart">
            {data.map((item) => (
              <div 
                key={item.id}
                className={`bar ${selectedChartPoint?.id === item.id ? 'selected' : ''}`}
                style={{ height: `${(item.revenue / metrics.totalRevenue) * 200}px` }}
                onClick={() => handleChartClick(item)}
              >
                <span className="bar-label">{item.month}</span>
                <span className="bar-value">${(item.revenue / 1000).toFixed(0)}K</span>
              </div>
            ))}
          </div>
        </div>
        
        {selectedChartPoint && (
          <div className="tooltip-card">
            <h4>Selected: {selectedChartPoint.month}</h4>
            <p>Revenue: ${selectedChartPoint.revenue.toLocaleString()}</p>
            <p>Growth: {selectedChartPoint.growth}%</p>
            <p>Region: {selectedChartPoint.region}</p>
            <p>Product: {selectedChartPoint.product}</p>
            <p>Target: ${selectedChartPoint.target.toLocaleString()}</p>
            <p>Variance: ${selectedChartPoint.variance.toLocaleString()}</p>
          </div>
        )}
      </div>

      <div className="data-table">
        <h3>Sales Data Details</h3>
        <table>
          <thead>
            <tr><th>Month</th><th>Region</th><th>Product</th><th>Revenue</th><th>Growth</th><th>Target</th></tr>
          </thead>
          <tbody>
            {data.slice(0, 10).map((item) => (
              <tr key={item.id} onClick={() => handleChartClick(item)}>
                <td>{item.month}</td><td>{item.region}</td><td>{item.product}</td>
                <td>${item.revenue.toLocaleString()}</td>
                <td className={item.growth > 0 ? 'positive' : 'negative'}>{item.growth}%</td>
                <td>${item.target.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Dashboard;
