import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Drives from './pages/Drives';
import ScanProgress from './pages/ScanProgress';
import ScanResults from './pages/ScanResults';
import RecoveryProgress from './pages/RecoveryProgress';
import History from './pages/History';
import Logs from './pages/Logs';
import Settings from './pages/Settings';

const App: React.FC = () => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);
  const [currentTab, setCurrentTab] = useState('dashboard');

  // Scanner workflow states
  const [scanState, setScanState] = useState<'idle' | 'scanning' | 'results' | 'recovering'>('idle');
  const [activeCaseId, setActiveCaseId] = useState('');
  const [activeDriveLetter, setActiveDriveLetter] = useState('');
  const [activeScanType, setActiveScanType] = useState('quick');
  const [activeDestFolder, setActiveDestFolder] = useState('');
  const [activeResults, setActiveResults] = useState<any[]>([]);
  const [activeSelectedFiles, setActiveSelectedFiles] = useState<any[]>([]);

  useEffect(() => {
    // Read local session
    const cachedToken = localStorage.getItem('token');
    const cachedUser = localStorage.getItem('user');
    if (cachedToken && cachedUser) {
      setToken(cachedToken);
      setUser(JSON.parse(cachedUser));
    }
  }, []);

  const handleLoginSuccess = (userToken: string, userData: any) => {
    localStorage.setItem('token', userToken);
    localStorage.setItem('user', JSON.stringify(userData));
    setToken(userToken);
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
    setCurrentTab('dashboard');
    setScanState('idle');
  };

  // State transitions for drive scanner
  const handleStartScan = (caseId: string, driveLetter: string, scanType: string, destFolder: string) => {
    setActiveCaseId(caseId);
    setActiveDriveLetter(driveLetter);
    setActiveScanType(scanType);
    setActiveDestFolder(destFolder);
    setScanState('scanning');
  };

  const handleScanComplete = (results: any[]) => {
    setActiveResults(results);
    setScanState('results');
  };

  const handleStartRecovery = (selectedFiles: any[]) => {
    setActiveSelectedFiles(selectedFiles);
    setScanState('recovering');
  };

  const handleRecoveryFinish = () => {
    setScanState('idle');
    setCurrentTab('history'); // view case report list
  };

  if (!token) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  // Render view matching current active tab
  const renderTabContent = () => {
    switch (currentTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'drives':
        if (scanState === 'scanning') {
          return (
            <ScanProgress
              caseId={activeCaseId}
              driveLetter={activeDriveLetter}
              scanType={activeScanType}
              onScanComplete={handleScanComplete}
            />
          );
        }
        if (scanState === 'results') {
          return (
            <ScanResults
              results={activeResults}
              caseId={activeCaseId}
              destFolder={activeDestFolder}
              onStartRecovery={handleStartRecovery}
            />
          );
        }
        if (scanState === 'recovering') {
          return (
            <RecoveryProgress
              caseId={activeCaseId}
              destFolder={activeDestFolder}
              selectedFiles={activeSelectedFiles}
              onFinish={handleRecoveryFinish}
            />
          );
        }

        return <Drives onStartScan={handleStartScan} />;
      case 'history':
        return <History />;
      case 'logs':
        return <Logs />;
      case 'settings':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <Layout currentTab={currentTab} setCurrentTab={setCurrentTab} onLogout={handleLogout}>
      {renderTabContent()}
    </Layout>
  );
};

export default App;
