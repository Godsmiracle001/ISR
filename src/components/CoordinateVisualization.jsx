import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ScatterChart, Scatter, Cell } from 'recharts';
import { MapPin, Table, BarChart3, Grid3X3 } from 'lucide-react';

export default function CoordinateVisualization({ 
  reports, 
  isDarkMode, 
  viewType = 'map', // 'map', 'table', 'scatter', 'heatmap'
  onViewChange 
}) {
  const [selectedCamp, setSelectedCamp] = useState('All');
  const [selectedOperation, setSelectedOperation] = useState('All');

  // Extract all coordinates from reports
  const allCoordinates = useMemo(() => {
    const coords = [];
    reports.forEach((report) => {
      // Add camp coordinates
      if (report.campCoordinates) {
        const parsed = parseCoordinate(report.campCoordinates);
        if (parsed) {
          coords.push({
            ...parsed,
            type: 'Camp',
            camp: report.camp,
            operation: report.operationType,
            date: report.date,
            pilot: report.pilot,
            status: report.status,
            incidents: report.incidents,
            flightTime: report.totalFlightTime,
            source: 'camp'
          });
        }
      }

      // Add POI coordinates
      if (report.pointsOfInterest) {
        report.pointsOfInterest.forEach((poi) => {
          const lat = parseFloat(String(poi.latitude).replace(/[^0-9.\-]/g, ''));
          const lon = parseFloat(String(poi.longitude).replace(/[^0-9.\-]/g, ''));
          if (!isNaN(lat) && !isNaN(lon)) {
            coords.push({
              lat,
              lon,
              type: poi.mode || 'POI',
              camp: report.camp,
              operation: report.operationType,
              date: report.date,
              pilot: report.pilot,
              status: report.status,
              incidents: report.incidents,
              flightTime: report.totalFlightTime,
              description: poi.description,
              source: 'poi'
            });
          }
        });
      }

      // Add incident coordinates
      if (report.incidentDetails) {
        report.incidentDetails.forEach((incident) => {
          const lat = parseFloat(String(incident.latitude).replace(/[^0-9.\-]/g, ''));
          const lon = parseFloat(String(incident.longitude).replace(/[^0-9.\-]/g, ''));
          if (!isNaN(lat) && !isNaN(lon)) {
            coords.push({
              lat,
              lon,
              type: 'Incident',
              camp: report.camp,
              operation: report.operationType,
              date: report.date,
              pilot: report.pilot,
              status: report.status,
              incidents: report.incidents,
              flightTime: report.totalFlightTime,
              description: incident.incident,
              source: 'incident'
            });
          }
        });
      }
    });
    return coords;
  }, [reports]);

  // Filter coordinates
  const filteredCoordinates = useMemo(() => {
    return allCoordinates.filter(coord => {
      const campMatch = selectedCamp === 'All' || coord.camp === selectedCamp;
      const operationMatch = selectedOperation === 'All' || coord.operation === selectedOperation;
      return campMatch && operationMatch;
    });
  }, [allCoordinates, selectedCamp, selectedOperation]);

  // Parse coordinate string to lat/lng
  function parseCoordinate(text) {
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
    if (isNaN(lat) || isNaN(lon)) return null;
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    return { lat, lon };
  }

  // Get unique camps and operations for filters
  const camps = useMemo(() => {
    const unique = [...new Set(allCoordinates.map(c => c.camp))];
    return ['All', ...unique];
  }, [allCoordinates]);

  const operations = useMemo(() => {
    const unique = [...new Set(allCoordinates.map(c => c.operation))];
    return ['All', ...unique];
  }, [allCoordinates]);

  // Color mapping for different types
  const getTypeColor = (type) => {
    const colors = {
      'Camp': '#3b82f6',
      'POI': '#10b981',
      'KP': '#8b5cf6',
      'WP': '#f59e0b',
      'LP': '#ef4444',
      'Incident': '#dc2626'
    };
    return colors[type] || '#6b7280';
  };

  // Scatter plot data
  const scatterData = useMemo(() => {
    return filteredCoordinates.map(coord => ({
      x: coord.lon,
      y: coord.lat,
      type: coord.type,
      camp: coord.camp,
      operation: coord.operation,
      incidents: coord.incidents,
      flightTime: coord.flightTime,
      color: getTypeColor(coord.type)
    }));
  }, [filteredCoordinates]);

  // Heatmap data (grid-based)
  const heatmapData = useMemo(() => {
    const grid = {};
    const gridSize = 0.1; // 0.1 degree grid
    
    filteredCoordinates.forEach(coord => {
      const gridLat = Math.round(coord.lat / gridSize) * gridSize;
      const gridLon = Math.round(coord.lon / gridSize) * gridSize;
      const key = `${gridLat},${gridLon}`;
      
      if (!grid[key]) {
        grid[key] = { lat: gridLat, lon: gridLon, count: 0, incidents: 0 };
      }
      grid[key].count++;
      if (coord.source === 'incident') grid[key].incidents++;
    });
    
    return Object.values(grid).map(cell => ({
      ...cell,
      intensity: Math.min(cell.count / 5, 1) // Normalize to 0-1
    }));
  }, [filteredCoordinates]);

  if (viewType === 'table') {
    return (
      <div className={`rounded-lg shadow-md p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
            <Table className="w-5 h-5 inline mr-2" />
            Coordinate Data Table
          </h3>
          <div className="flex gap-2">
            <select 
              value={selectedCamp} 
              onChange={(e) => setSelectedCamp(e.target.value)}
              className="px-3 py-1 border rounded text-sm"
            >
              {camps.map(camp => <option key={camp} value={camp}>{camp}</option>)}
            </select>
            <select 
              value={selectedOperation} 
              onChange={(e) => setSelectedOperation(e.target.value)}
              className="px-3 py-1 border rounded text-sm"
            >
              {operations.map(op => <option key={op} value={op}>{op}</option>)}
            </select>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 text-left">Type</th>
                <th className="px-3 py-2 text-left">Latitude</th>
                <th className="px-3 py-2 text-left">Longitude</th>
                <th className="px-3 py-2 text-left">Camp</th>
                <th className="px-3 py-2 text-left">Operation</th>
                <th className="px-3 py-2 text-left">Date</th>
                <th className="px-3 py-2 text-left">Pilot</th>
                <th className="px-3 py-2 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredCoordinates.map((coord, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  <td className="px-3 py-2">
                    <span 
                      className="inline-block w-3 h-3 rounded-full mr-2"
                      style={{ backgroundColor: getTypeColor(coord.type) }}
                    ></span>
                    {coord.type}
                  </td>
                  <td className="px-3 py-2 font-mono">{coord.lat.toFixed(6)}</td>
                  <td className="px-3 py-2 font-mono">{coord.lon.toFixed(6)}</td>
                  <td className="px-3 py-2">{coord.camp}</td>
                  <td className="px-3 py-2">{coord.operation}</td>
                  <td className="px-3 py-2">{coord.date}</td>
                  <td className="px-3 py-2">{coord.pilot}</td>
                  <td className="px-3 py-2">
                    <span className={`px-2 py-1 rounded text-xs ${
                      coord.status === 'Completed' ? 'bg-green-100 text-green-800' :
                      coord.incidents > 0 ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {coord.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        <div className="mt-4 text-sm text-gray-600">
          Total coordinates: {filteredCoordinates.length}
        </div>
      </div>
    );
  }

  if (viewType === 'scatter') {
    return (
      <div className={`rounded-lg shadow-md p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
            <BarChart3 className="w-5 h-5 inline mr-2" />
            Coordinate Scatter Plot
          </h3>
          <div className="flex gap-2">
            <select 
              value={selectedCamp} 
              onChange={(e) => setSelectedCamp(e.target.value)}
              className="px-3 py-1 border rounded text-sm"
            >
              {camps.map(camp => <option key={camp} value={camp}>{camp}</option>)}
            </select>
            <select 
              value={selectedOperation} 
              onChange={(e) => setSelectedOperation(e.target.value)}
              className="px-3 py-1 border rounded text-sm"
            >
              {operations.map(op => <option key={op} value={op}>{op}</option>)}
            </select>
          </div>
        </div>
        
        <ResponsiveContainer width="100%" height={400}>
          <ScatterChart>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              type="number" 
              dataKey="x" 
              name="Longitude"
              domain={['dataMin - 0.1', 'dataMax + 0.1']}
            />
            <YAxis 
              type="number" 
              dataKey="y" 
              name="Latitude"
              domain={['dataMin - 0.1', 'dataMax + 0.1']}
            />
            <Tooltip 
              cursor={{ strokeDasharray: '3 3' }}
              formatter={(value, name, props) => {
                if (name === 'x') return [`${value.toFixed(6)}`, 'Longitude'];
                if (name === 'y') return [`${value.toFixed(6)}`, 'Latitude'];
                return [value, name];
              }}
              labelFormatter={(label, payload) => {
                if (payload && payload[0]) {
                  const data = payload[0].payload;
                  return `${data.type} - ${data.camp} (${data.operation})`;
                }
                return '';
              }}
            />
            <Scatter data={scatterData} fill="#8884d8">
              {scatterData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
        
        <div className="mt-4 flex flex-wrap gap-4 text-sm">
          {['Camp', 'POI', 'KP', 'WP', 'LP', 'Incident'].map(type => (
            <div key={type} className="flex items-center">
              <span 
                className="inline-block w-3 h-3 rounded-full mr-2"
                style={{ backgroundColor: getTypeColor(type) }}
              ></span>
              {type}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (viewType === 'heatmap') {
    return (
      <div className={`rounded-lg shadow-md p-6 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className={`text-lg font-semibold ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
            <Grid3X3 className="w-5 h-5 inline mr-2" />
            Activity Heatmap
          </h3>
          <div className="flex gap-2">
            <select 
              value={selectedCamp} 
              onChange={(e) => setSelectedCamp(e.target.value)}
              className="px-3 py-1 border rounded text-sm"
            >
              {camps.map(camp => <option key={camp} value={camp}>{camp}</option>)}
            </select>
            <select 
              value={selectedOperation} 
              onChange={(e) => setSelectedOperation(e.target.value)}
              className="px-3 py-1 border rounded text-sm"
            >
              {operations.map(op => <option key={op} value={op}>{op}</option>)}
            </select>
          </div>
        </div>
        
        <ResponsiveContainer width="100%" height={400}>
          <ScatterChart>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              type="number" 
              dataKey="lon" 
              name="Longitude"
              domain={['dataMin - 0.1', 'dataMax + 0.1']}
            />
            <YAxis 
              type="number" 
              dataKey="lat" 
              name="Latitude"
              domain={['dataMin - 0.1', 'dataMax + 0.1']}
            />
            <Tooltip 
              cursor={{ strokeDasharray: '3 3' }}
              formatter={(value, name, props) => {
                if (name === 'lat') return [`${value.toFixed(6)}`, 'Latitude'];
                if (name === 'lon') return [`${value.toFixed(6)}`, 'Longitude'];
                if (name === 'count') return [value, 'Activity Count'];
                if (name === 'incidents') return [value, 'Incidents'];
                return [value, name];
              }}
              labelFormatter={(label, payload) => {
                if (payload && payload[0]) {
                  const data = payload[0].payload;
                  return `Grid Cell: ${data.count} activities, ${data.incidents} incidents`;
                }
                return '';
              }}
            />
            <Scatter data={heatmapData} fill="#8884d8">
              {heatmapData.map((entry, index) => (
                <Cell 
                  key={`cell-${index}`} 
                  fill={`rgba(239, 68, 68, ${entry.intensity})`}
                  stroke="#dc2626"
                  strokeWidth={entry.incidents > 0 ? 2 : 0}
                />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
        
        <div className="mt-4 text-sm text-gray-600">
          <div>Grid cells: {heatmapData.length}</div>
          <div>Total activities: {heatmapData.reduce((sum, cell) => sum + cell.count, 0)}</div>
          <div>Total incidents: {heatmapData.reduce((sum, cell) => sum + cell.incidents, 0)}</div>
        </div>
      </div>
    );
  }

  return null;
}
