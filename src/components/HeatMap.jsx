import React, { useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet.heat';

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

export default function HeatMap({ points = [], incidents = [], heatPoints, paths = [], height = 360, center = [9.082, 8.6753], zoom = 6 }) {
  const mapRef = useRef(null);
  const heatLayerRef = useRef(null);

  const computedHeatPoints = useMemo(() => {
    const base = (heatPoints && heatPoints.length ? heatPoints : points)
      .map((p) => {
        const lat = parseFloat(p.lat);
        const lon = parseFloat(p.lon);
        if (Number.isNaN(lat) || Number.isNaN(lon)) return null;
        return [lat, lon, p.intensity ?? 0.4];
      })
      .filter(Boolean);
    return base;
  }, [points, heatPoints]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!heatLayerRef.current) {
      heatLayerRef.current = L.heatLayer(computedHeatPoints, { radius: 20, blur: 15, maxZoom: 12 });
      heatLayerRef.current.addTo(map);
    } else {
      heatLayerRef.current.setLatLngs(computedHeatPoints);
    }
  }, [computedHeatPoints]);

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      style={{ height }}
      whenCreated={(map) => (mapRef.current = map)}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {incidents.map((it, idx) => {
        const lat = parseFloat((it.latitude || '').replace(/[^0-9.\-]/g, ''));
        const lon = parseFloat((it.longitude || '').replace(/[^0-9.\-]/g, ''));
        if (Number.isNaN(lat) || Number.isNaN(lon)) return null;
        return (
          <Marker key={`heat-incident-${idx}`} position={[lat, lon]}>
            <Popup>
              <div>
                <div className="font-semibold">Incident</div>
                {it.incident || 'Incident'}
              </div>
            </Popup>
          </Marker>
        );
      })}
      {paths.map((line, idx) => (
        <Polyline key={`path-${idx}`} positions={line} color="#2563eb" weight={3} opacity={0.7} />
      ))}
    </MapContainer>
  );
}


