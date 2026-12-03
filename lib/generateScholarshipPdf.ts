export interface ScholarshipPdfData {
    applicationId: string;
    fullName: string;
    phoneNumber: string;
    dob: string;
    gender: string;
    email?: string;
    address: string;
    date: string;
    fatherName: string;
    fatherOccupation: string;
    motherOccupation: string;
    familyAnnualIncome: string | number;
    schoolName: string;
    board: string;
    otherBoard?: string;
    examination: string;
    obtainedMarks: string | number;
    schoolLevelRank?: string;
    westBengalStateRank?: string;
    whyApply?: string;
    incomeCertificateName?: string;
    resultCopyName?: string;
    status?: string;
}

async function fetchImageAsDataUrl(src: string): Promise<string | null> {
    try {
        const res = await fetch(src);
        if (!res.ok) return null;
        const blob = await res.blob();
        return await new Promise<string | null>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : null);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
        });
    } catch {
        return null;
    }
}

export async function downloadScholarshipApplicationPdf(data: ScholarshipPdfData): Promise<void> {
    const { jsPDF, GState } = await import("jspdf");
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

    const pageWidth = 210;
    const pageHeight = 297;
    const margin = 13;
    const contentWidth = pageWidth - margin * 2;

    // Outer double institutional frame
    doc.setDrawColor(15, 45, 92);
    doc.setLineWidth(0.7);
    doc.rect(8, 8, pageWidth - 16, pageHeight - 16);
    doc.setLineWidth(0.25);
    doc.rect(9.5, 9.5, pageWidth - 19, pageHeight - 19);

    let y = 14;

    // Header Background Strip
    doc.setFillColor(244, 248, 253);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, y, contentWidth, 34, 2, 2, "FD");

    // NGO Logo (Left)
    const logoDataUrl = await fetchImageAsDataUrl("/ngo-logo.jpg");
    if (logoDataUrl) {
        doc.addImage(logoDataUrl, "JPEG", margin + 3, y + 3, 28, 28);
    }

    // Center NGO Title & Form Header
    const textCenterX = margin + 34 + (contentWidth - 34 - 46) / 2;
    doc.setTextColor(12, 46, 98);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text("BURDWAN SADAR PYARA NUTRITION", textCenterX, y + 9, { align: "center" });
    doc.text("WELFARE SOCIETY", textCenterX, y + 14, { align: "center" });

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text("BSPNWS • Regn. No: S0028375 | A Way To Healthy Life", textCenterX, y + 19, { align: "center" });

    const isApproved = data.status === "Approved";
    if (isApproved) {
        doc.setFillColor(21, 128, 61);
    } else {
        doc.setFillColor(13, 79, 139);
    }
    doc.roundedRect(margin + 36, y + 22.5, contentWidth - 84, 7.5, 1.5, 1.5, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.2);
    doc.text(
        isApproved ? "APPROVED SCHOLARSHIP APPLICATION" : "SCHOLARSHIP APPLICATION FORM",
        textCenterX,
        y + 27.6,
        { align: "center" }
    );

    // Right Application ID Box
    const idBoxX = pageWidth - margin - 44;
    const idBoxW = 41;
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(isApproved ? 21 : 13, isApproved ? 128 : 79, isApproved ? 61 : 139);
    doc.setLineWidth(0.5);
    doc.roundedRect(idBoxX, y + 3, idBoxW, 28, 1.5, 1.5, "FD");

    doc.setFillColor(isApproved ? 21 : 13, isApproved ? 128 : 79, isApproved ? 61 : 139);
    doc.rect(idBoxX, y + 3, idBoxW, 6.5, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7);
    doc.text("APPLICATION ID", idBoxX + idBoxW / 2, y + 7.5, { align: "center" });

    doc.setTextColor(12, 46, 98);
    doc.setFont("courier", "bold");
    doc.setFontSize(11);
    doc.text(data.applicationId || "PENDING", idBoxX + idBoxW / 2, y + 16.5, { align: "center" });

    doc.setDrawColor(226, 232, 240);
    doc.line(idBoxX + 3, y + 19.5, idBoxX + idBoxW - 3, y + 19.5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(22, 101, 52);
    doc.text(isApproved ? "STATUS: APPROVED" : "STATUS: SUBMITTED", idBoxX + idBoxW / 2, y + 24, { align: "center" });
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 116, 139);
    doc.text(`Date: ${data.date || new Date().toLocaleDateString("en-IN")}`, idBoxX + idBoxW / 2, y + 28.5, { align: "center" });

    y += 39;

    const drawSectionHeader = (num: string, title: string) => {
        doc.setFillColor(241, 245, 249);
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.3);
        doc.rect(margin, y, contentWidth, 7, "FD");
        doc.setFillColor(15, 23, 42);
        doc.rect(margin, y, 7, 7, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.text(num, margin + 3.5, y + 4.8, { align: "center" });
        doc.setTextColor(15, 23, 42);
        doc.text(title.toUpperCase(), margin + 10, y + 4.8);
        y += 7;
    };

    const drawTwoColRow = (label1: string, val1: string, label2: string, val2: string) => {
        const halfW = contentWidth / 2;
        const rowH = 9.5;
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.25);
        doc.rect(margin, y, halfW, rowH);
        doc.rect(margin + halfW, y, halfW, rowH);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.6);
        doc.setTextColor(100, 116, 139);
        doc.text(label1.toUpperCase(), margin + 2.5, y + 3.5);
        doc.text(label2.toUpperCase(), margin + halfW + 2.5, y + 3.5);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(15, 23, 42);
        const safeV1 = doc.splitTextToSize(val1 || "-", halfW - 5)[0] || "-";
        const safeV2 = doc.splitTextToSize(val2 || "-", halfW - 5)[0] || "-";
        doc.text(safeV1, margin + 2.5, y + 7.7);
        doc.text(safeV2, margin + halfW + 2.5, y + 7.7);

        y += rowH;
    };

    const drawFullRow = (label: string, val: string, minH = 11) => {
        const lines = doc.splitTextToSize(val || "-", contentWidth - 6);
        const rowH = Math.max(minH, 6 + lines.length * 4.2);
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.25);
        doc.rect(margin, y, contentWidth, rowH);

        doc.setFont("helvetica", "bold");
        doc.setFontSize(6.8);
        doc.setTextColor(100, 116, 139);
        doc.text(label.toUpperCase(), margin + 2.5, y + 3.8);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.6);
        doc.setTextColor(15, 23, 42);
        doc.text(lines, margin + 2.5, y + 8);

        y += rowH;
    };

    // Section 1: Personal Information
    drawSectionHeader("1", "Personal Information");
    drawTwoColRow("Full Name", data.fullName, "Phone Number", data.phoneNumber);
    drawTwoColRow("Date of Birth", data.dob, "Gender", data.gender);
    drawTwoColRow("Email Address", data.email || "Not Provided", "Application Date", data.date);
    drawFullRow("Residential Address", data.address, 10);
    y += 3;

    // Section 2: Family Information
    drawSectionHeader("2", "Family Information");
    drawTwoColRow("Father's Name", data.fatherName, "Annual Family Income", `Rs. ${data.familyAnnualIncome}`);
    drawTwoColRow("Father's Occupation", data.fatherOccupation, "Mother's Occupation", data.motherOccupation);
    y += 3;

    // Section 3: Academic Information
    const boardDisplay = data.board === "Other" ? data.otherBoard || "Other" : data.board;
    drawSectionHeader("3", "Student Academic Information");
    drawTwoColRow("School / Institute Name", data.schoolName, "Board", boardDisplay);
    drawTwoColRow("Examination", data.examination, "Obtained Marks", String(data.obtainedMarks));
    drawTwoColRow(
        "School Level Rank",
        data.schoolLevelRank || "Not Applicable",
        "West Bengal State Rank",
        data.westBengalStateRank || "Not Applicable"
    );
    y += 3;

    // Section 4: Uploaded Documents
    drawSectionHeader("4", "Submitted Documents");
    drawTwoColRow(
        "Income Certificate",
        data.incomeCertificateName ? `Attached (${data.incomeCertificateName})` : "Attached & Submitted",
        "Result Copy",
        data.resultCopyName ? `Attached (${data.resultCopyName})` : "Attached & Submitted"
    );
    y += 4;

    // Declaration Box
    if (y > 240) {
        doc.addPage();
        y = 18;
    }
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, y, contentWidth, 20, 1.5, 1.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text("APPLICANT DECLARATION", margin + 3, y + 5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.6);
    doc.setTextColor(51, 65, 85);
    const declText = doc.splitTextToSize(
        "I hereby declare that all details provided in this scholarship application form and the accompanying documents are true, accurate, and valid to the best of my knowledge.",
        contentWidth - 6
    );
    doc.text(declText, margin + 3, y + 9.5);
    y += 26;

    // Signature / Official Society Seal Footer (Authorized Signatory only)
    if (y + 32 > 275) {
        doc.addPage();
        y = 24;
    }

    const signY = Math.min(Math.max(y + 28, 266), 273);
    const sealCenterX = pageWidth - margin - 33;
    const sealSize = 26;

    const sealDataUrl = await fetchImageAsDataUrl("/scholarship-seal.jpg");
    if (sealDataUrl) {
        doc.addImage(sealDataUrl, "JPEG", sealCenterX - sealSize / 2, signY - sealSize - 1, sealSize, sealSize);
    }

    doc.setDrawColor(148, 163, 184);
    doc.setLineWidth(0.3);
    if (isApproved) {
        doc.line(margin + 4, signY, margin + 62, signY);
    }
    doc.line(pageWidth - margin - 62, signY, pageWidth - margin - 4, signY);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    if (isApproved) {
        doc.text("Student Signature", margin + 33, signY + 4.5, { align: "center" });
    }
    doc.text("BSPNWS Authorized Signatory", sealCenterX, signY + 4.5, { align: "center" });

    // Bottom Note
    doc.setFont("helvetica", "italic");
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(
        `Electronically generated application receipt • Keep Application ID ${data.applicationId} for verification & status tracking.`,
        pageWidth / 2,
        pageHeight - 12,
        { align: "center" }
    );

    // Diagonal Corner-to-Corner Watermark ("BSPNWS ESP") across every page
    const totalPages = doc.getNumberOfPages();
    const watermarkText = "BSPNWS ESP";
    const angleDeg = 54;
    const angleRad = (angleDeg * Math.PI) / 180;

    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
        doc.setPage(pageNum);
        doc.saveGraphicsState();
        doc.setGState(new GState({ opacity: 0.18 }));
        doc.setFont("helvetica", "bold");
        doc.setFontSize(88);
        doc.setCharSpace(5);
        doc.setTextColor(15, 76, 129);

        const wmWidth = doc.getTextWidth(watermarkText) + (watermarkText.length - 1) * 5;
        const startX = pageWidth / 2 - (wmWidth / 2) * Math.cos(angleRad) + 8;
        const startY = pageHeight / 2 + (wmWidth / 2) * Math.sin(angleRad) + 6;

        doc.text(watermarkText, startX, startY, { angle: angleDeg });
        doc.setCharSpace(0);
        doc.restoreGraphicsState();
    }

    const safeFileName = isApproved
        ? `BSPNWS_Approved_Scholarship_${data.applicationId || "Application"}.pdf`
        : `BSPNWS_Scholarship_${data.applicationId || "Application"}.pdf`;
    doc.save(safeFileName);
}
