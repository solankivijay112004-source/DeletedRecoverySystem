import React, { useEffect, useState } from 'react';
import { History as HistoryIcon, Download, FileText, ExternalLink, Calendar } from 'lucide-react';
import apiClient from '../api/client';

const History: React.FC = () => {
  const [cases, setCases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchCases = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/cases/list');
      setCases(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCases();
  }, []);

  const handleExport = async (caseId: string, format: string) => {
    try {
      // First ensure PDF report is generated
      if (format === 'pdf') {
        await apiClient.post(`/reports/generate/${caseId}`);
      }
      
      const response = await apiClient.get(`/reports/export/${caseId}/${format}`, {
        responseType: 'blob',
      });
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
      {/* Header section */}
      <div>
        <h2 className="text-2xl font-bold text-gray-100">Recovery Case Registry</h2>
        <p className="text-sm text-gray-400 mt-1">Archived forensic analysis histories, drive parameters, and export logs.</p>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <div className="h-8 w-8 border-4 border-blue-600/20 border-t-blue-500 rounded-full animate-spin"></div>
          <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">Loading Case Logs...</p>
        </div>
      ) : cases.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-slate-800 rounded-2xl glass-card">
          <HistoryIcon size={40} className="mx-auto text-gray-600 mb-3 animate-pulse" />
          <p className="text-sm text-gray-400 font-semibold">No forensic cases recorded.</p>
          <p className="text-xs text-gray-500 mt-1">Scan a storage device partition to populate history database.</p>
        </div>
      ) : (
        <div className="glass-card rounded-2xl border border-slate-800 shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/50 text-gray-400 font-bold uppercase tracking-wider">
                  <th className="py-4 px-5">Case ID</th>
                  <th className="py-4 px-5">Examiner Name</th>
                  <th className="py-4 px-5">Target Drive</th>
                  <th className="py-4 px-5">Output Directory</th>
                  <th className="py-4 px-5">Hash Verification</th>
                  <th className="py-4 px-5">Acquisition Date</th>
                  <th className="py-4 px-5 text-right">Evidence Reports</th>
                </tr>
              </thead>
              <tbody>
                {cases.slice().reverse().map((c) => (
                  <tr key={c.id} className="border-b border-slate-800/40 hover:bg-slate-800/10 text-gray-300">
                    <td className="py-4 px-5 font-mono font-bold text-blue-400">{c.case_id}</td>
                    <td className="py-4 px-5">{c.examiner_name}</td>
                    <td className="py-4 px-5 font-semibold text-white">{c.target_drive}</td>
                    <td className="py-4 px-5 font-mono text-[10px] text-gray-400 max-w-[200px] truncate">
                      {c.recovered_folder}
                    </td>
                    <td className="py-4 px-5 font-mono text-[10px] text-indigo-300 font-bold">{c.hash_algorithm}</td>
                    <td className="py-4 px-5 flex items-center gap-1.5 text-gray-400 py-5">
                      <Calendar size={12} />
                      {new Date(c.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-5 text-right">
                      <div className="flex gap-2 justify-end">
                        <button
                          onClick={() => handleExport(c.case_id, 'pdf')}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800/60 hover:text-red-400 hover:border-red-900/40 transition-all font-bold text-[10px] uppercase tracking-wider"
                        >
                          <FileText size={11} /> PDF
                        </button>
                        <button
                          onClick={() => handleExport(c.case_id, 'csv')}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800/60 hover:text-emerald-400 hover:border-emerald-900/40 transition-all font-bold text-[10px] uppercase tracking-wider"
                        >
                          <FileText size={11} /> CSV
                        </button>
                        <button
                          onClick={() => handleExport(c.case_id, 'json')}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800/60 hover:text-blue-400 hover:border-blue-900/40 transition-all font-bold text-[10px] uppercase tracking-wider"
                        >
                          <FileText size={11} /> JSON
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default History;
