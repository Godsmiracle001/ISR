import React, { useState, useMemo, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import PilotView from './components/PilotView';
import CampDashboard from './components/CampDashboard';
import OverallAdminDashboard from './components/OverallAdminDashboard';
import { login as apiLogin, fetchReports, submitReport } from './api';

const CAMPS = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliet', 'Kilo', 'Lima', 'Mike', 'November', 'Oscar', 'Papa', 'Quebec'];

export default function BriechUAS() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [userRole, setUserRole] = useState('pilot');
  const [selectedCamp, setSelectedCamp] = useState('Alpha');
  const [isDarkMode, setIsDarkMode] = useState(false);

  // API: reports are loaded from backend, not mock
  const [reports, setReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [reportError, setReportError] = useState('');

  const [formData, setFormData] = useState({
    camp: 'Alpha',
    campCoordinates: '',
    aircraftType: 'DJI M30T',
    missionId: '',
    operationType: 'Routine Surveillance',
    date: new Date().toISOString().split('T')[0],
    startTime: '',
    endTime: '',
    totalFlightTime: '',
    pilot: '',
    observers: '',
    droneModel: 'M30T RTK',
    controllerModel: 'RM700B',
    
    airframeInspected: false,
    propellersSecure: false,
    batteryCharged: false,
    compassCalibrated: false,
    gpsLock: false,
    payloadTested: false,
    weatherChecked: false,
    atcCoordination: false,
    commsExtended: false,
    detectAvoid: false,
    alternateSites: false,
    notamsReviewed: false,
    airspaceApproval: false,
    
    weather: 'Clear',
    temperature: '',
    windSpeed: '',
    visibility: '',
    hazards: '',
    
    objective: '',
    plannedRoute: '',
    payloadUsed: '',
    commsMethod: '',
    atcContact: '',
    
    maxAltitude: '',
    maxRange: '',
    avgSpeed: '',
    hoverTime: '',
    batteryCycles: '',
    leftBatteryTemp: '',
    leftBatteryVoltage: '',
    leftBatteryCycles: '',
    leftBatteryStorageDays: '',
    rightBatteryTemp: '',
    rightBatteryVoltage: '',
    rightBatteryCycles: '',
    rightBatteryStorageDays: '',
    photosCapture: '',
    videoCapture: '',
    
    status: 'Completed',
    objectivesMet: '',
    actionableIntel: '',
    recommendations: '',
    lessonsLearned: '',
    suggestions: '',
    
    pointsOfInterest: [],
    
    incidents: 0,
    incidentDetails: []
  });

  // Parse camp coords stays as is
  const parsedCampCoords = useMemo(() => {
    // Accept formats like "8.397284N, 6.939217E" or raw "8.397284, 6.939217"
    const raw = (formData.campCoordinates || '').trim();
    if (!raw) return null;
    // Normalize separators
    let parts = raw.split(/\s*,\s*/);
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
    // Basic bounds check
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;
    return { lat, lon };
  }, [formData.campCoordinates]);

  // Keep missionPaths state as is
  const [missionPaths, setMissionPaths] = useState([]);

  // LOGIN: use backend
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const user = await apiLogin(loginForm);
      setIsLoggedIn(true);
      setUserRole(user.role);
      setSelectedCamp(user.camp);
      setLoginError('');
      fetchAllReports(user.camp);
    } catch (err) {
      setLoginError(err && err.message ? err.message : String(err));
      setIsLoggedIn(false);
    }
  };

  // Reports loading
  const fetchAllReports = async (campOverride) => {
    setLoadingReports(true);
    setReportError('');
    try {
      const camp = campOverride || selectedCamp;
      const result = await fetchReports({ camp });
      setReports(result);
    } catch (err) {
      setReportError('Failed to load reports: ' + (err?.message || err));
      setReports([]);
    } finally {
      setLoadingReports(false);
    }
  };

  // Refetch on camp change
  useEffect(() => {
    if (isLoggedIn && (userRole === 'camp-admin' || userRole === 'overall-admin')) {
      fetchAllReports(selectedCamp);
    }
    // eslint-disable-next-line
  }, [selectedCamp, isLoggedIn, userRole]);

  // LOGOUT stays as is
  const handleLogout = () => {
    setIsLoggedIn(false);
    setLoginForm({ username: '', password: '' });
    setUserRole('pilot');
    setSelectedCamp('Alpha');
  };

  // REPORT SUBMIT
  const handleSubmit = async () => {
    if (!formData.pilot || !formData.startTime || !formData.endTime) {
      alert('Please fill in all required fields');
      return;
    }
    try {
      await submitReport({ ...formData });
      alert('Mission report submitted successfully!');
      fetchAllReports();
      setFormData({
        camp: 'Alpha', campCoordinates: '', aircraftType: 'DJI M30T', missionId: '', operationType: 'Routine Surveillance',
        date: new Date().toISOString().split('T')[0], startTime: '', endTime: '', totalFlightTime: '', pilot: '', observers: '',
        droneModel: 'M30T RTK', controllerModel: 'RM700B', airframeInspected: false, propellersSecure: false, batteryCharged: false,
        compassCalibrated: false, gpsLock: false, payloadTested: false, weatherChecked: false, atcCoordination: false,
        commsExtended: false, detectAvoid: false, alternateSites: false, notamsReviewed: false, airspaceApproval: false,
        weather: 'Clear', temperature: '', windSpeed: '', visibility: '', hazards: '', objective: '', plannedRoute: '',
        payloadUsed: '', commsMethod: '', atcContact: '', maxAltitude: '', maxRange: '', avgSpeed: '', hoverTime: '',
        batteryCycles: '', leftBatteryTemp: '', leftBatteryVoltage: '', leftBatteryCycles: '', leftBatteryStorageDays: '',
        rightBatteryTemp: '', rightBatteryVoltage: '', rightBatteryCycles: '', rightBatteryStorageDays: '',
        photosCapture: '', videoCapture: '', status: 'Completed', objectivesMet: '', actionableIntel: '',
        recommendations: '', lessonsLearned: '', suggestions: '', pointsOfInterest: [], incidents: 0, incidentDetails: []
      });
    } catch (err) {
      alert('Failed to submit: ' + (err?.message || err));
    }
  };

  // toggleDarkMode remains unchanged
  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
  };

  if (!isLoggedIn) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
        <div className={`max-w-md w-full rounded-lg shadow-md p-8 ${isDarkMode ? 'bg-gray-800' : 'bg-white'}`}>
          <div className="text-center mb-8">
            <h1 className={`text-3xl font-bold ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>BRIECH UAS</h1>
            <p className={`mt-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>ISR Daily Mission Reporting Platform</p>
          </div>
          
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Username</label>
              <input 
                type="text" 
                value={loginForm.username} 
                onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                placeholder="e.g. dji_alpha, dji_bravo, dji_quebec, dji_overall"
                required
              />
              <p className={`text-xs mt-1 ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                Use dji_alpha - dji_quebec for camp admins, dji_overall for overall admin.
              </p>
            </div>
            
            <div>
              <label className={`block text-sm font-medium mb-2 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>Password</label>
              <input 
                type="password" 
                value={loginForm.password} 
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 ${isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'border-gray-300'}`}
                placeholder="Enter password"
                required
              />
            </div>
            
            {loginError && (
              <div className="text-red-600 text-sm bg-red-50 p-3 rounded-lg">
                {loginError}
              </div>
            )}
            
            <button 
              type="submit"
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg font-semibold hover:bg-blue-700 transition"
            >
              Login
            </button>
          </form>
          
          <div className={`mt-6 text-center text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
            <p>Default password: <span className="font-mono bg-gray-100 px-2 py-1 rounded">dji123</span></p>
            <p className="mt-2">Camp admins: dji_alpha - dji_quebec. Overall admin: dji_overall.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Router>
    <div className={`min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gray-50'}`}>
      <header className={`text-white shadow-lg ${isDarkMode ? 'bg-gray-800' : 'bg-blue-600'}`}>
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-3xl font-bold">BRIECH UAS</h1>
              <p className={`${isDarkMode ? 'text-gray-300' : 'text-blue-100'}`}>ISR Daily Mission Reporting Platform</p>
            </div>
            <div className="flex gap-2 flex-wrap items-center">
              <div className={`text-sm ${isDarkMode ? 'text-gray-300' : 'text-blue-100'}`}>
                Logged in as: <span className="font-semibold">{loginForm.username}</span> | 
                {userRole === 'overall-admin' ? ' Overall Admin' : ` Camp: ${selectedCamp}`}
              </div>
              
              {/* Role-based navigation */}
              {userRole === 'pilot' && (
                <Link to="/pilot" className={`px-4 py-2 rounded-lg transition ${window.location.pathname === '/pilot' ? 'bg-white text-blue-600' : isDarkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-blue-700 hover:bg-blue-800'}`}>
                Pilot View
                </Link>
              )}
              
              {userRole === 'camp-admin' && (
                <>
                  <Link to="/dashboard" className={`px-4 py-2 rounded-lg transition ${window.location.pathname === '/dashboard' ? 'bg-white text-blue-600' : isDarkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-blue-700 hover:bg-blue-800'}`}>
                    Camp Dashboard
                  </Link>
                  <Link to="/report" className={`px-4 py-2 rounded-lg transition ${window.location.pathname === '/report' ? 'bg-white text-blue-600' : isDarkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-blue-700 hover:bg-blue-800'}`}>
                    New ISR Report
                  </Link>
                </>
              )}
              
              {userRole === 'overall-admin' && (
                <>
                  <Link to="/overall-admin" className={`px-4 py-2 rounded-lg transition ${window.location.pathname === '/overall-admin' ? 'bg-white text-blue-600' : isDarkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-blue-700 hover:bg-blue-800'}`}>
                    Overall Admin
                  </Link>
                  <Link to="/report" className={`px-4 py-2 rounded-lg transition ${window.location.pathname === '/report' ? 'bg-white text-blue-600' : isDarkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-blue-700 hover:bg-blue-800'}`}>
                    New ISR Report
                  </Link>
                </>
              )}
              <button onClick={toggleDarkMode} className={`px-4 py-2 rounded-lg transition ${isDarkMode ? 'bg-yellow-600 hover:bg-yellow-700' : 'bg-gray-600 hover:bg-gray-700'}`}>
                {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button onClick={handleLogout} className="px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg transition">
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
          <Routes>
            <Route path="/" element={<Navigate to="/pilot" replace />} />
            <Route 
              path="/pilot" 
              element={
                userRole === 'pilot' ? (
                  <PilotView 
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmit}
                    isDarkMode={isDarkMode}
                    parsedCampCoords={parsedCampCoords}
                    missionPaths={missionPaths}
                    setMissionPaths={setMissionPaths}
                  />
                ) : (
                  <Navigate to={userRole === 'overall-admin' ? '/overall-admin' : '/dashboard'} replace />
                )
              } 
            />
            <Route 
              path="/dashboard" 
              element={
                userRole === 'camp-admin' ? (
                  <CampDashboard 
                    reports={reports}
                    selectedCamp={selectedCamp}
                    isDarkMode={isDarkMode}
                    loadingReports={loadingReports}
                    reportError={reportError}
                  />
                ) : (
                  <Navigate to={userRole === 'overall-admin' ? '/overall-admin' : '/pilot'} replace />
                )
              } 
            />
            <Route 
              path="/overall-admin" 
              element={
                userRole === 'overall-admin' ? (
                  <OverallAdminDashboard 
                    reports={reports}
                    isDarkMode={isDarkMode}
                    missionPaths={missionPaths}
                    loadingReports={loadingReports}
                    reportError={reportError}
                  />
                ) : (
                  <Navigate to={userRole === 'camp-admin' ? '/dashboard' : '/pilot'} replace />
                )
              } 
            />
            <Route
              path="/report"
              element={
                (userRole === 'camp-admin' || userRole === 'overall-admin') ? (
                  <PilotView
                    formData={formData}
                    setFormData={setFormData}
                    onSubmit={handleSubmit}
                    isDarkMode={isDarkMode}
                    parsedCampCoords={parsedCampCoords}
                    missionPaths={missionPaths}
                    setMissionPaths={setMissionPaths}
                    lockedCamp={selectedCamp}
                  />
                ) : (
                  <Navigate to={userRole === 'pilot' ? '/pilot' : '/dashboard'} replace />
                )
              }
            />
          </Routes>
          </div>
      </div>
    </Router>
  );
}