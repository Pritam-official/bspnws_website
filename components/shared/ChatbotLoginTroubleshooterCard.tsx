"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  SearchCheck,
} from "lucide-react";

interface DiagnosticResult {
  status: string;
  message: string;
  suggestedLinks?: Array<{ label: string; href: string }>;
}

interface ChatbotLoginTroubleshooterCardProps {
  onNavigate?: () => void;
}

export default function ChatbotLoginTroubleshooterCard({
  onNavigate,
}: ChatbotLoginTroubleshooterCardProps) {
  const [phone, setPhone] = useState("");
  const [membershipCode, setMembershipCode] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [checking, setChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<DiagnosticResult | null>(null);

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() || !membershipCode.trim()) {
      setErrorMsg("Please enter both your Phone Number and Membership Code.");
      return;
    }

    setChecking(true);
    setErrorMsg(null);
    setResult(null);

    try {
      const res = await fetch("/api/chatbot/diagnose-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone,
          membershipCode,
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || "Unable to verify login details right now.");
        return;
      }

      setResult({
        status: data.status,
        message: data.message,
        suggestedLinks: Array.isArray(data.suggestedLinks)
          ? data.suggestedLinks
          : undefined,
      });
    } catch {
      setErrorMsg("Network error while checking your details. Please try again.");
    } finally {
      setChecking(false);
    }
  };

  const isSuccessStatus =
    result?.status === "ok" || result?.status === "credentials_found";

  return (
    <div className="mt-2.5 rounded-xl border border-emerald-200 dark:border-slate-700 bg-gray-50/90 dark:bg-slate-900/90 p-3 text-left shadow-xs">
      <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 mb-2">
        <SearchCheck className="w-3.5 h-3.5" />
        <span>Login Problem Checker</span>
      </div>

      <form onSubmit={handleCheck} className="space-y-2">
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-0.5">
            Phone Number*
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Enter your registered phone number"
            className="w-full rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-[12px] text-gray-900 dark:text-slate-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-0.5">
            Membership Unique Code*
          </label>
          <input
            type="text"
            value={membershipCode}
            onChange={(e) => setMembershipCode(e.target.value)}
            placeholder="Enter your Membership Unique Code"
            className="w-full rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-[12px] text-gray-900 dark:text-slate-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-0.5">
            Password (Optional — to check mismatch)
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password to verify"
              className="w-full rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 pr-8 text-[12px] text-gray-900 dark:text-slate-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-200 cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-3.5 h-3.5" />
              ) : (
                <Eye className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={checking}
          className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white font-bold text-[11px] py-2 transition-colors cursor-pointer"
        >
          {checking ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Checking Database...</span>
            </>
          ) : (
            <span>Find Login Problem</span>
          )}
        </button>
      </form>

      {errorMsg && (
        <div className="mt-2 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 px-2.5 py-1.5 text-[11px] text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {result && (
        <div
          className={`mt-2.5 rounded-lg border p-2.5 text-[11.5px] leading-relaxed whitespace-pre-wrap ${
            isSuccessStatus
              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/60 text-emerald-950 dark:text-emerald-100"
              : "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/60 text-amber-950 dark:text-amber-100"
          }`}
        >
          <div className="flex items-center gap-1.5 font-extrabold mb-1">
            {isSuccessStatus ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
            )}
            <span>Diagnosis Result</span>
          </div>
          <p>{result.message}</p>

          {result.suggestedLinks && result.suggestedLinks.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {result.suggestedLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={onNavigate}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-900/40 transition-colors"
                >
                  {link.label}
                  <ArrowUpRight className="w-3 h-3" />
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
