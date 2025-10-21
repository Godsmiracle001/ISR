import React, { useMemo } from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { AlertCircle, CheckCircle, TrendingUp, Calendar, Plane } from 'lucide-react';

const CAMPS = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliet', 'Kilo', 'Lima', 'Mike', 'November', 'Oscar', 'Papa', 'Quebec'];
const OPERATION_TYPES = ['Routine Surveillance', 'Survey', 'Inspection', 'Mapping', 'Emergency Response', 'Training'];
const WEATHER_CONDITIONS = ['Clear', 'Cloudy', 'Sunny', 'Rainy', 'Windy', 'Foggy'];
const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444', '#6366f1'];

export default function CampDashboard({ reports, selectedCamp, isDarkMode }) {
  const filteredReports = useMemo(() => {
    return reports.filter(r => r.camp === selectedCamp);
  }, [reports, selectedCamp]);

  const stats = useMemo(() => {
    return {
      totalFlights: filteredReports.length,
      totalIncidents: filteredReports.reduce((sum, r) => sum + r.incidents, 0),
      avgFlightTime: Math.round(filteredReports.reduce((sum, r) => sum + r.totalFlightTime, 0) / filteredReports.length) || 0,
      totalPhotos: filteredReports.reduce((sum, r) => sum + r.photosCapture, 0)
    };
  }, [filteredReports]);

  const operationTypeData = useMemo(() => {
    const typeCounts = {};
    OPERATION_TYPES.forEach(type => { typeCounts[type] = filteredReports.filter(r => r.operationType === type).length; });
    return Object.entries(typeCounts).map(([type, count]) => ({ type, count })).filter(d => d.count > 0);
  }, [filteredReports]);

  const weatherData = useMemo(() => {
    const weatherCounts = {};
    WEATHER_CONDITIONS.forEach(weather => { weatherCounts[weather] = filteredReports.filter(r => r.weather === weather).length; });
    return Object.entries(weatherCounts).map(([weather, count]) => ({ weather, count })).filter(d => d.count > 0);
  }, [filteredReports]);

  return (
    <div>
      <div className="mb-6">
        <h2 className={`text-2xl font-bold mb-2 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
          Camp {selectedCamp} Dashboard
        </h2>
        <p className={`${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
          Viewing data for Camp {selectedCamp}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className={`rounded-lg shadow-md p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Missions</p>
              <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{stats.totalFlights}</p>
            </div>
            <Plane className="w-12 h-12 text-blue-500" />
          </div>
        </div>
        <div className={`rounded-lg shadow-md p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Avg Flight Time</p>
              <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{stats.avgFlightTime}<span className="text-lg">m</span></p>
            </div>
            <Calendar className="w-12 h-12 text-green-500" />
          </div>
        </div>
        <div className={`rounded-lg shadow-md p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Photos</p>
              <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{stats.totalPhotos}</p>
            </div>
            <TrendingUp className="w-12 h-12 text-purple-500" />
          </div>
        </div>
        <div className={`rounded-lg shadow-md p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>Total Incidents</p>
              <p className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>{stats.totalIncidents}</p>
            </div>
            <AlertCircle className="w-12 h-12 text-red-500" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className={`rounded-lg shadow-md p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <h3 className={`text-lg font-semibold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Operations by Type</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={operationTypeData} dataKey="count" nameKey="type" cx="50%" cy="50%" outerRadius={100} label>
                {operationTypeData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className={`rounded-lg shadow-md p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <h3 className={`text-lg font-semibold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Weather Conditions</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={weatherData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="weather" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className={`rounded-lg shadow-md p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
        <h3 className={`text-lg font-semibold mb-4 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>Recent Mission Reports</h3>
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
