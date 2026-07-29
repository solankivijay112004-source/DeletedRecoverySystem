import React, { useEffect, useState } from 'react';
import { Download, CheckCircle, RefreshCw, FileText, CheckCircle2, ShieldCheck } from 'lucide-react';
import apiClient from '../api/client';

interface RecoveryProgressProps {
  caseId: string;
  destFolder: string;
  selectedFiles: any[];
  onFinish: () => void;
}

const RecoveryProgress: React.FC<RecoveryProgressProps> = ({ caseId, destFolder, selectedFiles, onFinish }) => {
  const [status, setStatus] = useState('starting');
  const [progress, setProgress] = useState(0.0);
  const [speedMbs, setSpeedMbs] = useState(0.0);
  const [etaSeconds, setEtaSeconds] = useState(0.0);
  const [recoveredCount, setRecoveredCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [reportPath, setReportPath] = useState('');

  useEffect(() => {
    // Start the recovery process on the backend
    const startRecovery = async () => {
      try {
        await apiClient.post('/recovery/start', {
          case_id: caseId,
          selected_files: selectedFiles,
          destination_folder: destFolder
        });
      } catch (err) {
        console.error('Failed to start recovery process', err);
      }
    };

    startRecovery();

    // Poll the recovery status API endpoint every 400ms
    const interval = setInterval(async () => {
      try {
        const res = await apiClient.get(`/recovery/status/${caseId}`);
        const data = res.data;

        setStatus(data.status);
        setProgress(data.progress);
        setSpeedMbs(data.speed_mbs);
        setEtaSeconds(data.eta_seconds);
        setRecoveredCount(data.recovered_count);
        setFailedCount(data.failed_count);

        if (data.status === 'completed' || data.status === 'failed') {
          clearInterval(interval);
        }
      } catch (err) {
        console.error('Error polling recovery progress', err);
      }
    }, 400);

    return () => clearInterval(interval);
  }, [caseId, selectedFiles, destFolder]);


  const handleGenerateReport = async () => {
    try {
      setGeneratingReport(true);
      const res = await apiClient.post(`/reports/generate/${caseId}`);
      setReportPath(res.data.report_path);
    } catch (err) {
      console.error(err);
      alert('Failed to compile report.');
    } finally {
      setGeneratingReport(false);
    }
  };

  const handleDownloadReport = async (format: string) => {
    try {
      const response = await apiClient.get(`/reports/export/${caseId}/${format}`, {
        responseType: 'blob',
      });
      // Download link orchestrator
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Forensic_Report_${caseId}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (e) {
      console.error(e);
      alert('Failed to download report.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Target Details */}
      <div className="glass-card p-6 rounded-2xl border border-slate-800 flex justify-between items-center shadow-lg">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-blue-600/10 rounded-xl text-blue-400">
            <Download size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Forensic Evidence Recovery</h2>
            <p className="text-xs text-gray-400 font-medium">
              Saving to: <span className="font-mono text-gray-300 font-semibold">{destFolder}</span>
            </p>
          </div>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
          status === 'running' 
            ? 'bg-blue-500/10 text-blue-400 animate-pulse' 
            : status === 'completed'
              ? 'bg-emerald-500/10 text-emerald-400'
              : 'bg-red-500/10 text-red-400'
        }`}>
          {status.toUpperCase()}
        </span>
      </div>

      {/* Progress metrics and indicators */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Animated circle loader */}
        <div className="glass-card p-6 rounded-2xl border border-slate-800 flex flex-col items-center justify-center text-center">
          <div className="relative h-40 w-40 flex items-center justify-center mb-4">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="80" cy="80" r="70" stroke="#1e293b" strokeWidth="8" fill="transparent" />
              <circle 
                cx="80" 
                cy="80" 
                r="70" 
                stroke="#10b981" 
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
              <p className="text-[9px] text-gray-500 uppercase tracking-widest font-bold mt-0.5">Recovered</p>
            </div>
          </div>
          <p className="text-xs text-gray-400 font-semibold">
            {status === 'running' ? 'Copying files & calculating integrity hashes...' : 'Acquisition completed'}
          </p>
        </div>

        {/* Diagnostic data panel */}
        <div className="lg:col-span-2 glass-card p-6 rounded-2xl border border-slate-800 grid grid-cols-2 gap-6">
          <div className="space-y-1">
            <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Files Recovered</span>
            <h3 className="text-3xl font-bold text-white">{recoveredCount}</h3>
            <p className="text-[10px] text-emerald-400 font-bold">Integrity Verified</p>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Files Failed</span>
            <h3 className="text-3xl font-bold text-red-400">{failedCount}</h3>
            <p className="text-[10px] text-gray-400">Sector read/access error</p>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">Transfer speed</span>
            <h3 className="text-3xl font-bold text-blue-400">{speedMbs} <span className="text-sm font-semibold">MB/s</span></h3>
            <p className="text-[10px] text-gray-400">Average Write Throughput</p>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] text-gray-500 uppercase tracking-widest font-bold">ETA Remaining</span>
            <h3 className="text-3xl font-bold text-indigo-400 font-mono">{etaSeconds.toFixed(1)} <span className="text-sm font-semibold">sec</span></h3>
            <p className="text-[10px] text-gray-400">Queue processing delay</p>
          </div>
        </div>

      </div>

      {/* Report actions on completed status */}
      {status === 'completed' && (
        <div className="glass-panel p-6 rounded-2xl border border-emerald-500/20 text-center space-y-5 max-w-2xl mx-auto">
          <CheckCircle className="mx-auto text-emerald-400" size={35} />
          <div>
            <h3 className="font-bold text-sm text-white uppercase tracking-wider">Acquisition Completed Successfully</h3>
            <p className="text-xs text-gray-400 mt-1">All selected evidence files have been written to the target destination and hashes verified.</p>
          </div>

          <div className="flex gap-3 justify-center">
            {!reportPath ? (
              <button
                onClick={handleGenerateReport}
                disabled={generatingReport}
                className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-glow transition-all disabled:opacity-50"
              >
                {generatingReport ? 'Compiling Report...' : 'Compile Forensic Report'}
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => handleDownloadReport('pdf')}
                  className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 border border-slate-800 text-gray-300 hover:text-white transition-all text-xs font-bold rounded-xl"
                >
                  <FileText size={14} className="text-red-400" /> Export PDF
                </button>
                <button
                  onClick={() => handleDownloadReport('csv')}
                  className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 border border-slate-800 text-gray-300 hover:text-white transition-all text-xs font-bold rounded-xl"
                >
                  <FileText size={14} className="text-emerald-400" /> Export CSV
                </button>
                <button
                  onClick={() => handleDownloadReport('json')}
                  className="flex items-center gap-2 px-5 py-2.5 bg-slate-900 border border-slate-800 text-gray-300 hover:text-white transition-all text-xs font-bold rounded-xl"
                >
                  <FileText size={14} className="text-blue-400" /> Export JSON
                </button>
              </div>
            )}

            <button
              onClick={onFinish}
              className="px-6 py-2.5 bg-slate-800 border border-slate-700 hover:bg-slate-700/50 text-gray-300 font-bold text-xs uppercase tracking-wider rounded-xl transition-all"
            >
              Finish Case
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default RecoveryProgress;
