'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const COLORS = {
  up: '#22c55e',
  down: '#ef4444',
  upLight: '#86efac',
  downLight: '#fca5a5',
};

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface Stats {
  summary: {
    total_up: number;
    total_down: number;
    total_candles: number;
    up_percentage: string;
    down_percentage: string;
  };
  day_of_week: Record<string, { up: number; down: number }>;
  hour_of_day: Record<number, { up: number; down: number }>;
  day_month: Record<string, { up: number; down: number }>;
  historical_trend: { date: string; up: number; down: number }[];
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('2020-01-01');
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/stats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ start_date: startDate, end_date: endDate }),
      });
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
    setLoading(false);
  }, [startDate, endDate]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  if (loading && !stats) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl font-semibold text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl font-semibold text-red-600">Failed to load data</div>
      </div>
    );
  }

  const summaryData = [
    { name: 'Up', value: stats.summary.total_up },
    { name: 'Down', value: stats.summary.total_down },
  ];

  const dayOfWeekData = DAYS.map((day) => ({
    day,
    up: stats.day_of_week[day]?.up || 0,
    down: stats.day_of_week[day]?.down || 0,
  }));

  const hourData = HOURS.map((hour) => ({
    hour: `${hour}:00`,
    up: stats.hour_of_day[hour]?.up || 0,
    down: stats.hour_of_day[hour]?.down || 0,
  }));

  const dayMonthData = Object.entries(stats.day_month)
    .map(([key, value]) => {
      const [day, month] = key.split('-');
      return {
        day: parseInt(day),
        month: parseInt(month),
        monthName: MONTHS[parseInt(month) - 1],
        up: value.up,
        down: value.down,
      };
    })
    .sort((a, b) => {
      if (a.month !== b.month) return a.month - b.month;
      return a.day - b.day;
    });

  const trendData = stats.historical_trend.map((item) => ({
    date: item.date,
    up: item.up,
    down: item.down,
    total: item.up + item.down,
  }));

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">BTCUSDT 15m Analytics Dashboard</h1>

      <div className="mb-8 bg-white rounded-lg shadow p-4">
        <h2 className="text-lg font-semibold mb-4">Date Range Filter</h2>
        <div className="flex gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 block w-full border border-gray-300 rounded-md p-2"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 block w-full border border-gray-300 rounded-md p-2"
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={fetchStats}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Apply Filter
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-600">Total Up</h3>
          <p className="text-3xl font-bold text-green-500">{stats.summary.total_up.toLocaleString()}</p>
          <p className="text-sm text-gray-500">{stats.summary.up_percentage}%</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-600">Total Down</h3>
          <p className="text-3xl font-bold text-red-500">{stats.summary.total_down.toLocaleString()}</p>
          <p className="text-sm text-gray-500">{stats.summary.down_percentage}%</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-600">Total Candles</h3>
          <p className="text-3xl font-bold text-blue-500">{stats.summary.total_candles.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-600">Win Rate</h3>
          <p className="text-3xl font-bold text-purple-500">{stats.summary.up_percentage}%</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Up vs Down Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={summaryData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                fill="#8884d8"
                paddingAngle={5}
                dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(1)}%`}
              >
                <Cell fill={COLORS.up} />
                <Cell fill={COLORS.down} />
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Up/Down by Day of Week</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dayOfWeekData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="up" fill={COLORS.up} />
              <Bar dataKey="down" fill={COLORS.down} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <h3 className="text-lg font-semibold mb-4">Up/Down by Hour of Day</h3>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={hourData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="hour" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="up" fill={COLORS.up} />
            <Bar dataKey="down" fill={COLORS.down} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <h3 className="text-lg font-semibold mb-4">Up/Down by Day + Month</h3>
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={dayMonthData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey="monthName"
              data={dayMonthData}
              allowDuplicatedCategory={false}
            />
            <XAxis
              dataKey="day"
              orientation="bottom"
              xAxisId="day"
              interval={0}
            />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="up" fill={COLORS.up} xAxisId="day" />
            <Bar dataKey="down" fill={COLORS.down} xAxisId="day" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <h3 className="text-lg font-semibold mb-4">Historical Trend</h3>
        <ResponsiveContainer width="100%" height={400}>
          <LineChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="up" stroke={COLORS.up} dot={false} />
            <Line type="monotone" dataKey="down" stroke={COLORS.down} dot={false} />
            <Line type="monotone" dataKey="total" stroke="#6366f1" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
