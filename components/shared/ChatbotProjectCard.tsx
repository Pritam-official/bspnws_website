"use client";

import React from "react";
import Link from "next/link";
import { Calendar, ImageIcon, MapPin, ArrowUpRight } from "lucide-react";

export interface ChatbotProjectProgramme {
  id: string;
  title: string;
  date: string;
  location: string;
  type: string;
  image?: string;
  href: string;
}

export interface ChatbotProjectInitiative {
  id: string;
  title: string;
  date: string;
  type: string;
  coverImage?: string;
  photoCount: number;
  href: string;
}

export interface ChatbotProjectCardData {
  key: string;
  name: string;
  logo: string;
  projectHref: string;
  programmes: ChatbotProjectProgramme[];
  initiatives: ChatbotProjectInitiative[];
}

interface ChatbotProjectCardProps {
  project: ChatbotProjectCardData;
  onNavigate?: () => void;
}

export default function ChatbotProjectCard({
  project,
  onNavigate,
}: ChatbotProjectCardProps) {
  const hasProgrammes = project.programmes.length > 0;
  const hasInitiatives = project.initiatives.length > 0;

  if (!hasProgrammes && !hasInitiatives) {
    return null;
  }

  return (
    <div className="mt-3 space-y-3 text-left">
      {/* Programmes Under This Project */}
      {hasProgrammes && (
        <div className="rounded-xl border border-emerald-200 dark:border-slate-700 bg-gray-50/90 dark:bg-slate-900/90 p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
              Programmes Under This Project
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
              {project.programmes.length}
            </span>
          </div>

          <div className="space-y-1.5">
            {project.programmes.map((prog) => (
              <Link
                key={prog.id}
                href={prog.href}
                onClick={onNavigate}
                className="flex items-center gap-2.5 p-2 rounded-lg bg-white dark:bg-slate-800/90 border border-gray-200 dark:border-slate-700 hover:border-emerald-400 dark:hover:border-emerald-600 transition-colors group"
              >
                {prog.image ? (
                  <img
                    src={prog.image}
                    alt={prog.title}
                    className="w-11 h-11 rounded-lg object-cover flex-shrink-0 bg-slate-100"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-4 h-4" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-bold text-gray-900 dark:text-slate-100 truncate group-hover:text-emerald-600 dark:group-hover:text-emerald-300">
                    {prog.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[10px] text-gray-500 dark:text-slate-400">
                    {prog.date && (
                      <span className="inline-flex items-center gap-0.5">
                        <Calendar className="w-2.5 h-2.5" />
                        {prog.date}
                      </span>
                    )}
                    {prog.location && (
                      <span className="inline-flex items-center gap-0.5 truncate max-w-[140px]">
                        <MapPin className="w-2.5 h-2.5 flex-shrink-0" />
                        <span className="truncate">{prog.location}</span>
                      </span>
                    )}
                  </div>
                </div>

                <ArrowUpRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-emerald-600 flex-shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Explore Other Initiatives (Project Gallery) */}
      {hasInitiatives && (
        <div className="rounded-xl border border-violet-200 dark:border-slate-700 bg-gray-50/90 dark:bg-slate-900/90 p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
              Explore Other Initiatives
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300">
              {project.initiatives.length}
            </span>
          </div>

          <div className="space-y-1.5">
            {project.initiatives.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                onClick={onNavigate}
                className="flex items-center gap-2.5 p-2 rounded-lg bg-white dark:bg-slate-800/90 border border-gray-200 dark:border-slate-700 hover:border-violet-400 dark:hover:border-violet-500 transition-colors group"
              >
                {item.coverImage ? (
                  <img
                    src={item.coverImage}
                    alt={item.title}
                    className="w-11 h-11 rounded-lg object-cover flex-shrink-0 bg-slate-100"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-lg bg-violet-50 dark:bg-violet-950/50 text-violet-600 flex items-center justify-center flex-shrink-0">
                    <ImageIcon className="w-4 h-4" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-bold text-gray-900 dark:text-slate-100 truncate group-hover:text-violet-600 dark:group-hover:text-violet-300">
                    {item.title}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5 text-[10px] text-gray-500 dark:text-slate-400">
                    {item.date && <span>{item.date}</span>}
                    {item.photoCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 font-semibold">
                        {item.photoCount} photo{item.photoCount > 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                </div>

                <ArrowUpRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-violet-600 flex-shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
