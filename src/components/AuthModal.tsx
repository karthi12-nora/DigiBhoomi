import { Lock, Shield, UserPlus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, setAuthToken } from '../lib/api.ts';
import type { Language, PublicUser } from '../types/digibhoomi.ts';

interface AuthModalProps {
  open: boolean;
  language: Language;
  onClose: () => void;
  onAuthenticated: (user: PublicUser) => void;
}

type AuthTab = 'CITIZEN_LOGIN' | 'CITIZEN_REGISTER' | 'OFFICER_LOGIN' | 'ADMIN_LOGIN';

export function AuthModal({ open, language, onClose, onAuthenticated }: AuthModalProps) {
  const [tab, setTab] = useState<AuthTab>('CITIZEN_LOGIN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [district, setDistrict] = useState('Chengalpattu');
  const [adminNeedsClaim, setAdminNeedsClaim] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    api
      .getAdminStatus()
      .then((res) => setAdminNeedsClaim(res.needsClaim))
      .catch(() => setAdminNeedsClaim(false));
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (tab === 'CITIZEN_REGISTER') {
        const res = await api.registerCitizen({ fullName, email, phone, district, password });
        setAuthToken(res.token);
        onAuthenticated(res.user);
        onClose();
      } else if (tab === 'CITIZEN_LOGIN' || tab === 'OFFICER_LOGIN') {
        const res = await api.login(email, password);
        setAuthToken(res.token);
        onAuthenticated(res.user);
        onClose();
      } else if (tab === 'ADMIN_LOGIN') {
        const res = adminNeedsClaim
          ? await api.claimAdmin(fullName || 'DigiBhoomi Administrator', password)
          : await api.adminLogin(password);
        setAuthToken(res.token);
        onAuthenticated(res.user);
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-lg overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-900" />
            <h2 className="text-base font-bold text-slate-900">
              {language === 'ta' ? 'டிஜிபூமி உள்நுழைவு மற்றும் பதிவு' : 'DigiBhoomi Portal Access'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 pt-4">
          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-md text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setTab('CITIZEN_LOGIN');
                setError('');
              }}
              className={`py-2 px-2 rounded transition-colors truncate ${
                tab === 'CITIZEN_LOGIN' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Citizen
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('CITIZEN_REGISTER');
                setError('');
              }}
              className={`py-2 px-2 rounded transition-colors truncate ${
                tab === 'CITIZEN_REGISTER' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('OFFICER_LOGIN');
                setError('');
              }}
              className={`py-2 px-2 rounded transition-colors truncate ${
                tab === 'OFFICER_LOGIN' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Officer
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('ADMIN_LOGIN');
                setError('');
              }}
              className={`py-2 px-2 rounded transition-colors truncate ${
                tab === 'ADMIN_LOGIN' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Admin
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 text-xs text-red-900 bg-red-50 border border-red-200 rounded-md">
              {error}
            </div>
          )}

          {tab === 'CITIZEN_REGISTER' && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Karthik Velmurugan"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98400 00000"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">District</label>
                  <select
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  >
                    {['Chengalpattu', 'Chennai', 'Coimbatore', 'Madurai', 'Thanjavur', 'Tiruchirappalli', 'Salem', 'Tirunelveli'].map(
                      (d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>
            </>
          )}

          {tab === 'ADMIN_LOGIN' && adminNeedsClaim && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-950">
              <div className="font-semibold flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-emerald-800" />
                First-Run Administrator Setup
              </div>
              <p className="mt-1">
                No server ADMIN_PASSCODE is set yet. Choose an administrator password (min. 8 characters) to claim the console.
              </p>
              <div className="mt-2.5">
                <label className="block text-xs font-medium text-slate-700 mb-1">Administrator Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="State System Administrator"
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md"
                />
              </div>
            </div>
          )}

          {tab !== 'ADMIN_LOGIN' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={tab === 'OFFICER_LOGIN' ? 'officer@digibhoomi.demo' : 'citizen@digibhoomi.demo'}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              {tab === 'ADMIN_LOGIN'
                ? adminNeedsClaim
                  ? 'Create Administrator Password (8+ chars)'
                  : 'Administrator Passcode'
                : 'Password'}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-700"
            />
          </div>

          {(tab === 'CITIZEN_LOGIN' || tab === 'OFFICER_LOGIN') && (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-md flex items-center justify-between gap-3 text-xs">
              <div className="text-slate-600">
                Demo account:{' '}
                <span className="font-mono text-slate-900">
                  {tab === 'OFFICER_LOGIN' ? 'officer@digibhoomi.demo' : 'citizen@digibhoomi.demo'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (tab === 'OFFICER_LOGIN') {
                    setEmail('officer@digibhoomi.demo');
                    setPassword('Officer@123');
                  } else {
                    setEmail('citizen@digibhoomi.demo');
                    setPassword('Citizen@123');
                  }
                }}
                className="px-2.5 py-1 font-medium text-emerald-900 bg-emerald-100 rounded hover:bg-emerald-200 transition-colors shrink-0"
              >
                Fill Demo
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-emerald-900 rounded-md hover:bg-emerald-800 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2"
          >
            {tab === 'CITIZEN_REGISTER' && <UserPlus className="w-4 h-4" />}
            {loading
              ? 'Verifying...'
              : tab === 'CITIZEN_REGISTER'
                ? 'Create Citizen Account'
                : tab === 'ADMIN_LOGIN' && adminNeedsClaim
                  ? 'Initialize Administrator Account'
                  : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
