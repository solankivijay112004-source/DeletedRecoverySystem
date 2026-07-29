import React, { useEffect, useState } from 'react';
import { HardDrive, RefreshCw, FolderSearch, Search, Settings, ShieldAlert, X } from 'lucide-react';
import apiClient from '../api/client';

interface DriveData {
  device_id: string;
  drive_letter: string;
  volume_name: string;
  file_system: string;
  total_size: number;
  free_space: number;
  drive_type: string;
  health_status: string;
  status: string;
}

interface DrivesProps {
  onStartScan: (caseId: string, driveLetter: string, scanType: string, destFolder: string) => void;
}

const Drives: React.FC<DrivesProps> = ({ onStartScan }) => {
  const [drives, setDrives] = useState<DriveData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDrive, setSelectedDrive] = useState<DriveData | null>(null);
  const [scanType, setScanType] = useState<'quick' | 'deep'>('quick');
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [showPropsModal, setShowPropsModal] = useState(false);
  
  // Case config fields
  const [caseId, setCaseId] = useState('');
  const [examinerName, setExaminerName] = useState('Forensic Examiner');
  const [destFolder, setDestFolder] = useState('D:\\RecoveredFiles\\Case001');
  const [hashAlgo, setHashAlgo] = useState('SHA-256');
  const [submitLoading, setSubmitLoading] = useState(false);

  const fetchDrives = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/drives/list');
      setDrives(res.data);
    } catch (err) {
      console.error('Failed to query logical partitions', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrives();
    // Default Case ID generator
    setCaseId(`CASE-${Math.floor(1000 + Math.random() * 9000)}`);
  }, []);

  const openScanConfig = (drive: DriveData, type: 'quick' | 'deep') => {
    setSelectedDrive(drive);
    setScanType(type);
    setCaseId(`CASE-${Math.floor(1000 + Math.random() * 9000)}`);
    // auto path mapping based on Case ID
    setDestFolder(`D:\\RecoveredFiles\\Case_${Math.floor(100 + Math.random() * 900)}`);
    setShowConfigModal(true);
  };

  const handleStartScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDrive || !caseId || !examinerName || !destFolder) return;

    try {
      setSubmitLoading(true);
      // 1. Create a Forensic Case
      await apiClient.post('/cases/create', {
        case_id: caseId,
        examiner_name: examinerName,
        target_drive: selectedDrive.drive_letter,
        recovered_folder: destFolder,
        hash_algorithm: hashAlgo
      });

      // 2. Start Scanning Service
      await apiClient.post('/scan/start', {
        case_id: caseId,
        drive_letter: selectedDrive.drive_letter,
        scan_type: scanType
      });

      setShowConfigModal(false);
      
      // Pivot app view to Scan Progress Screen
      onStartScan(caseId, selectedDrive.drive_letter, scanType, destFolder);
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to initialize scanning session.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 GB';
    const gb = bytes / (1024 * 1024 * 1024);
    return `${gb.toFixed(1)} GB`;
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-100">Storage Device Detection</h2>
          <p className="text-sm text-gray-400 mt-1">Windows Logical Partitions mapped for forensic search.</p>
        </div>
        <button
          onClick={fetchDrives}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700/50 transition-all text-gray-300 disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh Drives
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="h-10 w-10 border-4 border-blue-600/20 border-t-blue-500 rounded-full animate-spin"></div>
          <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">Querying Physical Disks...</p>
        </div>
      ) : drives.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-slate-800 rounded-2xl glass-card">
          <ShieldAlert size={40} className="mx-auto text-amber-500 mb-3" />
          <p className="text-sm text-gray-400 font-semibold">No logical storage devices detected.</p>
          <p className="text-xs text-gray-500 mt-1">Ensure the backend is running with Administrator privileges.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {drives.map((d, index) => {
            const usedSize = d.total_size - d.free_space;
            const usedPercent = d.total_size > 0 ? (usedSize / d.total_size) * 100 : 0;
            return (
              <div key={index} className="glass-card rounded-2xl p-6 border border-slate-800 flex flex-col justify-between shadow-lg">
                {/* Header: Drive Info */}
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-blue-600/10 rounded-xl text-blue-400 border border-blue-500/10">
                      <HardDrive size={24} />
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-white">
                        {d.volume_name} ({d.drive_letter})
                      </h3>
                      <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">
                        {d.drive_type} &bull; {d.file_system}
                      </p>
                    </div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    d.health_status === 'Healthy' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                  }`}>
                    Status: {d.health_status}
                  </span>
                </div>

                {/* Progress Bar: Capacity usage */}
                <div className="space-y-1.5 mb-6">
                  <div className="flex justify-between text-[11px] text-gray-400 font-medium">
                    <span>{formatSize(d.free_space)} Free of {formatSize(d.total_size)}</span>
                    <span>{usedPercent.toFixed(0)}% Used</span>
                  </div>
                  <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800/40">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${
                        usedPercent > 90 ? 'bg-gradient-to-r from-red-500 to-red-400' : 'bg-gradient-to-r from-blue-500 to-indigo-500'
                      }`}
                      style={{ width: `${usedPercent}%` }}
                    ></div>
                  </div>
                </div>

                {/* Buttons Action */}
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => openScanConfig(d, 'quick')}
                    className="py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 transition-all font-bold text-xs text-white shadow-glow text-center uppercase tracking-wider"
                  >
                    Quick Scan
                  </button>
                  <button
                    onClick={() => openScanConfig(d, 'deep')}
                    className="py-2.5 rounded-xl bg-slate-800 border border-slate-700 hover:bg-slate-700/50 text-gray-300 font-bold text-xs uppercase tracking-wider"
                  >
                    Deep Scan
                  </button>
                  <button
                    onClick={() => { setSelectedDrive(d); setShowPropsModal(true); }}
                    className="py-2.5 rounded-xl bg-slate-900/50 border border-slate-800 text-gray-400 hover:text-white transition-all text-xs font-bold uppercase tracking-wider"
                  >
                    Properties
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Case Configuration Modal */}
      {showConfigModal && selectedDrive && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm animate-fade-in">
          <div className="glass-panel w-full max-w-lg rounded-2xl border border-slate-800 shadow-2xl p-6 space-y-6">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="font-bold text-lg text-white">Initialize Forensic Investigation</h3>
              <button onClick={() => setShowConfigModal(false)} className="text-gray-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleStartScan} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Forensic Case ID</label>
                  <input
                    type="text"
                    required
                    value={caseId}
                    onChange={(e) => setCaseId(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs font-semibold focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Lead Examiner</label>
                  <input
                    type="text"
                    required
                    value={examinerName}
                    onChange={(e) => setExaminerName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs font-semibold focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Target Acquisition Device</label>
                <div className="bg-slate-900/60 border border-slate-800/80 rounded-xl px-4 py-2 text-xs text-gray-300 font-bold flex justify-between">
                  <span>{selectedDrive.volume_name} ({selectedDrive.drive_letter})</span>
                  <span className="text-[10px] uppercase text-blue-400">{scanType} Scan Mode</span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Output Recovery Directory</label>
                <input
                  type="text"
                  required
                  value={destFolder}
                  onChange={(e) => setDestFolder(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-blue-500 font-mono text-gray-300"
                />
                <p className="text-[9px] text-gray-500 italic mt-0.5">Recovered files will be sorted into category subdirectories here.</p>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Evidence Integrity Hash Algorithm</label>
                <select
                  value={hashAlgo}
                  onChange={(e) => setHashAlgo(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs font-semibold focus:outline-none focus:border-blue-500 text-gray-300"
                >
                  <option value="SHA-256">SHA-256 (Forensic Standard)</option>
                  <option value="MD5">MD5 (Fast Hash)</option>
                </select>
              </div>

              <div className="border-t border-slate-800 pt-4 flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setShowConfigModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-gray-400 hover:text-white transition-all text-xs font-bold uppercase tracking-wider"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitLoading}
                  className="px-6 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider shadow-glow flex items-center gap-2"
                >
                  {submitLoading ? 'Arming Scanner...' : 'Start Investigation Scan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Properties Detail Modal */}
      {showPropsModal && selectedDrive && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-md rounded-2xl border border-slate-800 shadow-2xl p-6 space-y-5">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="font-bold text-sm text-gray-300 uppercase tracking-wider">Drive Property Parameters</h3>
              <button onClick={() => setShowPropsModal(false)} className="text-gray-400 hover:text-white">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-800/40 text-gray-400">
                <span>Logical ID:</span>
                <span className="font-bold text-white font-mono">{selectedDrive.drive_letter}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40 text-gray-400">
                <span>Device Path:</span>
                <span className="font-bold text-white font-mono">{selectedDrive.device_id}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40 text-gray-400">
                <span>Volume Label:</span>
                <span className="font-bold text-white">{selectedDrive.volume_name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40 text-gray-400">
                <span>File System Schema:</span>
                <span className="font-bold text-white font-mono">{selectedDrive.file_system}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40 text-gray-400">
                <span>Total Capacity:</span>
                <span className="font-bold text-white">{formatSize(selectedDrive.total_size)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40 text-gray-400">
                <span>Available Space:</span>
                <span className="font-bold text-white">{formatSize(selectedDrive.free_space)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40 text-gray-400">
                <span>Operational Status:</span>
                <span className="font-bold text-emerald-400">OK (Healthy)</span>
              </div>
            </div>

            <div className="text-right">
              <button
                onClick={() => setShowPropsModal(false)}
                className="px-4 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-gray-400 hover:text-white transition-all text-xs font-bold"
              >
                Close properties
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Drives;
