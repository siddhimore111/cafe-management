import React, { useState } from 'react';
import { Info, ChevronDown, ChevronUp, Layers, CheckCircle2, Clock } from 'lucide-react';

interface ModulePrototypeBannerProps {
  moduleName: 'Hotel PMS' | 'Mess & Tiffin';
  industryType: 'HOTEL' | 'MESS';
  plannedVersion?: string;
}

export const ModulePrototypeBanner: React.FC<ModulePrototypeBannerProps> = ({
  moduleName,
  industryType,
  plannedVersion = 'Phase 8',
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className="mb-6 rounded-xl border border-[#E9E9E7] bg-[#FBFBFA] p-4 rounded-lg shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EBF1FA] text-[#3366CC]">
            <Info className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-[#37352F]">
                {moduleName} — Prototype Preview Mode
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F1F1EF] px-2 py-0.5 text-xs font-medium text-[#787774]">
                <Clock className="h-3 w-3" />
                Backend Planned for {plannedVersion}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#787774] leading-relaxed">
              Displaying local mock fixtures for user workflow testing. Live database persistence for {industryType === 'HOTEL' ? 'room reservations and guest folios' : 'meal subscriptions and tiffin dispatches'} is in roadmap development. Live write operations do not alter server data.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start flex-wrap">
          <button
            type="button"
            onClick={() => {
              localStorage.setItem('ajalkar_industry', 'CAFE');
              window.location.href = '/cafe/dashboard';
            }}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold text-white transition-all shadow-sm"
            style={{ backgroundColor: '#C18553' }}
          >
            <span>☕ Go to Cafe POS & Web</span>
            <span>→</span>
          </button>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E9E9E7] bg-white px-2.5 py-1.5 text-xs font-medium text-[#37352F] hover:bg-[#F7F7F5] transition-colors"
          >
            <Layers className="h-3 w-3 text-[#3366CC]" />
            <span>{isExpanded ? 'Hide Scope' : 'Scope'}</span>
            {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="mt-3 border-t border-[#E9E9E7] pt-3 text-xs text-[#37352F]">
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg bg-white/60 p-2.5">
              <div className="flex items-center gap-1.5 font-medium text-slate-800">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                <span>Production-Connected Engine (Active)</span>
              </div>
              <p className="mt-1 text-slate-600">
                Cafe & Restaurant POS, KOTs, multi-business isolation, authoritative GST calculation, and idempotent payment settlement are 100% database-backed.
              </p>
            </div>
            <div className="rounded-lg bg-white/60 p-2.5">
              <div className="flex items-center gap-1.5 font-medium text-amber-900">
                <Clock className="h-3.5 w-3.5 text-amber-600" />
                <span>{moduleName} Engine (Target: {plannedVersion})</span>
              </div>
              <p className="mt-1 text-amber-800/80">
                {industryType === 'HOTEL'
                  ? 'Upcoming: Room rates, check-in/out lifecycle, folio charge aggregation, and keycard integration.'
                  : 'Upcoming: Recurring plan billing, dietary preferences, driver route optimization, and biometric punch.'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
