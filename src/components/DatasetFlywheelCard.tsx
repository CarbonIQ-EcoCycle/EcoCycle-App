'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Database,
  RefreshCw,
  CheckCircle2,
  CloudOff,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import {
  fetchDatasetProgress,
  flushPendingDatasetSamples,
  getPendingDatasetCount,
  type DatasetProgressStats,
} from '@/lib/datasetCollector';

interface DatasetFlywheelCardProps {
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  refreshSignal?: number;
  lastCaptureNote?: string | null;
}

export default function DatasetFlywheelCard({
  enabled,
  onToggle,
  refreshSignal = 0,
  lastCaptureNote,
}: DatasetFlywheelCardProps) {
  const [stats, setStats] = useState<DatasetProgressStats | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const loadState = useCallback(async () => {
    const [pending, remote] = await Promise.all([
      getPendingDatasetCount(),
      fetchDatasetProgress(),
    ]);
    setPendingCount(pending);
    if (remote) setStats(remote);
  }, []);

  const handleSync = useCallback(async () => {
    setSyncing(true);
    try {
      await flushPendingDatasetSamples();
      await loadState();
    } finally {
      setSyncing(false);
    }
  }, [loadState]);

  useEffect(() => {
    void handleSync();
  }, [handleSync, refreshSignal]);

  useEffect(() => {
    const onOnline = () => void handleSync();
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [handleSync]);

  const totalGoal = (stats?.targetPerClass ?? 300) * 11;
  const totalSamples = stats?.total ?? 0;
  const overallPct = Math.min(100, Math.round((totalSamples / totalGoal) * 100));

  return (
    <section className="rounded-2xl border border-[#D6D3CD] bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#111317] text-[#F59E0B]">
            <Database className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-[#111317]">
                Phase 2 Custom AI Flywheel
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F59E0B]/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#111317]">
                <Sparkles className="h-2.5 w-2.5" />
                17-Class Dataset
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[#57534E]">
              Auto-saves 512px anonymized thumbnails &amp; verified labels to train EcoCycle&apos;s offline model.
            </p>
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#F7F6F2] px-3 py-1.5 text-xs font-semibold text-[#111317] ring-1 ring-[#D6D3CD]">
          <input id="eco-datasetflywheelcard-input" name="eco-datasetflywheelcard-input"
            type="checkbox"
            checked={enabled}
            onChange={(e) => onToggle(e.target.checked)}
            className="h-3.5 w-3.5 accent-[#D97706]"
          />
          <span>{enabled ? 'Auto-Save On' : 'Paused'}</span>
        </label>
      </div>

      {stats?.setupNeeded && (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
          Run <code className="font-mono font-bold">supabase/phase2_dataset.sql</code> in Supabase SQL Editor once to activate cloud storage. Samples stay queued offline until then.
        </p>
      )}

      <div className="mt-3.5 grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-[#F7F6F2] px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#57534E]">
            Labeled Photos
          </p>
          <p className="mt-0.5 text-base font-extrabold text-[#111317]">
            {totalSamples}
            <span className="ml-1 text-[11px] font-medium text-[#57534E]">
              / {totalGoal}
            </span>
          </p>
        </div>

        <div className="rounded-xl bg-[#F7F6F2] px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#57534E]">
            Corrections
          </p>
          <p className="mt-0.5 text-base font-extrabold text-[#D97706]">
            {stats?.corrected ?? 0}
          </p>
        </div>

        <div className="rounded-xl bg-[#F7F6F2] px-3 py-2">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#57534E]">
            Offline Queue
          </p>
          <div className="mt-0.5 flex items-center gap-1.5">
            {pendingCount > 0 ? (
              <CloudOff className="h-3.5 w-3.5 text-amber-600" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-[#D97706]" />
            )}
            <span className="text-base font-extrabold text-[#111317]">
              {pendingCount}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3">
        <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-[#57534E]">
          <span>Custom Model Readiness</span>
          <span className="text-[#111317]">{overallPct}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-[#E7E5E0]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#D97706] to-[#111317] transition-all duration-500"
            style={{ width: `${Math.max(overallPct, totalSamples > 0 ? 3 : 0)}%` }}
          />
        </div>
      </div>

      {lastCaptureNote && (
        <p className="mt-2.5 rounded-lg bg-[#F59E0B]/35 px-2.5 py-1.5 text-[11px] font-semibold text-[#111317]">
          {lastCaptureNote}
        </p>
      )}

      <div className="mt-3 flex items-center justify-between border-t border-[#E7E5E0] pt-2.5">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#D97706] hover:text-[#111317]"
        >
          {expanded ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" />
              Hide class breakdown
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" />
              View 17-class counts
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => void handleSync()}
          disabled={syncing}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#F7F6F2] px-2.5 py-1 text-xs font-semibold text-[#111317] ring-1 ring-[#D6D3CD] transition hover:bg-[#F59E0B]/40 disabled:opacity-60"
        >
          <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
          {syncing ? 'Syncing...' : 'Sync Queue'}
        </button>
      </div>

      {expanded && stats && Object.keys(stats.byClass).length > 0 && (
        <div className="mt-3 grid gap-2 border-t border-[#E7E5E0] pt-3 sm:grid-cols-2">
          {Object.entries(stats.byClass).map(([cls, count]) => {
            const pct = Math.min(
              100,
              Math.round((count / (stats.targetPerClass || 300)) * 100)
            );
            return (
              <div key={cls} className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="truncate font-semibold text-[#111317]">
                    {cls.replaceAll('_', ' ')}
                  </span>
                  <span className="font-mono text-[#57534E]">
                    {count}/{stats.targetPerClass}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E7E5E0]">
                  <div
                    className="h-full rounded-full bg-[#D97706]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
