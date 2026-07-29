import React, { useEffect, useState } from 'react';
import { Pause, Play, XOctagon, HardDrive, CheckCircle2, ShieldAlert } from 'lucide-react';
import apiClient from '../api/client';

interface ScanProgressProps {
  caseId: string;
  driveLetter: string;
  scanType: string;
  onScanComplete: (results: any[]) => void;
}

const ScanProgress: React.FC<ScanProgressProps> = ({ caseId, driveLetter, scanType, onScanComplete }) => {
  const [status, setStatus] = useState('starting');
  const [progress, setProgress] = useState(0.0);
  const [sectorsScanned, setSectorsScanned] = useState(0);
  const [filesFound, setFilesFound] = useState(0);
  const [speedMbs, setSpeedMbs] = useState(0.0);
  const [elapsedTime, setElapsedTime] = useState(0.0);
  const [remainingTime, setRemainingTime] = useState(0.0);
  const [currentDir, setCurrentDir] = useState('Scanning index blocks...');
  const [results, setResults] = useState<any[]>([]);

  useEffect(() => {
    // Poll the backend status endpoint every 500ms
    const interval = setInterval(async () => {
      try {
        const res = await apiClient.get(`/scan/status/${caseId}`);
        const data = res.data;
        
        setStatus(data.status);
        setProgress(data.progress);
        setSectorsScanned(data.sectors_scanned);
        setFilesFound(data.files_found);
        setSpeedMbs(data.speed_mbs);
        setElapsedTime(data.elapsed_time);
        setRemainingTime(data.remaining_time);
        setCurrentDir(data.current_directory);
        setResults(data.results);

        if (data.status === 'completed' || data.status === 'cancelled' || data.status === 'failed') {
          clearInterval(interval);
        }
      } catch (err) {
        console.error('Error polling scan status', err);
      }
    }, 500);

    return () => clearInterval(interval);
  }, [caseId]);

  const handlePause = async () => {
    try {
      await apiClient.post(`/scan/pause/${caseId}`);
      setStatus('paused');
    } catch (e) {
      console.error(e);
    }
  };

  const handleResume = async () => {
    try {
      await apiClient.post(`/scan/resume/${caseId}`);
      setStatus('running');
    } catch (e) {
      console.error(e);
    }
  };

  const handleCancel = async () => {
    try {
      await apiClient.post(`/scan/cancel/${caseId}`);
      setStatus('cancelled');
    } catch (e) {
      console.error(e);
    }
  };

  const formatTime = (sec: number) => {
    if (isNaN(sec) || sec === Infinity) return '00:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const getStatusMessage = () => {
    switch (status) {
      case 'starting': return 'Initializing drive interface...';
      case 'running': return `Performing logical ${scanType} sector acquisition...`;
      case 'paused': return 'Investigation Scan Paused';
      case 'cancelled': return 'Investigation Scan Aborted';
      case 'completed': return 'Investigation Scan Completed';
      case 'failed': return 'Investigation Scan Failed';
      default: return 'Acquisition in progress...';
    }
  };

  return (
    <div className="space-y-6">
      {/* Investigation Details */}
      <div className="glass-card p-6 rounded-2xl border border-slate-800 flex justify-between items-center shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-600/10 rounded-xl text-blue-400">
            <HardDrive size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Forensic Acquisition Scan</h2>
            <p className="text-xs text-gray-400 font-medium">
              Case Reference: <span className="font-mono font-bold text-blue-400">{caseId}</span> &bull; Target Device: {driveLetter}
            </p>
          </div>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
          status === 'running' 
            ? 'bg-blue-500/10 text-blue-400 animate-pulse' 
            : status === 'paused' 
              ? 'bg-amber-500/10 text-amber-400' 
              : status === 'completed'
                ? 'bg-emerald-500/10 text-emerald-400'
                : 'bg-red-500/10 text-red-400'
        }`}>
          {status.toUpperCase()}
        </span>
      </div>

      {/* Progress metrics and animations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Animated percentage progress card */}
        <div className="glass-card p-6 rounded-2xl border border-slate-800 flex flex-col items-center justify-center text-center">
          <div className="relative h-40 w-40 flex items-center justify-center mb-4">
            {/* Background ring */}
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="80" cy="80" r="70" stroke="#1e293b" strokeWidth="8" fill="transparent" />
              <circle 
                cx="80" 
                cy="80" 
                r="70" 
                stroke="#3b82f6" 
                strokeWidth="8" 
                fill="transparent" 
                strokeDasharray={440}
                strokeDashoffset={440 - (440 * progress) / 100}
                className="transition-all duration-300 ease-out"
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute text-center">
              <span className="text-3xl font-extrabold text-white tracking-tight">{progress.toFixed(1)}%</span>
              <p className="text-[9px] text-gray-500 uppercase tracking-widest font-bold mt-0.5">Scanned</p>
            </div>
          </div>
          <p className="text-xs text-gray-400 font-semibold">{getStatusMessage()}</p>
          {currentDir && (
            <p className="text-[10px] text-gray-500 font-mono mt-1 w-full truncate max-w-[260px]">{currentDir}</p>
          )}
        </div>

        {/* Diagnostic parameters grid */}
        <div className="lg:col-span-2 glass-card p-6 rounded-2xl border border-slate-800 grid grid-cols-2 gap-6">
          <div className="space-y-1">
            <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Evidence Files Found</span>
            <h3 className="text-3xl font-bold text-white">{filesFound}</h3>
            <p className="text-[10px] text-gray-400">Classifiable magic-byte headers</p>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Acquisition Speed</span>
            <h3 className="text-3xl font-bold text-blue-400">{speedMbs} <span className="text-sm font-semibold">MB/s</span></h3>
            <p className="text-[10px] text-gray-400">Average sector throughput</p>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Elapsed Duration</span>
            <h3 className="text-3xl font-bold text-white font-mono">{formatTime(elapsedTime)}</h3>
            <p className="text-[10px] text-gray-400">Time elapsed since init</p>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">ETA Remaining</span>
            <h3 className="text-3xl font-bold text-indigo-400 font-mono">{formatTime(remainingTime)}</h3>
            <p className="text-[10px] text-gray-400">Calculated dynamic queue end</p>
          </div>
        </div>

      </div>

      {/* Control Buttons Actions */}
      <div className="flex gap-4 justify-center py-4">
        {status === 'running' && (
          <button
            onClick={handlePause}
            className="flex items-center gap-2 px-6 py-3 bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all"
          >
            <Pause size={14} /> Pause Scan
          </button>
        )}
        {status === 'paused' && (
          <button
            onClick={handleResume}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-glow transition-all"
          >
            <Play size={14} /> Resume Scan
          </button>
        )}
        {(status === 'running' || status === 'paused' || status === 'starting') && (
          <button
            onClick={handleCancel}
            className="flex items-center gap-2 px-6 py-3 bg-red-950/40 hover:bg-red-900/30 border border-red-800/40 text-red-400 font-bold text-xs uppercase tracking-wider rounded-xl transition-all"
          >
            <XOctagon size={14} /> Cancel Scan
          </button>
        )}

        {(status === 'completed' || status === 'cancelled' || status === 'failed') && (
          <button
            onClick={() => onScanComplete(results)}
            className="flex items-center gap-2 px-8 py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs uppercase tracking-widest rounded-xl shadow-lg shadow-emerald-950/30 transition-all scale-[1.02]"
          >
            <CheckCircle2 size={16} /> View Scanned Results ({results.length} Files)
          </button>
        )}
      </div>
    </div>
  );
};

export default ScanProgress;
