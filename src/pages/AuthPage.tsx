import React, { useState } from 'react';
import { Eye, EyeOff, MailCheck, ShieldCheck } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { validatePasswordStrength } from '../lib/crypto';
import { AppRoute } from '../components/Navbar';

interface AuthPageProps {
  onNavigate: (route: AppRoute) => void;
}

type AuthTab = 'login' | 'register' | 'reset';

export const AuthPage: React.FC<AuthPageProps> = ({ onNavigate }) => {
  const {
    signInWithGoogle,
    login,
    registerCustomer,
    resetPassword,
    firebaseUser,
    resendVerificationEmail,
    refreshAuthUser,
  } = useRestaurant();

  const [tab, setTab] = useState<AuthTab>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    const res = await signInWithGoogle();
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Google Sign-In failed.');
      return;
    }
    onNavigate(res.data?.role === 'ADMIN' ? 'admin' : 'account');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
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
    setInfoMsg(null);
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
    const res = await registerCustomer({ name, email, phone, password });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Registration failed.');
      return;
    }
    setInfoMsg(
      'Verification email sent. Please click the verification link in your inbox, then click Refresh Status below.'
    );
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    const res = await resetPassword(email);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Could not send reset email.');
      return;
    }
    setInfoMsg('Password reset instructions sent to your email.');
  };

  return (
    <div className="bg-[#0B0B0D] min-h-[85vh] py-14 px-4 flex items-center justify-center">
      <div className="max-w-md w-full space-y-6">
        <div className="text-center">
          <p className="text-xs tracking-[0.2em] uppercase text-[#D4AF37] font-medium">
            HARSH HIGHBAR Firebase Access
          </p>
          <h1 className="font-display text-3xl font-semibold text-[#F5F2EB] mt-2">
            {tab === 'login'
              ? 'Sign In to Your Account'
              : tab === 'register'
              ? 'Create Customer Account'
              : 'Reset Password'}
          </h1>
          <p className="text-xs text-[#9E998E] mt-2">
            Sign in instantly with Google or your Firebase account. Administrator privileges are verified server-side.
          </p>
        </div>

        {/* Unverified Email Notice if logged in via Email/Password without verifying */}
        {firebaseUser && !firebaseUser.emailVerified && (
          <div className="p-4 rounded-xl bg-amber-950/40 border border-amber-500/40 space-y-3 text-xs text-amber-100">
            <div className="flex items-center gap-2 font-semibold text-[#D4AF37]">
              <MailCheck className="w-4 h-4" />
              <span>Email Verification Required</span>
            </div>
            <p>
              Signed in as {firebaseUser.email}, but email verification is pending. Verify your inbox link to unlock orders, reservations, and reviews.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  await refreshAuthUser();
                }}
                className="px-3 py-1.5 bg-[#D4AF37] text-[#0B0B0D] font-semibold rounded-md"
              >
                I Verified My Email
              </button>
              <button
                type="button"
                onClick={() => resendVerificationEmail()}
                className="px-3 py-1.5 border border-white/20 rounded-md text-[#F5F2EB]"
              >
                Resend Link
              </button>
            </div>
          </div>
        )}

        {/* Primary Google Sign-In */}
        <div className="p-6 rounded-2xl bg-[#141418] border border-[#D4AF37]/35 space-y-4">
          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleLogin}
            className="w-full py-3 px-5 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B] disabled:opacity-60 transition-colors flex items-center justify-center gap-2.5"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>
          <p className="text-[11px] text-[#9E998E] text-center flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Instant verified sign-in for Guests &amp; HARSH HIGHBAR Admins</span>
          </p>
        </div>

        {/* Email / Password Tabs */}
        <div className="grid grid-cols-3 p-1 bg-[#141418] border border-white/10 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`py-2 text-xs font-medium rounded-md transition-colors ${
              tab === 'login' ? 'bg-[#D4AF37] text-[#0B0B0D]' : 'text-[#9E998E] hover:text-[#F5F2EB]'
            }`}
          >
            Email Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setErrorMsg(null);
              setInfoMsg(null);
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
              setInfoMsg(null);
            }}
            className={`py-2 text-xs font-medium rounded-md transition-colors ${
              tab === 'reset' ? 'bg-[#D4AF37] text-[#0B0B0D]' : 'text-[#9E998E] hover:text-[#F5F2EB]'
            }`}
          >
            Reset Password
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

            {tab !== 'reset' && (
              <div>
                <label className="block text-xs font-medium text-[#9E998E] mb-1.5">Password</label>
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
                {tab === 'register' && (
                  <p className="text-[11px] text-[#9E998E] mt-1.5">
                    Requires 8+ chars, uppercase, lowercase, number, and special character.
                  </p>
                )}
              </div>
            )}

            {tab === 'register' && (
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

            {errorMsg && (
              <div className="p-3 rounded-lg bg-red-950/50 border border-red-500/40 text-xs text-red-200 leading-relaxed">
                {errorMsg}
              </div>
            )}

            {infoMsg && (
              <div className="p-3 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-xs text-[#F5F2EB] leading-relaxed">
                {infoMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-5 border border-[#D4AF37]/50 text-[#D4AF37] font-semibold text-sm rounded-lg hover:bg-[#D4AF37]/10 disabled:opacity-60 transition-colors"
            >
              {submitting
                ? 'Connecting to Firebase...'
                : tab === 'login'
                ? 'Sign In with Email'
                : tab === 'register'
                ? 'Register Customer Account'
                : 'Send Password Reset Email'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
