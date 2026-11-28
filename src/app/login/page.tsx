'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { syncOfflineQueue } from '@/lib/offlineDb';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('ROAMING_COLLECTOR');
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email ?? null);
    });
  }, []);

  async function handleSignUp() {
    setMsg('Creating pilot account...');
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { role } }
    });
    if (error) return setMsg(error.message);
    setUserEmail(data.user?.email ?? null);
    setMsg(`Signed up as ${role}. Ready to sync!`);
  }

  async function handleSignIn() {
    setMsg('Signing in...');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return setMsg(error.message);
    setUserEmail(data.user?.email ?? null);
    try {
      const res = await syncOfflineQueue();
      setMsg(`Signed in. Synced ${res.syncedBatches} batch(es), ${res.syncedEvents} event(s).`);
    } catch (e: unknown) {
      setMsg(`Signed in (${e instanceof Error ? e.message : 'offline queue pending'}).`);
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    setUserEmail(null);
    setMsg('Signed out.');
  }

  return (
    <main className="mx-auto max-w-md p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Operator Sign-In</h1>
        <Link href="/" className="text-xs underline">Home</Link>
      </div>

      <p className="text-xs text-gray-600">
        Campus QR scanning (/scan) and the EPA dashboard (/dashboard) require zero sign-in.
        Sign in here for Roaming Collector manifests or Hub Weighbridge verification locks.
      </p>

      {userEmail ? (
        <div className="rounded-lg border p-4 space-y-3">
          <p className="text-sm">Signed in as <strong>{userEmail}</strong></p>
          <button
            onClick={handleSignOut}
            className="w-full rounded border py-2 text-sm font-semibold"
          >
            Sign Out
          </button>
        </div>
      ) : (
        <div className="rounded-lg border p-4 space-y-3">
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded border px-3 py-2 text-sm"
          />
          <input
            type="password"
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded border px-3 py-2 text-sm"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full rounded border px-3 py-2 text-sm"
          >
            <option value="ROAMING_COLLECTOR">Roaming Collector</option>
            <option value="HUB_WEIGHBRIDGE">Hub Weighbridge Attendant</option>
            <option value="HOUSEHOLD_AUDITOR">Household / Campus Auditor</option>
          </select>
          <div className="flex gap-2">
            <button
              onClick={handleSignIn}
              className="flex-1 rounded bg-black py-2 text-sm font-semibold text-white"
            >
              Sign In
            </button>
            <button
              onClick={handleSignUp}
              className="flex-1 rounded border py-2 text-sm font-semibold"
            >
              Create Account
            </button>
          </div>
        </div>
      )}

      {msg && <p className="text-xs font-medium text-blue-800">{msg}</p>}
    </main>
  );
}
