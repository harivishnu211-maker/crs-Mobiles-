import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lock, LogOut } from 'lucide-react';
import { PrimaryButton, SecondaryButton } from '../../components/UiPrimitives';
import { useAuth } from '../../contexts/AuthContext';
import { isFirebaseConfigured } from '../../services/firebase';

export function AdminLoginPage() {
  const {
    user,
    isCheckingAuth,
    unauthorizedEmail,
    signInWithEmail,
    sendResetEmail,
    signInWithGoogle,
    logout
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Enter your authorized admin email and password.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await signInWithEmail(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setError('Enter your admin email above first, then tap Forgot Password.');
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await sendResetEmail(email);
      setNotice(`Password reset link sent to ${email.trim()}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send password reset email.');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#111111] flex flex-col">
      <header className="border-b border-[#E5E5E5] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/crs-logo.png"
              alt="CRS Shopping Centre"
              className="h-11 w-11 rounded-lg border border-[#E5E5E5] bg-white object-contain"
            />
            <span className="text-base font-bold text-[#111111]">Private Admin Portal</span>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E5E5] px-3 py-2 text-xs font-semibold text-[#111111] hover:bg-[#F7F7F7]"
          >
            <ArrowLeft className="h-4 w-4" />
            Storefront
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md rounded-xl border border-[#E5E5E5] bg-white p-6 space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-[#111111]">CRS Shopping Centre Admin</h1>
            <p className="mt-1 text-sm text-[#666666]">
              Authorized shop owners only. No public registration is enabled.
            </p>
          </div>

          {!isFirebaseConfigured && (
            <div className="rounded-lg border border-[#E5E5E5] bg-[#F7F7F7] p-3 text-xs text-[#666666]">
              Configure Firebase Web credentials in <code className="font-mono">.env</code> to sign in.
            </div>
          )}

          {isCheckingAuth ? (
            <div className="py-8 text-center text-sm text-[#666666]">
              Verifying authorized admin session...
            </div>
          ) : user && unauthorizedEmail ? (
            <div className="space-y-4">
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <p className="font-bold">Access Denied</p>
                <p className="mt-1 text-xs">
                  {unauthorizedEmail} is not authorized to access CRS Shopping Centre records.
                </p>
              </div>
              <PrimaryButton type="button" onClick={logout} className="w-full">
                <LogOut className="h-4 w-4" />
                Sign Out & Switch Account
              </PrimaryButton>
            </div>
          ) : (
            <div className="space-y-4">
              <form onSubmit={handleEmailLogin} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Admin Email</label>
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@example.com"
                    className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Password</label>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-lg border border-[#E5E5E5] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                  />
                </div>

                {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
                {notice && <p className="text-xs font-semibold text-emerald-700">{notice}</p>}

                <PrimaryButton type="submit" disabled={busy || !isFirebaseConfigured} className="w-full">
                  <Lock className="h-4 w-4" />
                  {busy ? 'Signing in...' : 'Sign In'}
                </PrimaryButton>
              </form>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={busy || !isFirebaseConfigured}
                  className="text-xs font-semibold text-[#111111] underline underline-offset-4 hover:text-[#666666]"
                >
                  Forgot password?
                </button>
              </div>

              <div className="relative py-1">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-[#E5E5E5]" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-white px-2 text-[#666666]">or</span>
                </div>
              </div>

              <SecondaryButton
                type="button"
                onClick={handleGoogleLogin}
                disabled={busy || !isFirebaseConfigured}
                className="w-full"
              >
                Sign in with Google
              </SecondaryButton>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
