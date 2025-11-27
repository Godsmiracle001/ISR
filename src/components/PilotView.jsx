import React, { useState, useMemo, useEffect } from 'react';
import { FileText, Plus, Trash2, Map as MapIcon } from 'lucide-react';
import MapView from './MapView';

const CAMPS = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliet', 'Kilo', 'Lima', 'Mike', 'November', 'Oscar', 'Papa', 'Quebec'];
const AIRCRAFT_TYPES = ['DJI M30T', 'DJI M30T RTK', 'DJI Mavic 3', 'DJI Matrice 300', 'DJI Phantom 4'];
const OPERATION_TYPES = ['Routine Surveillance', 'Survey', 'Inspection', 'Mapping', 'Emergency Response', 'Training'];
const WEATHER_CONDITIONS = ['Clear', 'Cloudy', 'Sunny', 'Rainy', 'Windy', 'Foggy'];
const MISSION_STATUS = ['Completed', 'Partial', 'Aborted', 'Pending'];
const DRONE_MODELS = ['M30T RTK', 'M30T', 'Mavic 3', 'Matrice 300', 'Phantom 4'];
const CONTROLLER_MODELS = ['RM700B', 'RC Pro', 'Smart Controller', 'Cendence'];

export default function PilotView({ 
  formData, 
  setFormData, 
  onSubmit, 
  isDarkMode, 
  parsedCampCoords,
  missionPaths,
  setMissionPaths,
  lockedCamp
}) {
  const [currentStep, setCurrentStep] = useState(1);

  // Auto-calculate flight time when start and end times change
  useEffect(() => {
    if (formData.startTime && formData.endTime) {
      const startTime = new Date(`2000-01-01T${formData.startTime}:00`);
      const endTime = new Date(`2000-01-01T${formData.endTime}:00`);
      
      // Handle case where end time is next day (crosses midnight)
      if (endTime < startTime) {
        endTime.setDate(endTime.getDate() + 1);
      }
      
      const diffMs = endTime - startTime;
      const diffMinutes = Math.round(diffMs / (1000 * 60));
      
      if (diffMinutes > 0) {
        setFormData(prev => ({
          ...prev,
          totalFlightTime: diffMinutes.toString()
        }));
      }
    }
  }, [formData.startTime, formData.endTime, setFormData]);

  const addPointOfInterest = () => {
    setFormData({
      ...formData,
      pointsOfInterest: [...formData.pointsOfInterest, { mode: '', latitude: '', longitude: '', description: '' }]
    });
  };

  const removePointOfInterest = (index) => {
    const newPOIs = formData.pointsOfInterest.filter((_, i) => i !== index);
    setFormData({ ...formData, pointsOfInterest: newPOIs });
  };

  const updatePointOfInterest = (index, field, value) => {
    const newPOIs = [...formData.pointsOfInterest];
    newPOIs[index][field] = value;
    setFormData({ ...formData, pointsOfInterest: newPOIs });
  };

  const addIncident = () => {
    setFormData({
      ...formData,
      incidentDetails: [...formData.incidentDetails, { incident: '', mode: '', latitude: '', longitude: '', actionTaken: '', outcome: '' }]
    });
  };

  const removeIncident = (index) => {
    const newIncidents = formData.incidentDetails.filter((_, i) => i !== index);
    setFormData({ ...formData, incidentDetails: newIncidents, incidents: newIncidents.length });
  };

  const updateIncident = (index, field, value) => {
    const newIncidents = [...formData.incidentDetails];
    newIncidents[index][field] = value;
    setFormData({ ...formData, incidentDetails: newIncidents, incidents: newIncidents.length });
  };

  const handleSubmit = () => {
    if (!formData.pilot || !formData.startTime || !formData.endTime) {
      alert('Please fill in all required fields');
      return;
    }
    
    onSubmit();
    setCurrentStep(1);
  };

  const CheckboxField = ({ label, checked, onChange }) => (
    <label className="flex items-center gap-2 cursor-pointer">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500" />
      <span className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>{label}</span>
    </label>
  );

  return (
    <div className="max-w-5xl mx-auto">
      <div className={`rounded-lg shadow-md p-8 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
        <h2 className={`text-2xl font-bold mb-2 flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-gray-800'}`}>
          <FileText className="w-6 h-6" />
          ISR Daily Mission Report
        </h2>
        <p className={`mb-6 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>Complete all sections for mission documentation</p>
        
        <div className="flex items-center justify-between mb-8 overflow-x-auto">
          {[1, 2, 3, 4, 5, 6].map(step => (
            <div key={step} className="flex items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${currentStep >= step ? 'bg-blue-600 text-white' : isDarkMode ? 'bg-gray-600 text-gray-300' : 'bg-gray-200 text-gray-500'}`}>
                {step}
              </div>
              {step < 6 && <div className={`h-1 w-8 ${currentStep > step ? 'bg-blue-600' : isDarkMode ? 'bg-gray-600' : 'bg-gray-200'}`} />}
            </div>
          ))}
        </div>

        <div className="space-y-6">
          {currentStep === 1 && (
            <div className="space-y-6">
              <h3 className={`text-xl font-bold border-b pb-2 ${isDarkMode ? 'text-white border-gray-600' : 'text-gray-800 border-gray-300'}`}>Mission Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Camp *</label>
                  {lockedCamp ? (
                    <input type="text" value={lockedCamp} readOnly className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100" />
                  ) : (
                    <select value={formData.camp} onChange={(e) => setFormData({ ...formData, camp: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                      {CAMPS.map(camp => <option key={camp} value={camp}>{camp}</option>)}
                    </select>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Camp Coordinates</label>
                  <input type="text" value={formData.campCoordinates} onChange={(e) => setFormData({ ...formData, campCoordinates: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="8.397284N, 6.939217E" />
                  <div className="mt-3">
                    <MapView
                      center={parsedCampCoords ? [parsedCampCoords.lat, parsedCampCoords.lon] : undefined}
                      singleMarker={parsedCampCoords ? { lat: parsedCampCoords.lat, lon: parsedCampCoords.lon } : undefined}
                      height={220}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Aircraft Type *</label>
                  <select value={formData.aircraftType} onChange={(e) => setFormData({ ...formData, aircraftType: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                    {AIRCRAFT_TYPES.map(type => <option key={type} value={type}>{type}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Mission ID *</label>
                  <input type="text" value={formData.missionId} onChange={(e) => setFormData({ ...formData, missionId: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="OPS-2025-10-13-001" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Operation Type *</label>
                  <select value={formData.operationType} onChange={(e) => setFormData({ ...formData, operationType: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                    {OPERATION_TYPES.map(type => <option key={type} value={type}>{type}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date *</label>
                  <input type="date" value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Start Time *</label>
                  <input type="time" value={formData.startTime} onChange={(e) => setFormData({ ...formData, startTime: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">End Time *</label>
                  <input type="time" value={formData.endTime} onChange={(e) => setFormData({ ...formData, endTime: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Total Flight Time (minutes) *</label>
                  <input 
                    type="number" 
                    value={formData.totalFlightTime} 
                    onChange={(e) => setFormData({ ...formData, totalFlightTime: e.target.value })} 
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" 
                    placeholder="Auto-calculated" 
                    readOnly
                  />
                  <p className="text-xs text-gray-500 mt-1">Automatically calculated from start and end times</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Pilot(s) *</label>
                  <input type="text" value={formData.pilot} onChange={(e) => setFormData({ ...formData, pilot: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Alexander/Jerome" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Observer(s)</label>
                  <input type="text" value={formData.observers} onChange={(e) => setFormData({ ...formData, observers: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Babetee/Analysis" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Drone Model</label>
                  <select value={formData.droneModel} onChange={(e) => setFormData({ ...formData, droneModel: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                    {DRONE_MODELS.map(model => <option key={model} value={model}>{model}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Controller Model</label>
                  <select value={formData.controllerModel} onChange={(e) => setFormData({ ...formData, controllerModel: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                    {CONTROLLER_MODELS.map(model => <option key={model} value={model}>{model}</option>)}
                  </select>
                </div>
              </div>

              <h3 className="text-xl font-bold text-gray-800 border-b pb-2 mt-8">Pre-Flight Checklist</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
                <CheckboxField label="Airframe inspected" checked={formData.airframeInspected} onChange={(v) => setFormData({ ...formData, airframeInspected: v })} />
                <CheckboxField label="Propellers secure" checked={formData.propellersSecure} onChange={(v) => setFormData({ ...formData, propellersSecure: v })} />
                <CheckboxField label="Battery charged" checked={formData.batteryCharged} onChange={(v) => setFormData({ ...formData, batteryCharged: v })} />
                <CheckboxField label="Compass calibrated" checked={formData.compassCalibrated} onChange={(v) => setFormData({ ...formData, compassCalibrated: v })} />
                <CheckboxField label="GPS lock confirmed" checked={formData.gpsLock} onChange={(v) => setFormData({ ...formData, gpsLock: v })} />
                <CheckboxField label="Payload attached & tested" checked={formData.payloadTested} onChange={(v) => setFormData({ ...formData, payloadTested: v })} />
                <CheckboxField label="Weather checked & logged" checked={formData.weatherChecked} onChange={(v) => setFormData({ ...formData, weatherChecked: v })} />
                <CheckboxField label="ATC coordination complete" checked={formData.atcCoordination} onChange={(v) => setFormData({ ...formData, atcCoordination: v })} />
                <CheckboxField label="Extended comms tested" checked={formData.commsExtended} onChange={(v) => setFormData({ ...formData, commsExtended: v })} />
                <CheckboxField label="Detect-and-Avoid active" checked={formData.detectAvoid} onChange={(v) => setFormData({ ...formData, detectAvoid: v })} />
                <CheckboxField label="Alternate landing sites identified" checked={formData.alternateSites} onChange={(v) => setFormData({ ...formData, alternateSites: v })} />
                <CheckboxField label="NOTAMs reviewed" checked={formData.notamsReviewed} onChange={(v) => setFormData({ ...formData, notamsReviewed: v })} />
                <CheckboxField label="Airspace approval obtained" checked={formData.airspaceApproval} onChange={(v) => setFormData({ ...formData, airspaceApproval: v })} />
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-2">Environmental Conditions</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Weather *</label>
                  <select value={formData.weather} onChange={(e) => setFormData({ ...formData, weather: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                    {WEATHER_CONDITIONS.map(w => <option key={w} value={w}>{w}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Temperature (°C)</label>
                  <input type="number" value={formData.temperature} onChange={(e) => setFormData({ ...formData, temperature: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="22" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Wind Speed (m/s)</label>
                  <input type="number" step="0.1" value={formData.windSpeed} onChange={(e) => setFormData({ ...formData, windSpeed: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="22.0" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Visibility (km)</label>
                  <input type="number" value={formData.visibility} onChange={(e) => setFormData({ ...formData, visibility: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="10" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Hazards</label>
                  <textarea value={formData.hazards} onChange={(e) => setFormData({ ...formData, hazards: e.target.value })} rows="3" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Note any environmental hazards..." />
                </div>
              </div>

              <h3 className="text-xl font-bold text-gray-800 border-b pb-2 mt-8">Mission Plan & Execution</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Objective</label>
                  <textarea value={formData.objective} onChange={(e) => setFormData({ ...formData, objective: e.target.value })} rows="2" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Surveillance" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Planned Route Summary</label>
                  <textarea value={formData.plannedRoute} onChange={(e) => setFormData({ ...formData, plannedRoute: e.target.value })} rows="2" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Route description..." />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Payload Used</label>
                  <input type="text" value={formData.payloadUsed} onChange={(e) => setFormData({ ...formData, payloadUsed: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="M30T" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Comms Method</label>
                  <input type="text" value={formData.commsMethod} onChange={(e) => setFormData({ ...formData, commsMethod: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="LTE/SAT" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">ATC Contact</label>
                  <input type="text" value={formData.atcContact} onChange={(e) => setFormData({ ...formData, atcContact: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Active" />
                </div>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-2">Performance Metrics</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Max Altitude (m AGL)</label>
                  <input type="number" value={formData.maxAltitude} onChange={(e) => setFormData({ ...formData, maxAltitude: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Max Range (m)</label>
                  <input type="number" value={formData.maxRange} onChange={(e) => setFormData({ ...formData, maxRange: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="11006" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Average Speed (m/s)</label>
                  <input type="number" step="0.1" value={formData.avgSpeed} onChange={(e) => setFormData({ ...formData, avgSpeed: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="14.0" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Hover Time (%)</label>
                  <input type="number" value={formData.hoverTime} onChange={(e) => setFormData({ ...formData, hoverTime: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="15" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Battery Cycles Used</label>
                  <input type="text" value={formData.batteryCycles} onChange={(e) => setFormData({ ...formData, batteryCycles: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="358/354, 640/598" />
                </div>
                <div className="md:col-span-2">
                  <h4 className="text-md font-semibold text-gray-700">Battery Health</h4>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg border">
                  <h5 className="font-semibold text-gray-700 mb-3">Left Battery</h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Temperature (°C)</label>
                      <input type="number" step="0.1" value={formData.leftBatteryTemp} onChange={(e) => setFormData({ ...formData, leftBatteryTemp: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="30.4" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Voltage (V)</label>
                      <input type="number" step="0.01" value={formData.leftBatteryVoltage} onChange={(e) => setFormData({ ...formData, leftBatteryVoltage: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="25.23" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Cycle Count</label>
                      <input type="number" value={formData.leftBatteryCycles} onChange={(e) => setFormData({ ...formData, leftBatteryCycles: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="501" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Storage Days at High SOC</label>
                      <input type="number" value={formData.leftBatteryStorageDays} onChange={(e) => setFormData({ ...formData, leftBatteryStorageDays: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="151" />
                    </div>
                  </div>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg border">
                  <h5 className="font-semibold text-gray-700 mb-3">Right Battery</h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Temperature (°C)</label>
                      <input type="number" step="0.1" value={formData.rightBatteryTemp} onChange={(e) => setFormData({ ...formData, rightBatteryTemp: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="29.8" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Voltage (V)</label>
                      <input type="number" step="0.01" value={formData.rightBatteryVoltage} onChange={(e) => setFormData({ ...formData, rightBatteryVoltage: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="25.27" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Cycle Count</label>
                      <input type="number" value={formData.rightBatteryCycles} onChange={(e) => setFormData({ ...formData, rightBatteryCycles: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="495" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Storage Days at High SOC</label>
                      <input type="number" value={formData.rightBatteryStorageDays} onChange={(e) => setFormData({ ...formData, rightBatteryStorageDays: e.target.value })} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="155" />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Photos Captured</label>
                  <input type="number" value={formData.photosCapture} onChange={(e) => setFormData({ ...formData, photosCapture: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="8" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Video Captured (min)</label>
                  <input type="number" value={formData.videoCapture} onChange={(e) => setFormData({ ...formData, videoCapture: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="0" />
                </div>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-2">Mission Outcome</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Mission Status *</label>
                  <select value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500">
                    {MISSION_STATUS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Number of Incidents</label>
                  <input type="number" min="0" value={formData.incidents} onChange={(e) => setFormData({ ...formData, incidents: e.target.value })} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="0" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Objectives Met</label>
                  <textarea value={formData.objectivesMet} onChange={(e) => setFormData({ ...formData, objectivesMet: e.target.value })} rows="2" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="List objectives achieved..." />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Actionable Intelligence</label>
                  <textarea value={formData.actionableIntel} onChange={(e) => setFormData({ ...formData, actionableIntel: e.target.value })} rows="3" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Key findings and intelligence gathered..." />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Recommendations</label>
                  <textarea value={formData.recommendations} onChange={(e) => setFormData({ ...formData, recommendations: e.target.value })} rows="2" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Future recommendations..." />
                </div>
              </div>
            </div>
          )}

          {currentStep === 5 && (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-2">Points of Interest & Coordinates</h3>
              <div className="bg-white rounded-lg shadow p-2">
                <div className="flex items-center gap-2 mb-2 text-gray-700">
                  <MapIcon className="w-4 h-4" />
                  <span className="text-sm">Map View (add markers or import GPX/KML)</span>
                </div>
                <MapView
                  pois={formData.pointsOfInterest}
                  incidents={formData.incidentDetails}
                  onAddPOI={(poi) => setFormData({ ...formData, pointsOfInterest: [...formData.pointsOfInterest, poi] })}
                  onImportGeoJSON={(geojson) => {
                    const newPOIs = [];
                    const newPaths = [];
                    geojson.features?.forEach((f) => {
                      if (f.geometry?.type === 'Point') {
                        const [lon, lat] = f.geometry.coordinates;
                        newPOIs.push({ mode: 'POI', latitude: String(lat), longitude: String(lon), description: f.properties?.name || '' });
                      } else if (f.geometry?.type === 'LineString') {
                        const coords = f.geometry.coordinates.map(([lon, lat]) => [lat, lon]);
                        newPaths.push(coords);
                      }
                    });
                    if (newPOIs.length) setFormData({ ...formData, pointsOfInterest: [...formData.pointsOfInterest, ...newPOIs] });
                    if (newPaths.length) setMissionPaths((prev) => [...prev, ...newPaths]);
                  }}
                  height={320}
                />
              </div>
              <div className="space-y-4">
                {formData.pointsOfInterest.map((poi, index) => (
                  <div key={index} className="bg-gray-50 p-4 rounded-lg border">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="font-semibold text-gray-700">Point of Interest {index + 1}</h4>
                      <button
                        type="button"
                        onClick={() => removePointOfInterest(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Mode</label>
                        <select 
                          value={poi.mode} 
                          onChange={(e) => updatePointOfInterest(index, 'mode', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Select Mode</option>
                          <option value="KP">KP (Checkpoint)</option>
                          <option value="WP">WP (Waypoint)</option>
                          <option value="POI">POI (Point of Interest)</option>
                          <option value="LP">LP (Landing Point)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Latitude</label>
                        <input 
                          type="text" 
                          value={poi.latitude} 
                          onChange={(e) => updatePointOfInterest(index, 'latitude', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          placeholder="8.397284N"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Longitude</label>
                        <input 
                          type="text" 
                          value={poi.longitude} 
                          onChange={(e) => updatePointOfInterest(index, 'longitude', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          placeholder="6.939217E"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                        <input 
                          type="text" 
                          value={poi.description} 
                          onChange={(e) => updatePointOfInterest(index, 'description', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          placeholder="Checkpoint Alpha"
                        />
                      </div>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addPointOfInterest}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  <Plus className="w-4 h-4" />
                  Add Point of Interest
                </button>
              </div>
            </div>
          )}

          {currentStep === 6 && (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-800 border-b pb-2">Emergencies/Contingencies</h3>
              <div className="bg-white rounded-lg shadow p-2">
                <div className="flex items-center gap-2 mb-2 text-gray-700">
                  <MapIcon className="w-4 h-4" />
                  <span className="text-sm">Map View</span>
                </div>
                <MapView
                  pois={formData.pointsOfInterest}
                  incidents={formData.incidentDetails}
                  onAddIncident={(incident) => setFormData({ ...formData, incidentDetails: [...formData.incidentDetails, incident], incidents: formData.incidentDetails.length + 1 })}
                  height={280}
                />
              </div>
              <div className="space-y-4">
                {formData.incidentDetails.map((incident, index) => (
                  <div key={index} className="bg-red-50 p-4 rounded-lg border border-red-200">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="font-semibold text-red-700">Incident {index + 1}</h4>
                      <button
                        type="button"
                        onClick={() => removeIncident(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Incident Type</label>
                        <input 
                          type="text" 
                          value={incident.incident} 
                          onChange={(e) => updateIncident(index, 'incident', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          placeholder="Equipment failure, weather emergency, etc."
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Mode</label>
                        <select 
                          value={incident.mode} 
                          onChange={(e) => updateIncident(index, 'mode', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">Select Mode</option>
                          <option value="Emergency Landing">Emergency Landing</option>
                          <option value="Weather Diversion">Weather Diversion</option>
                          <option value="Equipment Failure">Equipment Failure</option>
                          <option value="Communication Loss">Communication Loss</option>
                          <option value="Airspace Conflict">Airspace Conflict</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Latitude</label>
                        <input 
                          type="text" 
                          value={incident.latitude} 
                          onChange={(e) => updateIncident(index, 'latitude', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          placeholder="8.397284N"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Longitude</label>
                        <input 
                          type="text" 
                          value={incident.longitude} 
                          onChange={(e) => updateIncident(index, 'longitude', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          placeholder="6.939217E"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Action Taken</label>
                        <textarea 
                          value={incident.actionTaken} 
                          onChange={(e) => updateIncident(index, 'actionTaken', e.target.value)}
                          rows="2"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          placeholder="Describe actions taken to resolve the incident..."
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Outcome</label>
                        <textarea 
                          value={incident.outcome} 
                          onChange={(e) => updateIncident(index, 'outcome', e.target.value)}
                          rows="2"
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                          placeholder="Describe the outcome and resolution..."
                        />
                      </div>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addIncident}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
                >
                  <Plus className="w-4 h-4" />
                  Add Incident
                </button>
              </div>

              <h3 className="text-xl font-bold text-gray-800 border-b pb-2 mt-8">Crew Feedback & Sign-Off</h3>
              <div className="grid grid-cols-1 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Lessons Learned</label>
                  <textarea value={formData.lessonsLearned} onChange={(e) => setFormData({ ...formData, lessonsLearned: e.target.value })} rows="3" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Key takeaways from this mission..." />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Suggestions</label>
                  <textarea value={formData.suggestions} onChange={(e) => setFormData({ ...formData, suggestions: e.target.value })} rows="3" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500" placeholder="Improvement suggestions..." />
                </div>
                <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-800 mb-2"><strong>Review Summary:</strong></p>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div><strong>Camp:</strong> {formData.camp}</div>
                    <div><strong>Date:</strong> {formData.date}</div>
                    <div><strong>Pilot:</strong> {formData.pilot || 'Not specified'}</div>
                    <div><strong>Mission ID:</strong> {formData.missionId || 'Not specified'}</div>
                    <div><strong>Flight Time:</strong> {formData.totalFlightTime || '0'} mins</div>
                    <div><strong>Status:</strong> {formData.status}</div>
                    <div><strong>Points of Interest:</strong> {formData.pointsOfInterest.length}</div>
                    <div><strong>Incidents:</strong> {formData.incidentDetails.length}</div>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-between pt-6 border-t">
            {currentStep > 1 && (
              <button onClick={() => setCurrentStep(currentStep - 1)} className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-400 transition">
                Previous
              </button>
            )}
            {currentStep < 6 ? (
              <button onClick={() => setCurrentStep(currentStep + 1)} className="ml-auto px-6 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition">
                Next
              </button>
            ) : (
              <button onClick={handleSubmit} className="ml-auto px-6 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition">
                Submit Report
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
