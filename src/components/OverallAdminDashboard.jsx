import React, { useState, useMemo } from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { AlertCircle, CheckCircle, TrendingUp, Calendar, Plane, MapPin, Table, BarChart3, Grid3X3 as HeatMapIcon } from 'lucide-react';
import HeatMap from './HeatMap';
import CoordinateVisualization from './CoordinateVisualization';

const CAMPS = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliet', 'Kilo', 'Lima', 'Mike', 'November', 'Oscar', 'Papa', 'Quebec'];
const OPERATION_TYPES = ['Routine Surveillance', 'Survey', 'Inspection', 'Mapping', 'Emergency Response', 'Training'];
const WEATHER_CONDITIONS = ['Clear', 'Cloudy', 'Sunny', 'Rainy', 'Windy', 'Foggy'];
const MISSION_STATUS = ['Completed', 'Partial', 'Aborted', 'Pending'];
const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444', '#6366f1'];

export default function OverallAdminDashboard({ reports, isDarkMode, missionPaths }) {
  // Overall admin filters
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const [filterOperation, setFilterOperation] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  
  // Coordinate visualization view
  const [coordViewType, setCoordViewType] = useState('map');

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const withinFrom = filterFrom ? r.date >= filterFrom : true;
      const withinTo = filterTo ? r.date <= filterTo : true;
      const opOk = filterOperation === 'All' ? true : r.operationType === filterOperation;
      const stOk = filterStatus === 'All' ? true : r.status === filterStatus;
      return withinFrom && withinTo && opOk && stOk;
    });
  }, [reports, filterFrom, filterTo, filterOperation, filterStatus]);

  const stats = useMemo(() => {
    return {
      totalFlights: filteredReports.length,
      totalIncidents: filteredReports.reduce((sum, r) => sum + r.incidents, 0),
      avgFlightTime: Math.round(filteredReports.reduce((sum, r) => sum + r.totalFlightTime, 0) / filteredReports.length) || 0,
      totalPhotos: filteredReports.reduce((sum, r) => sum + r.photosCapture, 0)
    };
  }, [filteredReports]);

  const [campSortDesc, setCampSortDesc] = useState(true);

  const campData = useMemo(() => {
    const campCounts = {};
    CAMPS.forEach(camp => { campCounts[camp] = filteredReports.filter(r => r.camp === camp).length; });
    return Object.entries(campCounts).map(([camp, flights]) => ({ camp, flights }));
  }, [filteredReports]);

  const sortedCampData = useMemo(() => {
    const arr = [...campData];
    arr.sort((a, b) => campSortDesc ? b.flights - a.flights : a.flights - b.flights);
    return arr;
  }, [campData, campSortDesc]);

  // Time series by date
  const dailySeries = useMemo(() => {
    const byDate = new Map();
    filteredReports.forEach((r) => {
      const d = r.date;
      if (!byDate.has(d)) byDate.set(d, { date: d, missions: 0, incidents: 0, totalFlightTime: 0 });
      const row = byDate.get(d);
      row.missions += 1;
      row.incidents += r.incidents || 0;
      row.totalFlightTime += r.totalFlightTime || 0;
    });
    const arr = Array.from(byDate.values()).sort((a, b) => (a.date > b.date ? 1 : -1));
    return arr.map((row) => ({
      date: row.date,
      missions: row.missions,
      incidents: row.incidents,
      incidentRate: row.missions ? +(row.incidents / row.missions).toFixed(3) : 0,
      avgFlightTime: row.missions ? Math.round(row.totalFlightTime / row.missions) : 0,
    }));
  }, [filteredReports]);

  const rollingSeries = useMemo(() => {
    const arr = dailySeries;
    function rollingAvg(window) {
      const out = [];
      let sum = 0;
      const q = [];
      for (let i = 0; i < arr.length; i++) {
        const v = arr[i].avgFlightTime;
        q.push(v);
        sum += v;
        if (q.length > window) sum -= q.shift();
        out.push(Math.round(sum / q.length) || 0);
      }
      return out;
    }
    const r7 = rollingAvg(7);
    const r30 = rollingAvg(30);
    return arr.map((row, i) => ({
      date: row.date,
      avg7: r7[i],
      avg30: r30[i],
    }));
  }, [dailySeries]);

  // Operation mix percent
  const operationMix = useMemo(() => {
    const total = filteredReports.length || 1;
    const counts = {};
    OPERATION_TYPES.forEach((t) => (counts[t] = 0));
    filteredReports.forEach((r) => { counts[r.operationType] = (counts[r.operationType] || 0) + 1; });
    return Object.entries(counts)
      .map(([type, count]) => ({ type, count, percent: +(100 * count / total).toFixed(1) }))
      .filter(d => d.count > 0);
  }, [filteredReports]);

  // Weather stacked categories overall
  const weatherStack = useMemo(() => {
    const counts = {};
    WEATHER_CONDITIONS.forEach((w) => (counts[w] = 0));
    filteredReports.forEach((r) => { counts[r.weather] = (counts[r.weather] || 0) + 1; });
    return [{ label: 'Missions', ...counts }];
  }, [filteredReports]);

  // Heatmap points from POIs or camp coordinates
  const parseLatLon = (text) => {
    if (!text) return null;
    const parts = String(text).split(/\s*,\s*/);
    if (parts.length !== 2) return null;
    const parsePart = (s, isLat) => {
      const m = s.match(/([\-\d\.]+)\s*([NSEW])?/i);
      if (!m) return NaN;
      let v = parseFloat(m[1]);
      const hemi = (m[2] || '').toUpperCase();
      if ((hemi === 'S' && isLat) || (hemi === 'W' && !isLat)) v = -Math.abs(v);
      return v;
    };
    const lat = parsePart(parts[0], true);
    const lon = parsePart(parts[1], false);
    if (Number.isNaN(lat) || Number.isNaN(lon)) return null;
    return { lat, lon };
  };

  const heatPoints = useMemo(() => {
    const pts = [];
    filteredReports.forEach((r) => {
      if (Array.isArray(r.pointsOfInterest) && r.pointsOfInterest.length) {
        r.pointsOfInterest.forEach((p) => {
          const lat = parseFloat(String(p.latitude).replace(/[^0-9.\-]/g, ''));
          const lon = parseFloat(String(p.longitude).replace(/[^0-9.\-]/g, ''));
          if (!Number.isNaN(lat) && !Number.isNaN(lon)) pts.push({ lat, lon, intensity: 0.6 });
        });
      } else if (r.campCoordinates) {
        const ll = parseLatLon(r.campCoordinates);
        if (ll) pts.push({ lat: ll.lat, lon: ll.lon, intensity: 0.3 });
      }
    });
    return pts;
  }, [filteredReports]);

  const incidentsFlat = useMemo(() => {
    const arr = [];
    filteredReports.forEach((r) => {
      (r.incidentDetails || []).forEach((it) => arr.push(it));
    });
    return arr;
  }, [filteredReports]);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-2">
          Overall Admin Dashboard
        </h2>
        <p className="text-gray-600">
          Overview of all camps and mission data
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-md p-4 mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">From</label>
          <input type="date" value={filterFrom} onChange={(e) => setFilterFrom(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">To</label>
          <input type="date" value={filterTo} onChange={(e) => setFilterTo(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Operation</label>
          <select value={filterOperation} onChange={(e) => setFilterOperation(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded">
            <option>All</option>
            {OPERATION_TYPES.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded">
            <option>All</option>
            {MISSION_STATUS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Total Missions</p>
              <p className="text-3xl font-bold text-gray-800">{stats.totalFlights}</p>
            </div>
            <Plane className="w-12 h-12 text-blue-500" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Avg Flight Time</p>
              <p className="text-3xl font-bold text-gray-800">{stats.avgFlightTime}<span className="text-lg">m</span></p>
            </div>
            <Calendar className="w-12 h-12 text-green-500" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Total Photos</p>
              <p className="text-3xl font-bold text-gray-800">{stats.totalPhotos}</p>
            </div>
            <TrendingUp className="w-12 h-12 text-purple-500" />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Total Incidents</p>
              <p className="text-3xl font-bold text-gray-800">{stats.totalIncidents}</p>
            </div>
            <AlertCircle className="w-12 h-12 text-red-500" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-semibold text-gray-800">Missions by Camp (sortable)</h3>
            <button
              onClick={() => setCampSortDesc(!campSortDesc)}
              className="text-sm px-3 py-1 bg-gray-100 rounded hover:bg-gray-200"
            >
              Sort: {campSortDesc ? 'Desc' : 'Asc'}
            </button>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={sortedCampData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="camp" angle={-45} textAnchor="end" height={80} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="flights" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Operation Mix</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={operationMix} dataKey="count" nameKey="type" cx="50%" cy="50%" outerRadius={90} label>
                {operationMix.map((entry, index) => <Cell key={`mix-${index}`} fill={COLORS[index % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v, n, d) => [`${v} (${d.payload.percent}%)`, d.payload.type]} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-3">
            <ResponsiveContainer width="100%" height={60}>
              <LineChart data={dailySeries}>
                <XAxis dataKey="date" hide />
                <YAxis hide />
                <Line type="monotone" dataKey="missions" stroke="#94a3b8" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Incident Rate Over Time</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={dailySeries}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="incidentRate" stroke="#ef4444" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Avg Flight Time (7/30-day Rolling)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={rollingSeries}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="avg7" stroke="#3b82f6" dot={false} />
              <Line type="monotone" dataKey="avg30" stroke="#10b981" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">Weather Impact</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={weatherStack}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis />
              <Tooltip />
              {WEATHER_CONDITIONS.map((w, i) => (
                <Bar key={w} dataKey={w} stackId="a" fill={COLORS[i % COLORS.length]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-lg shadow-md p-3 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Mission Density & Incidents</h3>
            <div className="flex gap-2">
              <button
                onClick={() => setCoordViewType('map')}
                className={`px-3 py-1 rounded text-sm flex items-center gap-1 ${
                  coordViewType === 'map' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
                }`}
              >
                <MapPin className="w-4 h-4" />
                Map
              </button>
              <button
                onClick={() => setCoordViewType('table')}
                className={`px-3 py-1 rounded text-sm flex items-center gap-1 ${
                  coordViewType === 'table' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
                }`}
              >
                <Table className="w-4 h-4" />
                Table
              </button>
              <button
                onClick={() => setCoordViewType('scatter')}
                className={`px-3 py-1 rounded text-sm flex items-center gap-1 ${
                  coordViewType === 'scatter' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                Scatter
              </button>
              <button
                onClick={() => setCoordViewType('heatmap')}
                className={`px-3 py-1 rounded text-sm flex items-center gap-1 ${
                  coordViewType === 'heatmap' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
                }`}
              >
                <HeatMapIcon className="w-4 h-4" />
                Heat
              </button>
            </div>
          </div>
          
          {coordViewType === 'map' ? (
            <HeatMap
              points={heatPoints}
              incidents={incidentsFlat}
              paths={missionPaths}
              height={360}
            />
          ) : (
            <CoordinateVisualization
              reports={filteredReports}
              isDarkMode={isDarkMode}
              viewType={coordViewType}
            />
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">All Mission Reports</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mission ID</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Camp</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Pilot</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Operation</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Flight Time</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Weather</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredReports.slice().reverse().map((report) => (
                <tr key={report.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 text-sm text-gray-900">{report.date}</td>
                  <td className="px-4 py-3 text-sm text-gray-900 font-mono text-xs">{report.missionId}</td>
                  <td className="px-4 py-3 text-sm text-gray-900">{report.camp}</td>
                  <td className="px-4 py-3 text-sm text-gray-900">{report.pilot}</td>
                  <td className="px-4 py-3 text-sm text-gray-900">{report.operationType}</td>
                  <td className="px-4 py-3 text-sm text-gray-900">{report.totalFlightTime}m</td>
                  <td className="px-4 py-3 text-sm text-gray-900">{report.weather}</td>
                  <td className="px-4 py-3 text-sm">
                    {report.status === 'Completed' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
                        <CheckCircle className="w-3 h-3" />
                        {report.status}
                      </span>
                    ) : report.incidents > 0 ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
                        <AlertCircle className="w-3 h-3" />
                        {report.status}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
                        {report.status}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
