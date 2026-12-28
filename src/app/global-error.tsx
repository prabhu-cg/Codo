"use client";

import { useEffect } from "react";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import "./globals.css";

/** Replaces the root layout when it fails, so it restores styles and theme. */
export default function GlobalError({ retry }: { retry: () => void }) {
  useEffect(() => {
    try {
      const dark = localStorage.getItem(THEME_STORAGE_KEY) === "dark";
      document.documentElement.classList.toggle("dark", dark);
    } catch {
      // Storage unavailable: stay light.
    }
  }, []);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <title>Something went wrong · Codo</title>
        <h1 className="text-3xl">Something went wrong</h1>
        <button
          className="bg-primary text-primary-foreground mt-6 h-10 rounded-full px-4 text-sm font-semibold"
          onClick={() => retry()}
        >
          Try again
        </button>
      </body>
    </html>
  );
}
