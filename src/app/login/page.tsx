'use client';

import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  LogIn,
  UserPlus,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  UserCheck,
} from 'lucide-react';
import { getBrowserSupabase } from '@/lib/supabaseClient';

type EcoRole =
  | 'HOUSEHOLD_AUDITOR'
  | 'ROAMING_COLLECTOR'
  | 'HUB_WEIGHBRIDGE'
  | 'EPA_VIEWER';

const ROLES: { id: EcoRole; label: string; desc: string }[] = [
  {
    id: 'HOUSEHOLD_AUDITOR',
    label: 'Household / Campus Auditor',
    desc: 'Scan recyclables, log post-EPS packs, and list pickups.',
  },
  {
    id: 'ROAMING_COLLECTOR',
    label: 'Roaming Collector',
    desc: 'Confirm gate pickups and seal homogeneous stream manifests.',
  },
  {
    id: 'HUB_WEIGHBRIDGE',
    label: 'Hub Weighbridge Attendant',
    desc: 'Lock Stage-2 bulk scale weights with ±15% mass balance.',
  },
  {
    id: 'EPA_VIEWER',
    label: 'EPA / Policy Reviewer',
    desc: 'Inspect PII-free substitution mix and calibrated PM2.5.',
  },
];

const ZONES = ['UG_LEGON', 'MADINA', 'EAST_LEGON', 'OSU', 'ACCRA_CENTRAL'];

export default function LoginPage() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<EcoRole>('ROAMING_COLLECTOR');
  const [zoneCode, setZoneCode] = useState('UG_LEGON');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<{
    id: string;
    email: string;
    role: string;
    zone: string;
  } | null>(null);

  useEffect(() => {
    async function loadSession() {
      const supabase = getBrowserSupabase();
      if (!supabase) return;
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('role, zone_code')
        .eq('id', data.user.id)
        .maybeSingle();

      setCurrentUser({
        id: data.user.id,
        email: data.user.email ?? 'Signed-in Operator',
        role: profile?.role ?? 'HOUSEHOLD_AUDITOR',
        zone: profile?.zone_code ?? 'UG_LEGON',
      });
    }
    void loadSession();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const supabase = getBrowserSupabase();
    if (!supabase) {
      setErrorMsg('Supabase environment variables are not configured on this deployment.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { role, zone_code: zoneCode },
          },
        });
        if (error) throw new Error(error.message || 'Sign-up failed');

        const user = data.user;
        if (user) {
          await supabase.from('profiles').upsert(
            { id: user.id, role, zone_code: zoneCode },
            { onConflict: 'id' }
          );
          setCurrentUser({
            id: user.id,
            email: user.email ?? email.trim(),
            role,
            zone: zoneCode,
          });
        }
        setSuccessMsg(
          `Account ready as ${role.replaceAll('_', ' ')}. You can now use Collector and Hub routes.`
        );
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw new Error(error.message || 'Invalid email or password');

        if (data.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('role, zone_code')
            .eq('id', data.user.id)
            .maybeSingle();

          setCurrentUser({
            id: data.user.id,
            email: data.user.email ?? email.trim(),
            role: profile?.role ?? 'HOUSEHOLD_AUDITOR',
            zone: profile?.zone_code ?? 'UG_LEGON',
          });
        }
        setSuccessMsg('Signed in cleanly. Role permissions are now active.');
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Authentication request failed.'
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSignOut() {
    const supabase = getBrowserSupabase();
    if (!supabase) return;
    await supabase.auth.signOut();
    setCurrentUser(null);
    setSuccessMsg('Signed out.');
  }

  return (
    <div className="mx-auto max-w-lg space-y-5">
      {/* Brand Hero */}
      <section className="rounded-3xl bg-[#111317] p-6 text-white shadow-md">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#F59E0B]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Role-Based Access • Supabase RLS
        </span>
        <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight">
          EcoCycle Operator Sign In
        </h1>
        <p className="mt-1 text-xs leading-relaxed text-white/80">
          Household scanning works with zero sign-up. Sign in to manage roaming collector manifests or lock Stage-2 hub weighbridge batches.
        </p>
      </section>

      {/* Active Session Card */}
      {currentUser && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D97706]/40 bg-[#F59E0B]/25 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#111317] text-[#F59E0B]">
              <UserCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#111317]">{currentUser.email}</p>
              <p className="text-[11px] font-semibold text-[#D97706]">
                {currentUser.role.replaceAll('_', ' ')} • {currentUser.zone}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D6D3CD] bg-white px-3 py-2 text-xs font-bold text-[#111317] hover:bg-[#F7F6F2]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </section>
      )}

      {/* Auth Form Card */}
      <section className="rounded-2xl border border-[#D6D3CD] bg-white p-5 shadow-sm">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F7F6F2] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('signin');
              setErrorMsg(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              mode === 'signin'
                ? 'bg-[#111317] text-white shadow-xs'
                : 'text-[#57534E] hover:text-[#111317]'
            }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              setErrorMsg(null);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
              mode === 'signup'
                ? 'bg-[#111317] text-white shadow-xs'
                : 'text-[#57534E] hover:text-[#111317]'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Create Pilot Account
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="auth-email"
              className="text-xs font-bold uppercase tracking-wider text-[#57534E]"
            >
              Email Address
            </label>
            <input name="auth-email"
              id="auth-email"
              type="email"
              required
              placeholder="operator@ecocycle.gh"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#D6D3CD] bg-white px-3.5 py-2.5 text-sm font-medium text-[#111317] focus:border-[#D97706] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="auth-password"
              className="text-xs font-bold uppercase tracking-wider text-[#57534E]"
            >
              Password
            </label>
            <input name="auth-password"
              id="auth-password"
              type="password"
              required
              minLength={6}
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#D6D3CD] bg-white px-3.5 py-2.5 text-sm font-medium text-[#111317] focus:border-[#D97706] focus:outline-none"
            />
          </div>

          {mode === 'signup' && (
            <>
              <div className="space-y-2">
                <span className="block text-xs font-bold uppercase tracking-wider text-[#57534E]">
                  Select Database Role
                </span>
                <div className="grid gap-2">
                  {ROLES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setRole(item.id)}
                      className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                        role === item.id
                          ? 'border-[#D97706] bg-[#F59E0B]/30'
                          : 'border-[#D6D3CD] bg-[#F7F6F2]/60 hover:border-[#D97706]'
                      }`}
                    >
                      <p className="text-xs font-bold text-[#111317]">{item.label}</p>
                      <p className="mt-0.5 text-[11px] text-[#57534E]">{item.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="auth-zone"
                  className="text-xs font-bold uppercase tracking-wider text-[#57534E]"
                >
                  Assigned Pilot Zone
                </label>
                <select name="auth-zone"
                  id="auth-zone"
                  value={zoneCode}
                  onChange={(e) => setZoneCode(e.target.value)}
                  className="w-full rounded-xl border border-[#D6D3CD] bg-white px-3.5 py-2.5 text-sm font-semibold text-[#111317] focus:border-[#D97706] focus:outline-none"
                >
                  {ZONES.map((z) => (
                    <option key={z} value={z}>
                      {z.replaceAll('_', ' ')}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-[#D97706]/30 bg-[#F59E0B]/30 p-3 text-xs font-semibold text-[#111317]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D97706] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#27272A] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : mode === 'signup' ? (
              'Create Account & Activate Role'
            ) : (
              'Sign In to Workspace'
            )}
          </button>
        </form>
      </section>
    </div>
  );
}
