import React, { useEffect, useState } from 'react';
import { Settings as SettingsIcon, Save, HardDrive, ShieldAlert, CheckCircle2 } from 'lucide-react';
import apiClient from '../api/client';

const Settings: React.FC = () => {
  const [theme, setTheme] = useState('dark');
  const [language, setLanguage] = useState('en');
  const [hashAlgo, setHashAlgo] = useState('SHA-256');
  const [photorecPath, setPhotorecPath] = useState('photorec');
  const [defaultFolder, setDefaultFolder] = useState('D:\\RecoveredFiles');
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await apiClient.get('/settings/get');
        res.data.forEach((s: any) => {
          if (s.key === 'theme') setTheme(s.value);
          if (s.key === 'language') setLanguage(s.value);
          if (s.key === 'hash_algorithm') setHashAlgo(s.value);
          if (s.key === 'photorec_path') setPhotorecPath(s.value);
          if (s.key === 'default_folder') setDefaultFolder(s.value);
        });
      } catch (err) {
        console.error(err);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      await apiClient.post('/settings/update', { key: 'theme', value: theme });
      await apiClient.post('/settings/update', { key: 'language', value: language });
      await apiClient.post('/settings/update', { key: 'hash_algorithm', value: hashAlgo });
      await apiClient.post('/settings/update', { key: 'photorec_path', value: photorecPath });
      await apiClient.post('/settings/update', { key: 'default_folder', value: defaultFolder });
      
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2000);
    } catch (err) {
      console.error(err);
      alert('Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div>
        <h2 className="text-2xl font-bold text-gray-100">System Preferences</h2>
        <p className="text-sm text-gray-400 mt-1">Configure global forensic settings, default output buffers, and binary pathways.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Form Panel */}
        <div className="lg:col-span-2 glass-card p-6 rounded-2xl border border-slate-800 shadow-lg">
          <form onSubmit={handleSave} className="space-y-5">
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Interface Theme Mode</label>
                <select
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs font-semibold focus:outline-none focus:border-blue-500 text-gray-300"
                >
                  <option value="dark">Dark Theme (Standard)</option>
                  <option value="light">Light Theme</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Language Localization</label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs font-semibold focus:outline-none focus:border-blue-500 text-gray-300"
                >
                  <option value="en">English (US)</option>
                  <option value="de">Deutsch</option>
                  <option value="fr">Français</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Default Evidence Integrity Hash</label>
              <select
                value={hashAlgo}
                onChange={(e) => setHashAlgo(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs font-semibold focus:outline-none focus:border-blue-500 text-gray-300"
              >
                <option value="SHA-256">SHA-256 (Forensic Standard)</option>
                <option value="MD5">MD5 (Legacy Quick Hash)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Default Output Directory</label>
              <input
                type="text"
                required
                value={defaultFolder}
                onChange={(e) => setDefaultFolder(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-blue-500 font-mono text-gray-300"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">PhotoRec Executable Pathway</label>
              <input
                type="text"
                required
                value={photorecPath}
                onChange={(e) => setPhotorecPath(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-blue-500 font-mono text-gray-300"
              />
              <p className="text-[9px] text-gray-500 italic mt-1">Provide system path or alias for photorec command line utilities.</p>
            </div>

            <div className="border-t border-slate-800 pt-4 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold uppercase transition-all duration-300">
                {savedSuccess && (
                  <>
                    <CheckCircle2 size={14} /> Preferences Saved
                  </>
                )}
              </div>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-glow transition-all disabled:opacity-50"
              >
                <Save size={13} />
                {saving ? 'Saving...' : 'Save Configuration'}
              </button>
            </div>
          </form>
        </div>

        {/* Right Info Box */}
        <div className="glass-card p-6 rounded-2xl border border-slate-800 flex flex-col justify-between shadow-lg h-[240px]">
          <div className="space-y-2">
            <h3 className="font-bold text-sm text-gray-300 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldAlert size={16} className="text-amber-500" /> Forensic Guideline
            </h3>
            <p className="text-xs text-gray-400 leading-relaxed">
              Forensic protocols dictate that recovered evidence must ALWAYS be saved to a separate target drive to avoid sectors overwritten anomalies.
            </p>
          </div>
          <div className="text-[10px] text-gray-500 font-medium">
            Version: Digital Forensics Recovery v1.0.0
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
