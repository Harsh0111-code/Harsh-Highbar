import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, Shield, UserCheck } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { validatePasswordStrength } from '../lib/crypto';
import { AppRoute } from '../components/Navbar';

interface AuthPageProps {
  onNavigate: (route: AppRoute) => void;
}

type AuthTab = 'login' | 'register' | 'reset';

export const AuthPage: React.FC<AuthPageProps> = ({ onNavigate }) => {
  const { login, registerCustomer, resetPassword } = useRestaurant();
  const [tab, setTab] = useState<AuthTab>('login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    const res = await login(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Authentication failed.');
      return;
    }
    onNavigate(res.data?.role === 'ADMIN' ? 'admin' : 'account');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    const strengthErr = validatePasswordStrength(password);
    if (strengthErr) {
      setErrorMsg(strengthErr);
      return;
    }
    setSubmitting(true);
    const res = await registerCustomer({ name, email, phone, password, referralCode });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Registration failed.');
      return;
    }
    onNavigate('account');
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (password !== confirmPassword) {
      setErrorMsg('New passwords do not match.');
      return;
    }
    setSubmitting(true);
    const res = await resetPassword(email, password);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Could not reset password.');
      return;
    }
    setTab('login');
    setPassword('');
    setConfirmPassword('');
  };

  const fillDemoCustomer = () => {
    setTab('login');
    setEmail('aarav@example.com');
    setPassword('GuestPass#2026');
    setErrorMsg(null);
  };

  const fillDemoAdmin = () => {
    setTab('login');
    setEmail('admin@harshhighbar.com');
    setPassword('HighbarAdmin#2026');
    setErrorMsg(null);
  };

  return (
    <div className="bg-[#0B0B0D] min-h-[85vh] py-14 px-4 flex items-center justify-center">
      <div className="max-w-md w-full space-y-6">
        <div className="text-center">
          <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF37] font-medium">
            HARSH HIGHBAR Member Access
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#F5F2EB] mt-2">
            {tab === 'login'
              ? 'Sign In to Your Account'
              : tab === 'register'
              ? 'Create Customer Account'
              : 'Reset Password'}
          </h1>
          <p className="text-xs text-[#9E998E] mt-2">
            Public registration creates Customer accounts only. Administrator privileges are isolated.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-3 p-1 bg-[#141418] border border-white/10 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setErrorMsg(null);
            }}
            className={`py-2 text-xs font-medium rounded-md transition-colors ${
              tab === 'login' ? 'bg-[#D4AF37] text-[#0B0B0D]' : 'text-[#9E998E] hover:text-[#F5F2EB]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setErrorMsg(null);
            }}
            className={`py-2 text-xs font-medium rounded-md transition-colors ${
              tab === 'register' ? 'bg-[#D4AF37] text-[#0B0B0D]' : 'text-[#9E998E] hover:text-[#F5F2EB]'
            }`}
          >
            Register
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('reset');
              setErrorMsg(null);
            }}
            className={`py-2 text-xs font-medium rounded-md transition-colors ${
              tab === 'reset' ? 'bg-[#D4AF37] text-[#0B0B0D]' : 'text-[#9E998E] hover:text-[#F5F2EB]'
            }`}
          >
            Forgot Password
          </button>
        </div>

        <div className="p-7 rounded-2xl bg-[#141418] border border-white/10">
          <form
            onSubmit={
              tab === 'login' ? handleLogin : tab === 'register' ? handleRegister : handleReset
            }
            className="space-y-4"
          >
            {tab === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ananya Sharma"
                    className="w-full px-3.5 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Phone Number</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98..."
                    className="w-full px-3.5 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#9E998E] mb-1.5">
                {tab === 'reset' ? 'New Password' : 'Password'}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-3.5 pr-10 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9E998E] hover:text-[#F5F2EB]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {tab !== 'login' && (
                <p className="text-[11px] text-[#9E998E] mt-1.5">
                  Requires 8+ chars, uppercase, lowercase, number, and special character.
                </p>
              )}
            </div>

            {tab !== 'login' && (
              <div>
                <label className="block text-xs font-medium text-[#9E998E] mb-1.5">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            )}

            {tab === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#9E998E] mb-1.5">
                  Referral Code (Optional — 75 Welcome Pts)
                </label>
                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  placeholder="e.g. AARAV-HHB"
                  className="w-full px-3.5 py-2.5 bg-[#0B0B0D] border border-white/15 rounded-lg text-sm font-mono text-[#F5F2EB] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-lg bg-red-950/50 border border-red-500/40 text-xs text-red-200">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-5 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] disabled:opacity-60 transition-colors"
            >
              {submitting
                ? 'Processing...'
                : tab === 'login'
                ? 'Sign In'
                : tab === 'register'
                ? 'Create Account'
                : 'Update Password'}
            </button>
          </form>
        </div>

        {/* Sample Account Quick-Fill for Verification */}
        <div className="p-5 rounded-2xl bg-[#141418] border border-white/10 space-y-3">
          <div className="flex items-center gap-2 text-xs text-[#D4AF37] font-medium">
            <KeyRound className="w-4 h-4" />
            <span>Sample Accounts (Local Browser Persistence Mode)</span>
          </div>
          <p className="text-xs text-[#9E998E]">
            Test customer ordering or administrator operations with one click:
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={fillDemoCustomer}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-white/15 text-xs text-[#F5F2EB] hover:border-[#D4AF37]"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Customer Login</span>
            </button>
            <button
              type="button"
              onClick={fillDemoAdmin}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-[#D4AF37]/40 text-xs text-[#D4AF37] hover:bg-[#D4AF37]/10"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin Login</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
