import React, { useEffect, useState } from 'react';
import Sidebar from './Sidebar';
import { ShieldCheck, Calendar } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  onLogout: () => void;
}

const Layout: React.FC<LayoutProps> = ({ children, currentTab, setCurrentTab, onLogout }) => {
  const [userName, setUserName] = useState('Forensic Examiner');
  const [roleName, setRoleName] = useState('Examiner');
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    // Read cached user payload
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        const u = JSON.parse(userStr);
        setUserName(u.username);
        setRoleName(u.role);
      } catch (err) {
        console.error(err);
      }
    }

    // Update digital clock in header
    const updateTime = () => {
      const d = new Date();
      setCurrentTime(d.toLocaleTimeString() + ' | ' + d.toLocaleDateString());
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex w-screen h-screen overflow-hidden bg-cyber-950 text-gray-100 font-sans">
      {/* Navigation Menu */}
      <Sidebar currentTab={currentTab} setCurrentTab={setCurrentTab} onLogout={onLogout} />

      {/* Main Container */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Elegant Top Header bar */}
        <header className="h-16 border-b border-slate-800 bg-cyber-950/60 backdrop-blur-md px-8 flex justify-between items-center z-10">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-ping"></span>
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
              <ShieldCheck size={14} /> SYSTEM ARMED & SECURE
            </span>
          </div>

          <div className="flex items-center gap-6">
            {/* Timestamp tracker */}
            <div className="flex items-center gap-2 text-xs text-gray-400 bg-slate-900/50 px-3 py-1.5 rounded-lg border border-slate-800">
              <Calendar size={13} className="text-blue-400" />
              <span className="font-mono">{currentTime}</span>
            </div>

            {/* Examiner Details Card */}
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-bold text-xs uppercase text-white shadow-glow">
                {userName.slice(0, 2)}
              </div>
              <div className="text-left">
                <p className="text-xs font-bold leading-tight">{userName}</p>
                <p className="text-[10px] text-gray-500 uppercase tracking-widest leading-none font-bold">
                  {roleName}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Dynamic Inner Panel Viewport */}
        <main className="flex-1 overflow-y-auto bg-gradient-to-b from-cyber-950 via-[#0d1724] to-cyber-950 p-8">
          <div className="max-w-7xl mx-auto space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Layout;
