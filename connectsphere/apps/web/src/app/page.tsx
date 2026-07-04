// ============================================================================
// ConnectSphere - Landing Page
// ============================================================================

import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-white via-purple-50 to-pink-50 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950">
      {/* Navigation */}
      <nav className="glass border-b border-gray-200/50 dark:border-gray-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg gradient-primary" />
              <span className="text-xl font-bold text-gradient">ConnectSphere</span>
            </div>
            <div className="flex items-center gap-4">
              <Link
                href="/auth/login"
                className="text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white font-medium transition"
              >
                Log In
              </Link>
              <Link
                href="/auth/register"
                className="btn-primary text-sm"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 lg:py-32">
          <div className="text-center max-w-4xl mx-auto">
            <h1 className="text-5xl lg:text-7xl font-bold tracking-tight mb-6">
              Connect,{' '}
              <span className="text-gradient">Date</span>,{' '}
              <span className="text-gradient">Create</span>,{' '}
              <span className="text-gradient">Share</span>
            </h1>
            <p className="text-xl text-gray-600 dark:text-gray-300 mb-10 max-w-2xl mx-auto">
              The all-in-one platform for meaningful connections — dating, family networks,
              creator content, and real-time communication.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/auth/register" className="btn-primary text-lg px-10 py-4">
                Join ConnectSphere
              </Link>
              <Link href="/auth/login" className="btn-secondary text-lg px-10 py-4">
                Sign In
              </Link>
            </div>
          </div>
        </div>

        {/* Decorative gradient blobs */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] opacity-20 dark:opacity-10 pointer-events-none">
          <div className="absolute inset-0 bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-500 rounded-full blur-3xl" />
        </div>
      </section>

      {/* Features Section */}
      <section className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, index) => (
            <div
              key={index}
              className="glass-card p-6 card-hover"
            >
              <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center text-2xl mb-4">
                {feature.icon}
              </div>
              <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
              <p className="text-gray-600 dark:text-gray-400 text-sm">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-gray-800 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm text-gray-500">
          <p>&copy; {new Date().getFullYear()} ConnectSphere. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

const features = [
  {
    icon: '💞',
    title: 'Smart Dating',
    description: 'Intelligent matching with swipe-based discovery and compatibility scoring.',
  },
  {
    icon: '👨‍👩‍👧‍👦',
    title: 'Family Network',
    description: 'Build your family tree, share moments, and stay connected with loved ones.',
  },
  {
    icon: '🎬',
    title: 'Creator Hub',
    description: 'Upload, share, and monetize your content. Join the creator economy.',
  },
  {
    icon: '💬',
    title: 'Real-time Chat',
    description: 'Messaging, voice & video calls with crystal clear quality.',
  },
];