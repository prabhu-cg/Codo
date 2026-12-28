"use client";

import { useState } from "react";

export interface SignUpFormProps {
  /** Emitted when the form is submitted */
  onSubmit?: (value: string) => void;
  className?: string;
}

/** Collect user name, email and agreement to terms */
export function SignUpForm({ onSubmit, className }: SignUpFormProps) {
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [terms, setTerms] = useState<boolean>(false);

  return (
    <div className={className}>
      <form
        className="flex flex-col gap-4 p-6 sm:p-8 bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg w-full max-w-5xl"
        aria-label={"Sign up form"}
        onSubmit={(event) => event.preventDefault()}
      >
        <label htmlFor={"inputName"}>{"Name"}</label>
        <input
          className="w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 rounded-md focus-visible:outline-indigo-500"
          type={"text"}
          id={"inputName"}
          placeholder={"Enter your name"}
          aria-label={"Name"}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <label htmlFor={"inputEmail"}>{"Email"}</label>
        <input
          className="w-full border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus-visible:outline-2 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 rounded-md focus-visible:outline-indigo-500"
          type={"email"}
          id={"inputEmail"}
          placeholder={"Enter your email"}
          aria-label={"Email"}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <div className="flex flex-row items-center gap-2">
          <input
            type={"checkbox"}
            id={"inputTerms"}
            aria-label={"Accept terms and conditions"}
            checked={terms}
            onChange={(event) => setTerms(event.target.checked)}
          />
          <label htmlFor={"inputTerms"}>{"I agree to the terms"}</label>
        </div>
        <button
          className="inline-flex items-center justify-center px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 rounded-md focus-visible:outline-indigo-500 bg-indigo-600 text-white hover:bg-indigo-700 w-full"
          type={"submit"}
          aria-label={"Submit sign‑up form"}
          onClick={() => onSubmit?.(String(""))}
        >
          {"Sign Up"}
        </button>
      </form>
    </div>
  );
}

export default SignUpForm;
