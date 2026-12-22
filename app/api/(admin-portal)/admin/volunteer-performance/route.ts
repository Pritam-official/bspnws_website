import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import Volunteer from "@/models/Volunteer";
import VolunteerAttendanceRecord from "@/models/VolunteerAttendanceRecord";
import VolunteerMembership from "@/models/VolunteerMembership";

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

function normalizeEmail(email?: string | null): string {
    return (email || "").trim().toLowerCase();
}

function normalizePhone(phone?: string | null): string {
    return (phone || "").replace(/\s+/g, "").trim();
}

function getMonthIndex(monthName?: string | null): number {
    if (!monthName) return -1;
    const normalized = monthName.trim().toLowerCase();
    return MONTH_NAMES.findIndex((m) => m.toLowerCase() === normalized);
}

function getRecordYear(rec: any): number | null {
    if (rec.date && typeof rec.date === "string") {
        const yearPart = parseInt(rec.date.split("-")[0], 10);
        if (!Number.isNaN(yearPart) && yearPart >= 2000 && yearPart <= 2100) {
            return yearPart;
        }
    }
    const raw = rec.submittedAt || rec.createdAt;
    if (!raw) return null;
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : parsed.getFullYear();
}

function getMembershipScore(state: MembershipState, monthsBehind: number): number {
    if (state === "paid_ahead" || state === "paid_on_time") return 100;
    if (state === "overdue") {
        if (monthsBehind === 1) return 50;
        if (monthsBehind >= 2 && monthsBehind <= 3) return 20;
    }
    return 0;
}

function formatMonthKey(monthKey: string): string {
    const [yStr, mStr] = monthKey.split("-");
    const y = parseInt(yStr, 10);
    const mIdx = parseInt(mStr, 10) - 1;
    if (Number.isNaN(y) || Number.isNaN(mIdx) || mIdx < 0 || mIdx > 11) {
        return monthKey;
    }
    return `${MONTH_NAMES[mIdx].slice(0, 3)} ${y}`;
}

function getSubmissionMonthKey(mem: any): string | null {
    if (mem.submittedAt) {
        const d = new Date(mem.submittedAt);
        if (!Number.isNaN(d.getTime())) {
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
        }
    }
    if (mem.date && typeof mem.date === "string") {
        const parts = mem.date.split("-");
        if (parts.length >= 2) {
            const y = parseInt(parts[0], 10);
            const m = parseInt(parts[1], 10);
            if (!Number.isNaN(y) && !Number.isNaN(m) && m >= 1 && m <= 12) {
                return `${y}-${String(m).padStart(2, "0")}`;
            }
        }
    }
    return null;
}

const MAX_RESPONSE_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 hours
const ADMIN_EDIT_TIMESTAMP_GAP_MS = 5000; // 5 seconds (legacy updatedAt > createdAt fallback)

type AttendanceSource = "self" | "admin" | "system";

function getAttendanceSource(rec: any, broadcastMs: number | undefined): AttendanceSource {
    if (rec.markedBy === "admin") return "admin";
    if (rec.markedBy === "volunteer") return "self";
    if (rec.markedBy === "system") return "system";

    // Backwards-compatible fallback for historical records created before `markedBy` existed:
    // Admin PUT calls `record.save()`, bumping `updatedAt` after `createdAt`.
    const createdMs = rec.createdAt ? new Date(rec.createdAt).getTime() : NaN;
    const updatedMs = rec.updatedAt ? new Date(rec.updatedAt).getTime() : NaN;
    if (!Number.isNaN(createdMs) && !Number.isNaN(updatedMs) && updatedMs - createdMs > ADMIN_EDIT_TIMESTAMP_GAP_MS) {
        return "admin";
    }

    if (rec.status === "Present") {
        const rawSub = rec.submittedAt || rec.createdAt;
        const submittedMs = rawSub ? new Date(rawSub).getTime() : NaN;
        if (broadcastMs !== undefined && !Number.isNaN(submittedMs) && submittedMs - broadcastMs > MAX_RESPONSE_WINDOW_MS) {
            return "admin";
        }
        return "self";
    }

    return "system";
}

function getPerformanceTier(score: number): PerformanceTier {
    if (score >= 85) return "Top Performer";
    if (score >= 65) return "Good";
    if (score >= 40) return "Needs Attention";
    return "At Risk";
}

export async function GET(req: NextRequest) {
    try {
        await connectDB();

        const { searchParams } = new URL(req.url);
        const now = new Date();

        // Ongoing reference month/year for membership comparison (1-based month in query param)
        const refYearParam = parseInt(searchParams.get("refYear") || "", 10);
        const refMonthParam = parseInt(searchParams.get("refMonth") || "", 10);

        const refYear =
            !Number.isNaN(refYearParam) && refYearParam >= 2020 && refYearParam <= 2100
                ? refYearParam
                : now.getFullYear();
        const refMonthIndex =
            !Number.isNaN(refMonthParam) && refMonthParam >= 1 && refMonthParam <= 12
                ? refMonthParam - 1
                : now.getMonth();

        const refPeriodVal = refYear * 12 + refMonthIndex;
        const refLabel = `${MONTH_NAMES[refMonthIndex]} ${refYear}`;

        // Optional attendance year filter ("all" or YYYY)
        const attendanceYearParam = searchParams.get("attendanceYear") || "all";
        const parsedAttendanceYear =
            attendanceYearParam !== "all" ? parseInt(attendanceYearParam, 10) : NaN;
        const filterAttendanceYear =
            !Number.isNaN(parsedAttendanceYear) &&
                parsedAttendanceYear >= 2000 &&
                parsedAttendanceYear <= 2100
                ? parsedAttendanceYear
                : null;

        // Batched queries in parallel — avoids N+1 database calls
        const [users, volunteerDocs, attendanceRecords, membershipRecords, sessionMasters] =
            await Promise.all([
                User.find({ role: { $in: ["volunteer", "staff"] } })
                    .select("-password")
                    .sort({ createdAt: -1 })
                    .lean(),
                Volunteer.find({}).select("email profilePic").lean(),
                VolunteerAttendanceRecord.find({
                    volunteerId: { $ne: "SESSION_MASTER" },
                })
                    .select(
                        "sessionId volunteerId email name projectName venue date status submittedAt createdAt updatedAt markedBy"
                    )
                    .lean(),
                VolunteerMembership.find({})
                    .select(
                        "name email memberType phoneNumber date membershipStatus renewalMonth renewalYear paymentMethod amount submittedAt"
                    )
                    .lean(),
                VolunteerAttendanceRecord.find({ volunteerId: "SESSION_MASTER" })
                    .select("_id submittedAt createdAt")
                    .lean(),
            ]);

        const totalSessionsHeld = sessionMasters.length;

        // Map SESSION_MASTER _id -> broadcast timestamp (ms)
        const sessionBroadcastMap = new Map<string, number>();
        for (const s of sessionMasters as any[]) {
            const raw = s.submittedAt || s.createdAt;
            if (raw) {
                const ms = new Date(raw).getTime();
                if (!Number.isNaN(ms)) {
                    sessionBroadcastMap.set(s._id.toString(), ms);
                }
            }
        }

        // Map fallback profile pictures from Volunteer collection by lowercase email
        const volunteerProfilePicMap = new Map<string, string>();
        for (const v of volunteerDocs as any[]) {
            const emailKey = normalizeEmail(v.email);
            if (emailKey && v.profilePic) {
                volunteerProfilePicMap.set(emailKey, v.profilePic);
            }
        }

        // Index users by _id, email, and normalized phone for O(1) matching
        const userIdSet = new Set<string>();
        const userIdByEmail = new Map<string, string>();
        const userIdByPhone = new Map<string, string>();

        const attendanceByUser = new Map<string, any[]>();
        const membershipsByUser = new Map<string, any[]>();

        for (const u of users as any[]) {
            const uid = u._id.toString();
            userIdSet.add(uid);
            attendanceByUser.set(uid, []);
            membershipsByUser.set(uid, []);

            const emailKey = normalizeEmail(u.email);
            if (emailKey && !userIdByEmail.has(emailKey)) {
                userIdByEmail.set(emailKey, uid);
            }
            const phoneKey = normalizePhone(u.phone);
            if (phoneKey && phoneKey.length >= 8 && !userIdByPhone.has(phoneKey)) {
                userIdByPhone.set(phoneKey, uid);
            }
        }

        // Track available years across all attendance records
        const attendanceYearSet = new Set<number>();

        // Assign each attendance record to its matching user (prefer volunteerId, fallback email)
        for (const rec of attendanceRecords as any[]) {
            const recYear = getRecordYear(rec);
            if (recYear !== null) {
                attendanceYearSet.add(recYear);
            }
            if (filterAttendanceYear !== null && recYear !== filterAttendanceYear) {
                continue;
            }

            const recVolId = rec.volunteerId ? String(rec.volunteerId) : "";
            const recEmail = normalizeEmail(rec.email);

            let matchedUid: string | undefined;
            if (recVolId && userIdSet.has(recVolId)) {
                matchedUid = recVolId;
            } else if (recEmail && userIdByEmail.has(recEmail)) {
                matchedUid = userIdByEmail.get(recEmail);
            }

            if (matchedUid) {
                attendanceByUser.get(matchedUid)!.push(rec);
            }
        }

        // Assign each membership record to its matching user (prefer email, fallback normalized phone)
        for (const mem of membershipRecords as any[]) {
            const memEmail = normalizeEmail(mem.email);
            const memPhone = normalizePhone(mem.phoneNumber);

            let matchedUid: string | undefined;
            if (memEmail && userIdByEmail.has(memEmail)) {
                matchedUid = userIdByEmail.get(memEmail);
            } else if (memPhone && userIdByPhone.has(memPhone)) {
                matchedUid = userIdByPhone.get(memPhone);
            }

            if (matchedUid) {
                membershipsByUser.get(matchedUid)!.push(mem);
            }
        }

        // Build performance entry for each volunteer account
        const entries = (users as any[]).map((u) => {
            const uid = u._id.toString();
            const fullName = `${u.firstName || ""} ${u.lastName || ""}`.trim() || u.email || "Unknown";
            const emailKey = normalizeEmail(u.email);
            const profilePic = u.profilePic || volunteerProfilePicMap.get(emailKey) || "";

            // ── Attendance aggregation & response time calculation ──────────────
            const userAttendance = attendanceByUser.get(uid) || [];
            let totalHeld = 0;
            let totalAttended = 0;
            let totalAbsent = 0;
            let selfSubmittedCount = 0;
            let adminUpdatedPresentCount = 0;
            let adminUpdatedCount = 0;
            let totalResponseTimeMs = 0;
            let timedSubmissionsCount = 0;
            let fastestResponseTimeMs: number | null = null;
            const projectMap = new Map<string, { held: number; attended: number; absent: number }>();

            for (const rec of userAttendance) {
                totalHeld += 1;
                const isPresent = rec.status === "Present";
                const isAbsent = rec.status === "Absent";
                if (isPresent) totalAttended += 1;
                if (isAbsent) totalAbsent += 1;

                const broadcastMs = rec.sessionId
                    ? sessionBroadcastMap.get(String(rec.sessionId))
                    : undefined;
                const source = getAttendanceSource(rec, broadcastMs);

                if (source === "admin") {
                    adminUpdatedCount += 1;
                    if (isPresent) adminUpdatedPresentCount += 1;
                } else if (isPresent && source === "self") {
                    selfSubmittedCount += 1;
                }

                // Measure time diff between admin session broadcast and volunteer self-submission
                if (isPresent && source === "self" && broadcastMs !== undefined) {
                    const rawSub = rec.submittedAt || rec.createdAt;
                    const submittedMs = rawSub ? new Date(rawSub).getTime() : NaN;
                    if (!Number.isNaN(submittedMs)) {
                        const rawDiff = submittedMs - broadcastMs;
                        if (rawDiff <= MAX_RESPONSE_WINDOW_MS) {
                            const clampedDiff = Math.max(0, rawDiff);
                            totalResponseTimeMs += clampedDiff;
                            timedSubmissionsCount += 1;
                            if (fastestResponseTimeMs === null || clampedDiff < fastestResponseTimeMs) {
                                fastestResponseTimeMs = clampedDiff;
                            }
                        }
                    }
                }

                const projectName = rec.projectName || "Unknown";
                if (!projectMap.has(projectName)) {
                    projectMap.set(projectName, { held: 0, attended: 0, absent: 0 });
                }
                const proj = projectMap.get(projectName)!;
                proj.held += 1;
                if (isPresent) proj.attended += 1;
                if (isAbsent) proj.absent += 1;
            }

            const attendanceRate = totalHeld > 0 ? Math.round((totalAttended / totalHeld) * 100) : 0;
            const volunteerPoints = totalAttended * 100;
            const avgResponseTimeMs =
                timedSubmissionsCount > 0 ? Math.round(totalResponseTimeMs / timedSubmissionsCount) : null;

            const projectSummary = Array.from(projectMap.entries())
                .map(([projectName, stats]) => ({
                    projectName,
                    held: stats.held,
                    attended: stats.attended,
                    absent: stats.absent,
                    attendanceRate: stats.held > 0 ? Math.round((stats.attended / stats.held) * 100) : 0,
                }))
                .sort((a, b) => b.held - a.held);

            const recentAttendance = [...userAttendance]
                .sort((a, b) => {
                    const ta = new Date(a.submittedAt || a.createdAt || 0).getTime();
                    const tb = new Date(b.submittedAt || b.createdAt || 0).getTime();
                    return tb - ta;
                })
                .slice(0, 10)
                .map((r) => {
                    const broadcastMs = r.sessionId
                        ? sessionBroadcastMap.get(String(r.sessionId))
                        : undefined;
                    const rawSub = r.submittedAt || r.createdAt || null;
                    const submittedMs = rawSub ? new Date(rawSub).getTime() : NaN;
                    const source = getAttendanceSource(r, broadcastMs);
                    const isAdminAdjusted = source === "admin";

                    let responseTimeMs: number | null = null;
                    if (
                        r.status === "Present" &&
                        source === "self" &&
                        broadcastMs !== undefined &&
                        !Number.isNaN(submittedMs)
                    ) {
                        const rawDiff = submittedMs - broadcastMs;
                        if (rawDiff <= MAX_RESPONSE_WINDOW_MS) {
                            responseTimeMs = Math.max(0, rawDiff);
                        }
                    }

                    return {
                        _id: r._id.toString(),
                        projectName: r.projectName || "Unknown",
                        venue: r.venue || "",
                        date: r.date || "",
                        status: r.status || "",
                        source,
                        broadcastAt: broadcastMs !== undefined ? new Date(broadcastMs).toISOString() : null,
                        submittedAt: rawSub,
                        responseTimeMs,
                        isAdminAdjusted,
                    };
                });

            // ── Membership aggregation (matches MembershipDashboard logic) ──────
            const userMemberships = membershipsByUser.get(uid) || [];
            let maxPaidVal = -1;
            let maxPaidYear: number | null = null;
            let maxPaidMonthIndex = -1;
            let latestMembershipRecord: any = null;
            let latestMembershipPeriod = -1;
            let totalPaidAmount = 0;

            for (const m of userMemberships) {
                totalPaidAmount += Number(m.amount) || 0;
                const mIdx = getMonthIndex(m.renewalMonth);
                const mYear = Number(m.renewalYear);
                if (mIdx !== -1 && !Number.isNaN(mYear) && mYear > 0) {
                    const periodVal = mYear * 12 + mIdx;
                    if (periodVal > maxPaidVal) {
                        maxPaidVal = periodVal;
                        maxPaidYear = mYear;
                        maxPaidMonthIndex = mIdx;
                    }
                    if (
                        periodVal > latestMembershipPeriod ||
                        (periodVal === latestMembershipPeriod &&
                            new Date(m.submittedAt || 0).getTime() >
                            new Date(latestMembershipRecord?.submittedAt || 0).getTime())
                    ) {
                        latestMembershipPeriod = periodVal;
                        latestMembershipRecord = m;
                    }
                } else if (!latestMembershipRecord) {
                    latestMembershipRecord = m;
                }
            }

            let membershipState: MembershipState = "no_record";
            let monthsBehind = 0;
            let isMembershipOnTime = false;
            let paidUpToLabel = "—";

            if (maxPaidVal !== -1 && maxPaidYear !== null && maxPaidMonthIndex !== -1) {
                paidUpToLabel = `${MONTH_NAMES[maxPaidMonthIndex]} ${maxPaidYear}`;
                if (maxPaidVal > refPeriodVal) {
                    membershipState = "paid_ahead";
                    monthsBehind = 0;
                    isMembershipOnTime = true;
                } else if (maxPaidVal === refPeriodVal) {
                    membershipState = "paid_on_time";
                    monthsBehind = 0;
                    isMembershipOnTime = true;
                } else {
                    membershipState = "overdue";
                    monthsBehind = refPeriodVal - maxPaidVal;
                    isMembershipOnTime = false;
                }
            }

            const membershipScore = getMembershipScore(membershipState, monthsBehind);

            // Detect catch-up / bulk payments: 2+ submissions within the same calendar month (submittedAt)
            const submissionsByMonth = new Map<string, string[]>();
            for (const m of userMemberships) {
                const mKey = getSubmissionMonthKey(m);
                if (!mKey) continue;
                if (!submissionsByMonth.has(mKey)) {
                    submissionsByMonth.set(mKey, []);
                }
                const renewalLabel = [m.renewalMonth, m.renewalYear].filter(Boolean).join(" ").trim() || "Unknown";
                submissionsByMonth.get(mKey)!.push(renewalLabel);
            }

            const catchUpMonthKeys = new Set<string>();
            const catchUpMonths = Array.from(submissionsByMonth.entries())
                .filter(([, renewals]) => renewals.length >= 2)
                .sort(([a], [b]) => b.localeCompare(a))
                .map(([monthKey, renewals]) => {
                    catchUpMonthKeys.add(monthKey);
                    return {
                        monthKey,
                        label: formatMonthKey(monthKey),
                        count: renewals.length,
                        renewals,
                    };
                });

            const hasCatchUpPayment = catchUpMonths.length > 0;
            const catchUpCount = catchUpMonths.reduce((sum, cm) => sum + (cm.count - 1), 0);

            const membershipHistory = [...userMemberships]
                .sort((a, b) => {
                    const pa = (Number(a.renewalYear) || 0) * 12 + Math.max(0, getMonthIndex(a.renewalMonth));
                    const pb = (Number(b.renewalYear) || 0) * 12 + Math.max(0, getMonthIndex(b.renewalMonth));
                    if (pb !== pa) return pb - pa;
                    return new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime();
                })
                .slice(0, 12)
                .map((m) => {
                    const submittedMonthKey = getSubmissionMonthKey(m);
                    return {
                        _id: m._id.toString(),
                        renewalMonth: m.renewalMonth || "",
                        renewalYear: m.renewalYear || null,
                        date: m.date || "",
                        membershipStatus: m.membershipStatus || "",
                        memberType: m.memberType || "Normal Member",
                        paymentMethod: m.paymentMethod || "",
                        amount: Number(m.amount) || 0,
                        submittedAt: m.submittedAt || null,
                        submittedMonthKey,
                        isSameMonthDuplicate: submittedMonthKey
                            ? catchUpMonthKeys.has(submittedMonthKey)
                            : false,
                    };
                });

            // ── Composite Performance Score (70% Attendance + 30% Membership) ───
            const baseScore = Math.round(attendanceRate * 0.7 + membershipScore * 0.3);
            const tier = getPerformanceTier(baseScore);

            return {
                userId: uid,
                fullName,
                email: u.email || "",
                phone: u.phone || "",
                membershipCode: u.membershipCode || "",
                role: u.role || "volunteer",
                isActive: u.isActive !== false,
                profilePic,
                joinedAt: u.createdAt || null,

                // Attendance
                totalHeld,
                totalAttended,
                totalAbsent,
                selfSubmittedCount,
                adminUpdatedPresentCount,
                adminUpdatedCount,
                attendanceRate,
                volunteerPoints,
                avgResponseTimeMs,
                fastestResponseTimeMs,
                timedSubmissionsCount,
                projectSummary,
                recentAttendance,

                // Membership
                membershipState,
                isMembershipOnTime,
                monthsBehind,
                maxPaidVal,
                paidUpToLabel,
                paidUpToYear: maxPaidYear,
                paidUpToMonthIndex: maxPaidMonthIndex,
                membershipScore,
                hasCatchUpPayment,
                catchUpCount,
                catchUpMonths,
                latestPlan: latestMembershipRecord?.membershipStatus || null,
                memberType: latestMembershipRecord?.memberType || null,
                lastPaymentDate: latestMembershipRecord?.date || null,
                totalPaidAmount,
                membershipCount: userMemberships.length,
                membershipHistory,

                // Ranking
                baseScore,
                tieBreakDeduction: 0, // populated after sorting
                performanceScore: baseScore,
                tier,
                rank: 0, // populated after sorting
            };
        });

        // Sort deterministically for leaderboard ranking
        entries.sort((a, b) => {
            // 1. Higher base composite performance score (70% attendance + 30% membership)
            if (b.baseScore !== a.baseScore) {
                return b.baseScore - a.baseScore;
            }
            // 2. Higher attendance rate
            if (b.attendanceRate !== a.attendanceRate) {
                return b.attendanceRate - a.attendanceRate;
            }
            // 3. Higher total attended programs (and volunteer points)
            if (b.totalAttended !== a.totalAttended) {
                return b.totalAttended - a.totalAttended;
            }
            // 4. Membership paid up to ongoing month before overdue/unpaid
            if (a.isMembershipOnTime !== b.isMembershipOnTime) {
                return a.isMembershipOnTime ? -1 : 1;
            }
            // 5. No catch-up payment (2+ updates in 1 month) before catch-up flagged
            if (a.hasCatchUpPayment !== b.hasCatchUpPayment) {
                return a.hasCatchUpPayment ? 1 : -1;
            }
            // 6. Fewer admin-updated Present records (more self-submitted attendance)
            if (a.adminUpdatedPresentCount !== b.adminUpdatedPresentCount) {
                return a.adminUpdatedPresentCount - b.adminUpdatedPresentCount;
            }
            // 7. Higher self-submitted Present count
            if (b.selfSubmittedCount !== a.selfSubmittedCount) {
                return b.selfSubmittedCount - a.selfSubmittedCount;
            }
            // 8. Faster average attendance response time (broadcast -> submission)
            const aTime = a.avgResponseTimeMs;
            const bTime = b.avgResponseTimeMs;
            if (aTime !== bTime) {
                if (aTime === null) return 1;
                if (bTime === null) return -1;
                return aTime - bTime;
            }
            // 9. Higher membership paid-up-to period (e.g. May 2027 > Apr 2027 > Dec 2026)
            if (b.maxPaidVal !== a.maxPaidVal) {
                return b.maxPaidVal - a.maxPaidVal;
            }
            // 10. Final alphabetical fallback
            return a.fullName.localeCompare(b.fullName);
        });

        // Apply clean 0.5 step tie-break differences so ranked volunteers have distinct scores
        let prevScore = Infinity;
        entries.forEach((entry, index) => {
            entry.rank = index + 1;
            if (entry.baseScore < prevScore) {
                entry.performanceScore = entry.baseScore;
            } else {
                entry.performanceScore = Math.max(0, Number((prevScore - 0.5).toFixed(1)));
            }
            entry.tieBreakDeduction = Number((entry.baseScore - entry.performanceScore).toFixed(1));
            entry.tier = getPerformanceTier(entry.performanceScore);
            prevScore = entry.performanceScore;
        });

        // Summary KPIs
        const totalVolunteers = entries.length;
        const paidAheadCount = entries.filter((e) => e.membershipState === "paid_ahead").length;
        const paidOnTimeOnlyCount = entries.filter((e) => e.membershipState === "paid_on_time").length;
        const paidOnTimeCount = paidAheadCount + paidOnTimeOnlyCount;
        const overdueCount = entries.filter((e) => e.membershipState === "overdue").length;
        const noRecordCount = entries.filter((e) => e.membershipState === "no_record").length;
        const overdueOrUnpaidCount = overdueCount + noRecordCount;
        const catchUpFlaggedCount = entries.filter((e) => e.hasCatchUpPayment).length;
        const totalSelfSubmitted = entries.reduce((sum, e) => sum + e.selfSubmittedCount, 0);
        const totalAdminUpdatedPresent = entries.reduce((sum, e) => sum + e.adminUpdatedPresentCount, 0);
        const totalAdminUpdated = entries.reduce((sum, e) => sum + e.adminUpdatedCount, 0);

        const avgAttendanceRate =
            totalVolunteers > 0
                ? Math.round(entries.reduce((sum, e) => sum + e.attendanceRate, 0) / totalVolunteers)
                : 0;
        const avgPerformanceScore =
            totalVolunteers > 0
                ? Math.round(entries.reduce((sum, e) => sum + e.performanceScore, 0) / totalVolunteers)
                : 0;
        const totalPointsAwarded = entries.reduce((sum, e) => sum + e.volunteerPoints, 0);

        const topPerformer =
            entries.length > 0
                ? {
                    fullName: entries[0].fullName,
                    performanceScore: entries[0].performanceScore,
                    attendanceRate: entries[0].attendanceRate,
                    volunteerPoints: entries[0].volunteerPoints,
                    paidUpToLabel: entries[0].paidUpToLabel,
                }
                : null;

        const availableAttendanceYears = Array.from(attendanceYearSet).sort((a, b) => b - a);
        if (availableAttendanceYears.length === 0) {
            availableAttendanceYears.push(now.getFullYear());
        }

        return NextResponse.json(
            {
                success: true,
                meta: {
                    referenceMonth: refMonthIndex + 1,
                    referenceYear: refYear,
                    referenceLabel: refLabel,
                    attendanceYear: filterAttendanceYear ?? "all",
                    availableAttendanceYears,
                    totalSessionsHeld,
                    scoringWeights: { attendance: 70, membership: 30 },
                    tieBreakers: [
                        "No catch-up payment (2+ updates in 1 month)",
                        "Fewer admin-updated / more self-submitted attendance",
                        "Faster attendance response time",
                        "Paid up to furthest month",
                    ],
                    generatedAt: now.toISOString(),
                },
                summary: {
                    totalVolunteers,
                    paidOnTimeCount,
                    paidAheadCount,
                    overdueCount,
                    noRecordCount,
                    overdueOrUnpaidCount,
                    catchUpFlaggedCount,
                    totalSelfSubmitted,
                    totalAdminUpdatedPresent,
                    totalAdminUpdated,
                    avgAttendanceRate,
                    avgPerformanceScore,
                    totalPointsAwarded,
                    topPerformer,
                },
                leaderboard: entries,
            },
            { status: 200 }
        );
    } catch (error: any) {
        console.error("[volunteer-performance] GET error:", error);
        return NextResponse.json(
            { success: false, error: error.message || "Failed to load volunteer performance data" },
            { status: 500 }
        );
    }
}
