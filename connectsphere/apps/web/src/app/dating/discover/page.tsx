// ============================================================================
// ConnectSphere - Dating Swipe/Discover Page
// ============================================================================

'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { datingApi } from '@/lib/api/client';
import { loadTokens } from '@/lib/api/client';

interface Candidate {
  userId: string;
  user: { id: string; username: string; displayName: string; profilePhoto: string | null };
  photos: { id: string; url: string; thumbnailUrl: string | null; isPrimary: boolean }[];
  bio: string | null;
  age: number | null;
  city: string | null;
  occupation: string | null;
  interests: string[];
  matchScore: number;
  matchReasons: string[];
  completionScore: number;
}

export default function DiscoverPage() {
  const router = useRouter();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [animating, setAnimating] = useState(false);
  const [showMatch, setShowMatch] = useState(false);
  const [matchUser, setMatchUser] = useState<any>(null);
  const [dailyStats, setDailyStats] = useState({ swipesRemaining: 50, superLikesRemaining: 3 });
  const cardRef = useRef<HTMLDivElement>(null);
  const [startX, setStartX] = useState(0);
  const [offsetX, setOffsetX] = useState(0);
  const [likeOpacity, setLikeOpacity] = useState(0);
  const [nopeOpacity, setNopeOpacity] = useState(0);

  useEffect(() => {
    const tokens = loadTokens();
    const user = localStorage.getItem('user');
    if (!tokens || !user) {
      router.push('/auth/login');
      return;
    }
    loadCandidates();
    loadStats();
  }, [router]);

  const loadCandidates = async () => {
    try {
      const res = await datingApi.getCandidates({ limit: 20 });
      setCandidates(res.data.data || []);
    } catch (err) {
      console.error('Failed to load candidates', err);
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const res = await datingApi.getDailyStats();
      setDailyStats(res.data.data);
    } catch (err) {
      console.error('Failed to load stats', err);
    }
  };

  const handleSwipe = useCallback(async (direction: 'LEFT' | 'RIGHT' | 'SUPER_LIKE') => {
    if (animating || candidates.length === 0) return;
    setAnimating(true);

    const current = candidates[currentIndex];
    
    try {
      const res = await datingApi.swipe(current.userId, direction);
      
      if (res.data.data?.matched) {
        setMatchUser(current.user);
        setShowMatch(true);
      }

      if (direction === 'LEFT') {
        setOffsetX(-500);
      } else {
        setOffsetX(500);
      }

      setTimeout(() => {
        setOffsetX(0);
        setLikeOpacity(0);
        setNopeOpacity(0);
        if (currentIndex < candidates.length - 1) {
          setCurrentIndex((prev) => prev + 1);
        } else {
          loadCandidates();
          setCurrentIndex(0);
        }
        setAnimating(false);
      }, 300);
    } catch (err) {
      setAnimating(false);
    }
  }, [animating, candidates, currentIndex]);

  const handleTouchStart = (e: React.TouchEvent) => {
    setStartX(e.touches[0].clientX);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const diff = e.touches[0].clientX - startX;
    setOffsetX(diff);
    setLikeOpacity(Math.min(diff / 150, 1));
    setNopeOpacity(Math.min(-diff / 150, 1));
  };

  const handleTouchEnd = () => {
    if (offsetX > 100) handleSwipe('RIGHT');
    else if (offsetX < -100) handleSwipe('LEFT');
    else setOffsetX(0);
    setLikeOpacity(0);
    setNopeOpacity(0);
  };

  const current = candidates[currentIndex];

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-white via-purple-50 to-pink-50 dark:from-gray-950 dark:via-gray-900">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">Finding matches for you...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-purple-50 to-pink-50 dark:from-gray-950 dark:via-gray-900">
      {/* Top Bar */}
      <nav className="glass border-b border-gray-200/50 dark:border-gray-800/50">
        <div className="max-w-lg mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/dating/matches" className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
          </Link>
          <div className="text-center">
            <h1 className="font-bold text-gradient text-lg">Discover</h1>
            <p className="text-xs text-gray-400">{dailyStats.swipesRemaining} swipes left</p>
          </div>
          <Link href="/dating/search" className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
          </Link>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-lg mx-auto px-4 pt-6 pb-24">
        {candidates.length === 0 || !current ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">🔍</div>
            <h2 className="text-xl font-semibold mb-2">No more profiles</h2>
            <p className="text-gray-500 mb-6">Check back later or adjust your filters</p>
            <button onClick={loadCandidates} className="btn-primary">
              Refresh
            </button>
          </div>
        ) : (
          <>
            {/* Swipe Card */}
            <div
              ref={cardRef}
              className="swipe-card mx-auto cursor-grab active:cursor-grabbing select-none"
              style={{
                transform: `translateX(${offsetX}px) rotate(${offsetX * 0.05}deg)`,
                transition: animating ? 'none' : 'transform 0.3s ease',
              }}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onMouseDown={(e) => { setStartX(e.clientX); }}
              onMouseMove={(e) => {
                if (e.buttons !== 1) return;
                const diff = e.clientX - startX;
                setOffsetX(diff);
                setLikeOpacity(Math.min(diff / 150, 1));
                setNopeOpacity(Math.min(-diff / 150, 1));
              }}
              onMouseUp={() => {
                if (offsetX > 100) handleSwipe('RIGHT');
                else if (offsetX < -100) handleSwipe('LEFT');
                else setOffsetX(0);
                setLikeOpacity(0);
                setNopeOpacity(0);
              }}
              onMouseLeave={() => {
                if (Math.abs(offsetX) < 100) setOffsetX(0);
              }}
            >
              {/* Background Gradient */}
              <div className="absolute inset-0 bg-gradient-to-br from-purple-400 to-pink-400" />

              {/* Photo */}
              <div
                className="absolute inset-0 bg-cover bg-center"
                style={{
                  backgroundImage: `url(${current.photos?.[0]?.url || current.user.profilePhoto || '/placeholder.jpg'})`,
                }}
              />

              {/* Like Overlay */}
              <div
                className="absolute top-8 right-8 bg-green-500 text-white px-6 py-2 rounded-xl text-2xl font-bold rotate-12 border-4 border-white shadow-xl"
                style={{ opacity: likeOpacity }}
              >
                LIKE
              </div>

              {/* Nope Overlay */}
              <div
                className="absolute top-8 left-8 bg-red-500 text-white px-6 py-2 rounded-xl text-2xl font-bold -rotate-12 border-4 border-white shadow-xl"
                style={{ opacity: nopeOpacity }}
              >
                NOPE
              </div>

              {/* Bottom Info */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-6 pt-20">
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-2xl font-bold text-white">
                    {current.user.displayName || current.user.username}
                  </h2>
                  {current.age && (
                    <span className="text-2xl text-white/80">{current.age}</span>
                  )}
                </div>
                {current.city && (
                  <p className="text-white/70 text-sm">📍 {current.city}</p>
                )}
                {current.occupation && (
                  <p className="text-white/70 text-sm">💼 {current.occupation}</p>
                )}
                {current.bio && (
                  <p className="text-white/60 text-sm mt-1 line-clamp-2">{current.bio}</p>
                )}
                {current.interests && current.interests.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {current.interests.slice(0, 5).map((interest, i) => (
                      <span key={i} className="px-2 py-0.5 bg-white/20 rounded-full text-xs text-white">
                        {interest}
                      </span>
                    ))}
                  </div>
                )}
                {current.matchReasons?.length > 0 && (
                  <div className="mt-2 text-xs text-green-300">
                    {current.matchScore > 50 && '🔥 '}
                    {current.matchReasons.join(' • ')}
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-center gap-4 mt-6">
              <button
                onClick={() => handleSwipe('LEFT')}
                className="w-16 h-16 bg-white dark:bg-gray-800 rounded-full shadow-lg flex items-center justify-center text-red-500 text-3xl hover:shadow-xl hover:scale-110 active:scale-95 transition-all border border-gray-200 dark:border-gray-700"
              >
                ✕
              </button>
              <button
                onClick={() => handleSwipe('SUPER_LIKE')}
                className="w-14 h-14 bg-blue-500 rounded-full shadow-lg flex items-center justify-center text-white text-2xl hover:shadow-xl hover:scale-110 active:scale-95 transition-all"
              >
                ⭐
              </button>
              <button
                onClick={() => handleSwipe('RIGHT')}
                className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full shadow-lg flex items-center justify-center text-white text-3xl hover:shadow-xl hover:scale-110 active:scale-95 transition-all"
              >
                ♥
              </button>
            </div>

            <p className="text-center text-xs text-gray-400 mt-2">
              Super Likes: {dailyStats.superLikesRemaining} remaining
            </p>
          </>
        )}
      </div>

      {/* Match Modal */}
      {showMatch && matchUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => setShowMatch(false)}>
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 max-w-sm w-full mx-4 text-center shadow-2xl animate-slide-up" onClick={(e) => e.stopPropagation()}>
            <div className="text-6xl mb-4">💞</div>
            <h2 className="text-3xl font-bold text-gradient mb-2">It's a Match!</h2>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              You matched with {matchUser.displayName || matchUser.username}
            </p>
            <div className="flex justify-center gap-2 mb-6">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-400 to-pink-400" />
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-400 to-pink-400" />
            </div>
            <div className="flex flex-col gap-3">
              <Link href="/dating/matches" className="btn-primary w-full">
                Send a Message
              </Link>
              <button
                onClick={() => { setShowMatch(false); loadStats(); }}
                className="btn-secondary w-full"
              >
                Keep Swiping
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}