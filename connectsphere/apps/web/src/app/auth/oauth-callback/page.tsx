'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { setTokens } from '@/lib/api/client';

export default function OAuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState('');

  useEffect(() => {
    try {
      const accessToken = searchParams.get('accessToken');
      const refreshToken = searchParams.get('refreshToken');
      const userParam = searchParams.get('user');

      if (!accessToken || !refreshToken) {
        setError('OAuth authentication failed. Missing tokens.');
        return;
      }

      setTokens(accessToken, refreshToken);
      if (userParam) {
        localStorage.setItem('user', userParam);
      }
      router.push('/dating/discover');
    } catch (err) {
      setError('Failed to complete OAuth sign in');
    }
  }, [router, searchParams]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-white via-purple-50 to-pink-50 dark:from-gray-950 dark:via-gray-900 p-4">
        <div className="glass-card p-8 text-center max-w-md">
          <div className="text-5xl mb-4">❌</div>
          <h2 className="text-2xl font-semibold mb-2">Authentication Failed</h2>
          <p className="text-gray-500 mb-4">{error}</p>
          <button onClick={() => router.push('/auth/login')} className="btn-primary">
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-white via-purple-50 to-pink-50 dark:from-gray-950 dark:via-gray-900">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-500">Completing sign in...</p>
      </div>
    </div>
  );
}