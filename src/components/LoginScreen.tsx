import { useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldAlert,
  User as UserIcon,
} from 'lucide-react';
import {
  authenticateDemoUser,
  USER_LIST,
  type DemoUser,
} from '../types/auth';

interface LoginScreenProps {
  onLoginSuccess: (user: DemoUser) => void;
}

export function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [username, setUsername] = useState('rajkumar');
  const [password, setPassword] = useState('raj123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const matched = authenticateDemoUser(username, password);
    if (!matched) {
      setError('Invalid username or password. Please check the demo accounts listed below.');
      return;
    }
    onLoginSuccess(matched);
  };

  const fillAccount = (account: DemoUser) => {
    setUsername(account.username);
    setPassword(account.password);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <header className="w-full border-b border-emerald-200/80 bg-emerald-50/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <span className="text-lg font-bold tracking-tight text-emerald-950 whitespace-nowrap shrink-0">
            WarrantyCore
          </span>
          <span className="text-xs text-emerald-800 whitespace-nowrap truncate">
            PCR · Logsheet · Claim · WCR Part · Delivery Chalan
          </span>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Product Overview & Demo Accounts */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <p className="text-xs font-semibold text-emerald-700 tracking-wide">
                Warranty Lifecycle Platform
              </p>
              <h1 className="mt-2.5 text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-slate-900 [text-wrap:balance]">
                Sign in to manage warranty claims, parts, and real-time approvals.
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                Log in with your username and password to create complaints, record inspection
                logsheets, submit claims, manage WCR parts and delivery chalans, and track every
                status locally in real time.
              </p>
            </div>

            <div className="bg-white border border-emerald-200/80 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 bg-emerald-50/70 border-b border-emerald-200/80 flex items-center justify-between">
                <h2 className="text-xs font-semibold text-emerald-950">
                  Demo Accounts (Click any row to auto-fill)
                </h2>
                <KeyRound className="w-3.5 h-3.5 text-emerald-700" />
              </div>
              <div className="divide-y divide-slate-100">
                {USER_LIST.map((acc) => {
                  const isActive =
                    username.trim().toLowerCase() === acc.username.toLowerCase();
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => fillAccount(acc)}
                      className={`w-full text-left px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors cursor-pointer ${
                        isActive ? 'bg-emerald-50/60' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {acc.name}{' '}
                          <span className="font-normal text-xs text-slate-500">
                            · {acc.authoritySummary}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs font-mono text-slate-600">
                          Username: <strong className="text-slate-900">{acc.username}</strong>{' '}
                          <span aria-hidden="true">/</span> Password:{' '}
                          <strong className="text-slate-900">{acc.password}</strong>
                        </p>
                      </div>
                      <span className="text-xs font-medium text-emerald-700 whitespace-nowrap">
                        Use credentials
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Username & Password Form */}
          <div className="lg:col-span-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 max-w-md mx-auto lg:ml-auto lg:mr-0 w-full">
              <div className="pb-5 border-b border-slate-200">
                <h2 className="text-lg font-semibold text-slate-900">Account Sign In</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Enter your username and password to open WarrantyCore.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                {error && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1.5">
                    Username
                  </span>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      required
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter username (e.g. rajkumar)"
                      className="w-full min-h-[44px] pl-9 pr-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="block text-xs font-medium text-slate-700 mb-1.5">
                    Password
                  </span>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full min-h-[44px] pl-9 pr-10 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </label>

                <button
                  type="submit"
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>WarrantyCore Operations Suite</span>
          <span>Local Browser IndexedDB Persistence · Real-Time Sync</span>
        </div>
      </footer>
    </div>
  );
}
