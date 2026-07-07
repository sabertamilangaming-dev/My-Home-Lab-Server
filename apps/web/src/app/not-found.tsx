'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Home, Search } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-950 p-4">
      <div className="absolute inset-0 overflow-hidden">
        <div className="animated-gradient absolute -top-40 right-20 h-80 w-80 rounded-full opacity-20 blur-3xl" />
        <div className="animated-gradient absolute -bottom-40 left-20 h-80 w-80 rounded-full opacity-20 blur-3xl" />
      </div>
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="glass relative z-10 w-full max-w-md rounded-2xl p-8 text-center"
      >
        <div className="mb-6 flex justify-center">
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-primary-500/10">
            <Search className="h-12 w-12 text-primary-400" />
          </div>
        </div>
        <h1 className="mb-2 text-7xl font-bold text-primary-400">404</h1>
        <h2 className="mb-4 text-xl font-semibold text-surface-100">Page Not Found</h2>
        <p className="mb-8 text-surface-400">
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-primary-700"
        >
          <Home className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </motion.div>
    </div>
  );
}
