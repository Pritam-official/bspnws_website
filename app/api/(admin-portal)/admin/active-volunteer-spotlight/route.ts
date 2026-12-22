import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import ActiveVolunteerSpotlight from "@/models/ActiveVolunteerSpotlight";

export async function GET() {
    try {
        await connectDB();
        const doc = await ActiveVolunteerSpotlight.findOne({}).lean();
        if (!doc) {
            const currentYear = new Date().getFullYear();
            return NextResponse.json(
                {
                    success: true,
                    data: {
                        enabled: false,
                        year: currentYear,
                        tagline: `Active Volunteer ${currentYear}`,
                        userId: "",
                        email: "",
                        fullName: "",
                        profilePic: "",
                    },
                },
                { status: 200 }
            );
        }
        return NextResponse.json({ success: true, data: doc }, { status: 200 });
    } catch (error: any) {
        console.error("[active-volunteer-spotlight] GET error:", error);
        return NextResponse.json(
            { success: false, error: error.message || "Failed to fetch spotlight setting" },
            { status: 500 }
        );
    }
}

export async function PUT(req: NextRequest) {
    try {
        await connectDB();
        const body = await req.json();
        const currentYear = new Date().getFullYear();

        const enabled = Boolean(body.enabled);
        const year = Number(body.year) || currentYear;
        const tagline =
            typeof body.tagline === "string" && body.tagline.trim()
                ? body.tagline.trim()
                : `Active Volunteer ${year}`;

        const updatePayload: Record<string, any> = {
            enabled,
            year,
            tagline,
        };

        if (enabled) {
            updatePayload.userId = body.userId ? String(body.userId) : "";
            updatePayload.email = body.email ? String(body.email).trim().toLowerCase() : "";
            updatePayload.fullName = body.fullName ? String(body.fullName).trim() : "";
            updatePayload.profilePic = body.profilePic ? String(body.profilePic) : "";
        }

        const updated = await ActiveVolunteerSpotlight.findOneAndUpdate(
            {},
            { $set: updatePayload },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        ).lean();

        return NextResponse.json({ success: true, data: updated }, { status: 200 });
    } catch (error: any) {
        console.error("[active-volunteer-spotlight] PUT error:", error);
        return NextResponse.json(
            { success: false, error: error.message || "Failed to update spotlight setting" },
            { status: 500 }
        );
    }
}

export async function PATCH(req: NextRequest) {
    return PUT(req);
}
