"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Building2, Check, Copy, QrCode } from "lucide-react";

const UPI_ID = "7866022053m@pnb";
const ACCOUNT_NAME = "Burdwan Sadar Pyara Nutrition Welfare Society";
const BANK_NAME = "PUNJAB NATIONAL BANK";
const IFSC_CODE = "PUNB0873400";
const ACCOUNT_NUMBER = "8734002100002391";

export default function ChatbotDonateCard() {
  const [activeTab, setActiveTab] = useState<"qr" | "bank">("qr");
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = async (value: string, field: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // ignore clipboard permissions error
    }
  };

  return (
    <div className="mt-2.5 rounded-xl border border-emerald-200 dark:border-slate-700 bg-gray-50/90 dark:bg-slate-900/90 overflow-hidden shadow-xs">
      {/* Option Switcher */}
      <div className="grid grid-cols-2 bg-gray-100 dark:bg-slate-800 p-1 gap-1 border-b border-gray-200 dark:border-slate-700">
        <button
          type="button"
          onClick={() => setActiveTab("qr")}
          className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
            activeTab === "qr"
              ? "bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 shadow-xs"
              : "text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200"
          }`}
        >
          <QrCode className="w-3.5 h-3.5" />
          <span>1. Scan QR / UPI</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("bank")}
          className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
            activeTab === "bank"
              ? "bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 shadow-xs"
              : "text-gray-600 dark:text-slate-400 hover:text-gray-900 dark:hover:text-slate-200"
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>2. Bank Details</span>
        </button>
      </div>

      {/* Tab 1: QR Code & UPI */}
      {activeTab === "qr" ? (
        <div className="p-3 bg-slate-950 text-center text-white">
          <p className="text-[10px] font-extrabold text-amber-400 tracking-widest uppercase mb-2">
            Scan QR to Pay
          </p>
          <div className="mx-auto w-[148px] bg-white p-2 rounded-xl shadow-md">
            <Image
              src="/donate-poster.jpg"
              alt="BSPNWS Official UPI QR Code"
              width={300}
              height={420}
              className="w-full h-auto rounded-lg object-contain"
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-2 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5">
            <div className="text-left min-w-0">
              <div className="text-[9px] uppercase tracking-wider text-slate-400 font-bold">
                Official UPI ID
              </div>
              <div className="text-[11px] font-mono font-bold text-emerald-300 truncate">
                {UPI_ID}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy(UPI_ID, "upi")}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-white transition-colors cursor-pointer flex-shrink-0"
            >
              {copiedField === "upi" ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <p className="text-[10px] text-slate-400 mt-2">
            Works with all BHIM UPI apps (GPay, PhonePe, Paytm)
          </p>
        </div>
      ) : (
        /* Tab 2: Direct Bank Transfer Details */
        <div className="p-3 space-y-2 text-left text-gray-800 dark:text-slate-100">
          <div className="bg-white dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 rounded-lg p-2">
            <div className="text-[9px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
              Beneficiary Account Name
            </div>
            <div className="text-[11px] font-bold mt-0.5">{ACCOUNT_NAME}</div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <div className="bg-white dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 rounded-lg p-2">
              <div className="text-[9px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                Bank Institution
              </div>
              <div className="text-[11px] font-bold mt-0.5">{BANK_NAME}</div>
            </div>

            <div className="bg-white dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 rounded-lg p-2 flex items-center justify-between gap-1">
              <div className="min-w-0">
                <div className="text-[9px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                  IFSC Code
                </div>
                <div className="text-[11px] font-mono font-bold text-primary truncate mt-0.5">
                  {IFSC_CODE}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleCopy(IFSC_CODE, "ifsc")}
                title="Copy IFSC Code"
                className="p-1 rounded bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 cursor-pointer flex-shrink-0"
              >
                {copiedField === "ifsc" ? (
                  <Check className="w-3 h-3 text-emerald-500" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800/80 border border-gray-200 dark:border-slate-700 rounded-lg p-2 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[9px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400">
                Account Number
              </div>
              <div className="text-[12px] font-mono font-extrabold mt-0.5">
                {ACCOUNT_NUMBER}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy(ACCOUNT_NUMBER, "acc")}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-[10px] font-semibold cursor-pointer flex-shrink-0"
            >
              {copiedField === "acc" ? (
                <>
                  <Check className="w-3 h-3 text-emerald-500" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 px-2.5 py-1.5 text-[10px] text-amber-900 dark:text-amber-200">
            Email your transaction screenshot to{" "}
            <span className="font-bold underline">bspnws@gmail.com</span> for your
            official 80G/12A receipt.
          </div>
        </div>
      )}
    </div>
  );
}
