"use client";

import { useState } from "react";

export interface DismissibleStatusAlertsProps {
  className?: string;
}

/** Display a row of three status alerts that can be dismissed individually. */
export function DismissibleStatusAlerts({
  className,
}: DismissibleStatusAlertsProps) {
  const [showSuccess, setShowSuccess] = useState<boolean>(true);
  const [showWarning, setShowWarning] = useState<boolean>(true);
  const [showError, setShowError] = useState<boolean>(true);

  return (
    <div className={className}>
      <div className="flex flex-row gap-2 items-center">
        {String(showSuccess) === "true" ? (
          <div className="border border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100 rounded-lg p-6 sm:p-8 flex flex-row justify-between items-center">
            {"Success! Your operation completed."}
            <button
              className="inline-flex items-center justify-center px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 rounded-md focus-visible:outline-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={"Dismiss success alert"}
              type={"button"}
              onClick={() => setShowSuccess(false)}
            >
              {"✕"}
            </button>
          </div>
        ) : null}
        {String(showWarning) === "true" ? (
          <div className="border border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100 rounded-lg p-6 sm:p-8 flex flex-row justify-between items-center">
            {"Warning! Please check your input."}
            <button
              className="inline-flex items-center justify-center px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 rounded-md focus-visible:outline-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={"Dismiss warning alert"}
              type={"button"}
              onClick={() => setShowWarning(false)}
            >
              {"✕"}
            </button>
          </div>
        ) : null}
        {String(showError) === "true" ? (
          <div className="border border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-100 rounded-lg p-6 sm:p-8 flex flex-row justify-between items-center">
            {"Error! Something went wrong."}
            <button
              className="inline-flex items-center justify-center px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 rounded-md focus-visible:outline-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={"Dismiss error alert"}
              type={"button"}
              onClick={() => setShowError(false)}
            >
              {"✕"}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default DismissibleStatusAlerts;
