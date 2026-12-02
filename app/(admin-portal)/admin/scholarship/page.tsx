"use client";

import React, { useEffect, useState } from "react";
import { 
    Search, 
    Settings, 
    ClipboardList, 
    Building2,
    Plus,
    Eye, 
    Download, 
    Trash2, 
    Check, 
    X, 
    Calendar,
    Loader2
} from "lucide-react";

export default function AdminScholarshipPage() {
    const [activeTab, setActiveTab] = useState<"applications" | "schools" | "settings">("applications");
    const [applications, setApplications] = useState<any[]>([]);
    const [settings, setSettings] = useState<any>({
        isOpen: false,
        endDate: "",
        announcementMessage: "",
        schools: [] as string[],
        statusCheckEnabled: true
    });
    
    const [loadingApps, setLoadingApps] = useState(true);
    const [loadingSettings, setLoadingSettings] = useState(true);
    const [savingSettings, setSavingSettings] = useState(false);
    const [newSchoolName, setNewSchoolName] = useState("");
    const [savingSchools, setSavingSchools] = useState(false);
    
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    
    // View Details Modal State
    const [selectedApp, setSelectedApp] = useState<any>(null);

    const fetchApplications = async () => {
        try {
            setLoadingApps(true);
            const res = await fetch("/api/admin/scholarship/applications");
            if (res.ok) {
                const data = await res.json();
                setApplications(data);
            }
        } catch (err) {
            console.error("Failed to fetch applications:", err);
        } finally {
            setLoadingApps(false);
        }
    };

    const fetchSettings = async () => {
        try {
            setLoadingSettings(true);
            const res = await fetch("/api/admin/scholarship/settings");
            if (res.ok) {
                const data = await res.json();
                setSettings({
                    ...data,
                    endDate: data.endDate ? data.endDate.split("T")[0] : "",
                    schools: Array.isArray(data.schools) ? data.schools : [],
                    statusCheckEnabled: data.statusCheckEnabled !== undefined ? Boolean(data.statusCheckEnabled) : true
                });
            }
        } catch (err) {
            console.error("Failed to fetch settings:", err);
        } finally {
            setLoadingSettings(false);
        }
    };

    useEffect(() => {
        fetchApplications();
        fetchSettings();
    }, []);

    const handleSaveSettings = async (e: React.FormEvent) => {
        e.preventDefault();
        setSavingSettings(true);
        try {
            const res = await fetch("/api/admin/scholarship/settings", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(settings)
            });
            if (res.ok) {
                alert("Settings saved successfully!");
                fetchSettings();
            } else {
                alert("Failed to save settings.");
            }
        } catch (err) {
            console.error("Save settings failed:", err);
            alert("An error occurred. Please try again.");
        } finally {
            setSavingSettings(false);
        }
    };

    const persistSchoolsList = async (nextSchools: string[]) => {
        setSavingSchools(true);
        try {
            const res = await fetch("/api/admin/scholarship/settings", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ schools: nextSchools })
            });
            if (res.ok) {
                const updated = await res.json();
                setSettings((prev: any) => ({
                    ...prev,
                    schools: Array.isArray(updated.schools) ? updated.schools : nextSchools
                }));
            } else {
                alert("Failed to update schools list.");
            }
        } catch (err) {
            console.error("Failed to save schools list:", err);
            alert("An error occurred while updating schools.");
        } finally {
            setSavingSchools(false);
        }
    };

    const handleAddSchool = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = newSchoolName.trim();
        if (!trimmed) return;
        const currentSchools: string[] = Array.isArray(settings.schools) ? settings.schools : [];
        if (currentSchools.some((s) => s.toLowerCase() === trimmed.toLowerCase())) {
            alert("This school/institute name already exists.");
            return;
        }
        const nextSchools = [...currentSchools, trimmed];
        setNewSchoolName("");
        await persistSchoolsList(nextSchools);
    };

    const handleRemoveSchool = async (schoolToRemove: string) => {
        if (!confirm(`Remove "${schoolToRemove}" from the dropdown list?`)) return;
        const currentSchools: string[] = Array.isArray(settings.schools) ? settings.schools : [];
        const nextSchools = currentSchools.filter((s) => s !== schoolToRemove);
        await persistSchoolsList(nextSchools);
    };

    const handleUpdateStatus = async (id: string, newStatus: string) => {
        if (!confirm(`Are you sure you want to change status to "${newStatus}"?`)) return;
        try {
            const res = await fetch("/api/admin/scholarship/applications", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, status: newStatus })
            });
            if (res.ok) {
                fetchApplications();
                if (selectedApp && selectedApp._id === id) {
                    setSelectedApp((prev: any) => ({ ...prev, status: newStatus }));
                }
            } else {
                alert("Failed to update status.");
            }
        } catch (err) {
            console.error("Update status failed:", err);
        }
    };

    const handleDeleteApp = async (id: string) => {
        if (!confirm("Are you sure you want to permanently delete this application?")) return;
        try {
            const res = await fetch(`/api/admin/scholarship/applications?id=${id}`, {
                method: "DELETE"
            });
            if (res.ok) {
                fetchApplications();
                setSelectedApp(null);
            } else {
                alert("Failed to delete application.");
            }
        } catch (err) {
            console.error("Delete failed:", err);
        }
    };

    const handleDownload = (url: string, filename: string) => {
        if (url && url.startsWith("data:")) {
            try {
                const parts = url.split(";base64,");
                const contentType = parts[0].split(":")[1];
                const raw = window.atob(parts[1]);
                const rawLength = raw.length;
                const uInt8Array = new Uint8Array(rawLength);
                for (let i = 0; i < rawLength; ++i) {
                    uInt8Array[i] = raw.charCodeAt(i);
                }
                const blob = new Blob([uInt8Array], { type: contentType });
                const blobUrl = URL.createObjectURL(blob);
                
                const link = document.createElement("a");
                link.href = blobUrl;
                let extension = ".pdf";
                if (contentType === "image/jpeg" || contentType === "image/jpg") {
                    extension = ".jpg";
                } else if (contentType === "image/png") {
                    extension = ".png";
                }
                link.download = filename + extension;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(blobUrl);
            } catch (err) {
                console.error("Failed to download data URL:", err);
                window.open(url, "_blank");
            }
        } else if (url) {
            // Since Cloudinary secure URLs can open directly, let's open in new tab
            window.open(url, "_blank");
        }
    };

    // Filter applications
    const filteredApps = applications.filter((app) => {
        const matchesSearch = 
            (app.applicationId || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
            app.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            app.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            app.phoneNumber.includes(searchTerm) ||
            app.schoolName.toLowerCase().includes(searchTerm.toLowerCase());
            
        const matchesStatus = statusFilter === "All" || app.status === statusFilter;
        
        return matchesSearch && matchesStatus;
    });

    const handleExportCsv = () => {
        if (filteredApps.length === 0) return;

        const escapeCsv = (value: any): string => {
            const str = value === undefined || value === null ? "" : String(value);
            if (/[",\r\n]/.test(str)) {
                return `"${str.replace(/"/g, '""')}"`;
            }
            return str;
        };

        const formatCsvDate = (d: any): string => {
            if (!d) return "";
            const parsed = new Date(d);
            return isNaN(parsed.getTime()) ? String(d) : parsed.toLocaleDateString("en-IN");
        };

        const headers = [
            "Application ID",
            "Student Name",
            "Full Name",
            "Phone Number",
            "Email",
            "Date of Birth",
            "Gender",
            "Address",
            "Father's Name",
            "Father's Occupation",
            "Mother's Occupation",
            "Annual Family Income (Rs)",
            "School / Institute Name",
            "Board",
            "Examination",
            "Obtained Marks",
            "School Level Rank",
            "West Bengal State Rank",
            "Submission Date",
            "Status",
            "Reason for Applying",
        ];

        const rows = filteredApps.map((app) => [
            app.applicationId || app._id,
            app.studentName,
            app.fullName,
            app.phoneNumber,
            app.email || "",
            formatCsvDate(app.dob),
            app.gender || "",
            app.address || "",
            app.fatherName || "",
            app.fatherOccupation || "",
            app.motherOccupation || "",
            app.familyAnnualIncome ?? "",
            app.schoolName || "",
            app.board === "Other" ? app.otherBoard || "Other" : app.board || "",
            app.examination || "",
            app.obtainedMarks ?? "",
            app.schoolLevelRank || "Not Applicable",
            app.westBengalStateRank || "Not Applicable",
            formatCsvDate(app.date || app.createdAt),
            app.status || "Pending",
            app.whyApply || "",
        ]);

        const csvContent =
            "\uFEFF" +
            [headers, ...rows]
                .map((row) => row.map(escapeCsv).join(","))
                .join("\r\n");

        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        const statusSlug = statusFilter === "All" ? "all" : statusFilter.toLowerCase().replace(/\s+/g, "_");
        const todaySlug = new Date().toISOString().split("T")[0];
        link.href = url;
        link.download = `BSPNWS_Scholarship_Applications_${statusSlug}_${todaySlug}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const getStatusStyle = (status: string) => {
        switch (status) {
            case "Approved":
                return "bg-green-50 text-green-600 border border-green-200/50";
            case "Rejected":
                return "bg-rose-50 text-rose-600 border border-rose-200/50";
            case "Under Review":
                return "bg-blue-50 text-blue-600 border border-blue-200/50";
            default:
                return "bg-amber-50 text-amber-600 border border-amber-200/50";
        }
    };

    return (
        <>
            <div className="space-y-8 animate-fade-in-up font-sans text-gray-800">
            {/* Page Header */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black text-gray-900 tracking-tight">Scholarship Management</h1>
                    <p className="text-sm text-gray-400 font-bold mt-1">Configure portal status and manage student submissions</p>
                </div>

                {/* Tabs Switcher */}
                <div className="flex flex-wrap bg-gray-100 p-1.5 rounded-2xl shrink-0 self-start gap-1">
                    <button
                        onClick={() => setActiveTab("applications")}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                            activeTab === "applications"
                                ? "bg-white text-gray-900 shadow-md"
                                : "text-gray-500 hover:text-gray-900"
                        }`}
                    >
                        <ClipboardList className="w-4 h-4" />
                        Applications
                    </button>
                    <button
                        onClick={() => setActiveTab("schools")}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                            activeTab === "schools"
                                ? "bg-white text-gray-900 shadow-md"
                                : "text-gray-500 hover:text-gray-900"
                        }`}
                    >
                        <Building2 className="w-4 h-4" />
                        Schools ({Array.isArray(settings.schools) ? settings.schools.length : 0})
                    </button>
                    <button
                        onClick={() => setActiveTab("settings")}
                        className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                            activeTab === "settings"
                                ? "bg-white text-gray-900 shadow-md"
                                : "text-gray-500 hover:text-gray-900"
                        }`}
                    >
                        <Settings className="w-4 h-4" />
                        Portal Settings
                    </button>
                </div>
            </div>

            {/* Applications List Tab */}
            {activeTab === "applications" && (
                <div className="space-y-6">
                    {/* Filter and Search Bar */}
                    <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
                        <div className="relative w-full md:w-80">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search by application ID, name, school, phone..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-11 pr-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-2xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary focus:bg-white transition-all"
                            />
                        </div>

                        <div className="flex flex-wrap gap-3 w-full md:w-auto self-stretch md:self-auto justify-end items-center">
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-2xl text-sm font-bold text-gray-700 focus:outline-none focus:border-primary focus:bg-white cursor-pointer"
                            >
                                <option value="All">All Statuses</option>
                                <option value="Pending">Pending</option>
                                <option value="Under Review">Under Review</option>
                                <option value="Approved">Approved</option>
                                <option value="Rejected">Rejected</option>
                            </select>

                            <button
                                type="button"
                                onClick={handleExportCsv}
                                disabled={loadingApps || filteredApps.length === 0}
                                className="inline-flex items-center gap-2 px-5 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-2xl text-sm font-bold shadow-md shadow-emerald-600/20 transition-all cursor-pointer whitespace-nowrap"
                                title="Export filtered scholarship applications to CSV (Excel)"
                            >
                                <Download className="w-4 h-4" />
                                <span>Export ({filteredApps.length})</span>
                            </button>
                        </div>
                    </div>

                    {/* Applications Table */}
                    <div className="bg-white rounded-3xl border border-slate-100 shadow-xl overflow-hidden">
                        {loadingApps ? (
                            <div className="flex items-center justify-center py-24">
                                <Loader2 className="w-10 h-10 text-primary animate-spin" />
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead>
                                        <tr className="border-b border-gray-100 bg-slate-50/50">
                                            <th className="text-left px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest whitespace-nowrap">Application ID</th>
                                            <th className="text-left px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Student Name</th>
                                            <th className="text-left px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Phone</th>
                                            <th className="text-left px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">School Name</th>
                                            <th className="text-left px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Board</th>
                                            <th className="text-left px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Exam</th>
                                            <th className="text-left px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Marks</th>
                                            <th className="text-left px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Income</th>
                                            <th className="text-left px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Sub. Date</th>
                                            <th className="text-left px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Status</th>
                                            <th className="text-right px-6 py-4 text-[10px] font-black text-gray-400 uppercase tracking-widest">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-50">
                                        {filteredApps.map((app, index) => (
                                            <tr key={app._id} className="hover:bg-slate-50/30 transition-colors">
                                                <td className="px-6 py-4 text-xs font-mono font-bold text-slate-700 whitespace-nowrap">
                                                    {app.applicationId || `#${app._id.slice(-6).toUpperCase()}`}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className="text-sm font-bold text-gray-900 block">{app.studentName}</span>
                                                    <span className="text-[10px] text-gray-400 font-bold">By: {app.fullName}</span>
                                                </td>
                                                <td className="px-6 py-4 text-sm text-gray-600 font-semibold">{app.phoneNumber}</td>
                                                <td className="px-6 py-4 text-sm text-gray-500 font-medium max-w-[150px] truncate" title={app.schoolName}>
                                                    {app.schoolName}
                                                </td>
                                                <td className="px-6 py-4 text-sm text-gray-600 font-bold">
                                                    {app.board === "Other" ? app.otherBoard : app.board}
                                                </td>
                                                <td className="px-6 py-4 text-sm text-gray-500 font-medium">{app.examination}</td>
                                                <td className="px-6 py-4">
                                                    <span className="text-sm text-gray-700 font-bold block">{app.obtainedMarks}</span>
                                                    {(app.schoolLevelRank || app.westBengalStateRank) && (
                                                        <div className="flex flex-wrap gap-1 mt-1">
                                                            {app.schoolLevelRank && (
                                                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
                                                                    School: {app.schoolLevelRank}
                                                                </span>
                                                            )}
                                                            {app.westBengalStateRank && (
                                                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 whitespace-nowrap">
                                                                    WB: {app.westBengalStateRank}
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-sm text-gray-700 font-bold">₹{app.familyAnnualIncome}</td>
                                                <td className="px-6 py-4 text-sm text-gray-500 font-medium">
                                                    {new Date(app.date || app.createdAt).toLocaleDateString()}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${getStatusStyle(app.status)}`}>
                                                        {app.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        <button
                                                            onClick={() => setSelectedApp(app)}
                                                            className="p-2 hover:bg-slate-100 text-slate-500 hover:text-slate-900 rounded-xl transition-colors cursor-pointer"
                                                            title="View Details"
                                                        >
                                                            <Eye className="w-4.5 h-4.5" />
                                                        </button>
                                                        
                                                        {/* Approve */}
                                                        {app.status !== "Approved" && (
                                                            <button
                                                                onClick={() => handleUpdateStatus(app._id, "Approved")}
                                                                className="p-2 hover:bg-green-50 text-slate-400 hover:text-green-600 rounded-xl transition-colors cursor-pointer"
                                                                title="Approve"
                                                            >
                                                                <Check className="w-4.5 h-4.5" />
                                                            </button>
                                                        )}

                                                        {/* Reject */}
                                                        {app.status !== "Rejected" && (
                                                            <button
                                                                onClick={() => handleUpdateStatus(app._id, "Rejected")}
                                                                className="p-2 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-xl transition-colors cursor-pointer"
                                                                title="Reject"
                                                            >
                                                                <X className="w-4.5 h-4.5" />
                                                            </button>
                                                        )}

                                                        <button
                                                            onClick={() => handleDeleteApp(app._id)}
                                                            className="p-2 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-xl transition-colors cursor-pointer"
                                                            title="Delete"
                                                        >
                                                            <Trash2 className="w-4.5 h-4.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {!loadingApps && filteredApps.length === 0 && (
                            <div className="text-center py-16">
                                <p className="text-gray-400 font-bold">No scholarship applications found.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Schools / Institutes Management Tab */}
            {activeTab === "schools" && (
                <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-100 shadow-xl max-w-3xl space-y-6">
                    <div>
                        <h2 className="text-lg font-black text-gray-900 tracking-tight">Manage School / Institute Dropdown</h2>
                        <p className="text-xs text-gray-500 font-semibold mt-1">
                            Add the school/institute names that students can select in the Scholarship Application Form dropdown.
                        </p>
                    </div>

                    <form onSubmit={handleAddSchool} className="flex flex-col sm:flex-row gap-3">
                        <input
                            type="text"
                            value={newSchoolName}
                            onChange={(e) => setNewSchoolName(e.target.value)}
                            placeholder="Enter School / Institute full name..."
                            className="flex-1 px-4 py-3 rounded-xl bg-slate-50 border-2 border-slate-100 focus:border-primary focus:bg-white outline-none transition-all font-semibold text-sm text-gray-900"
                        />
                        <button
                            type="submit"
                            disabled={savingSchools || !newSchoolName.trim()}
                            className="px-6 py-3 bg-primary hover:bg-orange-600 disabled:opacity-50 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center gap-2 text-xs uppercase tracking-wider cursor-pointer shrink-0"
                        >
                            {savingSchools ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                            <span>Add School</span>
                        </button>
                    </form>

                    {loadingSettings ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="w-8 h-8 text-primary animate-spin" />
                        </div>
                    ) : !Array.isArray(settings.schools) || settings.schools.length === 0 ? (
                        <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                            <Building2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                            <p className="text-sm font-bold text-slate-500">No schools added yet.</p>
                            <p className="text-xs text-slate-400 mt-1">Use the input above to add schools for the application form.</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden">
                            {settings.schools.map((school: string, idx: number) => (
                                <div key={school} className="flex items-center justify-between px-4 py-3.5 bg-white hover:bg-slate-50/70 transition-colors">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 text-xs font-black flex items-center justify-center shrink-0">
                                            {idx + 1}
                                        </span>
                                        <span className="text-sm font-bold text-slate-800 truncate">{school}</span>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={savingSchools}
                                        onClick={() => handleRemoveSchool(school)}
                                        className="p-2 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-xl transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                                        title={`Remove ${school}`}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Portal Settings Tab */}
            {activeTab === "settings" && (
                <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-100 shadow-xl max-w-2xl">
                    {loadingSettings ? (
                        <div className="flex items-center justify-center py-20">
                            <Loader2 className="w-8 h-8 text-primary animate-spin" />
                        </div>
                    ) : (
                        <form onSubmit={handleSaveSettings} className="space-y-6">
                            {/* Toggle switch */}
                            <div className="flex items-center justify-between p-6 bg-slate-50 rounded-2xl border border-slate-100 shadow-sm hover:bg-slate-50/80 transition-all duration-300">
                                <div>
                                    <h3 className="text-sm font-black text-gray-900 uppercase tracking-wide">Scholarship Applications Status</h3>
                                    <p className="text-xs text-gray-400 font-bold mt-0.5">Toggle submission portal open or closed</p>
                                </div>
                                <div className="flex items-center gap-4">
                                    <span className={`text-[11px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl border transition-all ${
                                        settings.isOpen 
                                            ? 'bg-emerald-500 text-white border-emerald-600 shadow-md shadow-emerald-500/20' 
                                            : 'bg-rose-500 text-white border-rose-600 shadow-md shadow-rose-500/20'
                                    }`}>
                                        {settings.isOpen ? 'OPEN / ACTIVE' : 'CLOSED / INACTIVE'}
                                    </span>
                                    <label className="relative inline-flex items-center cursor-pointer select-none group">
                                        <input 
                                            type="checkbox" 
                                            checked={settings.isOpen}
                                            onChange={(e) => setSettings((prev: any) => ({ ...prev, isOpen: e.target.checked }))}
                                            className="sr-only peer"
                                        />
                                        <div className="w-20 h-11 bg-slate-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-9 after:content-[''] after:absolute after:top-1.5 after:left-1.5 after:bg-white after:rounded-full after:h-8 after:w-8 after:transition-all peer-checked:bg-primary shadow-inner border border-slate-400/30 transition-all duration-300 group-hover:scale-105 active:scale-95"></div>
                                    </label>
                                </div>
                            </div>
                            {/* Toggle switch 2: Scholarship Status & Eligibility Section */}
                            <div className="flex flex-wrap items-center justify-between gap-4 p-6 bg-slate-50 rounded-2xl border border-slate-100 shadow-sm hover:bg-slate-50/80 transition-all duration-300">
                                <div>
                                    <h3 className="text-sm font-black text-gray-900 uppercase tracking-wide">Scholarship Status &amp; Eligibility Section</h3>
                                    <p className="text-xs text-gray-400 font-bold mt-0.5">Show or hide the student status checker on the public scholarship page</p>
                                </div>
                                <div className="flex items-center gap-4">
                                    <span className={`text-[11px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl border transition-all ${
                                        settings.statusCheckEnabled !== false
                                            ? 'bg-emerald-500 text-white border-emerald-600 shadow-md shadow-emerald-500/20'
                                            : 'bg-rose-500 text-white border-rose-600 shadow-md shadow-rose-500/20'
                                    }`}>
                                        {settings.statusCheckEnabled !== false ? 'ON / VISIBLE' : 'OFF / HIDDEN'}
                                    </span>
                                    <label className="relative inline-flex items-center cursor-pointer select-none group">
                                        <input
                                            type="checkbox"
                                            checked={settings.statusCheckEnabled !== false}
                                            onChange={async (e) => {
                                                const nextVal = e.target.checked;
                                                setSettings((prev: any) => ({ ...prev, statusCheckEnabled: nextVal }));
                                                try {
                                                    await fetch("/api/admin/scholarship/settings", {
                                                        method: "PUT",
                                                        headers: { "Content-Type": "application/json" },
                                                        body: JSON.stringify({ statusCheckEnabled: nextVal })
                                                    });
                                                } catch (err) {
                                                    console.error("Failed to toggle status check section:", err);
                                                }
                                            }}
                                            className="sr-only peer"
                                        />
                                        <div className="w-20 h-11 bg-slate-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary/20 rounded-full peer peer-checked:after:translate-x-9 after:content-[''] after:absolute after:top-1.5 after:left-1.5 after:bg-white after:rounded-full after:h-8 after:w-8 after:transition-all peer-checked:bg-primary shadow-inner border border-slate-400/30 transition-all duration-300 group-hover:scale-105 active:scale-95"></div>
                                    </label>
                                </div>
                            </div>

                            {/* End Date Picker */}
                            <div className="space-y-1.5">
                                <label className="text-xs font-black text-gray-600 uppercase tracking-wide flex items-center gap-1.5">
                                    <Calendar className="w-4 h-4 text-gray-400" />
                                    Application Deadline {settings.isOpen ? "*" : "(Optional when Closed)"}
                                </label>
                                <input
                                    type="date"
                                    value={settings.endDate}
                                    onChange={(e) => setSettings((prev: any) => ({ ...prev, endDate: e.target.value }))}
                                    required={Boolean(settings.isOpen)}
                                    className="w-full px-4 py-3 rounded-xl bg-slate-50 border-2 border-slate-100 focus:border-primary focus:bg-white outline-none transition-all font-semibold text-gray-900"
                                />
                            </div>

                            {/* Custom message field */}
                            <div className="space-y-1.5">
                                <label className="text-xs font-black text-gray-600 uppercase tracking-wide">Announcement Message (Optional)</label>
                                <textarea
                                    value={settings.announcementMessage}
                                    onChange={(e) => setSettings((prev: any) => ({ ...prev, announcementMessage: e.target.value }))}
                                    rows={4}
                                    className="w-full px-4 py-3 rounded-xl bg-slate-50 border-2 border-slate-100 focus:border-primary focus:bg-white outline-none transition-all font-semibold text-gray-900 resize-none"
                                    placeholder="Enter details about target audience, scholarship amount, or instruction banners..."
                                />
                            </div>

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={savingSettings}
                                className="w-full bg-primary hover:bg-orange-600 text-white font-black py-4 rounded-xl shadow-lg hover:shadow-primary/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer text-sm uppercase tracking-wider"
                            >
                                {savingSettings ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        Saving Settings...
                                    </>
                                ) : (
                                    "Save Settings"
                                )}
                            </button>
                        </form>
                    )}
                </div>
            )}

            </div>

            {/* Details Modal */}
            {selectedApp && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[85vh] flex flex-col shadow-2xl border border-gray-100 animate-scale-in">
                        {/* Modal Header */}
                        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between shrink-0 bg-white rounded-t-3xl">
                            <div>
                                <h2 className="text-lg font-black text-gray-900 tracking-tight">Application Details</h2>
                                <p className="text-xs text-slate-600 font-bold mt-0.5 font-mono">
                                    Application ID: {selectedApp.applicationId || `#${selectedApp._id.toUpperCase()}`}
                                </p>
                            </div>
                            <button
                                onClick={() => setSelectedApp(null)}
                                className="p-2 hover:bg-slate-100 text-gray-400 hover:text-gray-900 rounded-xl transition-colors cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Modal Content */}
                        <div className="p-6 space-y-6 flex-1 overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-slate-200 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-300">
                            {/* Status Bar */}
                            <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-2xs">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-gray-500 uppercase">Current Status:</span>
                                    <span className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider ${getStatusStyle(selectedApp.status)}`}>
                                        {selectedApp.status}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-gray-500 uppercase">Update Status:</span>
                                    <select
                                        value={selectedApp.status}
                                        onChange={(e) => handleUpdateStatus(selectedApp._id, e.target.value)}
                                        className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold text-gray-700 outline-none focus:border-primary cursor-pointer focus:ring-2 focus:ring-primary/20 transition-all"
                                    >
                                        <option value="Pending">Pending</option>
                                        <option value="Under Review">Under Review</option>
                                        <option value="Approved">Approved</option>
                                        <option value="Rejected">Rejected</option>
                                    </select>
                                </div>
                            </div>

                            {/* Multi-Section Fields */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Student Profile */}
                                <div className="bg-slate-50/50 rounded-2xl p-5 border border-slate-100 space-y-4 shadow-sm hover:shadow-md transition-all duration-300">
                                    <h3 className="text-xs font-black text-[#dd7030] uppercase tracking-widest border-l-4 border-[#dd7030] pl-2 mb-2">
                                        Student Information
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                                            <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">Student Name</span>
                                            <span className="text-sm font-extrabold text-gray-900 block mt-0.5">{selectedApp.studentName}</span>
                                        </div>
                                        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                                            <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">School Name</span>
                                            <span className="text-sm font-bold text-gray-700 block mt-0.5">{selectedApp.schoolName}</span>
                                        </div>
                                        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                                            <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">Board</span>
                                            <span className="text-sm font-bold text-gray-700 block mt-0.5">{selectedApp.board === "Other" ? selectedApp.otherBoard : selectedApp.board}</span>
                                        </div>
                                        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                                            <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">Examination</span>
                                            <span className="text-sm font-bold text-gray-700 block mt-0.5">{selectedApp.examination}</span>
                                        </div>
                                        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs sm:col-span-2">
                                            <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">Obtained Marks</span>
                                            <span className="text-sm font-black text-[#dd7030] block mt-0.5">{selectedApp.obtainedMarks}</span>
                                        </div>
                                        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                                            <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">School Level Rank</span>
                                            <span className="text-sm font-bold text-gray-700 block mt-0.5">{selectedApp.schoolLevelRank || "N/A"}</span>
                                        </div>
                                        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                                            <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">West Bengal State Rank</span>
                                            <span className="text-sm font-bold text-gray-700 block mt-0.5">{selectedApp.westBengalStateRank || "N/A"}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Submitter / Personal Profile */}
                                <div className="bg-slate-50/50 rounded-2xl p-5 border border-slate-100 space-y-4 shadow-sm hover:shadow-md transition-all duration-300">
                                    <h3 className="text-xs font-black text-[#dd7030] uppercase tracking-widest border-l-4 border-[#dd7030] pl-2 mb-2">
                                        Submitter & Contact
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                                            <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">Full Name</span>
                                            <span className="text-sm font-extrabold text-gray-900 block mt-0.5">{selectedApp.fullName}</span>
                                        </div>
                                        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                                            <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">Phone Number</span>
                                            <span className="text-sm font-bold text-gray-700 block mt-0.5">{selectedApp.phoneNumber}</span>
                                        </div>
                                        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                                            <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">Date of Birth</span>
                                            <span className="text-sm font-bold text-gray-700 block mt-0.5">
                                                {selectedApp.dob ? new Date(selectedApp.dob).toLocaleDateString("en-IN") : "N/A"}
                                            </span>
                                        </div>
                                        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                                            <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">Gender</span>
                                            <span className="text-sm font-bold text-gray-700 block mt-0.5">{selectedApp.gender || "N/A"}</span>
                                        </div>
                                        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs sm:col-span-2">
                                            <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">Email Address</span>
                                            <span className="text-sm font-bold text-gray-700 block mt-0.5">{selectedApp.email || "N/A"}</span>
                                        </div>
                                        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs sm:col-span-2">
                                            <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">Address</span>
                                            <span className="text-sm font-bold text-gray-700 block mt-0.5 leading-relaxed">{selectedApp.address}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Family Profile */}
                                <div className="bg-slate-50/50 rounded-2xl p-5 border border-slate-100 space-y-4 shadow-sm hover:shadow-md transition-all duration-300">
                                    <h3 className="text-xs font-black text-[#dd7030] uppercase tracking-widest border-l-4 border-[#dd7030] pl-2 mb-2">
                                        Family Information
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs sm:col-span-2">
                                            <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">Father's Name</span>
                                            <span className="text-sm font-extrabold text-gray-900 block mt-0.5">{selectedApp.fatherName}</span>
                                        </div>
                                        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                                            <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">Father's Occupation</span>
                                            <span className="text-sm font-bold text-gray-700 block mt-0.5">{selectedApp.fatherOccupation}</span>
                                        </div>
                                        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs">
                                            <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">Mother's Occupation</span>
                                            <span className="text-sm font-bold text-gray-700 block mt-0.5">{selectedApp.motherOccupation}</span>
                                        </div>
                                        <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-2xs sm:col-span-2">
                                            <span className="text-[9px] text-gray-400 font-bold uppercase block tracking-wider">Family Annual Income</span>
                                            <span className="text-sm font-black text-gray-900 block mt-0.5">₹{selectedApp.familyAnnualIncome}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Document Downloads */}
                                <div className="bg-slate-50/50 rounded-2xl p-5 border border-slate-100 space-y-4 shadow-sm hover:shadow-md transition-all duration-300">
                                    <h3 className="text-xs font-black text-[#dd7030] uppercase tracking-widest border-l-4 border-[#dd7030] pl-2 mb-2">
                                        Documents
                                    </h3>
                                    <div className="space-y-3">
                                        <button
                                            onClick={() => handleDownload(selectedApp.incomeCertificate, "Income_Certificate")}
                                            className="w-full flex items-center justify-between p-4 bg-white border border-slate-100 hover:border-primary rounded-xl text-xs font-black uppercase tracking-wider text-gray-700 hover:text-primary transition-all cursor-pointer shadow-2xs group"
                                        >
                                            <span className="truncate">Income Certificate</span>
                                            <Download className="w-4 h-4 shrink-0 text-gray-400 group-hover:text-primary transition-colors" />
                                        </button>

                                        <button
                                            onClick={() => handleDownload(selectedApp.resultCopy, "Result_Copy")}
                                            className="w-full flex items-center justify-between p-4 bg-white border border-slate-100 hover:border-primary rounded-xl text-xs font-black uppercase tracking-wider text-gray-700 hover:text-primary transition-all cursor-pointer shadow-2xs group"
                                        >
                                            <span className="truncate">Result Copy</span>
                                            <Download className="w-4 h-4 shrink-0 text-gray-400 group-hover:text-primary transition-colors" />
                                        </button>
                                    </div>
                                </div>

                                {/* why apply statement */}
                                {selectedApp.whyApply && (
                                    <div className="md:col-span-2 bg-slate-50/50 rounded-2xl p-5 border border-slate-100 space-y-3 shadow-sm hover:shadow-md transition-all duration-300">
                                        <h3 className="text-xs font-black text-[#dd7030] uppercase tracking-widest border-l-4 border-[#dd7030] pl-2">
                                            Application Reasoning
                                        </h3>
                                        <div className="p-4 bg-white rounded-xl border border-slate-100 text-sm font-semibold text-gray-600 leading-relaxed whitespace-pre-wrap shadow-2xs">
                                            {selectedApp.whyApply}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between shrink-0 bg-white rounded-b-3xl">
                            <button
                                onClick={() => handleDeleteApp(selectedApp._id)}
                                className="flex items-center gap-2 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold px-4 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                            >
                                <Trash2 className="w-4 h-4" />
                                Delete Application
                            </button>
                            <button
                                onClick={() => setSelectedApp(null)}
                                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-6 py-2.5 rounded-xl text-xs transition-colors cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
