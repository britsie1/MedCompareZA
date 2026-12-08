import { Info } from 'lucide-react';
import type { PlanYear } from '../types/medicalAid';

interface DisclaimerFooterProps {
  planYear: PlanYear;
}

export function DisclaimerFooter({ planYear }: DisclaimerFooterProps) {
  return (
    <footer className="mt-10 border-t border-slate-200 bg-white py-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:text-sm dark:text-slate-400">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" />
          <p className="leading-relaxed">
            <strong className="font-bold text-slate-800 dark:text-slate-200">
              {planYear} South African Scheme Data:
            </strong>{' '}
            {planYear === 2027
              ? 'Figures reflect published 2027 contribution tables effective 1 January 2027 across all six schemes (Discovery Health, Bonitas, Momentum, Bestmed, Medihelp & Fedhealth, subject to final CMS registration). Includes newly launched 2027 options (Discovery Active Core, Fedhealth sureFED Essential & sureFED Plus) and the consolidation of Bonitas Standard Select into Standard.'
              : 'Figures reflect published 2026 base contribution tables (Discovery Health effective 1 April 2026; Bonitas, Momentum, Bestmed, Medihelp & Fedhealth effective 1 January 2026).'}
            {' '}Income-based plans require verified proof of monthly household income.
          </p>
        </div>
        <p className="text-slate-600 sm:max-w-xs sm:text-right lg:max-w-sm dark:text-slate-400">
          Informational comparison only (not FAIS financial advice). Confirm final benefit schedules with an accredited broker or scheme brochure.
        </p>
      </div>
    </footer>
  );
}
