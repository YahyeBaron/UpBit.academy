'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Logo from '@/components/logo';
import { ShieldCheck, Lock, User, ArrowRight, AlertCircle } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      router.push('/admin');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Invalid admin credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050914] text-white flex flex-col items-center justify-center p-4 selection:bg-[#A8D8FF] selection:text-[#050914] font-sans relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#A8D8FF]/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="w-full max-w-md space-y-6 relative z-10">
        <div className="text-center space-y-2">
          <div className="flex justify-center mb-3">
            <Logo variant="card" imageSize={52} />
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#A8D8FF]/15 border border-[#A8D8FF]/30 text-xs font-extrabold text-[#A8D8FF] uppercase tracking-wider">
            <ShieldCheck size={14} /> BitScholar Studio Admin Gateway
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white">Administrator Portal</h1>
          <p className="text-xs text-white/70">
            Sign in with authorized database credentials to manage courses and platform content.
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-[#A8D8FF]/10 border border-[#A8D8FF]/25 text-xs text-[#A8D8FF] flex items-start gap-2.5">
          <Lock size={16} className="shrink-0 text-[#A8D8FF] mt-0.5" />
          <div>
            <strong className="block font-bold text-white">Registration Restricted</strong>
            New admin registration is strictly disabled. Only existing accounts in the database are allowed access.
          </div>
        </div>

        <form onSubmit={handleSubmit} className="rounded-3xl border border-[#A8D8FF]/20 bg-[#0A1124] p-7 backdrop-blur-xl space-y-5 shadow-2xl">
          {error && (
            <div className="p-3.5 rounded-xl bg-[#FF4D5A]/15 border border-[#FF4D5A]/35 text-xs text-[#FF4D5A] font-semibold flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0 text-[#FF4D5A]" />
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-white/75 mb-2 flex items-center gap-1.5">
              <User size={13} className="text-[#A8D8FF]" /> Admin Username / Email
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter admin username or email"
              className="w-full px-4 py-3 rounded-xl bg-[#050914] border border-[#A8D8FF]/25 text-white text-sm focus:outline-none focus:border-[#A8D8FF] transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-white/75 mb-2 flex items-center gap-1.5">
              <Lock size={13} className="text-[#A8D8FF]" /> Master Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl bg-[#050914] border border-[#A8D8FF]/25 text-white text-sm font-mono focus:outline-none focus:border-[#A8D8FF] transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-6 rounded-2xl bg-[#FF4D5A] hover:bg-[#E63B48] text-white font-extrabold text-sm shadow-xl shadow-[#FF4D5A]/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
          >
            {loading ? 'Authenticating...' : 'Sign In to BitScholar Studio'}
            <ArrowRight size={16} />
          </button>
        </form>

        <div className="text-center">
          <Link href="/dashboard" className="text-xs text-[#A8D8FF]/75 hover:text-white font-semibold transition-colors">
            ← Return to Student Learner Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
