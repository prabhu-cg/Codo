"use client";

export interface StatusAlertsAlertsItem {
  type: string;
  message: string;
}

export interface StatusAlertsProps {
  /** Array of alerts to display */
  alerts?: StatusAlertsAlertsItem[];
  /** Emitted when an alert is closed, value is the alert type */
  onDismiss?: (value: string) => void;
  className?: string;
}

/** Display a stack of dismissible status alerts */
export function StatusAlerts({
  alerts = [
    {
      type: "success",
      message: "Operation completed successfully.",
    },
    {
      type: "warning",
      message: "Please check your input.",
    },
    {
      type: "error",
      message: "Something went wrong.",
    },
  ],
  onDismiss,
  className,
}: StatusAlertsProps) {
  return (
    <div className={className}>
      <div className="flex flex-col w-full gap-2">
        {alerts.map((item, index) => (
          <div
            key={index}
            className={[
              "rounded-lg p-2 flex flex-row justify-between items-center",
              String(item.type) === "success"
                ? "border border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100"
                : "",
              String(item.type) === "warning"
                ? "border border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
                : "",
              String(item.type) === "error"
                ? "border border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-100"
                : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <p className="text-lg">{item.message}</p>
            <button
              className="inline-flex items-center justify-center font-semibold gap-2 transition-colors active:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 rounded-md focus-visible:outline-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs px-2.5 py-1"
              aria-label={"Close alert"}
              type={"button"}
              onClick={() => onDismiss?.(String(item.type))}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                width="1em"
                height="1em"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default StatusAlerts;
