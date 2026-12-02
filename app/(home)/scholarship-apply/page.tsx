"use client";

import React, { useEffect, useRef, useState } from "react";
import Navbar from "@/components/shared/Navbar";
import Image from "next/image";
import { downloadScholarshipApplicationPdf, ScholarshipPdfData } from "@/lib/generateScholarshipPdf";

export default function ScholarshipApplyPage() {
    const [settings, setSettings] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [showPreview, setShowPreview] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(false);
    const [submittedApplicationId, setSubmittedApplicationId] = useState("");
    const [submittedApplicationData, setSubmittedApplicationData] = useState<ScholarshipPdfData | null>(null);
    const [downloadingPdf, setDownloadingPdf] = useState(false);
    const [copiedAppId, setCopiedAppId] = useState(false);
    const [declarationChecked, setDeclarationChecked] = useState(false);
    const formCardRef = useRef<HTMLDivElement>(null);

    // Status & Eligibility Check state
    const [statusAppIdInput, setStatusAppIdInput] = useState("");
    const [checkingStatus, setCheckingStatus] = useState(false);
    const [statusCheckError, setStatusCheckError] = useState("");
    const [statusResult, setStatusResult] = useState<ScholarshipPdfData | null>(null);
    const [downloadingApprovedPdf, setDownloadingApprovedPdf] = useState(false);

    // Form fields
    const [formData, setFormData] = useState({
        fullName: "",
        phoneNumber: "",
        dob: "",
        gender: "",
        email: "",
        address: "",
        date: new Date().toISOString().split("T")[0],
        fatherName: "",
        fatherOccupation: "",
        motherOccupation: "",
        familyAnnualIncome: "",
        studentName: "",
        schoolName: "",
        board: "",
        otherBoard: "",
        examination: "",
        obtainedMarks: "",
        schoolLevelRank: "",
        westBengalStateRank: "",
        whyApply: "",
    });

    const [files, setFiles] = useState<{
        incomeCertificate: { base64: string; name: string } | null;
        resultCopy: { base64: string; name: string } | null;
    }>({
        incomeCertificate: null,
        resultCopy: null,
    });

    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        const fetchStatus = async () => {
            try {
                const res = await fetch("/api/scholarship/status");
                if (res.ok) {
                    const data = await res.json();
                    setSettings(data);
                }
            } catch (err) {
                console.error("Failed to fetch scholarship settings:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchStatus();
    }, []);

    const handleTextChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => {
            const next = { ...prev, [name]: value };
            if (name === "fullName") {
                next.studentName = value;
            }
            return next;
        });
        if (errors[name]) {
            setErrors(prev => {
                const copy = { ...prev };
                delete copy[name];
                if (name === "fullName") {
                    delete copy.studentName;
                }
                return copy;
            });
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, fieldName: "incomeCertificate" | "resultCopy") => {
        const file = e.target.files?.[0];
        if (!file) return;

        const allowedTypes = ["application/pdf", "image/jpeg", "image/jpg", "image/png"];

        if (!allowedTypes.includes(file.type)) {
            setErrors(prev => ({ ...prev, [fieldName]: "Only PDF, JPG, JPEG, and PNG files are allowed." }));
            return;
        }

        if (file.type === "application/pdf") {
            const minPdfSize = 50 * 1024; // 50 KB
            const maxPdfSize = 200 * 1024; // 200 KB
            if (file.size < minPdfSize || file.size > maxPdfSize) {
                setErrors(prev => ({ ...prev, [fieldName]: "PDF size must be between 50 KB and 200 KB." }));
                return;
            }
        } else {
            const maxSize = 5 * 1024 * 1024; // 5 MB
            if (file.size > maxSize) {
                setErrors(prev => ({ ...prev, [fieldName]: "Maximum file size for images is 5 MB." }));
                return;
            }
        }

        setErrors(prev => {
            const copy = { ...prev };
            delete copy[fieldName];
            return copy;
        });

        const reader = new FileReader();
        reader.onloadend = () => {
            setFiles(prev => ({
                ...prev,
                [fieldName]: {
                    base64: reader.result as string,
                    name: file.name
                }
            }));
        };
        reader.readAsDataURL(file);
    };

    const scrollToFormCard = () => {
        setTimeout(() => {
            formCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 50);
    };

    // Step 1: Validate inputs and open the Final Preview section
    const handlePreviewSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        const newErrors: Record<string, string> = {};

        const requiredFields = [
            "fullName", "phoneNumber", "dob", "gender", "address", "date", "fatherName",
            "fatherOccupation", "motherOccupation", "familyAnnualIncome",
            "studentName", "schoolName", "board", "examination", "obtainedMarks"
        ];

        requiredFields.forEach(field => {
            if (!formData[field as keyof typeof formData]) {
                newErrors[field] = "This field is required.";
            }
        });

        if (formData.board === "Other" && !formData.otherBoard) {
            newErrors.otherBoard = "Please specify the board name.";
        }

        const phoneRegex = /^[0-9]{10}$/;
        if (formData.phoneNumber && !phoneRegex.test(formData.phoneNumber)) {
            newErrors.phoneNumber = "Phone number must be exactly 10 digits.";
        }

        if (!files.incomeCertificate) {
            newErrors.incomeCertificate = "Income certificate is required.";
        }

        if (!files.resultCopy) {
            newErrors.resultCopy = "Result copy is required.";
        }

        if (!declarationChecked) {
            newErrors.declaration = "You must accept the declaration to submit.";
        }

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            const firstErrorField = Object.keys(newErrors)[0];
            const element = document.getElementsByName(firstErrorField)[0] || document.getElementById(firstErrorField);
            if (element) {
                element.scrollIntoView({ behavior: "smooth", block: "center" });
            }
            return;
        }

        setShowPreview(true);
        scrollToFormCard();
    };

    // Step 2: Confirm Final Submission from the Final Preview section
    const handleFinalSubmit = async () => {
        setIsSubmitting(true);

        try {
            const payload = {
                ...formData,
                incomeCertificate: files.incomeCertificate?.base64,
                resultCopy: files.resultCopy?.base64,
            };

            const res = await fetch("/api/scholarship/apply", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const responseData = await res.json();

            if (res.ok && responseData.success) {
                const assignedId = responseData.data?.applicationId || "";
                setSubmittedApplicationId(assignedId);
                setSubmittedApplicationData({
                    applicationId: assignedId,
                    fullName: formData.fullName,
                    phoneNumber: formData.phoneNumber,
                    dob: formData.dob,
                    gender: formData.gender,
                    email: formData.email,
                    address: formData.address,
                    date: formData.date,
                    fatherName: formData.fatherName,
                    fatherOccupation: formData.fatherOccupation,
                    motherOccupation: formData.motherOccupation,
                    familyAnnualIncome: formData.familyAnnualIncome,
                    schoolName: formData.schoolName,
                    board: formData.board,
                    otherBoard: formData.otherBoard,
                    examination: formData.examination,
                    obtainedMarks: formData.obtainedMarks,
                    schoolLevelRank: formData.schoolLevelRank,
                    westBengalStateRank: formData.westBengalStateRank,
                    whyApply: formData.whyApply,
                    incomeCertificateName: files.incomeCertificate?.name,
                    resultCopyName: files.resultCopy?.name,
                });
                setShowPreview(false);
                setCopiedAppId(false);
                setSubmitSuccess(true);
                setFormData({
                    fullName: "",
                    phoneNumber: "",
                    dob: "",
                    gender: "",
                    email: "",
                    address: "",
                    date: new Date().toISOString().split("T")[0],
                    fatherName: "",
                    fatherOccupation: "",
                    motherOccupation: "",
                    familyAnnualIncome: "",
                    studentName: "",
                    schoolName: "",
                    board: "",
                    otherBoard: "",
                    examination: "",
                    obtainedMarks: "",
                    schoolLevelRank: "",
                    westBengalStateRank: "",
                    whyApply: "",
                });
                setFiles({
                    incomeCertificate: null,
                    resultCopy: null,
                });
                setDeclarationChecked(false);
            } else {
                alert(responseData.error || "Failed to submit scholarship application.");
            }
        } catch (err) {
            console.error("Submission failed:", err);
            alert("An error occurred during submission. Please check your network and try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const isStatusCheckEnabled = settings?.statusCheckEnabled !== false;

    const handleCheckStatus = async (e: React.FormEvent) => {
        e.preventDefault();
        const cleanedId = statusAppIdInput.trim();
        if (!cleanedId) {
            setStatusCheckError("Please enter your 10-digit Application ID.");
            return;
        }
        setCheckingStatus(true);
        setStatusCheckError("");
        try {
            const res = await fetch(`/api/scholarship/check-status?applicationId=${encodeURIComponent(cleanedId)}`);
            const json = await res.json();
            if (res.ok && json.success && json.data) {
                setStatusResult(json.data);
            } else {
                setStatusCheckError(json.error || "Application ID not found.");
            }
        } catch (err) {
            console.error("Failed to check scholarship status:", err);
            setStatusCheckError("Network error. Please try again.");
        } finally {
            setCheckingStatus(false);
        }
    };

    const isAppOpen = settings?.isOpen && (!settings?.endDate || new Date() <= new Date(settings?.endDate));

    const formattedDeadline = settings?.endDate
        ? new Date(settings.endDate).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric"
        })
        : null;

    const tickerMessage = isAppOpen
        ? `BSPNWS Educational Scholarship Applications are NOW OPEN!${formattedDeadline ? ` Apply before ${formattedDeadline}.` : " Submit your online application today."}${settings?.announcementMessage ? ` — ${settings.announcementMessage}` : ""}`
        : `BSPNWS Educational Scholarship Portal — Applications for the upcoming session will be started soon.${formattedDeadline ? ` Previous window closed on ${formattedDeadline}.` : ""}${settings?.announcementMessage ? ` — ${settings.announcementMessage}` : ""}`;

    if (loading) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-10 h-10 border-3 border-slate-200 border-t-slate-900 rounded-full animate-spin"></div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Loading portal...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white flex flex-col font-sans">
            <Navbar />

            {/* Institutional Sub-Header & Moving Announcement Ticker */}
            <div className="pt-16 sm:pt-20">
                <div className="bg-gradient-to-r from-[#0d4f8b] via-[#0b6b7a] to-[#11997e] text-white shadow-sm">
                    <div className={`${isStatusCheckEnabled ? "max-w-7xl" : "max-w-5xl"} mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-semibold`}>
                        <div className="flex items-center gap-3 sm:gap-5 flex-wrap">
                            <span className="font-bold tracking-wide">Educational Scholarship Portal</span>
                            <span className="hidden sm:inline text-white/40">|</span>
                            <span className="text-white/90 text-xs hidden sm:inline">Merit-cum-Means Student Aid</span>
                        </div>
                        <span className={`px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                            isAppOpen
                                ? "bg-emerald-400/20 text-emerald-50 border border-emerald-200/40"
                                : "bg-white/15 text-white border border-white/30"
                        }`}>
                            {isAppOpen ? "Applications Open" : "Applications Closed"}
                        </span>
                    </div>
                </div>

                {/* Scrolling Announcement Bar */}
                <div className="bg-white border-b border-slate-200 py-2.5 overflow-hidden">
                    <div className="animate-marquee whitespace-nowrap flex items-center">
                        {[...Array(6)].map((_, i) => (
                            <span key={i} className="text-[#0c3b6e] font-bold text-xs sm:text-sm mx-10 flex items-center gap-2.5">
                                <span className="inline-block w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
                                <span>{tickerMessage}</span>
                            </span>
                        ))}
                    </div>
                </div>
            </div>

            <div className={`py-6 sm:py-8 pb-16 flex-grow container mx-auto px-4 ${isStatusCheckEnabled ? "max-w-7xl" : "max-w-5xl"} space-y-6 sm:space-y-8`}>
                {/* Sub-Notice Information Strip */}
                <div className="bg-slate-100 border border-slate-200 rounded-md px-4 py-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {isAppOpen
                        ? (settings?.announcementMessage || "Scholarship applications are open. Please upload clear income certificate and marksheet copies before submitting the form below.")
                        : (settings?.announcementMessage || "Applications for the current scholarship window are closed. Please check back later or monitor the Notice board for the upcoming scholarship announcement.")}
                </div>

                {/* Top Row: Professional Hero Banner + Scholarship Status & Eligibility Section */}
                <div className={`grid grid-cols-1 ${isStatusCheckEnabled ? "lg:grid-cols-12 gap-6 items-stretch" : ""}`}>
                    {/* Left: Hero Banner Card */}
                    <div className={`relative aspect-[3/2] sm:aspect-[16/9] ${isStatusCheckEnabled ? "lg:col-span-8 lg:aspect-auto lg:min-h-[380px]" : "w-full"} rounded-2xl overflow-hidden shadow-lg border border-slate-200 bg-slate-900`}>
                        <Image
                            src="/scholarship-bg.jpg"
                            alt="BSPNWS Educational Scholarship Distribution"
                            fill
                            priority
                            className="object-cover object-[center_22%]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/20 to-transparent flex flex-col justify-end p-5 sm:p-8">
                            <span className="inline-block w-fit px-2.5 py-0.5 mb-2 rounded-full bg-white/15 backdrop-blur-sm border border-white/25 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-emerald-200">
                                Burdwan Sadar Pyara Nutrition Welfare Society
                            </span>
                            <h1 className="text-lg sm:text-3xl font-black text-white tracking-tight leading-tight mb-1">
                                Educational Scholarship Program
                            </h1>
                            <p className="text-slate-200 text-xs sm:text-sm font-medium leading-relaxed max-w-2xl">
                                Supporting meritorious students from economically disadvantaged backgrounds to continue their secondary and higher education.
                            </p>
                        </div>
                    </div>

                    {/* Right: Admin-Controlled Scholarship Status & Eligibility Section */}
                    {isStatusCheckEnabled && (
                        <div className="lg:col-span-4 bg-gradient-to-br from-slate-50 via-white to-blue-50/40 rounded-2xl border border-slate-200 shadow-lg p-6 sm:p-7 flex flex-col justify-between">
                            <div>
                                <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200">
                                    <div>
                                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-900 text-[10px] font-black uppercase tracking-widest mb-1.5">
                                            Applicant Verification
                                        </span>
                                        <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                                            Scholarship Status &amp; Eligibility
                                        </h2>
                                    </div>
                                    <div className="w-10 h-10 rounded-xl bg-blue-950 text-white flex items-center justify-center shrink-0 shadow-sm">
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    </div>
                                </div>

                                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-4 mb-5">
                                    Check whether your application has been approved and if you are eligible for the <strong>BSPNWS Educational Scholarship</strong> using your 10-digit Application Number.
                                </p>

                                <form onSubmit={handleCheckStatus} className="space-y-4">
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold text-slate-800 uppercase tracking-wider block">
                                            Application Number / ID
                                        </label>
                                        <input
                                            type="text"
                                            maxLength={10}
                                            value={statusAppIdInput}
                                            onChange={(e) => {
                                                setStatusAppIdInput(e.target.value.replace(/\D/g, ""));
                                                if (statusCheckError) setStatusCheckError("");
                                            }}
                                            placeholder="Enter 10-digit Application ID"
                                            className="w-full px-4 py-3 rounded-xl bg-white border border-slate-300 focus:border-blue-900 focus:ring-2 focus:ring-blue-100 font-mono text-sm font-bold text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 outline-none transition-all"
                                        />
                                        {statusCheckError && (
                                            <p className="text-xs font-semibold text-rose-600 mt-1">{statusCheckError}</p>
                                        )}
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={checkingStatus}
                                        className="w-full bg-gradient-to-r from-[#0d4f8b] to-[#0b6b7a] hover:from-[#0a3f70] hover:to-[#095966] disabled:opacity-60 text-white font-bold py-3 px-4 rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-sm cursor-pointer"
                                    >
                                        {checkingStatus ? (
                                            <>
                                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                <span>Checking Status...</span>
                                            </>
                                        ) : (
                                            <>
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                                </svg>
                                                <span>Check Status &amp; Eligibility</span>
                                            </>
                                        )}
                                    </button>
                                </form>
                            </div>

                            <div className="mt-5 pt-4 border-t border-slate-200/80 text-[11px] text-slate-500 flex items-center justify-between gap-2">
                                <span>Approved students can download their approved PDF slip directly.</span>
                            </div>
                        </div>
                    )}
                </div>

                {!isAppOpen ? (
                    // Portal Closed UI
                    <div className="w-full bg-slate-50 rounded-xl p-8 sm:p-12 border border-slate-200 text-center">
                        <div className="w-14 h-14 bg-white border border-slate-200 rounded-full flex items-center justify-center mx-auto mb-5 text-slate-600 shadow-xs">
                            <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                            </svg>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2.5 tracking-tight">
                            Applications Currently Closed
                        </h2>
                        <p className="text-slate-600 font-normal text-sm sm:text-base leading-relaxed max-w-xl mx-auto mb-6">
                            Thank you for your interest in our scholarship program. Applications are currently not being accepted. Please check back later for the next application window.
                        </p>
                        {formattedDeadline && (
                            <div className="inline-block px-5 py-2.5 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700">
                                Previous window closed on {formattedDeadline}
                            </div>
                        )}
                    </div>
                ) : (
                    // Portal Open UI
                    <div className="space-y-8">
                        {/* Status Card */}
                        <div className="bg-slate-50 rounded-xl p-6 sm:p-8 border border-slate-200">
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 bg-slate-200 rounded-lg flex items-center justify-center shrink-0 mt-1">
                                    <svg className="w-6 h-6 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </div>
                                <div className="flex-1">
                                    <h2 className="text-lg font-bold text-slate-900 mb-1">
                                        Application Period Active
                                    </h2>
                                    <p className="text-slate-600 text-sm font-normal mb-3">
                                        Scholarship applications are now being accepted. Please complete all sections of the form below.
                                    </p>
                                    {formattedDeadline && (
                                        <p className="text-sm font-semibold text-slate-700 bg-white px-3 py-1.5 rounded border border-slate-200 inline-block">
                                            Deadline: {formattedDeadline}
                                        </p>
                                    )}
                                    {settings?.announcementMessage && (
                                        <div className="text-sm font-normal text-slate-700 mt-4 p-4 bg-white rounded border border-slate-200">
                                            {settings.announcementMessage}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Application Form / Final Preview Container */}
                        <div ref={formCardRef} className="bg-white rounded-xl p-6 sm:p-10 border border-slate-200 shadow-sm scroll-mt-24">
                            {/* Step Indicator */}
                            <div className="flex items-center gap-3 mb-6">
                                <span className={`px-3 py-1 rounded-full text-xs font-bold border ${!showPreview ? "bg-slate-900 text-white border-slate-900" : "bg-emerald-50 text-emerald-700 border-emerald-200"}`}>
                                    {!showPreview ? "Step 1 of 2: Application Form" : "✓ Step 1 Complete"}
                                </span>
                                <span className="h-px w-6 bg-slate-200" />
                                <span className={`px-3 py-1 rounded-full text-xs font-bold border ${showPreview ? "bg-blue-950 text-white border-blue-950" : "bg-slate-100 text-slate-500 border-slate-200"}`}>
                                    Step 2 of 2: Final Preview & Submit
                                </span>
                            </div>

                            {!showPreview ? (
                                <>
                                    <div className="mb-10 pb-8 border-b border-slate-200">
                                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-2">Scholarship Application Form</h1>
                                        <p className="text-sm text-slate-600 font-normal">Complete all required fields marked with <span className="text-red-600">*</span>. Clicking Submit will open the Final Preview before submission.</p>
                                    </div>

                                    <form onSubmit={handlePreviewSubmit} className="space-y-10">
                                {/* Section 1: Personal Info */}
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-6 pb-3 border-b border-slate-100 flex items-center gap-3">
                                        <span className="w-8 h-8 bg-slate-900 text-white rounded flex items-center justify-center text-xs font-bold">1</span>
                                        Personal Information
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                Full Name <span className="text-red-600">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                name="fullName"
                                                value={formData.fullName}
                                                onChange={handleTextChange}
                                                className={`w-full px-4 py-2.5 rounded-lg bg-white border font-normal text-slate-900 placeholder:text-slate-400 text-sm outline-none transition-colors ${errors.fullName ? 'border-red-500 focus:border-red-600 focus:ring-1 focus:ring-red-100' : 'border-slate-300 focus:border-slate-900 focus:ring-1 focus:ring-slate-100'}`}
                                                placeholder="Enter full name"
                                            />
                                            {errors.fullName && <p className="text-red-600 text-xs font-medium">{errors.fullName}</p>}
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                Phone Number <span className="text-red-600">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                name="phoneNumber"
                                                value={formData.phoneNumber}
                                                onChange={handleTextChange}
                                                maxLength={10}
                                                className={`w-full px-4 py-2.5 rounded-lg bg-white border font-normal text-slate-900 placeholder:text-slate-400 text-sm outline-none transition-colors ${errors.phoneNumber ? 'border-red-500 focus:border-red-600 focus:ring-1 focus:ring-red-100' : 'border-slate-300 focus:border-slate-900 focus:ring-1 focus:ring-slate-100'}`}
                                                placeholder="10-digit number"
                                            />
                                            {errors.phoneNumber && <p className="text-red-600 text-xs font-medium">{errors.phoneNumber}</p>}
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide">Email Address (Optional)</label>
                                            <input
                                                type="email"
                                                name="email"
                                                value={formData.email}
                                                onChange={handleTextChange}
                                                className="w-full px-4 py-2.5 rounded-lg bg-white border border-slate-300 font-normal text-slate-900 placeholder:text-slate-400 text-sm outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-100 transition-colors"
                                                placeholder="student@example.com"
                                            />
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                Application Date <span className="text-red-600">*</span>
                                            </label>
                                            <input
                                                type="date"
                                                name="date"
                                                value={formData.date}
                                                onChange={handleTextChange}
                                                className={`w-full px-4 py-2.5 rounded-lg bg-white border font-normal text-slate-900 text-sm outline-none transition-colors ${errors.date ? 'border-red-500 focus:border-red-600 focus:ring-1 focus:ring-red-100' : 'border-slate-300 focus:border-slate-900 focus:ring-1 focus:ring-slate-100'}`}
                                            />
                                            {errors.date && <p className="text-red-600 text-xs font-medium">{errors.date}</p>}
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                Date of Birth <span className="text-red-600">*</span>
                                            </label>
                                            <input
                                                type="date"
                                                name="dob"
                                                value={formData.dob}
                                                onChange={handleTextChange}
                                                className={`w-full px-4 py-2.5 rounded-lg bg-white border font-normal text-slate-900 text-sm outline-none transition-colors ${errors.dob ? 'border-red-500 focus:border-red-600 focus:ring-1 focus:ring-red-100' : 'border-slate-300 focus:border-slate-900 focus:ring-1 focus:ring-slate-100'}`}
                                            />
                                            {errors.dob && <p className="text-red-600 text-xs font-medium">{errors.dob}</p>}
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                Gender <span className="text-red-600">*</span>
                                            </label>
                                            <select
                                                name="gender"
                                                value={formData.gender}
                                                onChange={handleTextChange}
                                                className={`w-full px-4 py-2.5 rounded-lg bg-white border font-normal text-slate-900 appearance-none text-sm outline-none transition-colors ${errors.gender ? 'border-red-500 focus:border-red-600 focus:ring-1 focus:ring-red-100' : 'border-slate-300 focus:border-slate-900 focus:ring-1 focus:ring-slate-100'}`}
                                            >
                                                <option value="" disabled>Select Gender</option>
                                                <option value="Male">Male</option>
                                                <option value="Female">Female</option>
                                                <option value="Other">Other</option>
                                            </select>
                                            {errors.gender && <p className="text-red-600 text-xs font-medium">{errors.gender}</p>}
                                        </div>

                                        <div className="space-y-2 md:col-span-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                Address <span className="text-red-600">*</span>
                                            </label>
                                            <textarea
                                                name="address"
                                                value={formData.address}
                                                onChange={handleTextChange}
                                                rows={3}
                                                className={`w-full px-4 py-2.5 rounded-lg bg-white border font-normal text-slate-900 placeholder:text-slate-400 text-sm outline-none transition-colors resize-none ${errors.address ? 'border-red-500 focus:border-red-600 focus:ring-1 focus:ring-red-100' : 'border-slate-300 focus:border-slate-900 focus:ring-1 focus:ring-slate-100'}`}
                                                placeholder="Complete residential address"
                                            />
                                            {errors.address && <p className="text-red-600 text-xs font-medium">{errors.address}</p>}
                                        </div>
                                    </div>
                                </div>

                                {/* Section 2: Family Info */}
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-6 pb-3 border-b border-slate-100 flex items-center gap-3">
                                        <span className="w-8 h-8 bg-slate-900 text-white rounded flex items-center justify-center text-xs font-bold">2</span>
                                        Family Information
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                Father's Name <span className="text-red-600">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                name="fatherName"
                                                value={formData.fatherName}
                                                onChange={handleTextChange}
                                                className={`w-full px-4 py-2.5 rounded-lg bg-white border font-normal text-slate-900 placeholder:text-slate-400 text-sm outline-none transition-colors ${errors.fatherName ? 'border-red-500 focus:border-red-600 focus:ring-1 focus:ring-red-100' : 'border-slate-300 focus:border-slate-900 focus:ring-1 focus:ring-slate-100'}`}
                                                placeholder="Full name"
                                            />
                                            {errors.fatherName && <p className="text-red-600 text-xs font-medium">{errors.fatherName}</p>}
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                Father's Occupation <span className="text-red-600">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                name="fatherOccupation"
                                                value={formData.fatherOccupation}
                                                onChange={handleTextChange}
                                                className={`w-full px-4 py-2.5 rounded-lg bg-white border font-normal text-slate-900 placeholder:text-slate-400 text-sm outline-none transition-colors ${errors.fatherOccupation ? 'border-red-500 focus:border-red-600 focus:ring-1 focus:ring-red-100' : 'border-slate-300 focus:border-slate-900 focus:ring-1 focus:ring-slate-100'}`}
                                                placeholder="E.g., Farmer, Service"
                                            />
                                            {errors.fatherOccupation && <p className="text-red-600 text-xs font-medium">{errors.fatherOccupation}</p>}
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                Mother's Occupation <span className="text-red-600">*</span>
                                            </label>
                                            <input
                                                type="text"
                                                name="motherOccupation"
                                                value={formData.motherOccupation}
                                                onChange={handleTextChange}
                                                className={`w-full px-4 py-2.5 rounded-lg bg-white border font-normal text-slate-900 placeholder:text-slate-400 text-sm outline-none transition-colors ${errors.motherOccupation ? 'border-red-500 focus:border-red-600 focus:ring-1 focus:ring-red-100' : 'border-slate-300 focus:border-slate-900 focus:ring-1 focus:ring-slate-100'}`}
                                                placeholder="E.g., Housewife, Service"
                                            />
                                            {errors.motherOccupation && <p className="text-red-600 text-xs font-medium">{errors.motherOccupation}</p>}
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                Annual Family Income (₹) <span className="text-red-600">*</span>
                                            </label>
                                            <input
                                                type="number"
                                                name="familyAnnualIncome"
                                                value={formData.familyAnnualIncome}
                                                onChange={handleTextChange}
                                                className={`w-full px-4 py-2.5 rounded-lg bg-white border font-normal text-slate-900 placeholder:text-slate-400 text-sm outline-none transition-colors ${errors.familyAnnualIncome ? 'border-red-500 focus:border-red-600 focus:ring-1 focus:ring-red-100' : 'border-slate-300 focus:border-slate-900 focus:ring-1 focus:ring-slate-100'}`}
                                                placeholder="Annual income"
                                            />
                                            {errors.familyAnnualIncome && <p className="text-red-600 text-xs font-medium">{errors.familyAnnualIncome}</p>}
                                        </div>
                                    </div>
                                </div>

                                {/* Section 3: Student Info */}
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-6 pb-3 border-b border-slate-100 flex items-center gap-3">
                                        <span className="w-8 h-8 bg-slate-900 text-white rounded flex items-center justify-center text-xs font-bold">3</span>
                                        Student Information
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                School/Institute Name <span className="text-red-600">*</span>
                                            </label>
                                            <select
                                                name="schoolName"
                                                value={formData.schoolName}
                                                onChange={handleTextChange}
                                                className={`w-full px-4 py-2.5 rounded-lg bg-white border font-normal text-slate-900 appearance-none text-sm outline-none transition-colors ${errors.schoolName ? 'border-red-500 focus:border-red-600 focus:ring-1 focus:ring-red-100' : 'border-slate-300 focus:border-slate-900 focus:ring-1 focus:ring-slate-100'}`}
                                            >
                                                <option value="" disabled>
                                                    {Array.isArray(settings?.schools) && settings.schools.length > 0
                                                        ? "Select School / Institute"
                                                        : "No schools available — contact Admin"}
                                                </option>
                                                {(Array.isArray(settings?.schools) ? settings.schools : []).map((school: string) => (
                                                    <option key={school} value={school}>
                                                        {school}
                                                    </option>
                                                ))}
                                            </select>
                                            {errors.schoolName && <p className="text-red-600 text-xs font-medium">{errors.schoolName}</p>}
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                Board <span className="text-red-600">*</span>
                                            </label>
                                            <select
                                                name="board"
                                                value={formData.board}
                                                onChange={handleTextChange}
                                                className={`w-full px-4 py-2.5 rounded-lg bg-white border font-normal text-slate-900 appearance-none text-sm outline-none transition-colors ${errors.board ? 'border-red-500 focus:border-red-600 focus:ring-1 focus:ring-red-100' : 'border-slate-300 focus:border-slate-900 focus:ring-1 focus:ring-slate-100'}`}
                                            >
                                                <option value="" disabled>Select Board</option>
                                                <option value="WBBSE">WBBSE</option>
                                                <option value="WBCHSE">WBCHSE</option>
                                                <option value="CBSE">CBSE</option>
                                                <option value="ICSE">ICSE</option>
                                                <option value="Other">Other</option>
                                            </select>
                                            {errors.board && <p className="text-red-600 text-xs font-medium">{errors.board}</p>}
                                        </div>

                                        {formData.board === "Other" && (
                                            <div className="space-y-2">
                                                <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                    Specify Board <span className="text-red-600">*</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    name="otherBoard"
                                                    value={formData.otherBoard}
                                                    onChange={handleTextChange}
                                                    className={`w-full px-4 py-2.5 rounded-lg bg-white border font-normal text-slate-900 placeholder:text-slate-400 text-sm outline-none transition-colors ${errors.otherBoard ? 'border-red-500 focus:border-red-600 focus:ring-1 focus:ring-red-100' : 'border-slate-300 focus:border-slate-900 focus:ring-1 focus:ring-slate-100'}`}
                                                    placeholder="Board name"
                                                />
                                                {errors.otherBoard && <p className="text-red-600 text-xs font-medium">{errors.otherBoard}</p>}
                                            </div>
                                        )}

                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                Examination <span className="text-red-600">*</span>
                                            </label>
                                            <select
                                                name="examination"
                                                value={formData.examination}
                                                onChange={handleTextChange}
                                                className={`w-full px-4 py-2.5 rounded-lg bg-white border font-normal text-slate-900 appearance-none text-sm outline-none transition-colors ${errors.examination ? 'border-red-500 focus:border-red-600 focus:ring-1 focus:ring-red-100' : 'border-slate-300 focus:border-slate-900 focus:ring-1 focus:ring-slate-100'}`}
                                            >
                                                <option value="" disabled>Select Examination</option>
                                                <option value="Madhyamik">Madhyamik</option>
                                                <option value="Higher Secondary (HS)">Higher Secondary (HS)</option>
                                            </select>
                                            {errors.examination && <p className="text-red-600 text-xs font-medium">{errors.examination}</p>}
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                Obtained Marks <span className="text-red-600">*</span>
                                            </label>
                                            <input
                                                type="number"
                                                name="obtainedMarks"
                                                value={formData.obtainedMarks}
                                                onChange={handleTextChange}
                                                className={`w-full px-4 py-2.5 rounded-lg bg-white border font-normal text-slate-900 placeholder:text-slate-400 text-sm outline-none transition-colors ${errors.obtainedMarks ? 'border-red-500 focus:border-red-600 focus:ring-1 focus:ring-red-100' : 'border-slate-300 focus:border-slate-900 focus:ring-1 focus:ring-slate-100'}`}
                                                placeholder="Total marks obtained"
                                            />
                                            {errors.obtainedMarks && <p className="text-red-600 text-xs font-medium">{errors.obtainedMarks}</p>}
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                School Level Rank <span className="text-slate-400 font-normal">(Optional)</span>
                                            </label>
                                            <select
                                                name="schoolLevelRank"
                                                value={formData.schoolLevelRank}
                                                onChange={handleTextChange}
                                                className="w-full px-4 py-2.5 rounded-lg bg-white border border-slate-300 font-normal text-slate-900 appearance-none text-sm outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-100 transition-colors"
                                            >
                                                <option value="">Not Applicable / Select Rank</option>
                                                <option value="1st Position">1st Position</option>
                                                <option value="2nd Position">2nd Position</option>
                                            </select>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                West Bengal State Rank <span className="text-slate-400 font-normal">(Optional)</span>
                                            </label>
                                            <select
                                                name="westBengalStateRank"
                                                value={formData.westBengalStateRank}
                                                onChange={handleTextChange}
                                                className="w-full px-4 py-2.5 rounded-lg bg-white border border-slate-300 font-normal text-slate-900 appearance-none text-sm outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-100 transition-colors"
                                            >
                                                <option value="">Not Applicable / Select Rank</option>
                                                <option value="1st Position">1st Position</option>
                                                <option value="2nd Position">2nd Position</option>
                                                <option value="3rd Position">3rd Position</option>
                                                <option value="4th Position">4th Position</option>
                                                <option value="5th Position">5th Position</option>
                                                <option value="6th Position">6th Position</option>
                                                <option value="7th Position">7th Position</option>
                                                <option value="8th Position">8th Position</option>
                                                <option value="9th Position">9th Position</option>
                                                <option value="10th Position">10th Position</option>
                                            </select>
                                        </div>
                                    </div>
                                </div>

                                {/* Section 4: Document Uploads */}
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-6 pb-3 border-b border-slate-100 flex items-center gap-3">
                                        <span className="w-8 h-8 bg-slate-900 text-white rounded flex items-center justify-center text-xs font-bold">4</span>
                                        Document Uploads
                                    </h3>
                                    <p className="text-xs text-slate-600 font-normal mb-6">Accepted formats: PDF (50 KB to 200 KB), JPG, PNG. Maximum 5 MB per file.</p>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        {/* Income Certificate */}
                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                Income Certificate <span className="text-red-600">*</span>
                                            </label>
                                            <div className="relative group border-2 border-dashed border-slate-300 hover:border-slate-900 rounded-lg p-8 bg-slate-50 hover:bg-white transition-colors flex flex-col items-center justify-center text-center cursor-pointer">
                                                <input
                                                    type="file"
                                                    accept=".pdf, .jpg, .jpeg, .png"
                                                    onChange={(e) => handleFileChange(e, "incomeCertificate")}
                                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                                />
                                                <svg className="w-8 h-8 text-slate-400 group-hover:text-slate-900 transition-colors mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 4v16m8-8H4" />
                                                </svg>
                                                <span className="text-sm font-semibold text-slate-900">
                                                    {files.incomeCertificate ? files.incomeCertificate.name : "Upload document"}
                                                </span>
                                                <span className="text-xs text-slate-500 font-normal mt-1">
                                                    Click or drag to select
                                                </span>
                                            </div>
                                            {errors.incomeCertificate && <p className="text-red-600 text-xs font-medium">{errors.incomeCertificate}</p>}
                                        </div>

                                        {/* Result Copy */}
                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide flex items-center gap-1">
                                                Result Copy <span className="text-red-600">*</span>
                                            </label>
                                            <div className="relative group border-2 border-dashed border-slate-300 hover:border-slate-900 rounded-lg p-8 bg-slate-50 hover:bg-white transition-colors flex flex-col items-center justify-center text-center cursor-pointer">
                                                <input
                                                    type="file"
                                                    accept=".pdf, .jpg, .jpeg, .png"
                                                    onChange={(e) => handleFileChange(e, "resultCopy")}
                                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                                />
                                                <svg className="w-8 h-8 text-slate-400 group-hover:text-slate-900 transition-colors mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 4v16m8-8H4" />
                                                </svg>
                                                <span className="text-sm font-semibold text-slate-900">
                                                    {files.resultCopy ? files.resultCopy.name : "Upload document"}
                                                </span>
                                                <span className="text-xs text-slate-500 font-normal mt-1">
                                                    Click or drag to select
                                                </span>
                                            </div>
                                            {errors.resultCopy && <p className="text-red-600 text-xs font-medium">{errors.resultCopy}</p>}
                                        </div>
                                    </div>
                                </div>

                                {/* Section 5: Additional Info */}
                                <div>
                                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-6 pb-3 border-b border-slate-100 flex items-center gap-3">
                                        <span className="w-8 h-8 bg-slate-900 text-white rounded flex items-center justify-center text-xs font-bold">5</span>
                                        Additional Information
                                    </h3>
                                    <div className="space-y-2">
                                        <label className="text-xs font-semibold text-slate-900 uppercase tracking-wide">Why do you want to apply for this scholarship? (Optional)</label>
                                        <textarea
                                            name="whyApply"
                                            value={formData.whyApply}
                                            onChange={handleTextChange}
                                            rows={4}
                                            className="w-full px-4 py-2.5 rounded-lg bg-white border border-slate-300 font-normal text-slate-900 placeholder:text-slate-400 text-sm outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-100 transition-colors resize-none"
                                            placeholder="Describe your educational goals and financial situation..."
                                        />
                                    </div>
                                </div>

                                {/* Declaration Checkbox */}
                                <div className="space-y-3 pt-2">
                                    <label className="flex items-start gap-3 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            id="declaration"
                                            checked={declarationChecked}
                                            onChange={(e) => {
                                                setDeclarationChecked(e.target.checked);
                                                if (errors.declaration) {
                                                    setErrors(prev => {
                                                        const copy = { ...prev };
                                                        delete copy.declaration;
                                                        return copy;
                                                    });
                                                }
                                            }}
                                            className="mt-1 w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
                                        />
                                        <span className="text-sm font-semibold text-slate-700 leading-snug">
                                            I declare that I have provided valid information and uploaded the required copies. <span className="text-red-600">*</span>
                                        </span>
                                    </label>
                                    {errors.declaration && (
                                        <p className="text-red-600 text-xs font-medium pl-7">{errors.declaration}</p>
                                    )}
                                </div>

                                {/* Submit Button -> Opens Final Preview */}
                                <div className="flex flex-col gap-3 pt-4 border-t border-slate-200">
                                    <button
                                        type="submit"
                                        className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3.5 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm cursor-pointer shadow-sm"
                                    >
                                        <span>Submit &amp; View Final Preview</span>
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                                        </svg>
                                    </button>
                                    <p className="text-xs text-slate-600 font-normal text-center">
                                        You will be able to review all entered details and uploaded documents before final submission.
                                    </p>
                                </div>
                            </form>
                                </>
                            ) : (
                                /* ══════════════════════════════════════════════════════════════
                                   FINAL PREVIEW SECTION (Before Final Submission)
                                ══════════════════════════════════════════════════════════════ */
                                <div className="space-y-8 animate-fade-in">
                                    <div className="pb-6 border-b border-slate-200 flex flex-wrap items-start justify-between gap-4">
                                        <div>
                                            <span className="inline-block px-2.5 py-0.5 mb-2 rounded bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-bold uppercase tracking-wider">
                                                Final Preview
                                            </span>
                                            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight mb-1">
                                                Review Your Application
                                            </h2>
                                            <p className="text-sm text-slate-600">
                                                Please verify all details carefully. Click <strong>Edit Details</strong> to modify anything, or click <strong>Final Submit Application</strong> to complete.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            disabled={isSubmitting}
                                            onClick={() => {
                                                setShowPreview(false);
                                                scrollToFormCard();
                                            }}
                                            className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                            ✎ Edit Application
                                        </button>
                                    </div>

                                    {/* Preview Section 1: Personal Info */}
                                    <div className="bg-slate-50 rounded-xl p-5 sm:p-6 border border-slate-200">
                                        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest mb-4 pb-2 border-b border-slate-200 flex items-center gap-2">
                                            <span className="w-6 h-6 bg-slate-900 text-white rounded flex items-center justify-center text-[11px] font-bold">1</span>
                                            Personal Information
                                        </h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                                            <div>
                                                <span className="text-[11px] font-semibold text-slate-500 uppercase block">Full Name</span>
                                                <span className="font-bold text-slate-900">{formData.fullName}</span>
                                            </div>
                                            <div>
                                                <span className="text-[11px] font-semibold text-slate-500 uppercase block">Phone Number</span>
                                                <span className="font-bold text-slate-900">{formData.phoneNumber}</span>
                                            </div>
                                            <div>
                                                <span className="text-[11px] font-semibold text-slate-500 uppercase block">Email Address</span>
                                                <span className="font-medium text-slate-800">{formData.email || "Not provided"}</span>
                                            </div>
                                            <div>
                                                <span className="text-[11px] font-semibold text-slate-500 uppercase block">Date of Birth</span>
                                                <span className="font-bold text-slate-900">{formData.dob}</span>
                                            </div>
                                            <div>
                                                <span className="text-[11px] font-semibold text-slate-500 uppercase block">Gender</span>
                                                <span className="font-bold text-slate-900">{formData.gender}</span>
                                            </div>
                                            <div>
                                                <span className="text-[11px] font-semibold text-slate-500 uppercase block">Application Date</span>
                                                <span className="font-bold text-slate-900">{formData.date}</span>
                                            </div>
                                            <div className="sm:col-span-2 lg:col-span-3">
                                                <span className="text-[11px] font-semibold text-slate-500 uppercase block">Residential Address</span>
                                                <span className="font-medium text-slate-900">{formData.address}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Preview Section 2: Family Info */}
                                    <div className="bg-slate-50 rounded-xl p-5 sm:p-6 border border-slate-200">
                                        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest mb-4 pb-2 border-b border-slate-200 flex items-center gap-2">
                                            <span className="w-6 h-6 bg-slate-900 text-white rounded flex items-center justify-center text-[11px] font-bold">2</span>
                                            Family Information
                                        </h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                                            <div>
                                                <span className="text-[11px] font-semibold text-slate-500 uppercase block">Father&apos;s Name</span>
                                                <span className="font-bold text-slate-900">{formData.fatherName}</span>
                                            </div>
                                            <div>
                                                <span className="text-[11px] font-semibold text-slate-500 uppercase block">Father&apos;s Occupation</span>
                                                <span className="font-bold text-slate-900">{formData.fatherOccupation}</span>
                                            </div>
                                            <div>
                                                <span className="text-[11px] font-semibold text-slate-500 uppercase block">Mother&apos;s Occupation</span>
                                                <span className="font-bold text-slate-900">{formData.motherOccupation}</span>
                                            </div>
                                            <div>
                                                <span className="text-[11px] font-semibold text-slate-500 uppercase block">Annual Family Income</span>
                                                <span className="font-bold text-slate-900">₹ {formData.familyAnnualIncome}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Preview Section 3: Academic / Student Info */}
                                    <div className="bg-slate-50 rounded-xl p-5 sm:p-6 border border-slate-200">
                                        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest mb-4 pb-2 border-b border-slate-200 flex items-center gap-2">
                                            <span className="w-6 h-6 bg-slate-900 text-white rounded flex items-center justify-center text-[11px] font-bold">3</span>
                                            Student Academic Information
                                        </h3>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                                            <div className="sm:col-span-2">
                                                <span className="text-[11px] font-semibold text-slate-500 uppercase block">School / Institute Name</span>
                                                <span className="font-bold text-slate-900">{formData.schoolName}</span>
                                            </div>
                                            <div>
                                                <span className="text-[11px] font-semibold text-slate-500 uppercase block">Board</span>
                                                <span className="font-bold text-slate-900">
                                                    {formData.board === "Other" ? formData.otherBoard : formData.board}
                                                </span>
                                            </div>
                                            <div>
                                                <span className="text-[11px] font-semibold text-slate-500 uppercase block">Examination</span>
                                                <span className="font-bold text-slate-900">{formData.examination}</span>
                                            </div>
                                            <div>
                                                <span className="text-[11px] font-semibold text-slate-500 uppercase block">Obtained Marks</span>
                                                <span className="font-bold text-emerald-700">{formData.obtainedMarks}</span>
                                            </div>
                                            <div>
                                                <span className="text-[11px] font-semibold text-slate-500 uppercase block">School Level Rank</span>
                                                <span className="font-bold text-slate-900">{formData.schoolLevelRank || "Not Applicable"}</span>
                                            </div>
                                            <div>
                                                <span className="text-[11px] font-semibold text-slate-500 uppercase block">West Bengal State Rank</span>
                                                <span className="font-bold text-slate-900">{formData.westBengalStateRank || "Not Applicable"}</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Preview Section 4: Uploaded Documents */}
                                    <div className="bg-slate-50 rounded-xl p-5 sm:p-6 border border-slate-200">
                                        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest mb-4 pb-2 border-b border-slate-200 flex items-center gap-2">
                                            <span className="w-6 h-6 bg-slate-900 text-white rounded flex items-center justify-center text-[11px] font-bold">4</span>
                                            Uploaded Documents
                                        </h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                            {/* Income Certificate Preview */}
                                            <div className="bg-white rounded-lg p-4 border border-slate-200 flex flex-col gap-3">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-xs font-bold text-slate-800 uppercase">Income Certificate</span>
                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                        ✓ Attached
                                                    </span>
                                                </div>
                                                {files.incomeCertificate?.base64.startsWith("data:image/") ? (
                                                    <div className="relative w-full h-44 rounded border border-slate-200 overflow-hidden bg-slate-100">
                                                        <img
                                                            src={files.incomeCertificate.base64}
                                                            alt="Income Certificate Preview"
                                                            className="w-full h-full object-contain"
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-3 p-3 rounded bg-slate-50 border border-slate-200 text-xs text-slate-700 font-medium">
                                                        <span className="px-2 py-1 rounded bg-red-100 text-red-700 font-bold text-[10px]">PDF</span>
                                                        <span className="truncate">{files.incomeCertificate?.name}</span>
                                                    </div>
                                                )}
                                                <p className="text-xs text-slate-500 truncate">{files.incomeCertificate?.name}</p>
                                            </div>

                                            {/* Result Copy Preview */}
                                            <div className="bg-white rounded-lg p-4 border border-slate-200 flex flex-col gap-3">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-xs font-bold text-slate-800 uppercase">Result Copy</span>
                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                        ✓ Attached
                                                    </span>
                                                </div>
                                                {files.resultCopy?.base64.startsWith("data:image/") ? (
                                                    <div className="relative w-full h-44 rounded border border-slate-200 overflow-hidden bg-slate-100">
                                                        <img
                                                            src={files.resultCopy.base64}
                                                            alt="Result Copy Preview"
                                                            className="w-full h-full object-contain"
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-3 p-3 rounded bg-slate-50 border border-slate-200 text-xs text-slate-700 font-medium">
                                                        <span className="px-2 py-1 rounded bg-red-100 text-red-700 font-bold text-[10px]">PDF</span>
                                                        <span className="truncate">{files.resultCopy?.name}</span>
                                                    </div>
                                                )}
                                                <p className="text-xs text-slate-500 truncate">{files.resultCopy?.name}</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Preview Section 5: Additional Information */}
                                    <div className="bg-slate-50 rounded-xl p-5 sm:p-6 border border-slate-200">
                                        <h3 className="text-xs font-bold text-slate-900 uppercase tracking-widest mb-3 pb-2 border-b border-slate-200 flex items-center gap-2">
                                            <span className="w-6 h-6 bg-slate-900 text-white rounded flex items-center justify-center text-[11px] font-bold">5</span>
                                            Additional Information
                                        </h3>
                                        <p className="text-sm text-slate-800 whitespace-pre-line">
                                            {formData.whyApply?.trim() ? formData.whyApply : "No additional remarks provided."}
                                        </p>
                                    </div>

                                    {/* Declaration Summary */}
                                    <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-start gap-3 text-sm text-emerald-950 font-medium">
                                        <span className="text-emerald-700 font-bold mt-0.5">✓</span>
                                        <span>Declaration confirmed: All information and uploaded documents provided above are accurate and valid.</span>
                                    </div>

                                    {/* Final Actions: Edit Details OR Final Submit */}
                                    <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                                        <button
                                            type="button"
                                            disabled={isSubmitting}
                                            onClick={() => {
                                                setShowPreview(false);
                                                scrollToFormCard();
                                            }}
                                            className="px-6 py-3.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm transition-colors cursor-pointer disabled:opacity-50"
                                        >
                                            ← Edit Application
                                        </button>

                                        <button
                                            type="button"
                                            disabled={isSubmitting}
                                            onClick={handleFinalSubmit}
                                            className="flex-1 sm:flex-initial sm:min-w-[260px] bg-emerald-700 hover:bg-emerald-800 text-white font-bold py-3.5 px-8 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm shadow-md cursor-pointer"
                                        >
                                            {isSubmitting ? (
                                                <>
                                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                    Submitting Application...
                                                </>
                                            ) : (
                                                <>
                                                    <span>Final Submit Application</span>
                                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Success Modal */}
            {submitSuccess && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl p-8 sm:p-10 max-w-md w-full shadow-2xl border border-slate-200 text-center">
                        <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5 text-emerald-700">
                            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                            </svg>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2 tracking-tight">Application Submitted</h2>
                        <p className="text-slate-600 font-normal text-sm leading-relaxed mb-6">
                            Your scholarship application has been successfully received. Our team will review your documents and contact you shortly.
                        </p>

                        {submittedApplicationId && (
                            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-6">
                                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                                    Your Unique 10-Digit Application ID
                                </span>
                                <div className="flex items-center justify-center gap-3 mt-1">
                                    <span className="font-mono text-2xl font-black tracking-widest text-blue-950 select-all">
                                        {submittedApplicationId}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            navigator.clipboard?.writeText(submittedApplicationId);
                                            setCopiedAppId(true);
                                            setTimeout(() => setCopiedAppId(false), 2000);
                                        }}
                                        className="px-2.5 py-1 rounded-md text-xs font-bold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                                    >
                                        {copiedAppId ? "✓ Copied" : "Copy"}
                                    </button>
                                </div>
                                <span className="text-[11px] text-slate-500 block mt-2">
                                    Please save this Application ID for future reference.
                                </span>
                            </div>
                        )}

                        <div className="space-y-3">
                            {submittedApplicationData && (
                                <button
                                    type="button"
                                    disabled={downloadingPdf}
                                    onClick={async () => {
                                        try {
                                            setDownloadingPdf(true);
                                            await downloadScholarshipApplicationPdf(submittedApplicationData);
                                        } catch (err) {
                                            console.error("PDF generation failed:", err);
                                            alert("Failed to generate PDF. Please try again.");
                                        } finally {
                                            setDownloadingPdf(false);
                                        }
                                    }}
                                    className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold py-3 rounded-lg transition-colors text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                                >
                                    {downloadingPdf ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            <span>Generating PDF...</span>
                                        </>
                                    ) : (
                                        <>
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                            </svg>
                                            <span>Download Application PDF</span>
                                        </>
                                    )}
                                </button>
                            )}

                            <button
                                onClick={() => {
                                    setSubmitSuccess(false);
                                    setSubmittedApplicationId("");
                                    setSubmittedApplicationData(null);
                                }}
                                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 rounded-lg transition-colors text-sm cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Status & Eligibility Result Popup Modal */}
            {statusResult && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl p-8 sm:p-10 max-w-md w-full shadow-2xl border border-slate-200 text-center">
                        {statusResult.status === "Approved" ? (
                            <>
                                <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-5 text-emerald-700 ring-4 ring-emerald-50">
                                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                                    </svg>
                                </div>
                                <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold uppercase tracking-wider mb-3">
                                    Approved &amp; Eligible
                                </span>
                                <h2 className="text-xl font-bold text-slate-900 mb-2 leading-snug">
                                    Congratulations! Your application has been approved for the BSPNWS Educational Scholarship.
                                </h2>
                            </>
                        ) : statusResult.status === "Rejected" ? (
                            <>
                                <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-5 text-rose-600 ring-4 ring-rose-50">
                                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </div>
                                <span className="inline-block px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-extrabold uppercase tracking-wider mb-3">
                                    Not Approved
                                </span>
                                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
                                    Application Not Approved
                                </h2>
                                <p className="text-slate-600 text-sm leading-relaxed mb-4">
                                    We regret to inform you that your application has not been approved for the BSPNWS Educational Scholarship.
                                </p>
                            </>
                        ) : (
                            <>
                                <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-5 text-amber-700 ring-4 ring-amber-50">
                                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </div>
                                <span className="inline-block px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-extrabold uppercase tracking-wider mb-3">
                                    {statusResult.status || "Pending"}
                                </span>
                                <h2 className="text-xl font-bold text-slate-900 mb-2">
                                    Application {statusResult.status || "Pending"}
                                </h2>
                                <p className="text-slate-600 text-sm leading-relaxed mb-4">
                                    Your scholarship application is currently {String(statusResult.status || "Pending").toLowerCase()}. Please check back after verification is completed by the committee.
                                </p>
                            </>
                        )}

                        {/* Applicant Summary Box */}
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 my-5 text-left space-y-1.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-slate-500 font-semibold">Application ID:</span>
                                <span className="font-mono font-black text-blue-950">{statusResult.applicationId}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-slate-500 font-semibold">Applicant Name:</span>
                                <span className="font-bold text-slate-900">{statusResult.fullName}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-slate-500 font-semibold">School / Institute:</span>
                                <span className="font-semibold text-slate-800 truncate max-w-[200px]">{statusResult.schoolName}</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-slate-500 font-semibold">Examination:</span>
                                <span className="font-semibold text-slate-800">{statusResult.examination} ({statusResult.obtainedMarks} marks)</span>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {statusResult.status === "Approved" && (
                                <button
                                    type="button"
                                    disabled={downloadingApprovedPdf}
                                    onClick={async () => {
                                        try {
                                            setDownloadingApprovedPdf(true);
                                            await downloadScholarshipApplicationPdf({
                                                ...statusResult,
                                                status: "Approved",
                                            });
                                        } catch (err) {
                                            console.error("Failed to download approved PDF:", err);
                                            alert("Failed to generate Approved Application PDF. Please try again.");
                                        } finally {
                                            setDownloadingApprovedPdf(false);
                                        }
                                    }}
                                    className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white font-bold py-3 rounded-lg transition-colors text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                                >
                                    {downloadingApprovedPdf ? (
                                        <>
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                            <span>Generating Approved PDF...</span>
                                        </>
                                    ) : (
                                        <>
                                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                            </svg>
                                            <span>Download Approved Application</span>
                                        </>
                                    )}
                                </button>
                            )}

                            <button
                                type="button"
                                onClick={() => setStatusResult(null)}
                                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-3 rounded-lg transition-colors text-sm cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}