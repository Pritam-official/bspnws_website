"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
    Trophy,
    Award,
    Search,
    RefreshCw,
    Download,
    FileDown,
    Loader2,
    Users,
    CheckCircle2,
    AlertTriangle,
    XCircle,
    TrendingUp,
    Calendar,
    Star,
    X,
    ChevronRight,
    Clock,
    CreditCard,
    ShieldCheck,
    SlidersHorizontal,
    Info,
} from "lucide-react";
import { downloadVolunteerPerformancePdf } from "@/lib/generateVolunteerPerformancePdf";

const MONTH_NAMES = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
];

type MembershipState = "paid_ahead" | "paid_on_time" | "overdue" | "no_record";
type PerformanceTier = "Top Performer" | "Good" | "Needs Attention" | "At Risk";

interface ProjectSummaryItem {
    projectName: string;
    held: number;
    attended: number;
    absent: number;
    attendanceRate: number;
}

interface RecentAttendanceItem {
    _id: string;
    projectName: string;
    venue: string;
    date: string;
    status: string;
    source: "self" | "admin" | "system";
    broadcastAt: string | null;
    submittedAt: string | null;
    responseTimeMs: number | null;
    isAdminAdjusted: boolean;
}

interface CatchUpMonthItem {
    monthKey: string;
    label: string;
    count: number;
    renewals: string[];
}

interface MembershipHistoryItem {
    _id: string;
    renewalMonth: string;
    renewalYear: number | null;
    date: string;
    membershipStatus: string;
    memberType: string;
    paymentMethod: string;
    amount: number;
    submittedAt: string | null;
    submittedMonthKey: string | null;
    isSameMonthDuplicate: boolean;
}

interface VolunteerPerformanceItem {
    userId: string;
    fullName: string;
    email: string;
    phone: string;
    membershipCode: string;
    role: string;
    isActive: boolean;
    profilePic: string;
    joinedAt: string | null;

    totalHeld: number;
    totalAttended: number;
    totalAbsent: number;
    selfSubmittedCount: number;
    adminUpdatedPresentCount: number;
    adminUpdatedCount: number;
    attendanceRate: number;
    volunteerPoints: number;
    avgResponseTimeMs: number | null;
    fastestResponseTimeMs: number | null;
    timedSubmissionsCount: number;
    projectSummary: ProjectSummaryItem[];
    recentAttendance: RecentAttendanceItem[];

    membershipState: MembershipState;
    isMembershipOnTime: boolean;
    monthsBehind: number;
    maxPaidVal: number;
    paidUpToLabel: string;
    paidUpToYear: number | null;
    paidUpToMonthIndex: number;
    membershipScore: number;
    hasCatchUpPayment: boolean;
    catchUpCount: number;
    catchUpMonths: CatchUpMonthItem[];
    latestPlan: string | null;
    memberType: string | null;
    lastPaymentDate: string | null;
    totalPaidAmount: number;
    membershipCount: number;
    membershipHistory: MembershipHistoryItem[];

    baseScore: number;
    tieBreakDeduction: number;
    performanceScore: number;
    tier: PerformanceTier;
    rank: number;
}

interface PerformanceResponse {
    success: boolean;
    meta: {
        referenceMonth: number;
        referenceYear: number;
        referenceLabel: string;
        attendanceYear: string | number;
        availableAttendanceYears: number[];
        totalSessionsHeld: number;
        scoringWeights: { attendance: number; membership: number };
        generatedAt: string;
    };
    summary: {
        totalVolunteers: number;
        paidOnTimeCount: number;
        paidAheadCount: number;
        overdueCount: number;
        noRecordCount: number;
        overdueOrUnpaidCount: number;
        catchUpFlaggedCount: number;
        totalSelfSubmitted: number;
        totalAdminUpdatedPresent: number;
        totalAdminUpdated: number;
        avgAttendanceRate: number;
        avgPerformanceScore: number;
        totalPointsAwarded: number;
        topPerformer: {
            fullName: string;
            performanceScore: number;
            attendanceRate: number;
            volunteerPoints: number;
            paidUpToLabel: string;
        } | null;
    };
    leaderboard: VolunteerPerformanceItem[];
}

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase() || "V";
}

function formatDate(dateStr?: string | null): string {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateTime(dateStr?: string | null): string {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return dateStr;
    return d.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });
}

function formatDuration(ms: number | null | undefined): string {
    if (ms === null || ms === undefined || Number.isNaN(ms)) return "—";
    const totalSeconds = Math.floor(ms / 1000);
    if (totalSeconds < 60) return `${totalSeconds}s`;
    const totalMinutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    if (totalMinutes < 60) {
        return seconds > 0 ? `${totalMinutes}m ${seconds}s` : `${totalMinutes}m`;
    }
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
}

const AVATAR_GRADIENTS = [
    "from-rose-500 to-pink-600",
    "from-indigo-500 to-blue-600",
    "from-emerald-500 to-teal-600",
    "from-violet-500 to-purple-600",
    "from-amber-500 to-orange-600",
    "from-cyan-500 to-sky-600",
];

function getAvatarGradient(index: number): string {
    return AVATAR_GRADIENTS[index % AVATAR_GRADIENTS.length];
}

function getMembershipBadge(item: VolunteerPerformanceItem) {
    switch (item.membershipState) {
        case "paid_ahead":
            return {
                label: "Paid Ahead",
                className: "bg-emerald-50 text-emerald-700 border-emerald-200",
                icon: CheckCircle2,
            };
        case "paid_on_time":
            return {
                label: "Paid (On Time)",
                className: "bg-green-50 text-green-700 border-green-200",
                icon: CheckCircle2,
            };
        case "overdue":
            return {
                label: `Overdue (${item.monthsBehind}m)`,
                className: "bg-amber-50 text-amber-700 border-amber-200",
                icon: AlertTriangle,
            };
        default:
            return {
                label: "No Record",
                className: "bg-rose-50 text-rose-700 border-rose-200",
                icon: XCircle,
            };
    }
}

function getTierBadge(tier: PerformanceTier) {
    switch (tier) {
        case "Top Performer":
            return "bg-emerald-50 text-emerald-700 border-emerald-200";
        case "Good":
            return "bg-blue-50 text-blue-700 border-blue-200";
        case "Needs Attention":
            return "bg-amber-50 text-amber-700 border-amber-200";
        default:
            return "bg-rose-50 text-rose-700 border-rose-200";
    }
}

function getScoreBarColor(rate: number) {
    if (rate >= 80) return "bg-emerald-500";
    if (rate >= 60) return "bg-blue-500";
    if (rate >= 40) return "bg-amber-500";
    return "bg-rose-500";
}

export default function VolunteerPerformancePage() {
    const now = new Date();
    const [refMonth, setRefMonth] = useState<number>(now.getMonth() + 1); // 1-12
    const [refYear, setRefYear] = useState<number>(now.getFullYear());
    const [attendanceYear, setAttendanceYear] = useState<string>("all");

    const [data, setData] = useState<PerformanceResponse | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [refreshing, setRefreshing] = useState<boolean>(false);
    const [exportingPdf, setExportingPdf] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    // Filters & sorting
    const [searchTerm, setSearchTerm] = useState<string>("");
    const [roleFilter, setRoleFilter] = useState<string>("all");
    const [membershipFilter, setMembershipFilter] = useState<string>("all");
    const [accountFilter, setAccountFilter] = useState<string>("all");
    const [sortBy, setSortBy] = useState<string>("rank");

    // Detail modal
    const [selectedVolunteer, setSelectedVolunteer] = useState<VolunteerPerformanceItem | null>(null);

    // Home page "Our Volunteers" spotlight toggle state
    const [spotlightEnabled, setSpotlightEnabled] = useState<boolean>(false);
    const [spotlightEmail, setSpotlightEmail] = useState<string>("");
    const [togglingSpotlight, setTogglingSpotlight] = useState<boolean>(false);
    const [spotlightToast, setSpotlightToast] = useState<string | null>(null);

    const activeVolunteerTagline = `Active Volunteer ${refYear}`;

    const fetchSpotlight = useCallback(async () => {
        try {
            const res = await fetch("/api/admin/active-volunteer-spotlight");
            const json = await res.json();
            if (json.success && json.data) {
                setSpotlightEnabled(Boolean(json.data.enabled));
                setSpotlightEmail((json.data.email || "").toLowerCase());
            }
        } catch {
            // Silent fallback — keep default OFF
        }
    }, []);

    useEffect(() => {
        fetchSpotlight();
    }, [fetchSpotlight]);

    const handleToggleSpotlight = async (topVolunteer: VolunteerPerformanceItem) => {
        if (togglingSpotlight) return;
        const nextEnabled = !spotlightEnabled;
        setTogglingSpotlight(true);
        try {
            const res = await fetch("/api/admin/active-volunteer-spotlight", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    enabled: nextEnabled,
                    year: refYear,
                    tagline: activeVolunteerTagline,
                    userId: topVolunteer.userId,
                    email: topVolunteer.email,
                    fullName: topVolunteer.fullName,
                    profilePic: topVolunteer.profilePic,
                }),
            });
            const json = await res.json();
            if (!res.ok || !json.success) {
                throw new Error(json.error || "Failed to update spotlight");
            }
            setSpotlightEnabled(nextEnabled);
            setSpotlightEmail(nextEnabled ? topVolunteer.email.toLowerCase() : "");
            setSpotlightToast(
                nextEnabled
                    ? `${topVolunteer.fullName} is now featured #1 with gold frame on Our Volunteers!`
                    : "Spotlight removed from Our Volunteers page."
            );
            setTimeout(() => setSpotlightToast(null), 4000);
        } catch (err: any) {
            alert(err.message || "Could not update spotlight setting.");
        } finally {
            setTogglingSpotlight(false);
        }
    };

    const fetchPerformance = useCallback(
        async (isManualRefresh = false) => {
            if (isManualRefresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }
            setError(null);
            try {
                const params = new URLSearchParams({
                    refMonth: String(refMonth),
                    refYear: String(refYear),
                    attendanceYear,
                });
                const res = await fetch(`/api/admin/volunteer-performance?${params.toString()}`);
                const json = await res.json();
                if (!res.ok || !json.success) {
                    throw new Error(json.error || "Failed to load volunteer performance data");
                }
                setData(json);
            } catch (err: any) {
                setError(err.message || "Network error while loading performance tracker.");
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [refMonth, refYear, attendanceYear]
    );

    useEffect(() => {
        fetchPerformance(false);
    }, [fetchPerformance]);

    // Close modal on Escape
    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setSelectedVolunteer(null);
        };
        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, []);

    const yearOptions = useMemo(() => {
        const current = new Date().getFullYear();
        const set = new Set<number>([current - 1, current, current + 1]);
        data?.meta.availableAttendanceYears.forEach((y) => set.add(y));
        return Array.from(set).sort((a, b) => b - a);
    }, [data]);

    const filteredLeaderboard = useMemo(() => {
        if (!data) return [];
        const term = searchTerm.trim().toLowerCase();

        const filtered = data.leaderboard.filter((item) => {
            const matchesSearch =
                !term ||
                item.fullName.toLowerCase().includes(term) ||
                item.email.toLowerCase().includes(term) ||
                item.phone.toLowerCase().includes(term) ||
                item.membershipCode.toLowerCase().includes(term);

            const matchesRole = roleFilter === "all" || item.role === roleFilter;

            const matchesMembership =
                membershipFilter === "all" ||
                (membershipFilter === "paid" && item.isMembershipOnTime) ||
                (membershipFilter === "paid_ahead" && item.membershipState === "paid_ahead") ||
                (membershipFilter === "overdue" && item.membershipState === "overdue") ||
                (membershipFilter === "no_record" && item.membershipState === "no_record") ||
                (membershipFilter === "catch_up" && item.hasCatchUpPayment);

            const matchesAccount =
                accountFilter === "all" ||
                (accountFilter === "active" && item.isActive) ||
                (accountFilter === "inactive" && !item.isActive);

            return matchesSearch && matchesRole && matchesMembership && matchesAccount;
        });

        const sorted = [...filtered];
        sorted.sort((a, b) => {
            switch (sortBy) {
                case "attendance":
                    if (b.attendanceRate !== a.attendanceRate) return b.attendanceRate - a.attendanceRate;
                    return a.rank - b.rank;
                case "points":
                    if (b.volunteerPoints !== a.volunteerPoints) return b.volunteerPoints - a.volunteerPoints;
                    return a.rank - b.rank;
                case "membership":
                    if (b.membershipScore !== a.membershipScore) return b.membershipScore - a.membershipScore;
                    if (a.monthsBehind !== b.monthsBehind) return a.monthsBehind - b.monthsBehind;
                    if (b.maxPaidVal !== a.maxPaidVal) return b.maxPaidVal - a.maxPaidVal;
                    return a.rank - b.rank;
                case "response_time": {
                    if (a.avgResponseTimeMs === b.avgResponseTimeMs) return a.rank - b.rank;
                    if (a.avgResponseTimeMs === null) return 1;
                    if (b.avgResponseTimeMs === null) return -1;
                    return a.avgResponseTimeMs - b.avgResponseTimeMs;
                }
                case "name":
                    return a.fullName.localeCompare(b.fullName);
                default:
                    return a.rank - b.rank;
            }
        });

        return sorted;
    }, [data, searchTerm, roleFilter, membershipFilter, accountFilter, sortBy]);

    const topThree = useMemo(() => {
        if (!data) return [];
        return data.leaderboard.slice(0, 3);
    }, [data]);

    const isOngoingMonthSelected =
        refMonth === now.getMonth() + 1 && refYear === now.getFullYear();

    const exportCSV = () => {
        if (!filteredLeaderboard.length || !data) return;
        const headers = [
            "Rank",
            "Full Name",
            "Email",
            "Phone",
            "Membership Code",
            "Role",
            "Account Status",
            "Programs Held",
            "Programs Attended",
            "Programs Absent",
            "Self-Submitted Attendance",
            "Admin Updated Attendance (Present)",
            "Admin Updated Attendance (Total)",
            "Attendance Rate (%)",
            "Volunteer Points",
            "Avg Response Time",
            "Membership Status",
            "Paid Up To",
            "Months Behind",
            "Catch-Up Payment (2+ in 1 mo)",
            "Catch-Up Months",
            "Membership Score",
            "Base Score",
            "Tie-Break Deduction",
            "Performance Score",
            "Tier",
        ];

        const rows = filteredLeaderboard.map((v) =>
            [
                v.rank,
                v.fullName,
                v.email,
                v.phone,
                v.membershipCode,
                v.role,
                v.isActive ? "Active" : "Inactive",
                v.totalHeld,
                v.totalAttended,
                v.totalAbsent,
                v.selfSubmittedCount,
                v.adminUpdatedPresentCount,
                v.adminUpdatedCount,
                v.attendanceRate,
                v.volunteerPoints,
                formatDuration(v.avgResponseTimeMs),
                getMembershipBadge(v).label,
                v.paidUpToLabel,
                v.monthsBehind,
                v.hasCatchUpPayment ? "Yes" : "No",
                v.catchUpMonths.map((cm) => `${cm.label} (${cm.count})`).join("; "),
                v.membershipScore,
                v.baseScore,
                v.tieBreakDeduction,
                v.performanceScore,
                v.tier,
            ]
                .map((val) => `"${String(val ?? "").replace(/"/g, '""')}"`)
                .join(",")
        );

        const csv = [headers.join(","), ...rows].join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `volunteer_performance_${MONTH_NAMES[refMonth - 1]}_${refYear}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const exportPDF = async () => {
        if (!filteredLeaderboard.length || !data || exportingPdf) return;
        setExportingPdf(true);
        try {
            const totalVolunteers = filteredLeaderboard.length;
            const avgAttendanceRate =
                totalVolunteers > 0
                    ? Math.round(
                          filteredLeaderboard.reduce((sum, v) => sum + v.attendanceRate, 0) /
                              totalVolunteers
                      )
                    : 0;
            const avgPerformanceScore =
                totalVolunteers > 0
                    ? Math.round(
                          filteredLeaderboard.reduce((sum, v) => sum + v.performanceScore, 0) /
                              totalVolunteers
                      )
                    : 0;
            const paidOnTimeCount = filteredLeaderboard.filter((v) => v.isMembershipOnTime).length;
            const overdueOrUnpaidCount = totalVolunteers - paidOnTimeCount;
            const catchUpFlaggedCount = filteredLeaderboard.filter((v) => v.hasCatchUpPayment).length;

            await downloadVolunteerPerformancePdf({
                referenceLabel: `${MONTH_NAMES[refMonth - 1]} ${refYear}`,
                attendanceScopeLabel: attendanceYear === "all" ? "All Time" : `Year ${attendanceYear}`,
                activeVolunteerTagline,
                summary: {
                    totalVolunteers,
                    avgAttendanceRate,
                    avgPerformanceScore,
                    paidOnTimeCount,
                    overdueOrUnpaidCount,
                    catchUpFlaggedCount,
                },
                rows: filteredLeaderboard.map((v) => ({
                    rank: v.rank,
                    fullName: v.fullName,
                    email: v.email,
                    role: v.role,
                    profilePic: v.profilePic,
                    totalHeld: v.totalHeld,
                    totalAttended: v.totalAttended,
                    totalAbsent: v.totalAbsent,
                    selfSubmittedCount: v.selfSubmittedCount,
                    adminUpdatedPresentCount: v.adminUpdatedPresentCount,
                    attendanceRate: v.attendanceRate,
                    volunteerPoints: v.volunteerPoints,
                    avgResponseTime: formatDuration(v.avgResponseTimeMs),
                    membershipStatusLabel: getMembershipBadge(v).label,
                    membershipState: v.membershipState,
                    paidUpToLabel: v.paidUpToLabel,
                    monthsBehind: v.monthsBehind,
                    hasCatchUpPayment: v.hasCatchUpPayment,
                    catchUpMonthsText: v.catchUpMonths
                        .map((cm) => `${cm.label} (${cm.count})`)
                        .join(", "),
                    membershipScore: v.membershipScore,
                    performanceScore: v.performanceScore,
                    tier: v.tier,
                })),
            });
        } catch (err) {
            console.error("Failed to export PDF:", err);
            alert("Could not generate PDF. Please try again.");
        } finally {
            setExportingPdf(false);
        }
    };

    const paidPercentage =
        data && data.summary.totalVolunteers > 0
            ? Math.round((data.summary.paidOnTimeCount / data.summary.totalVolunteers) * 100)
            : 0;

    return (
        <div className="space-y-8">
            {/* Page Header */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                    <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center shadow-lg shadow-rose-500/20 text-white">
                            <Trophy className="w-5 h-5" />
                        </div>
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
                                Volunteer Performance Tracker
                            </h1>
                            <p className="text-xs sm:text-sm font-medium text-gray-500 mt-0.5 flex items-center gap-2 flex-wrap">
                                <span>
                                    Ranked by attendance &amp; membership payment status
                                </span>
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-pink-50 text-pink-700 border border-pink-100">
                                    <Calendar className="w-3 h-3" />
                                    {isOngoingMonthSelected ? "Ongoing Month: " : "Reference: "}
                                    {MONTH_NAMES[refMonth - 1]} {refYear}
                                </span>
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                    {/* Reference month/year comparison control */}
                    <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-xl px-2.5 py-1.5 shadow-sm">
                        <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 px-1">
                            Compare
                        </span>
                        <select
                            aria-label="Reference month"
                            value={refMonth}
                            onChange={(e) => setRefMonth(Number(e.target.value))}
                            className="text-xs font-bold text-gray-700 bg-transparent focus:outline-none cursor-pointer"
                        >
                            {MONTH_NAMES.map((m, idx) => (
                                <option key={m} value={idx + 1}>
                                    {m.slice(0, 3)}
                                </option>
                            ))}
                        </select>
                        <select
                            aria-label="Reference year"
                            value={refYear}
                            onChange={(e) => setRefYear(Number(e.target.value))}
                            className="text-xs font-bold text-gray-700 bg-transparent focus:outline-none cursor-pointer"
                        >
                            {yearOptions.map((y) => (
                                <option key={y} value={y}>
                                    {y}
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        onClick={() => fetchPerformance(true)}
                        disabled={loading || refreshing}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors shadow-sm disabled:opacity-50"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
                        Refresh
                    </button>

                    <button
                        onClick={exportPDF}
                        disabled={loading || exportingPdf || filteredLeaderboard.length === 0}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gray-900 text-white text-xs font-bold hover:bg-gray-800 transition-colors shadow-md shadow-gray-900/15 disabled:opacity-50"
                    >
                        {exportingPdf ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                            <FileDown className="w-3.5 h-3.5" />
                        )}
                        {exportingPdf ? "Generating..." : "Export PDF"}
                    </button>

                    <button
                        onClick={exportCSV}
                        disabled={loading || filteredLeaderboard.length === 0}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 to-pink-600 text-white text-xs font-bold hover:opacity-95 transition-opacity shadow-md shadow-rose-500/20 disabled:opacity-50"
                    >
                        <Download className="w-3.5 h-3.5" />
                        Export CSV
                    </button>
                </div>
            </div>

            {/* Scoring Formula Info Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-indigo-900">
                <div className="flex items-start sm:items-center gap-2.5 text-xs font-medium">
                    <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5 sm:mt-0" />
                    <span>
                        <strong>Ranking Score (0–100):</strong>{" "}
                        <span className="font-bold">70% Attendance Rate</span> +{" "}
                        <span className="font-bold">30% Membership Status</span>{" "}
                        (Paid On Time &amp; Paid Ahead both = 100 · 1 mo overdue = 50 · 2–3 mo = 20 · 4+ mo / No Record = 0).{" "}
                        <span className="font-bold">Tie-breakers:</span> No Catch-Up → Fewer Admin-Updated (More Self) → Faster Attendance Response → Furthest Paid Month (<span className="font-bold">-0.5</span> step difference per tie).
                    </span>
                </div>
                {data && (
                    <span className="text-[11px] font-bold text-indigo-600 shrink-0">
                        {data.meta.totalSessionsHeld} total sessions held
                    </span>
                )}
            </div>

            {/* Loading State */}
            {loading && (
                <div className="bg-white rounded-3xl border border-gray-100 p-16 flex flex-col items-center justify-center gap-3 shadow-sm">
                    <Loader2 className="w-9 h-9 text-rose-600 animate-spin" />
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                        Calculating volunteer rankings...
                    </p>
                </div>
            )}

            {/* Error State */}
            {!loading && error && (
                <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 text-rose-700">
                        <AlertTriangle className="w-5 h-5 shrink-0" />
                        <p className="text-sm font-semibold">{error}</p>
                    </div>
                    <button
                        onClick={() => fetchPerformance(false)}
                        className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 transition-colors"
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Main Content */}
            {!loading && !error && data && (
                <>
                    {/* Summary KPI Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between mb-3">
                                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                                    <Users className="w-5 h-5" />
                                </div>
                                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                                    Accounts
                                </span>
                            </div>
                            <p className="text-3xl font-black text-gray-900">
                                {data.summary.totalVolunteers}
                            </p>
                            <p className="text-xs font-medium text-gray-500 mt-1">
                                Volunteer &amp; staff accounts
                            </p>
                        </div>

                        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between mb-3">
                                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                                    <TrendingUp className="w-5 h-5" />
                                </div>
                                <span className="text-[10px] font-black uppercase tracking-widest text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                                    Avg Score: {data.summary.avgPerformanceScore}
                                </span>
                            </div>
                            <p className="text-3xl font-black text-gray-900">
                                {data.summary.avgAttendanceRate}%
                            </p>
                            <p className="text-xs font-medium text-gray-500 mt-1">
                                Avg attendance · {data.summary.totalPointsAwarded.toLocaleString()} total pts
                            </p>
                        </div>

                        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between mb-3">
                                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                                    <ShieldCheck className="w-5 h-5" />
                                </div>
                                <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                                    {paidPercentage}% On Time
                                </span>
                            </div>
                            <p className="text-3xl font-black text-gray-900">
                                {data.summary.paidOnTimeCount}
                            </p>
                            <p className="text-xs font-medium text-gray-500 mt-1">
                                Paid up to {data.meta.referenceLabel} ({data.summary.paidAheadCount} ahead)
                            </p>
                        </div>

                        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between mb-3">
                                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                                    <Clock className="w-5 h-5" />
                                </div>
                                <span className="text-[10px] font-black uppercase tracking-widest text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                                    Action Needed
                                </span>
                            </div>
                            <p className="text-3xl font-black text-gray-900">
                                {data.summary.overdueOrUnpaidCount}
                            </p>
                            <p className="text-xs font-medium text-gray-500 mt-1">
                                {data.summary.overdueCount} overdue · {data.summary.noRecordCount} no record ·{" "}
                                {data.summary.catchUpFlaggedCount} catch-up
                            </p>
                        </div>
                    </div>

                    {/* Top 3 Podium */}
                    {topThree.length > 0 && (
                        <div>
                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                                <div className="flex items-center gap-2">
                                    <Award className="w-4 h-4 text-amber-500" />
                                    <h2 className="text-xs font-black text-gray-500 uppercase tracking-widest">
                                        Top Ranked Volunteers
                                    </h2>
                                </div>

                                {/* Admin Spotlight Toggle for Home -> Our Volunteers page */}
                                <button
                                    type="button"
                                    onClick={() => handleToggleSpotlight(topThree[0])}
                                    disabled={togglingSpotlight}
                                    className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all shadow-sm disabled:opacity-60 ${
                                        spotlightEnabled
                                            ? "bg-gradient-to-r from-amber-50 to-yellow-50 border-amber-400 text-amber-900 shadow-amber-200/50"
                                            : "bg-white border-gray-200 text-gray-600 hover:border-amber-300 hover:text-amber-800"
                                    }`}
                                >
                                    <span
                                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                                            spotlightEnabled ? "bg-amber-500" : "bg-gray-300"
                                        }`}
                                    >
                                        <span
                                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                                                spotlightEnabled ? "translate-x-[18px]" : "translate-x-1"
                                            }`}
                                        />
                                    </span>
                                    <Star
                                        className={`w-3.5 h-3.5 ${
                                            spotlightEnabled
                                                ? "text-amber-500 fill-amber-400"
                                                : "text-gray-400"
                                        }`}
                                    />
                                    <span>
                                        {togglingSpotlight
                                            ? "Saving..."
                                            : spotlightEnabled
                                              ? `Featured #1 on Our Volunteers (${activeVolunteerTagline})`
                                              : `Feature #1 on Our Volunteers`}
                                    </span>
                                </button>
                            </div>

                            {spotlightToast && (
                                <div className="mb-4 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-bold flex items-center gap-2">
                                    <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
                                    {spotlightToast}
                                </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                {topThree.map((item, idx) => {
                                    const podiumStyles = [
                                        {
                                            ring: "border-amber-300 bg-gradient-to-br from-amber-50/70 via-white to-white",
                                            badge: "bg-amber-500 text-white shadow-amber-500/30",
                                            label: "#1 Gold",
                                        },
                                        {
                                            ring: "border-slate-300 bg-gradient-to-br from-slate-50/90 via-white to-white",
                                            badge: "bg-slate-500 text-white shadow-slate-500/30",
                                            label: "#2 Silver",
                                        },
                                        {
                                            ring: "border-orange-300 bg-gradient-to-br from-orange-50/60 via-white to-white",
                                            badge: "bg-orange-500 text-white shadow-orange-500/30",
                                            label: "#3 Bronze",
                                        },
                                    ][idx];
                                    const memBadge = getMembershipBadge(item);
                                    const MemIcon = memBadge.icon;
                                    const isCurrentlySpotlighted =
                                        idx === 0 &&
                                        spotlightEnabled &&
                                        spotlightEmail === item.email.toLowerCase();

                                    return (
                                        <button
                                            key={item.userId}
                                            type="button"
                                            onClick={() => setSelectedVolunteer(item)}
                                            className={`text-left rounded-2xl border-2 p-5 shadow-sm hover:shadow-lg transition-all duration-200 ${podiumStyles.ring} ${
                                                isCurrentlySpotlighted ? "ring-2 ring-amber-300/70 ring-offset-2" : ""
                                            }`}
                                        >
                                            <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span
                                                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm ${podiumStyles.badge}`}
                                                    >
                                                        <Trophy className="w-3 h-3" />
                                                        {podiumStyles.label}
                                                    </span>
                                                    {idx === 0 && (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 border border-amber-400 text-amber-800 text-[10px] font-black uppercase tracking-wider">
                                                            <Star className="w-2.5 h-2.5 text-amber-600 fill-amber-400" />
                                                            {activeVolunteerTagline}
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-2xl font-black text-gray-900">
                                                    {item.performanceScore}
                                                    <span className="text-xs font-bold text-gray-400">/100</span>
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-3 mb-4">
                                                <div
                                                    className={`w-12 h-12 rounded-xl overflow-hidden bg-gradient-to-br ${getAvatarGradient(idx)} flex items-center justify-center text-white text-sm font-black shrink-0 shadow-sm`}
                                                >
                                                    {item.profilePic ? (
                                                        <img
                                                            src={item.profilePic}
                                                            alt={item.fullName}
                                                            className="w-full h-full object-cover"
                                                        />
                                                    ) : (
                                                        getInitials(item.fullName)
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="font-black text-gray-900 truncate">
                                                        {item.fullName}
                                                    </p>
                                                    <p className="text-xs text-gray-500 truncate">
                                                        {item.email}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-2.5 text-xs mb-3">
                                                <div className="bg-white/80 border border-gray-100 rounded-xl px-3 py-2">
                                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                                                        Attendance
                                                    </p>
                                                    <p className="font-black text-gray-900 mt-0.5">
                                                        {item.attendanceRate}%{" "}
                                                        <span className="text-[10px] font-semibold text-gray-400">
                                                            ({item.totalAttended}/{item.totalHeld})
                                                        </span>
                                                    </p>
                                                    <p className="text-[10px] font-semibold text-gray-500 mt-0.5">
                                                        {item.selfSubmittedCount} self
                                                        {item.adminUpdatedPresentCount > 0 && (
                                                            <span className="text-amber-700 font-bold">
                                                                {" "}· {item.adminUpdatedPresentCount} admin
                                                            </span>
                                                        )}
                                                    </p>
                                                </div>
                                                <div className="bg-white/80 border border-gray-100 rounded-xl px-3 py-2">
                                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                                                        Points
                                                    </p>
                                                    <p className="font-black text-gray-900 mt-0.5 flex items-center gap-1">
                                                        <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
                                                        {item.volunteerPoints.toLocaleString()}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                    <span
                                                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider ${memBadge.className}`}
                                                    >
                                                        <MemIcon className="w-3 h-3" />
                                                        {memBadge.label}
                                                    </span>
                                                    {item.hasCatchUpPayment && (
                                                        <span
                                                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-amber-200 bg-amber-50 text-amber-700 text-[9px] font-black uppercase tracking-wider"
                                                            title={`Catch-up updates: ${item.catchUpMonths.map((cm) => `${cm.label} (${cm.count})`).join(", ")}`}
                                                        >
                                                            <AlertTriangle className="w-2.5 h-2.5" />
                                                            2+ in 1 mo
                                                        </span>
                                                    )}
                                                </div>
                                                <span className="text-[10px] font-bold text-gray-400">
                                                    Up to: {item.paidUpToLabel}
                                                </span>
                                            </div>
                                            {item.avgResponseTimeMs !== null && (
                                                <p className="text-[10px] font-bold text-indigo-600 mt-2 flex items-center gap-1">
                                                    <Clock className="w-3 h-3" />
                                                    Avg response: {formatDuration(item.avgResponseTimeMs)}
                                                </p>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Filters Toolbar */}
                    <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
                        <div className="flex flex-col xl:flex-row gap-3">
                            <div className="relative flex-1 min-w-[240px]">
                                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    placeholder="Search by name, email, phone, or membership code..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                                />
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                                <div className="flex items-center gap-1.5 text-gray-400 px-1">
                                    <SlidersHorizontal className="w-3.5 h-3.5" />
                                </div>

                                <select
                                    aria-label="Attendance year"
                                    value={attendanceYear}
                                    onChange={(e) => setAttendanceYear(e.target.value)}
                                    className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 focus:outline-none focus:border-rose-500 cursor-pointer"
                                >
                                    <option value="all">Attendance: All Time</option>
                                    {data.meta.availableAttendanceYears.map((y) => (
                                        <option key={y} value={String(y)}>
                                            Attendance: {y}
                                        </option>
                                    ))}
                                </select>

                                <select
                                    aria-label="Filter by role"
                                    value={roleFilter}
                                    onChange={(e) => setRoleFilter(e.target.value)}
                                    className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 focus:outline-none focus:border-rose-500 cursor-pointer"
                                >
                                    <option value="all">Role: All</option>
                                    <option value="volunteer">Volunteer</option>
                                    <option value="staff">Staff</option>
                                </select>

                                <select
                                    aria-label="Filter by membership status"
                                    value={membershipFilter}
                                    onChange={(e) => setMembershipFilter(e.target.value)}
                                    className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 focus:outline-none focus:border-rose-500 cursor-pointer"
                                >
                                    <option value="all">Membership: All</option>
                                    <option value="paid">Paid / Up to Date</option>
                                    <option value="paid_ahead">Paid Ahead</option>
                                    <option value="overdue">Overdue</option>
                                    <option value="no_record">No Record</option>
                                    <option value="catch_up">Catch-Up (2+ in 1 mo)</option>
                                </select>

                                <select
                                    aria-label="Filter by account status"
                                    value={accountFilter}
                                    onChange={(e) => setAccountFilter(e.target.value)}
                                    className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 focus:outline-none focus:border-rose-500 cursor-pointer"
                                >
                                    <option value="all">Account: All</option>
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                </select>

                                <select
                                    aria-label="Sort leaderboard"
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                    className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 focus:outline-none focus:border-rose-500 cursor-pointer"
                                >
                                    <option value="rank">Sort: Rank / Score</option>
                                    <option value="attendance">Sort: Attendance %</option>
                                    <option value="points">Sort: Volunteer Points</option>
                                    <option value="response_time">Sort: Fastest Attendance</option>
                                    <option value="membership">Sort: Membership Status</option>
                                    <option value="name">Sort: Name (A–Z)</option>
                                </select>
                            </div>
                        </div>

                        <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100 text-[11px] font-bold text-gray-400">
                            <span>
                                Showing {filteredLeaderboard.length} of {data.leaderboard.length} accounts
                            </span>
                            {(searchTerm ||
                                roleFilter !== "all" ||
                                membershipFilter !== "all" ||
                                accountFilter !== "all" ||
                                sortBy !== "rank" ||
                                attendanceYear !== "all") && (
                                <button
                                    onClick={() => {
                                        setSearchTerm("");
                                        setRoleFilter("all");
                                        setMembershipFilter("all");
                                        setAccountFilter("all");
                                        setSortBy("rank");
                                        setAttendanceYear("all");
                                    }}
                                    className="text-rose-600 hover:underline"
                                >
                                    Reset filters
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Ranked Leaderboard Table */}
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-50/80 border-b border-gray-100">
                                        <th className="px-5 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                            Rank
                                        </th>
                                        <th className="px-5 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                            Volunteer
                                        </th>
                                        <th className="px-5 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest hidden lg:table-cell">
                                            Code
                                        </th>
                                        <th className="px-5 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                            Attendance
                                        </th>
                                        <th className="px-5 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest hidden md:table-cell">
                                            Points
                                        </th>
                                        <th className="px-5 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                            Membership ({MONTH_NAMES[refMonth - 1].slice(0, 3)} {refYear})
                                        </th>
                                        <th className="px-5 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                            Score &amp; Tier
                                        </th>
                                        <th className="px-5 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest text-right">
                                            Details
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-50">
                                    {filteredLeaderboard.length === 0 ? (
                                        <tr>
                                            <td colSpan={8} className="px-6 py-16 text-center">
                                                <Users className="w-10 h-10 text-gray-200 mx-auto mb-3" />
                                                <p className="text-sm font-bold text-gray-500">
                                                    No matching volunteers found
                                                </p>
                                                <p className="text-xs text-gray-400 mt-1">
                                                    Try adjusting your search or filter selections.
                                                </p>
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredLeaderboard.map((item, idx) => {
                                            const memBadge = getMembershipBadge(item);
                                            const MemIcon = memBadge.icon;
                                            const rankBadgeStyle =
                                                item.rank === 1
                                                    ? "bg-amber-100 text-amber-700 border-amber-300"
                                                    : item.rank === 2
                                                      ? "bg-slate-100 text-slate-700 border-slate-300"
                                                      : item.rank === 3
                                                        ? "bg-orange-100 text-orange-700 border-orange-300"
                                                        : "bg-gray-50 text-gray-600 border-gray-200";

                                            return (
                                                <tr
                                                    key={item.userId}
                                                    onClick={() => setSelectedVolunteer(item)}
                                                    className="hover:bg-rose-50/30 transition-colors cursor-pointer group"
                                                >
                                                    <td className="px-5 py-4 whitespace-nowrap">
                                                        <span
                                                            className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border text-xs font-black ${rankBadgeStyle}`}
                                                        >
                                                            #{item.rank}
                                                        </span>
                                                    </td>

                                                    <td className="px-5 py-4">
                                                        <div className="flex items-center gap-3 min-w-[210px]">
                                                            <div
                                                                className={`w-10 h-10 rounded-xl overflow-hidden bg-gradient-to-br ${getAvatarGradient(idx)} flex items-center justify-center text-white text-xs font-black shrink-0 shadow-sm`}
                                                            >
                                                                {item.profilePic ? (
                                                                    <img
                                                                        src={item.profilePic}
                                                                        alt={item.fullName}
                                                                        className="w-full h-full object-cover"
                                                                    />
                                                                ) : (
                                                                    getInitials(item.fullName)
                                                                )}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                                    <p className="text-sm font-bold text-gray-900 truncate">
                                                                        {item.fullName}
                                                                    </p>
                                                                    <span
                                                                        className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                                                                            item.role === "staff"
                                                                                ? "bg-purple-50 text-purple-700 border border-purple-200"
                                                                                : "bg-blue-50 text-blue-700 border border-blue-200"
                                                                        }`}
                                                                    >
                                                                        {item.role}
                                                                    </span>
                                                                    {!item.isActive && (
                                                                        <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-gray-100 text-gray-500">
                                                                            Inactive
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <p className="text-xs text-gray-400 truncate">
                                                                    {item.email}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </td>

                                                    <td className="px-5 py-4 whitespace-nowrap hidden lg:table-cell">
                                                        <span className="text-xs font-mono font-bold text-gray-600 bg-gray-100 px-2.5 py-1 rounded-lg">
                                                            {item.membershipCode || "—"}
                                                        </span>
                                                    </td>

                                                    <td className="px-5 py-4 min-w-[150px]">
                                                        <div className="flex items-center justify-between text-xs mb-1">
                                                            <span className="font-black text-gray-900">
                                                                {item.attendanceRate}%
                                                            </span>
                                                            <span className="text-[11px] font-semibold text-gray-400">
                                                                {item.totalAttended}/{item.totalHeld}
                                                            </span>
                                                        </div>
                                                        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                                                            <div
                                                                className={`h-full rounded-full transition-all duration-500 ${getScoreBarColor(item.attendanceRate)}`}
                                                                style={{ width: `${item.attendanceRate}%` }}
                                                            />
                                                        </div>
                                                        <div className="flex items-center gap-2 flex-wrap mt-1">
                                                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded">
                                                                {item.selfSubmittedCount} Self
                                                            </span>
                                                            {item.adminUpdatedPresentCount > 0 ? (
                                                                <span className="text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                                                                    {item.adminUpdatedPresentCount} Admin
                                                                </span>
                                                            ) : (
                                                                <span className="text-[10px] font-semibold text-gray-400">
                                                                    0 Admin
                                                                </span>
                                                            )}
                                                            {item.avgResponseTimeMs !== null && (
                                                                <span className="text-[10px] font-bold text-indigo-600 flex items-center gap-0.5">
                                                                    <Clock className="w-2.5 h-2.5" />
                                                                    {formatDuration(item.avgResponseTimeMs)}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>

                                                    <td className="px-5 py-4 whitespace-nowrap hidden md:table-cell">
                                                        <span className="inline-flex items-center gap-1 text-sm font-black text-gray-900">
                                                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                                                            {item.volunteerPoints.toLocaleString()}
                                                        </span>
                                                    </td>

                                                    <td className="px-5 py-4 whitespace-nowrap">
                                                        <div className="flex flex-col gap-1 items-start">
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                <span
                                                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider ${memBadge.className}`}
                                                                >
                                                                    <MemIcon className="w-3 h-3" />
                                                                    {memBadge.label}
                                                                </span>
                                                                {item.hasCatchUpPayment && (
                                                                    <span
                                                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-700 text-[9px] font-black uppercase tracking-wider"
                                                                        title={`Multiple updates in one month: ${item.catchUpMonths.map((cm) => `${cm.label} (${cm.count})`).join(", ")}`}
                                                                    >
                                                                        <AlertTriangle className="w-2.5 h-2.5" />
                                                                        2+ in 1 mo
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <span className="text-[11px] font-medium text-gray-400">
                                                                Paid up to: {item.paidUpToLabel}
                                                            </span>
                                                        </div>
                                                    </td>

                                                    <td className="px-5 py-4 whitespace-nowrap">
                                                        <div className="flex flex-col gap-1 items-start">
                                                            <span className="text-base font-black text-gray-900">
                                                                {item.performanceScore}
                                                                <span className="text-[11px] font-bold text-gray-400">
                                                                    {" "}
                                                                    / 100
                                                                </span>
                                                            </span>
                                                            {item.tieBreakDeduction > 0 && (
                                                                <span
                                                                    className="text-[10px] font-semibold text-gray-400"
                                                                    title={`Base score: ${item.baseScore} (${item.tieBreakDeduction} tie-break step)`}
                                                                >
                                                                    Base {item.baseScore} · -{item.tieBreakDeduction} tie
                                                                </span>
                                                            )}
                                                            <span
                                                                className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${getTierBadge(item.tier)}`}
                                                            >
                                                                {item.tier}
                                                            </span>
                                                        </div>
                                                    </td>

                                                    <td className="px-5 py-4 whitespace-nowrap text-right">
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                setSelectedVolunteer(item);
                                                            }}
                                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gray-100 text-xs font-bold text-gray-700 group-hover:bg-rose-600 group-hover:text-white transition-colors"
                                                        >
                                                            View
                                                            <ChevronRight className="w-3.5 h-3.5" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {/* Volunteer Detail Modal */}
            {selectedVolunteer && (
                <div
                    className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm flex items-center justify-end p-0 sm:p-4"
                    onClick={() => setSelectedVolunteer(null)}
                >
                    <div
                        className="bg-white w-full sm:max-w-2xl h-full sm:h-auto sm:max-h-[92vh] sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div className="px-6 py-5 border-b border-gray-100 bg-gradient-to-r from-rose-50/80 to-pink-50/40 flex items-start justify-between gap-4">
                            <div className="flex items-center gap-4 min-w-0">
                                <div className="w-14 h-14 rounded-2xl overflow-hidden bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center text-white text-lg font-black shrink-0 shadow-md">
                                    {selectedVolunteer.profilePic ? (
                                        <img
                                            src={selectedVolunteer.profilePic}
                                            alt={selectedVolunteer.fullName}
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        getInitials(selectedVolunteer.fullName)
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="px-2 py-0.5 rounded-lg bg-gray-900 text-white text-[10px] font-black uppercase tracking-widest">
                                            Rank #{selectedVolunteer.rank}
                                        </span>
                                        <span
                                            className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${getTierBadge(selectedVolunteer.tier)}`}
                                        >
                                            {selectedVolunteer.tier}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-full bg-white border border-gray-200 text-[10px] font-black uppercase tracking-wider text-gray-600">
                                            {selectedVolunteer.role}
                                        </span>
                                    </div>
                                    <h3 className="text-xl font-black text-gray-900 mt-1 truncate">
                                        {selectedVolunteer.fullName}
                                    </h3>
                                    <p className="text-xs text-gray-500 truncate">
                                        {selectedVolunteer.email} · {selectedVolunteer.phone || "No phone"}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setSelectedVolunteer(null)}
                                className="p-2 rounded-xl hover:bg-white text-gray-400 hover:text-gray-700 transition-colors"
                                aria-label="Close details"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Modal Body */}
                        <div className="flex-1 overflow-y-auto p-6 space-y-6">
                            {/* Account Quick Meta */}
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                                    <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                                        Score
                                    </p>
                                    <p className="text-lg font-black text-gray-900">
                                        {selectedVolunteer.performanceScore}/100
                                    </p>
                                </div>
                                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                                    <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                                        Points
                                    </p>
                                    <p className="text-lg font-black text-gray-900">
                                        {selectedVolunteer.volunteerPoints.toLocaleString()}
                                    </p>
                                </div>
                                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                                    <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                                        Code
                                    </p>
                                    <p className="text-sm font-mono font-bold text-gray-800 mt-0.5 truncate">
                                        {selectedVolunteer.membershipCode || "—"}
                                    </p>
                                </div>
                                <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                                    <p className="text-[10px] font-black uppercase tracking-wider text-gray-400">
                                        Joined
                                    </p>
                                    <p className="text-xs font-bold text-gray-800 mt-1">
                                        {formatDate(selectedVolunteer.joinedAt)}
                                    </p>
                                </div>
                            </div>

                            {/* Score Formula Breakdown */}
                            <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 space-y-2">
                                <h4 className="text-xs font-black uppercase tracking-widest text-indigo-800">
                                    Score Calculation Breakdown
                                </h4>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                    <div className="bg-white rounded-xl p-3 border border-indigo-100">
                                        <p className="text-gray-400 font-bold">Attendance (70%)</p>
                                        <p className="text-sm font-black text-gray-900 mt-0.5">
                                            {selectedVolunteer.attendanceRate}% × 0.70 ={" "}
                                            <span className="text-indigo-600">
                                                {(selectedVolunteer.attendanceRate * 0.7).toFixed(1)}
                                            </span>
                                        </p>
                                    </div>
                                    <div className="bg-white rounded-xl p-3 border border-indigo-100">
                                        <p className="text-gray-400 font-bold">Membership (30%)</p>
                                        <p className="text-sm font-black text-gray-900 mt-0.5">
                                            {selectedVolunteer.membershipScore} × 0.30 ={" "}
                                            <span className="text-indigo-600">
                                                {(selectedVolunteer.membershipScore * 0.3).toFixed(1)}
                                            </span>
                                        </p>
                                    </div>
                                    <div className="bg-indigo-600 text-white rounded-xl p-3">
                                        <p className="text-indigo-100 font-bold">
                                            Final Score
                                            {selectedVolunteer.tieBreakDeduction > 0 &&
                                                ` (Base ${selectedVolunteer.baseScore} − ${selectedVolunteer.tieBreakDeduction})`}
                                        </p>
                                        <p className="text-lg font-black mt-0.5">
                                            {selectedVolunteer.performanceScore} / 100
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {/* Attendance Section */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-black uppercase tracking-widest text-gray-500 flex items-center gap-2">
                                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                        Attendance Breakdown
                                    </h4>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-bold text-gray-500">
                                        {selectedVolunteer.totalAttended} Present ·{" "}
                                        {selectedVolunteer.totalAbsent} Absent ·{" "}
                                        {selectedVolunteer.totalHeld} Held
                                    </span>
                                    {selectedVolunteer.avgResponseTimeMs !== null && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-[10px] font-bold">
                                            <Clock className="w-3 h-3" />
                                            Avg {formatDuration(selectedVolunteer.avgResponseTimeMs)}
                                            {selectedVolunteer.fastestResponseTimeMs !== null &&
                                                ` · Best ${formatDuration(selectedVolunteer.fastestResponseTimeMs)}`}
                                        </span>
                                    )}
                                </div>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                                    <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                                        <p className="text-[10px] font-bold text-emerald-700 uppercase">Self-Submitted</p>
                                        <p className="text-base font-black text-emerald-800 mt-0.5">
                                            {selectedVolunteer.selfSubmittedCount}
                                        </p>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200">
                                        <p className="text-[10px] font-bold text-amber-700 uppercase">Admin (Present)</p>
                                        <p className="text-base font-black text-amber-800 mt-0.5">
                                            {selectedVolunteer.adminUpdatedPresentCount}
                                        </p>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-100">
                                        <p className="text-[10px] font-bold text-gray-500 uppercase">Admin (All Edits)</p>
                                        <p className="text-base font-black text-gray-800 mt-0.5">
                                            {selectedVolunteer.adminUpdatedCount}
                                        </p>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-100">
                                        <p className="text-[10px] font-bold text-indigo-700 uppercase">Avg Response</p>
                                        <p className="text-base font-black text-indigo-800 mt-0.5">
                                            {formatDuration(selectedVolunteer.avgResponseTimeMs)}
                                        </p>
                                    </div>
                                </div>

                                {selectedVolunteer.projectSummary.length > 0 ? (
                                    <div className="space-y-2">
                                        {selectedVolunteer.projectSummary.map((proj) => (
                                            <div
                                                key={proj.projectName}
                                                className="p-3 rounded-xl border border-gray-100 bg-gray-50/60"
                                            >
                                                <div className="flex items-center justify-between text-xs mb-1.5">
                                                    <span className="font-bold text-gray-800">
                                                        {proj.projectName}
                                                    </span>
                                                    <span className="font-black text-gray-700">
                                                        {proj.attendanceRate}% ({proj.attended}/{proj.held})
                                                    </span>
                                                </div>
                                                <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full ${getScoreBarColor(proj.attendanceRate)}`}
                                                        style={{ width: `${proj.attendanceRate}%` }}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-xs text-gray-400 italic bg-gray-50 rounded-xl p-4 border border-dashed border-gray-200">
                                        No attendance records found for the selected period.
                                    </p>
                                )}

                                {selectedVolunteer.recentAttendance.length > 0 && (
                                    <div className="rounded-xl border border-gray-100 overflow-x-auto">
                                        <table className="w-full text-xs">
                                            <thead className="bg-gray-50 border-b border-gray-100">
                                                <tr>
                                                    <th className="px-3 py-2 text-left font-black text-gray-400 uppercase tracking-wider text-[10px]">
                                                        Project
                                                    </th>
                                                    <th className="px-3 py-2 text-left font-black text-gray-400 uppercase tracking-wider text-[10px]">
                                                        Broadcast
                                                    </th>
                                                    <th className="px-3 py-2 text-left font-black text-gray-400 uppercase tracking-wider text-[10px]">
                                                        Submitted
                                                    </th>
                                                    <th className="px-3 py-2 text-left font-black text-gray-400 uppercase tracking-wider text-[10px]">
                                                        Time Diff
                                                    </th>
                                                    <th className="px-3 py-2 text-right font-black text-gray-400 uppercase tracking-wider text-[10px]">
                                                        Status
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-50">
                                                {selectedVolunteer.recentAttendance.map((rec) => (
                                                    <tr key={rec._id}>
                                                        <td className="px-3 py-2 font-semibold text-gray-800">
                                                            {rec.projectName}
                                                        </td>
                                                        <td className="px-3 py-2 text-gray-500 whitespace-nowrap">
                                                            {formatDateTime(rec.broadcastAt)}
                                                        </td>
                                                        <td className="px-3 py-2 text-gray-500 whitespace-nowrap">
                                                            {formatDateTime(rec.submittedAt)}
                                                        </td>
                                                        <td className="px-3 py-2 whitespace-nowrap">
                                                            {rec.source === "admin" ? (
                                                                <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-700">
                                                                    Admin Updated
                                                                </span>
                                                            ) : rec.source === "self" ? (
                                                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                                                                    <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-100">
                                                                        Self
                                                                    </span>
                                                                    {rec.responseTimeMs !== null && (
                                                                        <span className="text-indigo-600">
                                                                            {formatDuration(rec.responseTimeMs)}
                                                                        </span>
                                                                    )}
                                                                </span>
                                                            ) : (
                                                                <span className="text-[10px] font-semibold text-gray-400">
                                                                    Auto Absent
                                                                </span>
                                                            )}
                                                        </td>
                                                        <td className="px-3 py-2 text-right whitespace-nowrap">
                                                            <span
                                                                className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                                                    rec.status === "Present"
                                                                        ? "bg-emerald-50 text-emerald-700"
                                                                        : "bg-rose-50 text-rose-700"
                                                                }`}
                                                            >
                                                                {rec.status}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>

                            {/* Membership Section */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between flex-wrap gap-2">
                                    <h4 className="text-xs font-black uppercase tracking-widest text-gray-500 flex items-center gap-2">
                                        <CreditCard className="w-4 h-4 text-rose-500" />
                                        Membership Status (vs. {MONTH_NAMES[refMonth - 1]} {refYear})
                                    </h4>
                                    {(() => {
                                        const badge = getMembershipBadge(selectedVolunteer);
                                        const Icon = badge.icon;
                                        return (
                                            <span
                                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider ${badge.className}`}
                                            >
                                                <Icon className="w-3 h-3" />
                                                {badge.label}
                                            </span>
                                        );
                                    })()}
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                                        <p className="text-[10px] font-bold text-gray-400 uppercase">Paid Up To</p>
                                        <p className="font-black text-gray-900 mt-0.5">
                                            {selectedVolunteer.paidUpToLabel}
                                        </p>
                                    </div>
                                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                                        <p className="text-[10px] font-bold text-gray-400 uppercase">Latest Plan</p>
                                        <p className="font-black text-gray-900 mt-0.5 capitalize">
                                            {selectedVolunteer.latestPlan || "—"}
                                        </p>
                                    </div>
                                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                                        <p className="text-[10px] font-bold text-gray-400 uppercase">Member Type</p>
                                        <p className="font-black text-gray-900 mt-0.5">
                                            {selectedVolunteer.memberType || "—"}
                                        </p>
                                    </div>
                                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-100">
                                        <p className="text-[10px] font-bold text-gray-400 uppercase">Total Paid</p>
                                        <p className="font-black text-gray-900 mt-0.5">
                                            ₹{selectedVolunteer.totalPaidAmount.toLocaleString("en-IN")}
                                        </p>
                                    </div>
                                </div>

                                {selectedVolunteer.hasCatchUpPayment && (
                                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
                                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                        <div className="text-xs text-amber-900">
                                            <p className="font-black">
                                                Catch-Up Payment Detected (2+ updates submitted in one month)
                                            </p>
                                            <ul className="mt-1 space-y-0.5 text-amber-800 font-medium">
                                                {selectedVolunteer.catchUpMonths.map((cm) => (
                                                    <li key={cm.monthKey}>
                                                        <strong>{cm.label}:</strong> {cm.count} submissions (
                                                        {cm.renewals.join(", ")})
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                )}

                                {selectedVolunteer.membershipHistory.length > 0 ? (
                                    <div className="rounded-xl border border-gray-100 overflow-x-auto">
                                        <table className="w-full text-xs">
                                            <thead className="bg-gray-50 border-b border-gray-100">
                                                <tr>
                                                    <th className="px-3 py-2 text-left font-black text-gray-400 uppercase tracking-wider text-[10px]">
                                                        Renewal Period
                                                    </th>
                                                    <th className="px-3 py-2 text-left font-black text-gray-400 uppercase tracking-wider text-[10px]">
                                                        Plan / Method
                                                    </th>
                                                    <th className="px-3 py-2 text-left font-black text-gray-400 uppercase tracking-wider text-[10px]">
                                                        Paid Date
                                                    </th>
                                                    <th className="px-3 py-2 text-right font-black text-gray-400 uppercase tracking-wider text-[10px]">
                                                        Amount
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-50">
                                                {selectedVolunteer.membershipHistory.map((m) => (
                                                    <tr
                                                        key={m._id}
                                                        className={m.isSameMonthDuplicate ? "bg-amber-50/60" : ""}
                                                    >
                                                        <td className="px-3 py-2 font-bold text-gray-800">
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                <span>
                                                                    {m.renewalMonth} {m.renewalYear}
                                                                </span>
                                                                {m.isSameMonthDuplicate && (
                                                                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-black uppercase">
                                                                        Same Month
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="px-3 py-2 text-gray-600 capitalize">
                                                            {m.membershipStatus} · {m.paymentMethod}
                                                        </td>
                                                        <td className="px-3 py-2 text-gray-500">
                                                            {formatDate(m.date)}
                                                        </td>
                                                        <td className="px-3 py-2 text-right font-bold text-gray-900">
                                                            ₹{m.amount.toLocaleString("en-IN")}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <p className="text-xs text-gray-400 italic bg-gray-50 rounded-xl p-4 border border-dashed border-gray-200">
                                        No membership payments found for this volunteer account.
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
