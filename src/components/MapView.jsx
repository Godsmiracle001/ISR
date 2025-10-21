import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, FeatureGroup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet-draw';
import { kml } from '@tmcw/togeojson';

// Fix default marker icons in many bundlers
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

/**
 * MapView component
 * - Displays POIs and Incidents as markers
 * - Supports drawing new markers (Leaflet.Draw)
 * - Accepts GPX/KML files; KML parsed to GeoJSON, GPX will be handled if provided as GeoJSON externally
 */
export default function MapView({
  pois = [],
  incidents = [],
  onAddPOI,
  onAddIncident,
  onImportGeoJSON,
  height = 400,
  center: externalCenter,
  singleMarker, // { lat, lon }
}) {
  const featureGroupRef = useRef(null);
  const mapRef = useRef(null);

  const center = useMemo(() => {
    if (externalCenter && Array.isArray(externalCenter) && externalCenter.length === 2) {
      const [lat, lon] = externalCenter;
      if (!Number.isNaN(lat) && !Number.isNaN(lon)) return [lat, lon];
    }
    if (pois.length > 0) {
      const p = pois[0];
      const lat = parseFloat((p.latitude || '').replace(/[^0-9.\-]/g, '')) || 0;
      const lon = parseFloat((p.longitude || '').replace(/[^0-9.\-]/g, '')) || 0;
      if (!Number.isNaN(lat) && !Number.isNaN(lon)) return [lat, lon];
    }
    return [9.082, 8.6753]; // default center (Nigeria approx)
  }, [externalCenter, pois]);

  // Pan to new center when provided externally
  useEffect(() => {
    const map = mapRef.current?.leafletElement || mapRef.current;
    if (!map || !externalCenter) return;
    const [lat, lon] = externalCenter;
    if (!Number.isNaN(lat) && !Number.isNaN(lon)) {
      map.setView([lat, lon]);
    }
  }, [externalCenter]);

  useEffect(() => {
    const map = mapRef.current?.leafletElement || mapRef.current;
    if (!map) return;

    const drawnItems = featureGroupRef.current?.leafletElement || featureGroupRef.current;
    const drawControl = new L.Control.Draw({
      edit: { featureGroup: drawnItems },
      draw: {
        polyline: true,
        polygon: true,
        rectangle: true,
        circle: false,
        circlemarker: false,
        marker: true,
      },
    });
    map.addControl(drawControl);

    function handleCreated(e) {
      const { layerType, layer } = e;
      drawnItems.addLayer(layer);
      if (layerType === 'marker') {
        const { lat, lng } = layer.getLatLng();
        // Prefer POI add; fallback to incident if not provided
        if (onAddPOI) onAddPOI({ mode: 'POI', latitude: `${lat.toFixed(6)}`, longitude: `${lng.toFixed(6)}`, description: '' });
        else if (onAddIncident) onAddIncident({ incident: 'Marker', mode: 'POI', latitude: `${lat.toFixed(6)}`, longitude: `${lng.toFixed(6)}`, actionTaken: '', outcome: '' });
      }
    }

    map.on(L.Draw.Event.CREATED, handleCreated);
    return () => {
      map.off(L.Draw.Event.CREATED, handleCreated);
      map.removeControl(drawControl);
    };
  }, [onAddPOI, onAddIncident]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, 'text/xml');
    let geojson = null;
    try {
      if (/kml/i.test(doc.documentElement.nodeName)) {
        geojson = kml(doc);
      } else if (/gpx/i.test(doc.documentElement.nodeName)) {
        // Minimal GPX -> GeoJSON for waypoints and tracks
        geojson = gpxToGeoJSON(doc);
      }
    } catch (err) {
      console.error('Import error', err);
    }
    if (geojson && onImportGeoJSON) onImportGeoJSON(geojson);
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <input type="file" accept=".kml,.gpx" onChange={handleFileChange} className="text-sm" />
      </div>
      <MapContainer center={center} zoom={7} style={{ height }} whenCreated={(map) => (mapRef.current = map)}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FeatureGroup ref={featureGroupRef} />
        {singleMarker && !Number.isNaN(singleMarker.lat) && !Number.isNaN(singleMarker.lon) && (
          <Marker position={[singleMarker.lat, singleMarker.lon]}>
            <Popup>Location</Popup>
          </Marker>
        )}
        {pois.map((p, idx) => {
          const lat = parseFloat((p.latitude || '').replace(/[^0-9.\-]/g, ''));
          const lon = parseFloat((p.longitude || '').replace(/[^0-9.\-]/g, ''));
          if (Number.isNaN(lat) || Number.isNaN(lon)) return null;
          return (
            <Marker key={`poi-${idx}`} position={[lat, lon]}>
              <Popup>
                <div>
                  <div className="font-semibold">POI {idx + 1}</div>
                  {p.description || 'Point of Interest'}
                </div>
              </Popup>
            </Marker>
          );
        })}
        {incidents.map((it, idx) => {
          const lat = parseFloat((it.latitude || '').replace(/[^0-9.\-]/g, ''));
          const lon = parseFloat((it.longitude || '').replace(/[^0-9.\-]/g, ''));
          if (Number.isNaN(lat) || Number.isNaN(lon)) return null;
          return (
            <Marker key={`incident-${idx}`} position={[lat, lon]}>
              <Popup>
                <div>
                  <div className="font-semibold">Incident {idx + 1}</div>
                  {it.incident || 'Incident'}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}

function gpxToGeoJSON(doc) {
  const nsResolver = (prefix) => {
    const ns = { gpx: 'http://www.topografix.com/GPX/1/1' };
    return ns[prefix] || null;
  };
  const waypoints = Array.from(doc.getElementsByTagName('wpt')).map((w) => ({
    type: 'Feature',
    geometry: {
      type: 'Point',
      coordinates: [parseFloat(w.getAttribute('lon')), parseFloat(w.getAttribute('lat'))],
    },
    properties: { name: w.getElementsByTagName('name')[0]?.textContent || 'WP' },
  }));
  const trksegs = Array.from(doc.getElementsByTagName('trkseg'));
  const lines = trksegs.map((seg) => ({
    type: 'Feature',
    geometry: {
      type: 'LineString',
      coordinates: Array.from(seg.getElementsByTagName('trkpt')).map((pt) => [parseFloat(pt.getAttribute('lon')), parseFloat(pt.getAttribute('lat'))]),
    },
    properties: { name: 'Track' },
  }));
  return { type: 'FeatureCollection', features: [...waypoints, ...lines] };
}


