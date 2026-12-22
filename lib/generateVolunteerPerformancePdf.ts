export interface VolunteerPerformancePdfRow {
    rank: number;
    fullName: string;
    email?: string;
    role?: string;
    profilePic?: string;
    totalHeld: number;
    totalAttended: number;
    totalAbsent: number;
    selfSubmittedCount?: number;
    adminUpdatedPresentCount?: number;
    attendanceRate: number;
    volunteerPoints: number;
    avgResponseTime: string;
    membershipStatusLabel: string;
    membershipState: "paid_ahead" | "paid_on_time" | "overdue" | "no_record";
    paidUpToLabel: string;
    monthsBehind: number;
    hasCatchUpPayment: boolean;
    catchUpMonthsText: string;
    membershipScore: number;
    performanceScore: number;
    tier: "Top Performer" | "Good" | "Needs Attention" | "At Risk";
}

export interface VolunteerPerformancePdfOptions {
    referenceLabel: string;
    attendanceScopeLabel: string;
    activeVolunteerTagline?: string;
    summary: {
        totalVolunteers: number;
        avgAttendanceRate: number;
        avgPerformanceScore: number;
        paidOnTimeCount: number;
        overdueOrUnpaidCount: number;
        catchUpFlaggedCount: number;
    };
    rows: VolunteerPerformancePdfRow[];
}

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return (name.slice(0, 2) || "V").toUpperCase();
}

const AVATAR_COLORS: [number, number, number][] = [
    [225, 29, 72], // rose
    [79, 70, 229], // indigo
    [5, 150, 105], // emerald
    [124, 58, 237], // violet
    [217, 119, 6], // amber
    [2, 132, 199], // sky
];

async function fetchUrlAsDataUrl(src: string): Promise<string | null> {
    try {
        const res = await fetch(src);
        if (!res.ok) return null;
        const blob = await res.blob();
        return await new Promise<string | null>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => (typeof reader.result === "string" ? resolve(reader.result) : resolve(null));
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
        });
    } catch {
        return null;
    }
}

/**
 * Converts any image URL or base64 data URI (JPEG/PNG/WebP) into a
 * square center-cropped PNG data URL (circular or rounded-square) compatible with jsPDF.
 */
async function toAvatarPng(
    src?: string,
    size = 96,
    shape: "circle" | "rounded" = "circle"
): Promise<string | null> {
    if (!src) return null;

    let loadSrc = src;
    if (!src.startsWith("data:")) {
        // Attempt fetch -> blob data URL to avoid canvas taint issues
        const fetched = await fetchUrlAsDataUrl(src);
        if (fetched) {
            loadSrc = fetched;
        }
    }

    return await new Promise<string | null>((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        const timeout = setTimeout(() => resolve(null), 5000);

        img.onload = () => {
            clearTimeout(timeout);
            try {
                const canvas = document.createElement("canvas");
                canvas.width = size;
                canvas.height = size;
                const ctx = canvas.getContext("2d");
                if (!ctx) {
                    resolve(null);
                    return;
                }

                // Clip path
                ctx.beginPath();
                if (shape === "circle") {
                    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
                } else {
                    const r = size * 0.18;
                    ctx.moveTo(r, 0);
                    ctx.lineTo(size - r, 0);
                    ctx.quadraticCurveTo(size, 0, size, r);
                    ctx.lineTo(size, size - r);
                    ctx.quadraticCurveTo(size, size, size - r, size);
                    ctx.lineTo(r, size);
                    ctx.quadraticCurveTo(0, size, 0, size - r);
                    ctx.lineTo(0, r);
                    ctx.quadraticCurveTo(0, 0, r, 0);
                }
                ctx.closePath();
                ctx.clip();

                // Center-crop ("object-cover")
                const iw = img.naturalWidth || img.width;
                const ih = img.naturalHeight || img.height;
                const scale = Math.max(size / iw, size / ih);
                const sw = iw * scale;
                const sh = ih * scale;
                const dx = (size - sw) / 2;
                const dy = (size - sh) / 2;

                ctx.drawImage(img, dx, dy, sw, sh);
                resolve(canvas.toDataURL("image/png"));
            } catch {
                resolve(null);
            }
        };

        img.onerror = () => {
            clearTimeout(timeout);
            resolve(null);
        };

        img.src = loadSrc;
    });
}

interface ColumnDef {
    key: string;
    label: string;
    width: number;
    align: "left" | "center" | "right";
}

// Sums to exactly 400mm (A3 landscape 420mm minus 10mm left & right margins)
const COLUMNS: ColumnDef[] = [
    { key: "rank", label: "Rank", width: 12, align: "center" },
    { key: "volunteer", label: "Volunteer Name", width: 52, align: "left" },
    { key: "held", label: "Programs\nHeld", width: 16, align: "center" },
    { key: "attended", label: "Programs\nAttended", width: 19, align: "center" },
    { key: "absent", label: "Programs\nAbsent", width: 16, align: "center" },
    { key: "self", label: "Self\nMarked", width: 15, align: "center" },
    { key: "admin", label: "Admin\nUpdated", width: 15, align: "center" },
    { key: "rate", label: "Attendance\nRate (%)", width: 20, align: "center" },
    { key: "points", label: "Volunteer\nPoints", width: 20, align: "center" },
    { key: "response", label: "Avg Response\nTime", width: 22, align: "center" },
    { key: "memStatus", label: "Membership\nStatus", width: 25, align: "center" },
    { key: "paidUpTo", label: "Paid Up To", width: 23, align: "center" },
    { key: "behind", label: "Months\nBehind", width: 16, align: "center" },
    { key: "catchUpFlag", label: "Catch-Up\n(2+ in 1 mo)", width: 24, align: "center" },
    { key: "catchUpMonths", label: "Catch-Up Months", width: 35, align: "left" },
    { key: "memScore", label: "Membership\nScore", width: 22, align: "center" },
    { key: "perfScore", label: "Performance\nScore", width: 21, align: "center" },
    { key: "tier", label: "Tier", width: 27, align: "center" },
];

const getColumnWidth = (key: string): number => COLUMNS.find((c) => c.key === key)?.width ?? 20;

export async function downloadVolunteerPerformancePdf(
    options: VolunteerPerformancePdfOptions
): Promise<void> {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a3" });

    const pageWidth = 420;
    const pageHeight = 297;
    const margin = 10;
    const contentWidth = pageWidth - margin * 2; // 400mm
    const bottomLimit = pageHeight - 13;

    // Preload logo, circular table avatars, and rounded-square podium avatars in parallel
    const topThreeRows = options.rows.filter((r) => r.rank >= 1 && r.rank <= 3).slice(0, 3);
    const [logoDataUrl, avatars, podiumAvatars] = await Promise.all([
        fetchUrlAsDataUrl("/ngo-logo.jpg").then((r) => r || fetchUrlAsDataUrl("/logo.jpg")),
        Promise.all(options.rows.map((r) => toAvatarPng(r.profilePic, 96, "circle"))),
        Promise.all(topThreeRows.map((r) => toAvatarPng(r.profilePic, 128, "rounded"))),
    ]);

    const generatedAt = new Date().toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });

    const drawPageBorder = () => {
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.35);
        doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
    };

    const drawFooter = (pageNum: number, totalPages: number) => {
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.25);
        doc.line(margin, pageHeight - 10.5, pageWidth - margin, pageHeight - 10.5);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        doc.setTextColor(100, 116, 139);
        doc.text(
            `BSPNWS Volunteer Performance Report  •  Reference: ${options.referenceLabel}  •  Generated: ${generatedAt}`,
            margin,
            pageHeight - 6.8
        );
        doc.text(`Page ${pageNum} of ${totalPages}`, pageWidth - margin, pageHeight - 6.8, {
            align: "right",
        });
    };

    const drawHeaderBanner = (): number => {
        const y = margin;
        doc.setFillColor(255, 241, 242); // soft rose tint
        doc.setDrawColor(254, 205, 211);
        doc.setLineWidth(0.35);
        doc.roundedRect(margin, y, contentWidth, 24, 2, 2, "FD");

        // Accent bar
        doc.setFillColor(225, 29, 72);
        doc.roundedRect(margin, y, 2.5, 24, 1, 1, "F");

        let textStartX = margin + 6;
        if (logoDataUrl) {
            try {
                const imgFmt = logoDataUrl.startsWith("data:image/png") ? "PNG" : "JPEG";
                doc.addImage(logoDataUrl, imgFmt, margin + 5.5, y + 3, 18, 18);
                textStartX = margin + 27;
            } catch {
                // Skip logo if malformed
            }
        }

        doc.setFont("helvetica", "bold");
        doc.setFontSize(13.5);
        doc.setTextColor(15, 23, 42);
        doc.text("BURDWAN SADAR PYARA NUTRITION WELFARE SOCIETY (BSPNWS)", textStartX, y + 9);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(10.5);
        doc.setTextColor(225, 29, 72);
        doc.text("Volunteer Performance Tracker Report", textStartX, y + 15.2);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(71, 85, 105);
        doc.text(
            `Ongoing / Reference Month: ${options.referenceLabel}   •   Attendance Scope: ${options.attendanceScopeLabel}   •   Total Listed: ${options.rows.length}`,
            textStartX,
            y + 20.4
        );

        // Right meta box
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(226, 232, 240);
        doc.roundedRect(pageWidth - margin - 108, y + 3.2, 104, 17.6, 1.5, 1.5, "FD");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.8);
        doc.setTextColor(51, 65, 85);
        doc.text("SCORING FORMULA & TIE-BREAKERS", pageWidth - margin - 104, y + 8);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.3);
        doc.setTextColor(100, 116, 139);
        doc.text(
            "Score = 70% Attendance Rate + 30% Membership Status (On Time / Ahead = 100)",
            pageWidth - margin - 104,
            y + 12.6
        );
        doc.text(
            "Tie-breakers: No Catch-Up > Fewer Admin Edits > Faster Response > Furthest Paid",
            pageWidth - margin - 104,
            y + 16.8
        );

        // KPI strip
        const kpiY = y + 27;
        const kpis = [
            { label: "VOLUNTEER ACCOUNTS", value: String(options.summary.totalVolunteers), color: [79, 70, 229] as [number, number, number] },
            { label: "AVG ATTENDANCE", value: `${options.summary.avgAttendanceRate}%`, color: [37, 99, 235] as [number, number, number] },
            { label: "AVG SCORE", value: `${options.summary.avgPerformanceScore} / 100`, color: [15, 23, 42] as [number, number, number] },
            { label: "PAID ON TIME / AHEAD", value: String(options.summary.paidOnTimeCount), color: [5, 150, 105] as [number, number, number] },
            { label: "OVERDUE / NO RECORD", value: String(options.summary.overdueOrUnpaidCount), color: [217, 119, 6] as [number, number, number] },
            { label: "CATCH-UP (2+ IN 1 MO)", value: String(options.summary.catchUpFlaggedCount), color: [225, 29, 72] as [number, number, number] },
        ];
        const gap = 3.2;
        const cardW = (contentWidth - gap * (kpis.length - 1)) / kpis.length;

        kpis.forEach((kpi, idx) => {
            const cx = margin + idx * (cardW + gap);
            doc.setFillColor(248, 250, 252);
            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(0.25);
            doc.roundedRect(cx, kpiY, cardW, 13, 1.5, 1.5, "FD");

            doc.setFont("helvetica", "bold");
            doc.setFontSize(6);
            doc.setTextColor(100, 116, 139);
            doc.text(kpi.label, cx + 4, kpiY + 4.8);

            doc.setFont("helvetica", "bold");
            doc.setFontSize(10.5);
            doc.setTextColor(kpi.color[0], kpi.color[1], kpi.color[2]);
            doc.text(kpi.value, cx + 4, kpiY + 10.5);
        });

        return kpiY + 17;
    };

    const drawTableHeader = (y: number): number => {
        const headerHeight = 11.5;
        doc.setFillColor(15, 23, 42); // dark slate
        doc.rect(margin, y, contentWidth, headerHeight, "F");

        doc.setDrawColor(51, 65, 85);
        doc.setLineWidth(0.2);

        let x = margin;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.6);
        doc.setTextColor(255, 255, 255);

        for (const col of COLUMNS) {
            const lines = col.label.split("\n");
            const lineHeight = 3.2;
            const totalTextH = lines.length * lineHeight;
            const startY = y + (headerHeight - totalTextH) / 2 + 2.4;

            lines.forEach((line, i) => {
                if (col.align === "center") {
                    doc.text(line, x + col.width / 2, startY + i * lineHeight, { align: "center" });
                } else if (col.align === "right") {
                    doc.text(line, x + col.width - 2, startY + i * lineHeight, { align: "right" });
                } else {
                    doc.text(line, x + 2.5, startY + i * lineHeight);
                }
            });

            if (x > margin) {
                doc.line(x, y, x, y + headerHeight);
            }
            x += col.width;
        }

        return y + headerHeight;
    };

    const drawCompactContinuationHeader = (): number => {
        const y = margin;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);
        doc.text("BSPNWS — Volunteer Performance Tracker Report (Continued)", margin, y + 5.5);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7);
        doc.setTextColor(100, 116, 139);
        doc.text(
            `Reference: ${options.referenceLabel}  •  Attendance Scope: ${options.attendanceScopeLabel}`,
            pageWidth - margin,
            y + 5.5,
            { align: "right" }
        );
        return y + 9;
    };

    const drawTopThreePodium = (startY: number): number => {
        if (topThreeRows.length === 0) return startY;

        let y = startY;

        // Small ribbon/medal vector icon + heading
        doc.setDrawColor(245, 158, 11);
        doc.setLineWidth(0.5);
        doc.circle(margin + 2.2, y + 1.8, 1.5, "S");
        doc.line(margin + 1.5, y + 3.1, margin + 1.2, y + 4.8);
        doc.line(margin + 2.9, y + 3.1, margin + 3.2, y + 4.8);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.2);
        doc.setTextColor(71, 85, 105);
        doc.text("TOP RANKED VOLUNTEERS", margin + 6.5, y + 3.2);

        y += 6.2;

        const gap = 5;
        const cardW = (contentWidth - gap * 2) / 3; // 130mm each
        const cardH = 49;

        const styles = [
            {
                border: [252, 211, 77] as [number, number, number], // amber-300
                bg: [255, 253, 242] as [number, number, number], // soft gold tint
                badgeBg: [245, 158, 11] as [number, number, number], // amber-500
                label: "#1 GOLD",
            },
            {
                border: [203, 213, 225] as [number, number, number], // slate-300
                bg: [248, 250, 252] as [number, number, number], // soft silver tint
                badgeBg: [100, 116, 139] as [number, number, number], // slate-500
                label: "#2 SILVER",
            },
            {
                border: [253, 186, 116] as [number, number, number], // orange-300
                bg: [255, 249, 243] as [number, number, number], // soft bronze tint
                badgeBg: [249, 115, 22] as [number, number, number], // orange-500
                label: "#3 BRONZE",
            },
        ];

        topThreeRows.forEach((row, idx) => {
            const st = styles[idx] || styles[2];
            const cx = margin + idx * (cardW + gap);

            // Card shell
            doc.setFillColor(st.bg[0], st.bg[1], st.bg[2]);
            doc.setDrawColor(st.border[0], st.border[1], st.border[2]);
            doc.setLineWidth(0.55);
            doc.roundedRect(cx, y, cardW, cardH, 3, 3, "FD");

            // Top row: Rank pill badge + Active Volunteer tagline (#1 only) + Score
            doc.setFillColor(st.badgeBg[0], st.badgeBg[1], st.badgeBg[2]);
            doc.roundedRect(cx + 5, y + 4.5, 22, 6, 3, 3, "F");
            doc.setFont("helvetica", "bold");
            doc.setFontSize(6.8);
            doc.setTextColor(255, 255, 255);
            doc.text(st.label, cx + 16, y + 8.5, { align: "center" });

            if (row.rank === 1 && options.activeVolunteerTagline) {
                const tagText = options.activeVolunteerTagline.toUpperCase();
                doc.setFont("helvetica", "bold");
                doc.setFontSize(6.5);
                const tagW = Math.min(62, doc.getTextWidth(tagText) + 10);
                const tagX = cx + 30;
                doc.setFillColor(254, 243, 199); // amber-100
                doc.setDrawColor(245, 158, 11); // amber-500
                doc.setLineWidth(0.35);
                doc.roundedRect(tagX, y + 4.5, tagW, 6, 3, 3, "FD");
                // Tiny gold star accent dot
                doc.setFillColor(217, 119, 6);
                doc.circle(tagX + 3.4, y + 7.5, 1.05, "F");
                doc.setTextColor(146, 64, 14); // amber-800
                doc.text(tagText, tagX + 6.2, y + 8.4);
            }

            // Score right-aligned (100 bold + /100 muted)
            const scoreStr = String(row.performanceScore);
            doc.setFont("helvetica", "normal");
            doc.setFontSize(8.5);
            doc.setTextColor(148, 163, 184);
            const suffixW = doc.getTextWidth("/100");
            doc.text("/100", cx + cardW - 5, y + 9.2, { align: "right" });

            doc.setFont("helvetica", "bold");
            doc.setFontSize(15);
            doc.setTextColor(15, 23, 42);
            doc.text(scoreStr, cx + cardW - 5 - suffixW - 0.5, y + 9.5, { align: "right" });

            // Profile row: Rounded-square avatar + Name + Email
            const avSize = 11.5;
            const ax = cx + 5;
            const ay = y + 13;
            const pAvatar = podiumAvatars[idx];

            if (pAvatar) {
                try {
                    doc.addImage(pAvatar, "PNG", ax, ay, avSize, avSize);
                } catch {
                    const [r, g, b] = AVATAR_COLORS[idx % AVATAR_COLORS.length];
                    doc.setFillColor(r, g, b);
                    doc.roundedRect(ax, ay, avSize, avSize, 2.2, 2.2, "F");
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(8);
                    doc.setTextColor(255, 255, 255);
                    doc.text(getInitials(row.fullName), ax + avSize / 2, ay + avSize / 2 + 1.2, {
                        align: "center",
                    });
                }
            } else {
                const [r, g, b] = AVATAR_COLORS[idx % AVATAR_COLORS.length];
                doc.setFillColor(r, g, b);
                doc.roundedRect(ax, ay, avSize, avSize, 2.2, 2.2, "F");
                doc.setFont("helvetica", "bold");
                doc.setFontSize(8);
                doc.setTextColor(255, 255, 255);
                doc.text(getInitials(row.fullName), ax + avSize / 2, ay + avSize / 2 + 1.2, {
                    align: "center",
                });
            }

            const nameX = ax + avSize + 3.5;
            const maxNameW = cardW - avSize - 14;
            doc.setFont("helvetica", "bold");
            doc.setFontSize(10.5);
            doc.setTextColor(15, 23, 42);
            const nameText =
                doc.getTextWidth(row.fullName) > maxNameW
                    ? `${row.fullName.slice(0, 26)}…`
                    : row.fullName;
            doc.text(nameText, nameX, ay + 5);

            if (row.email) {
                doc.setFont("helvetica", "normal");
                doc.setFontSize(7.4);
                doc.setTextColor(100, 116, 139);
                const emailText =
                    doc.getTextWidth(row.email) > maxNameW
                        ? `${row.email.slice(0, 32)}…`
                        : row.email;
                doc.text(emailText, nameX, ay + 9.2);
            }

            // Two mini stat boxes: ATTENDANCE & POINTS
            const boxY = y + 26.8;
            const boxH = 11.2;
            const boxGap = 3.5;
            const boxW = (cardW - 10 - boxGap) / 2;

            // Attendance box
            doc.setFillColor(255, 255, 255);
            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(0.25);
            doc.roundedRect(cx + 5, boxY, boxW, boxH, 1.8, 1.8, "FD");

            doc.setFont("helvetica", "bold");
            doc.setFontSize(5.7);
            doc.setTextColor(148, 163, 184);
            doc.text("ATTENDANCE", cx + 7.5, boxY + 3.6);

            doc.setFont("helvetica", "bold");
            doc.setFontSize(8.8);
            doc.setTextColor(15, 23, 42);
            const attPct = `${row.attendanceRate}%`;
            doc.text(attPct, cx + 7.5, boxY + 7.2);
            const pctW = doc.getTextWidth(attPct);

            doc.setFont("helvetica", "normal");
            doc.setFontSize(6.6);
            doc.setTextColor(148, 163, 184);
            doc.text(` (${row.totalAttended}/${row.totalHeld})`, cx + 7.5 + pctW, boxY + 7.2);

            const selfCount = row.selfSubmittedCount ?? row.totalAttended;
            const adminCount = row.adminUpdatedPresentCount ?? 0;
            doc.setFont("helvetica", "normal");
            doc.setFontSize(6);
            doc.setTextColor(100, 116, 139);
            const selfStr = `${selfCount} self`;
            doc.text(selfStr, cx + 7.5, boxY + 10);
            if (adminCount > 0) {
                const selfW = doc.getTextWidth(selfStr);
                doc.setFont("helvetica", "bold");
                doc.setTextColor(180, 83, 9);
                doc.text(` • ${adminCount} admin`, cx + 7.5 + selfW, boxY + 10);
            }

            // Points box
            const px = cx + 5 + boxW + boxGap;
            doc.setFillColor(255, 255, 255);
            doc.setDrawColor(226, 232, 240);
            doc.setLineWidth(0.25);
            doc.roundedRect(px, boxY, boxW, boxH, 1.8, 1.8, "FD");

            doc.setFont("helvetica", "bold");
            doc.setFontSize(5.7);
            doc.setTextColor(148, 163, 184);
            doc.text("POINTS", px + 2.5, boxY + 3.6);

            // Small gold star accent dot/diamond
            doc.setFillColor(245, 158, 11);
            doc.circle(px + 3.8, boxY + 6.4, 1.15, "F");

            doc.setFont("helvetica", "bold");
            doc.setFontSize(9.2);
            doc.setTextColor(15, 23, 42);
            doc.text(row.volunteerPoints.toLocaleString("en-IN"), px + 6.2, boxY + 7.4);

            // Bottom row: Membership badge + Up to + Avg response
            const memY = y + 39.2;
            const isPaid = row.membershipState === "paid_ahead" || row.membershipState === "paid_on_time";
            const memBg: [number, number, number] = isPaid
                ? [236, 253, 245]
                : row.membershipState === "overdue"
                  ? [255, 251, 235]
                  : [255, 241, 242];
            const memBorder: [number, number, number] = isPaid
                ? [167, 243, 208]
                : row.membershipState === "overdue"
                  ? [253, 230, 138]
                  : [254, 205, 211];
            const memFg: [number, number, number] = isPaid
                ? [4, 120, 87]
                : row.membershipState === "overdue"
                  ? [180, 83, 9]
                  : [190, 18, 60];

            const memLabel = row.membershipStatusLabel.toUpperCase();
            doc.setFont("helvetica", "bold");
            doc.setFontSize(5.8);
            const pillW = Math.max(22, doc.getTextWidth(memLabel) + 6);
            doc.setFillColor(memBg[0], memBg[1], memBg[2]);
            doc.setDrawColor(memBorder[0], memBorder[1], memBorder[2]);
            doc.setLineWidth(0.25);
            doc.roundedRect(cx + 5, memY, pillW, 4, 1.2, 1.2, "FD");
            doc.setTextColor(memFg[0], memFg[1], memFg[2]);
            doc.text(memLabel, cx + 5 + pillW / 2, memY + 2.75, { align: "center" });

            if (row.hasCatchUpPayment) {
                const cLabel = "2+ IN 1 MO";
                const cW = doc.getTextWidth(cLabel) + 4.5;
                doc.setFillColor(255, 251, 235);
                doc.setDrawColor(253, 230, 138);
                doc.roundedRect(cx + 5 + pillW + 2, memY, cW, 4, 1.2, 1.2, "FD");
                doc.setTextColor(180, 83, 9);
                doc.text(cLabel, cx + 5 + pillW + 2 + cW / 2, memY + 2.75, { align: "center" });
            }

            // Right: Up to + Avg response stacked cleanly on same bottom strip
            doc.setFont("helvetica", "normal");
            doc.setFontSize(6.2);
            doc.setTextColor(148, 163, 184);
            doc.text(`Up to: ${row.paidUpToLabel}`, cx + cardW - 5, memY + 2.8, { align: "right" });

            if (row.avgResponseTime && row.avgResponseTime !== "—") {
                doc.setFont("helvetica", "bold");
                doc.setFontSize(6);
                doc.setTextColor(79, 70, 229);
                doc.text(`Avg response: ${row.avgResponseTime}`, cx + 5, y + 46.6);
            }
        });

        return y + cardH + 5;
    };

    drawPageBorder();
    let y = drawHeaderBanner();
    y = drawTopThreePodium(y);
    y = drawTableHeader(y);

    // Draw rows
    for (let rowIdx = 0; rowIdx < options.rows.length; rowIdx++) {
        const row = options.rows[rowIdx];
        const avatar = avatars[rowIdx];

        // Compute dynamic height for wrapped text columns
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.2);
        const nameLines: string[] = doc.splitTextToSize(
            row.fullName || "Unknown",
            getColumnWidth("volunteer") - 14.5
        );

        doc.setFont("helvetica", "normal");
        doc.setFontSize(6.2);
        const catchUpLines: string[] = doc.splitTextToSize(
            row.catchUpMonthsText || "—",
            getColumnWidth("catchUpMonths") - 4
        );

        const memStatusLines: string[] = doc.splitTextToSize(
            row.membershipStatusLabel || "—",
            getColumnWidth("memStatus") - 3
        );

        const textLinesCount = Math.max(
            nameLines.length + (row.role ? 0.9 : 0),
            catchUpLines.length,
            memStatusLines.length,
            1
        );
        const rowHeight = Math.max(13, textLinesCount * 3.6 + 4.8);

        // Page break if needed
        if (y + rowHeight > bottomLimit) {
            doc.addPage("a3", "landscape");
            drawPageBorder();
            y = drawCompactContinuationHeader();
            y = drawTableHeader(y);
        }

        // Row background (subtle highlight for top 3 or zebra striping)
        if (row.rank === 1) {
            doc.setFillColor(254, 249, 195); // soft gold
        } else if (row.rank === 2) {
            doc.setFillColor(241, 245, 249); // soft silver
        } else if (row.rank === 3) {
            doc.setFillColor(255, 237, 213); // soft bronze
        } else if (rowIdx % 2 === 1) {
            doc.setFillColor(248, 250, 252);
        } else {
            doc.setFillColor(255, 255, 255);
        }
        doc.rect(margin, y, contentWidth, rowHeight, "F");

        // Cell borders
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.2);
        doc.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);

        let x = margin;
        const midY = y + rowHeight / 2;

        // Vertical separators
        for (let c = 0; c < COLUMNS.length; c++) {
            const col = COLUMNS[c];
            if (c > 0) {
                doc.line(x, y, x, y + rowHeight);
            }

            switch (col.key) {
                case "rank": {
                    const color: [number, number, number] =
                        row.rank === 1
                            ? [161, 98, 7]
                            : row.rank === 2
                              ? [71, 85, 105]
                              : row.rank === 3
                                ? [194, 65, 12]
                                : [51, 65, 85];
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(8);
                    doc.setTextColor(color[0], color[1], color[2]);
                    doc.text(`#${row.rank}`, x + col.width / 2, midY + 1, { align: "center" });
                    break;
                }

                case "volunteer": {
                    const avatarSize = 8.4;
                    const ax = x + 2.5;
                    const ay = midY - avatarSize / 2;

                    if (avatar) {
                        try {
                            doc.addImage(avatar, "PNG", ax, ay, avatarSize, avatarSize);
                        } catch {
                            const [r, g, b] = AVATAR_COLORS[rowIdx % AVATAR_COLORS.length];
                            doc.setFillColor(r, g, b);
                            doc.circle(ax + avatarSize / 2, ay + avatarSize / 2, avatarSize / 2, "F");
                            doc.setFont("helvetica", "bold");
                            doc.setFontSize(5.5);
                            doc.setTextColor(255, 255, 255);
                            doc.text(getInitials(row.fullName), ax + avatarSize / 2, midY + 0.9, {
                                align: "center",
                            });
                        }
                    } else {
                        const [r, g, b] = AVATAR_COLORS[rowIdx % AVATAR_COLORS.length];
                        doc.setFillColor(r, g, b);
                        doc.circle(ax + avatarSize / 2, ay + avatarSize / 2, avatarSize / 2, "F");
                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(5.5);
                        doc.setTextColor(255, 255, 255);
                        doc.text(getInitials(row.fullName), ax + avatarSize / 2, midY + 0.9, {
                            align: "center",
                        });
                    }

                    // Thin subtle ring around avatar
                    doc.setDrawColor(203, 213, 225);
                    doc.setLineWidth(0.2);
                    doc.circle(ax + avatarSize / 2, ay + avatarSize / 2, avatarSize / 2, "S");

                    const textX = ax + avatarSize + 2.5;
                    const nameBlockHeight = nameLines.length * 3.1 + (row.role ? 2.6 : 0);
                    let ny = midY - nameBlockHeight / 2 + 2.3;

                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(7.2);
                    doc.setTextColor(15, 23, 42);
                    nameLines.forEach((line, i) => {
                        doc.text(line, textX, ny + i * 3.1);
                    });
                    if (row.role) {
                        doc.setFont("helvetica", "normal");
                        doc.setFontSize(5.6);
                        doc.setTextColor(100, 116, 139);
                        const subtitle = row.email
                            ? `${row.role.toUpperCase()} • ${row.email}`
                            : row.role.toUpperCase();
                        const truncatedSub =
                            subtitle.length > 29 ? `${subtitle.slice(0, 28)}…` : subtitle;
                        doc.text(truncatedSub, textX, ny + nameLines.length * 3.1 - 0.1);
                    }
                    break;
                }

                case "held":
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(7.2);
                    doc.setTextColor(30, 41, 59);
                    doc.text(String(row.totalHeld), x + col.width / 2, midY + 0.9, { align: "center" });
                    break;

                case "attended":
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(7.2);
                    doc.setTextColor(5, 150, 105);
                    doc.text(String(row.totalAttended), x + col.width / 2, midY + 0.9, { align: "center" });
                    break;

                case "absent":
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(7.2);
                    doc.setTextColor(row.totalAbsent > 0 ? 190 : 100, row.totalAbsent > 0 ? 18 : 116, row.totalAbsent > 0 ? 60 : 139);
                    doc.text(String(row.totalAbsent), x + col.width / 2, midY + 0.9, { align: "center" });
                    break;

                case "self": {
                    const selfVal = row.selfSubmittedCount ?? row.totalAttended;
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(7.2);
                    doc.setTextColor(5, 122, 85);
                    doc.text(String(selfVal), x + col.width / 2, midY + 0.9, { align: "center" });
                    break;
                }

                case "admin": {
                    const adminVal = row.adminUpdatedPresentCount ?? 0;
                    doc.setFont("helvetica", adminVal > 0 ? "bold" : "normal");
                    doc.setFontSize(7.2);
                    doc.setTextColor(
                        adminVal > 0 ? 180 : 148,
                        adminVal > 0 ? 83 : 163,
                        adminVal > 0 ? 9 : 184
                    );
                    doc.text(String(adminVal), x + col.width / 2, midY + 0.9, { align: "center" });
                    break;
                }

                case "rate": {
                    const color: [number, number, number] =
                        row.attendanceRate >= 80
                            ? [5, 150, 105]
                            : row.attendanceRate >= 60
                              ? [37, 99, 235]
                              : row.attendanceRate >= 40
                                ? [217, 119, 6]
                                : [225, 29, 72];
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(7.4);
                    doc.setTextColor(color[0], color[1], color[2]);
                    doc.text(`${row.attendanceRate}%`, x + col.width / 2, midY + 0.9, { align: "center" });
                    break;
                }

                case "points":
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(7.2);
                    doc.setTextColor(15, 23, 42);
                    doc.text(row.volunteerPoints.toLocaleString("en-IN"), x + col.width / 2, midY + 0.9, {
                        align: "center",
                    });
                    break;

                case "response":
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(6.9);
                    doc.setTextColor(row.avgResponseTime === "—" ? 148 : 67, row.avgResponseTime === "—" ? 163 : 56, row.avgResponseTime === "—" ? 184 : 202);
                    doc.text(row.avgResponseTime, x + col.width / 2, midY + 0.9, { align: "center" });
                    break;

                case "memStatus": {
                    const color: [number, number, number] =
                        row.membershipState === "paid_ahead" || row.membershipState === "paid_on_time"
                            ? [5, 122, 85]
                            : row.membershipState === "overdue"
                              ? [180, 83, 9]
                              : [190, 18, 60];
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(6.4);
                    doc.setTextColor(color[0], color[1], color[2]);
                    const startY = midY - ((memStatusLines.length - 1) * 3) / 2 + 0.8;
                    memStatusLines.forEach((line, i) => {
                        doc.text(line, x + col.width / 2, startY + i * 3, { align: "center" });
                    });
                    break;
                }

                case "paidUpTo":
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(6.7);
                    doc.setTextColor(51, 65, 85);
                    doc.text(row.paidUpToLabel || "—", x + col.width / 2, midY + 0.9, {
                        align: "center",
                    });
                    break;

                case "behind":
                    doc.setFont("helvetica", row.monthsBehind > 0 ? "bold" : "normal");
                    doc.setFontSize(7);
                    doc.setTextColor(
                        row.monthsBehind > 0 ? 180 : 100,
                        row.monthsBehind > 0 ? 83 : 116,
                        row.monthsBehind > 0 ? 9 : 139
                    );
                    doc.text(String(row.monthsBehind), x + col.width / 2, midY + 0.9, { align: "center" });
                    break;

                case "catchUpFlag":
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(6.6);
                    if (row.hasCatchUpPayment) {
                        doc.setTextColor(180, 83, 9);
                        doc.text("Yes", x + col.width / 2, midY + 0.9, { align: "center" });
                    } else {
                        doc.setTextColor(100, 116, 139);
                        doc.text("No", x + col.width / 2, midY + 0.9, { align: "center" });
                    }
                    break;

                case "catchUpMonths": {
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(6.2);
                    doc.setTextColor(row.hasCatchUpPayment ? 146 : 148, row.hasCatchUpPayment ? 64 : 163, row.hasCatchUpPayment ? 14 : 184);
                    const startY = midY - ((catchUpLines.length - 1) * 2.9) / 2 + 0.8;
                    catchUpLines.forEach((line, i) => {
                        doc.text(line, x + 2, startY + i * 2.9);
                    });
                    break;
                }

                case "memScore":
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(7.2);
                    doc.setTextColor(51, 65, 85);
                    doc.text(String(row.membershipScore), x + col.width / 2, midY + 0.9, {
                        align: "center",
                    });
                    break;

                case "perfScore":
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(7.8);
                    doc.setTextColor(15, 23, 42);
                    doc.text(`${row.performanceScore} / 100`, x + col.width / 2, midY + 0.9, {
                        align: "center",
                    });
                    break;

                case "tier": {
                    const bg: [number, number, number] =
                        row.tier === "Top Performer"
                            ? [209, 250, 229]
                            : row.tier === "Good"
                              ? [219, 234, 254]
                              : row.tier === "Needs Attention"
                                ? [254, 243, 199]
                                : [255, 228, 230];
                    const fg: [number, number, number] =
                        row.tier === "Top Performer"
                            ? [4, 120, 87]
                            : row.tier === "Good"
                              ? [29, 78, 216]
                              : row.tier === "Needs Attention"
                                ? [180, 83, 9]
                                : [190, 18, 60];
                    const pillW = col.width - 5;
                    const pillH = 5.4;
                    doc.setFillColor(bg[0], bg[1], bg[2]);
                    doc.roundedRect(x + 2.5, midY - pillH / 2, pillW, pillH, 1.4, 1.4, "F");
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(6.2);
                    doc.setTextColor(fg[0], fg[1], fg[2]);
                    doc.text(row.tier, x + col.width / 2, midY + 0.85, { align: "center" });
                    break;
                }
            }

            x += col.width;
        }

        y += rowHeight;
    }

    // Add outer left/right borders on empty bottom if nice, and stamp page numbers on all pages
    const totalPages = doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p);
        drawFooter(p, totalPages);
    }

    const safeLabel = options.referenceLabel.replace(/\s+/g, "_");
    doc.save(`volunteer_performance_${safeLabel}.pdf`);
}
