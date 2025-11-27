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
  const [filterCamp, setFilterCamp] = useState('All');
  const [filterOperation, setFilterOperation] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  
  // Coordinate visualization view
  const [coordViewType, setCoordViewType] = useState('map');

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const withinFrom = filterFrom ? r.date >= filterFrom : true;
      const withinTo = filterTo ? r.date <= filterTo : true;
      const campOk = filterCamp === 'All' ? true : r.camp === filterCamp;
      const opOk = filterOperation === 'All' ? true : r.operationType === filterOperation;
      const stOk = filterStatus === 'All' ? true : r.status === filterStatus;
      return withinFrom && withinTo && campOk && opOk && stOk;
    });
  }, [reports, filterFrom, filterTo, filterCamp, filterOperation, filterStatus]);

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

  // Battery health aggregates with professional analysis
  const batteryHealth = useMemo(() => {
    const n = filteredReports.length || 1;
    const sum = {
      leftTemp: 0, rightTemp: 0,
      leftVolt: 0, rightVolt: 0,
      leftCycles: 0, rightCycles: 0,
      leftDays: 0, rightDays: 0,
    };
    let countWithData = 0;
    const batteryRecords = [];
    
    filteredReports.forEach(r => {
      const hasAny = (r.leftBatteryTemp || r.rightBatteryTemp || r.leftBatteryCycles || r.rightBatteryCycles || r.leftBatteryVoltage || r.rightBatteryVoltage || r.leftBatteryStorageDays || r.rightBatteryStorageDays);
      if (hasAny) {
        countWithData += 1;
        sum.leftTemp += Number(r.leftBatteryTemp || 0);
        sum.rightTemp += Number(r.rightBatteryTemp || 0);
        sum.leftVolt += Number(r.leftBatteryVoltage || 0);
        sum.rightVolt += Number(r.rightBatteryVoltage || 0);
        sum.leftCycles += Number(r.leftBatteryCycles || 0);
        sum.rightCycles += Number(r.rightBatteryCycles || 0);
        sum.leftDays += Number(r.leftBatteryStorageDays || 0);
        sum.rightDays += Number(r.rightBatteryStorageDays || 0);
        
        // Calculate health scores (0-100)
        const calcHealthScore = (cycles, days, temp, volt) => {
          let score = 100;
          if (cycles >= 500) score -= 30;
          else if (cycles >= 400) score -= 15;
          else if (cycles >= 300) score -= 5;
          if (days >= 60) score -= 20;
          else if (days >= 30) score -= 10;
          if (temp > 45 || temp < 5) score -= 15;
          if (volt < 24.0) score -= 10;
          return Math.max(0, score);
        };
        
        const leftScore = calcHealthScore(Number(r.leftBatteryCycles||0), Number(r.leftBatteryStorageDays||0), Number(r.leftBatteryTemp||0), Number(r.leftBatteryVoltage||0));
        const rightScore = calcHealthScore(Number(r.rightBatteryCycles||0), Number(r.rightBatteryStorageDays||0), Number(r.rightBatteryTemp||0), Number(r.rightBatteryVoltage||0));
        
        batteryRecords.push({
          id: r.id,
          date: r.date,
          missionId: r.missionId,
          camp: r.camp,
          left: {
            cycles: Number(r.leftBatteryCycles||0),
            days: Number(r.leftBatteryStorageDays||0),
            temp: Number(r.leftBatteryTemp||0),
            volt: Number(r.leftBatteryVoltage||0),
            score: leftScore,
            status: leftScore >= 80 ? 'Excellent' : leftScore >= 60 ? 'Good' : leftScore >= 40 ? 'Fair' : 'Poor'
          },
          right: {
            cycles: Number(r.rightBatteryCycles||0),
            days: Number(r.rightBatteryStorageDays||0),
            temp: Number(r.rightBatteryTemp||0),
            volt: Number(r.rightBatteryVoltage||0),
            score: rightScore,
            status: rightScore >= 80 ? 'Excellent' : rightScore >= 60 ? 'Good' : rightScore >= 40 ? 'Fair' : 'Poor'
          }
        });
      }
    });
    
    const denom = countWithData || n;
    const avgLeftScore = batteryRecords.length ? Math.round(batteryRecords.reduce((sum, r) => sum + r.left.score, 0) / batteryRecords.length) : 0;
    const avgRightScore = batteryRecords.length ? Math.round(batteryRecords.reduce((sum, r) => sum + r.right.score, 0) / batteryRecords.length) : 0;
    const avgScore = Math.round((avgLeftScore + avgRightScore) / 2);
    
    const critical = batteryRecords.filter(r => r.left.score < 40 || r.right.score < 40);
    const needsAttention = batteryRecords.filter(r => (r.left.score >= 40 && r.left.score < 60) || (r.right.score >= 40 && r.right.score < 60));
    
    return {
      countWithData,
      avgScore,
      avgLeftScore,
      avgRightScore,
      critical: critical.length,
      needsAttention: needsAttention.length,
      averages: [
        { metric: 'Temperature (°C)', left: +(sum.leftTemp/denom).toFixed(1), right: +(sum.rightTemp/denom).toFixed(1), leftStatus: sum.leftTemp/denom > 45 || sum.leftTemp/denom < 5 ? 'warning' : 'good', rightStatus: sum.rightTemp/denom > 45 || sum.rightTemp/denom < 5 ? 'warning' : 'good' },
        { metric: 'Voltage (V)', left: +(sum.leftVolt/denom).toFixed(2), right: +(sum.rightVolt/denom).toFixed(2), leftStatus: sum.leftVolt/denom < 24.0 ? 'warning' : 'good', rightStatus: sum.rightVolt/denom < 24.0 ? 'warning' : 'good' },
        { metric: 'Cycle Count', left: Math.round(sum.leftCycles/denom), right: Math.round(sum.rightCycles/denom), leftStatus: sum.leftCycles/denom >= 500 ? 'critical' : sum.leftCycles/denom >= 400 ? 'warning' : 'good', rightStatus: sum.rightCycles/denom >= 500 ? 'critical' : sum.rightCycles/denom >= 400 ? 'warning' : 'good' },
        { metric: 'Storage Days (High SOC)', left: Math.round(sum.leftDays/denom), right: Math.round(sum.rightDays/denom), leftStatus: sum.leftDays/denom >= 60 ? 'critical' : sum.leftDays/denom >= 30 ? 'warning' : 'good', rightStatus: sum.rightDays/denom >= 60 ? 'critical' : sum.rightDays/denom >= 30 ? 'warning' : 'good' },
      ],
      criticalBatteries: critical.slice(0, 10).map(r => ({
        id: r.id,
        date: r.date,
        missionId: r.missionId,
        camp: r.camp,
        side: r.left.score < 40 ? 'Left' : 'Right',
        score: r.left.score < 40 ? r.left.score : r.right.score,
        cycles: r.left.score < 40 ? r.left.cycles : r.right.cycles,
        days: r.left.score < 40 ? r.left.days : r.right.days
      })),
      allRecords: batteryRecords
    };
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
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <div className="rounded-xl p-6 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 shadow-lg transition-all duration-300 ease-out">
          <h2 className="text-2xl font-bold text-white mb-1">
            Overall Admin Dashboard
          </h2>
          <p className="text-indigo-100">
            Overview of all camps and mission data
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md p-4 mb-6 grid grid-cols-1 md:grid-cols-5 gap-4 border border-gray-100 transition-shadow duration-200">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">From</label>
          <input type="date" value={filterFrom} onChange={(e) => setFilterFrom(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 transition-colors duration-200" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">To</label>
          <input type="date" value={filterTo} onChange={(e) => setFilterTo(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 transition-colors duration-200" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Camp</label>
          <select value={filterCamp} onChange={(e) => setFilterCamp(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 transition-colors duration-200">
            <option>All</option>
            {CAMPS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Operation</label>
          <select value={filterOperation} onChange={(e) => setFilterOperation(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 transition-colors duration-200">
            <option>All</option>
            {OPERATION_TYPES.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-blue-500 transition-colors duration-200">
            <option>All</option>
            {MISSION_STATUS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="rounded-xl shadow-md p-6 bg-gradient-to-br from-blue-50 to-white border border-blue-100 hover:shadow-lg transition-all duration-200 ease-out hover:-translate-y-0.5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Total Missions</p>
              <p className="text-3xl font-bold text-gray-800">{stats.totalFlights}</p>
            </div>
            <Plane className="w-12 h-12 text-blue-500" />
          </div>
        </div>
        <div className="rounded-xl shadow-md p-6 bg-gradient-to-br from-green-50 to-white border border-green-100 hover:shadow-lg transition-all duration-200 ease-out hover:-translate-y-0.5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Avg Flight Time</p>
              <p className="text-3xl font-bold text-gray-800">{stats.avgFlightTime}<span className="text-lg">m</span></p>
            </div>
            <Calendar className="w-12 h-12 text-green-500" />
          </div>
        </div>
        <div className="rounded-xl shadow-md p-6 bg-gradient-to-br from-purple-50 to-white border border-purple-100 hover:shadow-lg transition-all duration-200 ease-out hover:-translate-y-0.5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Total Photos</p>
              <p className="text-3xl font-bold text-gray-800">{stats.totalPhotos}</p>
            </div>
            <TrendingUp className="w-12 h-12 text-purple-500" />
          </div>
        </div>
        <div className="rounded-xl shadow-md p-6 bg-gradient-to-br from-red-50 to-white border border-red-100 hover:shadow-lg transition-all duration-200 ease-out hover:-translate-y-0.5">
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
        <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 transition-shadow duration-200 hover:shadow-lg">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-semibold text-gray-800">Missions by Camp (sortable)</h3>
            <button
              onClick={() => setCampSortDesc(!campSortDesc)}
              className="text-sm px-3 py-1 bg-gray-100 rounded hover:bg-gray-200 transition-colors duration-150"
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

        <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 transition-shadow duration-200 hover:shadow-lg">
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

        <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 transition-shadow duration-200 hover:shadow-lg">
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

        <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 transition-shadow duration-200 hover:shadow-lg">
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

        <div className="bg-white rounded-xl shadow-md p-6 lg:col-span-2 border border-gray-100 transition-shadow duration-200 hover:shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-gray-800">Battery Health Management</h3>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <p className="text-xs text-gray-500">Overall Health Score</p>
                <p className={`text-2xl font-bold ${batteryHealth.avgScore >= 80 ? 'text-green-600' : batteryHealth.avgScore >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
                  {batteryHealth.avgScore}%
                </p>
              </div>
            </div>
          </div>

          {/* Status Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 border border-green-200 hover:shadow-md transition-all duration-200 ease-out hover:-translate-y-0.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-green-700 uppercase tracking-wide">Overall Score</p>
                  <p className="text-2xl font-bold text-green-800 mt-1">{batteryHealth.avgScore}%</p>
                  <p className="text-xs text-green-600 mt-1">
                    {batteryHealth.avgScore >= 80 ? 'Excellent' : batteryHealth.avgScore >= 60 ? 'Good' : batteryHealth.avgScore >= 40 ? 'Fair' : 'Poor'}
                  </p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
            </div>
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border border-blue-200 hover:shadow-md transition-all duration-200 ease-out hover:-translate-y-0.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-blue-700 uppercase tracking-wide">Batteries Monitored</p>
                  <p className="text-2xl font-bold text-blue-800 mt-1">{batteryHealth.countWithData}</p>
                  <p className="text-xs text-blue-600 mt-1">Active records</p>
                </div>
                <TrendingUp className="w-8 h-8 text-blue-600" />
              </div>
            </div>
            <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-4 border border-red-200 hover:shadow-md transition-all duration-200 ease-out hover:-translate-y-0.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-red-700 uppercase tracking-wide">Critical</p>
                  <p className="text-2xl font-bold text-red-800 mt-1">{batteryHealth.critical}</p>
                  <p className="text-xs text-red-600 mt-1">Requires immediate attention</p>
                </div>
                <AlertCircle className="w-8 h-8 text-red-600" />
              </div>
            </div>
            <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-4 border border-yellow-200 hover:shadow-md transition-all duration-200 ease-out hover:-translate-y-0.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-yellow-700 uppercase tracking-wide">Needs Attention</p>
                  <p className="text-2xl font-bold text-yellow-800 mt-1">{batteryHealth.needsAttention}</p>
                  <p className="text-xs text-yellow-600 mt-1">Schedule maintenance</p>
                </div>
                <AlertCircle className="w-8 h-8 text-yellow-600" />
              </div>
            </div>
          </div>

          {/* Detailed Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <span>Battery Metrics Comparison</span>
              </h4>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={batteryHealth.averages}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="metric" angle={-20} textAnchor="end" height={60} tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip 
                    formatter={(value, name, props) => {
                      const status = name === 'left' ? props.payload.leftStatus : props.payload.rightStatus;
                      const color = status === 'critical' ? '#ef4444' : status === 'warning' ? '#f59e0b' : '#10b981';
                      return [`${value}`, name === 'left' ? 'Left Battery' : 'Right Battery'];
                    }}
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
                  />
                  <Legend />
                  <Bar dataKey="left" name="Left Battery" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="right" name="Right Battery" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div>
              <h4 className="text-sm font-semibold text-gray-700 mb-3">Health Score Distribution</h4>
              <div className="space-y-3 mb-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-gray-600">Left Battery Average</span>
                    <span className={`text-sm font-bold ${batteryHealth.avgLeftScore >= 80 ? 'text-green-600' : batteryHealth.avgLeftScore >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
                      {batteryHealth.avgLeftScore}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div 
                      className={`h-2.5 rounded-full ${
                        batteryHealth.avgLeftScore >= 80 ? 'bg-green-600' : 
                        batteryHealth.avgLeftScore >= 60 ? 'bg-yellow-500' : 'bg-red-600'
                      }`}
                      style={{ width: `${batteryHealth.avgLeftScore}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-medium text-gray-600">Right Battery Average</span>
                    <span className={`text-sm font-bold ${batteryHealth.avgRightScore >= 80 ? 'text-green-600' : batteryHealth.avgRightScore >= 60 ? 'text-yellow-600' : 'text-red-600'}`}>
                      {batteryHealth.avgRightScore}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div 
                      className={`h-2.5 rounded-full ${
                        batteryHealth.avgRightScore >= 80 ? 'bg-green-600' : 
                        batteryHealth.avgRightScore >= 60 ? 'bg-yellow-500' : 'bg-red-600'
                      }`}
                      style={{ width: `${batteryHealth.avgRightScore}%` }}
                    />
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 rounded-xl p-4 border border-gray-200 transition-colors duration-200">
                <h5 className="text-xs font-semibold text-gray-700 mb-2 uppercase tracking-wide">Metric Status Legend</h5>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    <span className="text-gray-600">Normal Range</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                    <span className="text-gray-600">Warning</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500"></div>
                    <span className="text-gray-600">Critical</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Critical Batteries Table */}
          {batteryHealth.criticalBatteries.length > 0 && (
            <div className="mt-6">
              <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600" />
                <span>Critical Batteries Requiring Immediate Attention</span>
              </h4>
              <div className="overflow-x-auto border border-red-200 rounded-xl transition-shadow duration-200">
                <table className="w-full text-sm">
                  <thead className="bg-red-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-red-900 uppercase tracking-wider">Date</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-red-900 uppercase tracking-wider">Mission ID</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-red-900 uppercase tracking-wider">Camp</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-red-900 uppercase tracking-wider">Battery</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-red-900 uppercase tracking-wider">Health Score</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-red-900 uppercase tracking-wider">Cycles</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-red-900 uppercase tracking-wider">Storage Days</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-red-900 uppercase tracking-wider">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-red-100 bg-white">
                    {batteryHealth.criticalBatteries.map(r => (
                      <tr key={r.id} className="hover:bg-red-50">
                        <td className="px-4 py-3 text-gray-900">{r.date}</td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-900">{r.missionId}</td>
                        <td className="px-4 py-3 text-gray-900">{r.camp}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded">{r.side}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-1 text-xs font-bold bg-red-100 text-red-800 rounded">{r.score}%</span>
                        </td>
                        <td className="px-4 py-3 text-gray-900">{r.cycles}</td>
                        <td className="px-4 py-3 text-gray-900">{r.days}</td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-1 text-xs font-medium bg-red-200 text-red-900 rounded">Replace</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 transition-shadow duration-200 hover:shadow-lg">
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

        <div className="bg-white rounded-xl shadow-md p-3 lg:col-span-2 border border-gray-100 transition-shadow duration-200 hover:shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Mission Density & Incidents</h3>
            <div className="flex gap-2">
              <button
                onClick={() => setCoordViewType('map')}
                className={`px-3 py-1 rounded text-sm flex items-center gap-1 transition-colors duration-150 ${
                  coordViewType === 'map' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
                }`}
              >
                <MapPin className="w-4 h-4" />
                Map
              </button>
              <button
                onClick={() => setCoordViewType('table')}
                className={`px-3 py-1 rounded text-sm flex items-center gap-1 transition-colors duration-150 ${
                  coordViewType === 'table' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
                }`}
              >
                <Table className="w-4 h-4" />
                Table
              </button>
              <button
                onClick={() => setCoordViewType('scatter')}
                className={`px-3 py-1 rounded text-sm flex items-center gap-1 transition-colors duration-150 ${
                  coordViewType === 'scatter' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                Scatter
              </button>
              <button
                onClick={() => setCoordViewType('heatmap')}
                className={`px-3 py-1 rounded text-sm flex items-center gap-1 transition-colors duration-150 ${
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

      <div className="bg-white rounded-xl shadow-md p-6 border border-gray-100 transition-shadow duration-200 hover:shadow-lg">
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
