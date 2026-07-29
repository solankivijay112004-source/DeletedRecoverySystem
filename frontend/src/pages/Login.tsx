import React, { useState } from 'react';
import { ShieldCheck, Lock, User, AlertCircle } from 'lucide-react';
import axios from 'axios';

interface LoginProps {
  onLoginSuccess: (token: string, user: any) => void;
}

const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('adminpassword');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // API request to fetch Token
      const params = new URLSearchParams();
      params.append('username', username);
      params.append('password', password);

      const response = await axios.post('http://127.0.0.1:8000/api/auth/login', params, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });

      const token = response.data.access_token;
      
      // Fetch examiner details with the JWT
      const userRes = await axios.get('http://127.0.0.1:8000/api/auth/me', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      onLoginSuccess(token, userRes.data);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.detail || 'Invalid examiner credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-screen h-screen flex items-center justify-center bg-gradient-to-tr from-[#050b11] via-cyber-950 to-[#0e1c2b] relative overflow-hidden">
      
      {/* Dynamic background shapes */}
      <div className="absolute top-1/4 left-1/4 h-72 w-72 bg-blue-600/10 rounded-full blur-[100px] animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 h-80 w-80 bg-indigo-600/10 rounded-full blur-[120px]"></div>

      {/* Frosty Login Card */}
      <div className="glass-panel max-w-sm w-full p-8 rounded-3xl border border-slate-800 shadow-2xl flex flex-col items-center justify-between text-center relative z-10">
        
        {/* Header Icon */}
        <div className="mb-6 space-y-3">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center mx-auto text-white shadow-glow border border-blue-400/20">
            <ShieldCheck size={28} />
          </div>
          <div>
            <h1 className="font-extrabold text-xl tracking-tight text-white">Deleted File Recovery System</h1>
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1">Digital Forensic acquisition portal</p>
          </div>
        </div>

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="w-full space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-950/20 border border-red-800/30 rounded-xl text-red-400 text-xs text-left">
              <AlertCircle size={14} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1 text-left relative">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest pl-1">Examiner Username</label>
            <div className="relative">
              <User size={14} className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-slate-900 border border-slate-850 rounded-xl pl-10 pr-4 py-2.5 text-xs font-semibold focus:outline-none focus:border-blue-500 text-gray-200"
              />
            </div>
          </div>

          <div className="space-y-1 text-left relative">
            <label className="text-[10px] font-bold text-gray-500 uppercase tracking-widest pl-1">Security Key</label>
            <div className="relative">
              <Lock size={14} className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-900 border border-slate-850 rounded-xl pl-10 pr-4 py-2.5 text-xs font-semibold focus:outline-none focus:border-blue-500 text-gray-200"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 mt-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-glow transition-all disabled:opacity-50"
          >
            {loading ? 'Validating Session...' : 'Authenticate Examiner'}
          </button>
        </form>
        
        <p className="text-[9px] text-gray-600 mt-6 font-semibold uppercase tracking-wider">
          Authorized personnel only &bull; Audit Logging Armed
        </p>

      </div>
    </div>
  );
};

export default Login;
