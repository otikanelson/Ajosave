import React, { useState, useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import adminServices from '../../services/adminServices';
import RecentActivityCard from '../../components/admin/dashboard/RecentActivityCard';
import AlertsCard from '../../components/admin/dashboard/AlertsCard';
import { IconButton } from '../../components/ui/Button';
import Tabs from '../../components/ui/Tabs';
import { Page, PageHeader, Section, Split, Stats } from '../../components/ui/Page';
import { PageSkeleton, ErrorState } from '../../components/ui/States';
import { naira } from '../../utils/format';

const RANGES = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
  { id: 'year', label: 'This year' },
];

export default function AdminDashboard() {
  const [timeRange, setTimeRange] = useState('today');
  const [stats, setStats] = useState(null);
  const [activities, setActivities] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch dashboard data
  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [statsResponse, activitiesResponse, alertsResponse] = await Promise.all([
        adminServices.getDashboardStats(timeRange),
        adminServices.getRecentActivities(10, 0),
        adminServices.getAlerts()
      ]);

      setStats(statsResponse.data);
      setActivities(activitiesResponse.data?.items || []);
      setAlerts(alertsResponse.data || []);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError(err.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [timeRange]);

  const handleDismissAlert = async (alertId) => {
    try {
      await adminServices.dismissAlert(alertId);
      setAlerts(alerts.filter(alert => alert._id !== alertId));
    } catch (err) {
      console.error('Error dismissing alert:', err);
    }
  };

  if (loading && !stats) return <PageSkeleton label="Loading overview" />;
  if (error) return <ErrorState title="The overview didn’t load" message={error} onRetry={fetchDashboardData} />;

  return (
    <Page>
      <PageHeader
        title="Overview"
        actions={
          <IconButton
            icon={RefreshCw} label="Refresh" onClick={fetchDashboardData} disabled={loading}
            className={`-mr-2.5 ${loading ? '[&>svg]:animate-spin' : ''}`}
          />
        }
      />

      <section aria-label="Platform figures" className="mb-10">
        <Tabs label="Period" tabs={RANGES} value={timeRange} onChange={setTimeRange} />
        {/* The API counts users and groups created in the chosen period, so the labels say so. */}
        <Stats
          className={`border-t-0 transition-opacity ${loading ? 'opacity-50' : ''}`}
          items={[
            ['New users', (stats?.totalUsers || 0).toLocaleString()],
            ['New active groups', (stats?.activeGroups || 0).toLocaleString()],
            ['Paid into new groups', naira(stats?.totalSavings)],
            ['Transactions in 24 hours', (stats?.transactionsCount24h || 0).toLocaleString()],
          ]}
        />
      </section>

      <Split
        main={<Section title="Recent admin activity"><RecentActivityCard activities={activities} /></Section>}
        side={<Section title="Alerts"><AlertsCard alerts={alerts} onDismiss={handleDismissAlert} /></Section>}
      />
    </Page>
  );
}
