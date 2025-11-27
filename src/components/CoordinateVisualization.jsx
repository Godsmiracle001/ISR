import React, { useMemo } from 'react';
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

export default function CoordinateVisualization({ reports = [], isDarkMode, viewType }) {
  const parsedRows = useMemo(() => {
    const rows = [];
    reports.forEach((report) => {
      let lat = null;
      let lon = null;
      if (Array.isArray(report.pointsOfInterest) && report.pointsOfInterest.length) {
        const p = report.pointsOfInterest[0];
        const plat = parseFloat(String(p.latitude).replace(/[^0-9.\-]/g, ''));
        const plon = parseFloat(String(p.longitude).replace(/[^0-9.\-]/g, ''));
        if (!Number.isNaN(plat) && !Number.isNaN(plon)) {
          lat = plat; lon = plon;
        }
      }
      if ((lat === null || lon === null) && report.campCoordinates) {
        const parts = String(report.campCoordinates).split(/\s*,\s*/);
        if (parts.length === 2) {
          const plat = parseFloat(String(parts[0]).replace(/[^0-9.\-]/g, ''));
          const plon = parseFloat(String(parts[1]).replace(/[^0-9.\-]/g, ''));
          if (!Number.isNaN(plat) && !Number.isNaN(plon)) {
            lat = plat; lon = plon;
          }
        }
      }
      rows.push({
        id: report.id,
        date: report.date,
        missionId: report.missionId,
        camp: report.camp,
        lat,
        lon,
        poiCount: Array.isArray(report.pointsOfInterest) ? report.pointsOfInterest.length : 0,
      });
    });
    return rows;
  }, [reports]);

  const scatterData = useMemo(() => {
    const pts = [];
    reports.forEach((r) => {
      if (Array.isArray(r.pointsOfInterest) && r.pointsOfInterest.length) {
        r.pointsOfInterest.forEach((p) => {
          const lat = parseFloat(String(p.latitude).replace(/[^0-9.\-]/g, ''));
          const lon = parseFloat(String(p.longitude).replace(/[^0-9.\-]/g, ''));
          if (!Number.isNaN(lat) && !Number.isNaN(lon)) pts.push({ lat, lon });
        });
      } else if (r.campCoordinates) {
        const parts = String(r.campCoordinates).split(/\s*,\s*/);
        if (parts.length === 2) {
          const lat = parseFloat(String(parts[0]).replace(/[^0-9.\-]/g, ''));
          const lon = parseFloat(String(parts[1]).replace(/[^0-9.\-]/g, ''));
          if (!Number.isNaN(lat) && !Number.isNaN(lon)) pts.push({ lat, lon });
        }
      }
    });
    return pts;
  }, [reports]);

  if (viewType === 'table') {
    return (
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mission ID</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Camp</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Latitude</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Longitude</th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">POIs</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {parsedRows.map((row) => (
              <tr key={row.id || row.missionId} className="hover:bg-gray-50">
                <td className="px-4 py-3 text-sm text-gray-900">{row.date}</td>
                <td className="px-4 py-3 text-sm text-gray-900 font-mono text-xs">{row.missionId}</td>
                <td className="px-4 py-3 text-sm text-gray-900">{row.camp}</td>
                <td className="px-4 py-3 text-sm text-gray-900">{row.lat ?? '-'}</td>
                <td className="px-4 py-3 text-sm text-gray-900">{row.lon ?? '-'}</td>
                <td className="px-4 py-3 text-sm text-gray-900">{row.poiCount}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (viewType === 'scatter') {
    return (
      <ResponsiveContainer width="100%" height={360}>
        <ScatterChart>
          <CartesianGrid />
          <XAxis dataKey="lon" name="Longitude" type="number" domain={['auto', 'auto']} />
          <YAxis dataKey="lat" name="Latitude" type="number" domain={['auto', 'auto']} />
          <Tooltip cursor={{ strokeDasharray: '3 3' }} />
          <Legend />
          <Scatter name="Points" data={scatterData} fill="#3b82f6" />
        </ScatterChart>
      </ResponsiveContainer>
    );
  }

  // For any other type (including 'heatmap'), show a gentle hint
  return (
    <div className="text-sm text-gray-600 p-4">
      Select Map or Scatter/Table to view coordinates. The Heat view is available via the Map option.
    </div>
  );
}


