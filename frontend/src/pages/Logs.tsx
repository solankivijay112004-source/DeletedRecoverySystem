import React, { useEffect, useState } from 'react';
import { Terminal, Shield, RefreshCw } from 'lucide-react';
import apiClient from '../api/client';

const Logs: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'audit' | 'app'>('audit');
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [appLogContent, setAppLogContent] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      if (activeTab === 'audit') {
        const res = await apiClient.get('/logs/list');
        setAuditLogs(res.data);
      } else {
        const res = await apiClient.get('/logs/file');
        setAppLogContent(res.data.content || 'No app log content.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [activeTab]);

  return (
    <div className="space-y-6">
      {/* Header with selector tabs */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-100">Audit & Diagnostic Logs</h2>
          <p className="text-sm text-gray-400 mt-1">Audit log records of user actions and backend application diagnostics.</p>
        </div>

        <div className="flex gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-4 py-2 rounded-lg text-xs font-bold uppercase transition-all ${
              activeTab === 'audit' 
                ? 'bg-blue-600 text-white shadow-glow' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            Audit Log Registry
          </button>
          <button
            onClick={() => setActiveTab('app')}
            className={`px-4 py-2 rounded-lg text-xs font-bold uppercase transition-all ${
              activeTab === 'app' 
                ? 'bg-blue-600 text-white shadow-glow' 
                : 'text-gray-400 hover:text-white'
            }`}
          >
            System app.log
          </button>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={fetchLogs}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 text-[10px] font-bold uppercase tracking-wider rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800/50 text-gray-300 disabled:opacity-50"
        >
          <RefreshCw size={11} className={loading ? 'animate-spin' : ''} />
          Reload logs
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="h-8 w-8 border-4 border-blue-600/20 border-t-blue-500 rounded-full animate-spin"></div>
          <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">Reading Logs...</p>
        </div>
      ) : activeTab === 'audit' ? (
        /* Audit logs table */
        <div className="glass-card rounded-2xl border border-slate-800 shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/50 text-gray-400 font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-5">Timestamp</th>
                  <th className="py-3.5 px-5">User</th>
                  <th className="py-3.5 px-5">Action Actioned</th>
                  <th className="py-3.5 px-5">Audit details</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-gray-500 font-medium italic">
                      No logs found.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="border-b border-slate-800/40 hover:bg-slate-800/10 text-gray-300">
                      <td className="py-3.5 px-5 font-mono text-gray-400">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-5 font-bold text-gray-200">{log.username}</td>
                      <td className="py-3.5 px-5">
                        <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 font-semibold border border-blue-500/10 text-[10px]">
                          {log.action}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 font-mono text-[10px] text-gray-400">{log.details}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* App app.log visual console */
        <div className="glass-card rounded-2xl border border-slate-800 shadow-lg overflow-hidden flex flex-col h-[500px]">
          <div className="bg-slate-950 px-4 py-2 border-b border-slate-900 flex items-center gap-2">
            <Terminal size={14} className="text-blue-400 animate-pulse" />
            <span className="text-[10px] font-mono font-bold text-gray-400">Diagnostic Live Console app.log</span>
          </div>
          <pre className="flex-1 p-6 bg-slate-950 font-mono text-xs text-gray-300 overflow-y-auto leading-relaxed text-left select-text whitespace-pre-wrap">
            {appLogContent}
          </pre>
        </div>
      )}
    </div>
  );
};

export default Logs;
