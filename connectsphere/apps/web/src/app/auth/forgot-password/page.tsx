'use client';

import { useState } from 'react';
import Link from 'next/link';
import { authApi } from '@/lib/api/client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-white via-purple-50 to-pink-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 p-4">
        <div className="w-full max-w-md">
          <div className="glass-card p-8 text-center">
            <div className="text-5xl mb-4">📧</div>
            <h2 className="text-2xl font-semibold mb-2">Check Your Email</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              If an account exists for {email}, you will receive a password reset link.
            </p>
            <Link href="/auth/login" className="btn-primary inline-block">Back to Login</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-white via-purple-50 to-pink-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-xl gradient-primary mx-auto mb-4" />
          <h1 className="text-3xl font-bold text-gradient">ConnectSphere</h1>
        </div>
        <div className="glass-card p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <h2 className="text-2xl font-semibold">Forgot Password</h2>
            <p className="text-gray-500 dark:text-gray-400 -mt-3">Enter your email and we'll send you a reset link</p>

            {error && <div className="bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 p-3 rounded-xl text-sm">{error}</div>}

            <div>
              <label className="block text-sm font-medium mb-2">Email Address</label>
              <input type="email" className="input-field" placeholder="you@example.com" value={email}
                onChange={(e) => setEmail(e.target.value)} required />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>

            <p className="text-center text-sm text-gray-500">
              Remember your password?{' '}
              <Link href="/auth/login" className="text-purple-600 dark:text-purple-400 font-medium hover:underline">Sign In</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}