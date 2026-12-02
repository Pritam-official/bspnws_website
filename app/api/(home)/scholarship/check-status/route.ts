import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import ScholarshipApplication from "@/models/ScholarshipApplication";
import ScholarshipSetting from "@/models/ScholarshipSetting";

export async function GET(req: NextRequest) {
    try {
        await connectDB();

        const setting = await ScholarshipSetting.findOne();
        if (setting && setting.statusCheckEnabled === false) {
            return NextResponse.json(
                { success: false, error: "Scholarship status checking is currently disabled by administrator." },
                { status: 403 }
            );
        }

        const applicationId = req.nextUrl.searchParams.get("applicationId")?.trim() || "";
        if (!applicationId) {
            return NextResponse.json(
                { success: false, error: "Please enter your 10-digit Application ID." },
                { status: 400 }
            );
        }

        const app = await ScholarshipApplication.findOne({ applicationId });
        if (!app) {
            return NextResponse.json(
                { success: false, error: "No application found for this Application ID. Please verify and try again." },
                { status: 404 }
            );
        }

        const formatIsoDate = (d: any) => {
            if (!d) return "";
            const parsed = new Date(d);
            return isNaN(parsed.getTime()) ? String(d) : parsed.toISOString().split("T")[0];
        };

        return NextResponse.json(
            {
                success: true,
                data: {
                    applicationId: app.applicationId,
                    status: app.status,
                    fullName: app.fullName,
                    studentName: app.studentName,
                    phoneNumber: app.phoneNumber,
                    dob: formatIsoDate(app.dob),
                    gender: app.gender,
                    email: app.email || "",
                    address: app.address,
                    date: formatIsoDate(app.date || app.createdAt),
                    fatherName: app.fatherName,
                    fatherOccupation: app.fatherOccupation,
                    motherOccupation: app.motherOccupation,
                    familyAnnualIncome: app.familyAnnualIncome,
                    schoolName: app.schoolName,
                    board: app.board,
                    otherBoard: app.otherBoard || "",
                    examination: app.examination,
                    obtainedMarks: app.obtainedMarks,
                    schoolLevelRank: app.schoolLevelRank || "",
                    westBengalStateRank: app.westBengalStateRank || "",
                    whyApply: app.whyApply || "",
                },
            },
            { status: 200 }
        );
    } catch (error: any) {
        console.error("Error checking scholarship status:", error);
        return NextResponse.json(
            { success: false, error: error.message || "Failed to check application status." },
            { status: 500 }
        );
    }
}
