import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import ScholarshipSetting from '@/models/ScholarshipSetting';

export async function GET() {
    try {
        await connectDB();
        let setting = await ScholarshipSetting.findOne();
        if (!setting) {
            setting = await ScholarshipSetting.create({
                isOpen: false,
                endDate: null,
                announcementMessage: '',
                schools: [],
                statusCheckEnabled: true
            });
        }
        return NextResponse.json(setting, { status: 200 });
    } catch (error: any) {
        console.error("Error fetching admin scholarship settings:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

export async function PUT(req: Request) {
    try {
        await connectDB();
        const data = await req.json();
        const { isOpen, endDate, announcementMessage, schools, statusCheckEnabled } = data;

        const updateFields: Record<string, any> = {};
        if (isOpen !== undefined) updateFields.isOpen = Boolean(isOpen);
        if (endDate !== undefined) updateFields.endDate = endDate ? new Date(endDate) : null;
        if (announcementMessage !== undefined) updateFields.announcementMessage = announcementMessage || '';
        if (statusCheckEnabled !== undefined) updateFields.statusCheckEnabled = Boolean(statusCheckEnabled);
        if (Array.isArray(schools)) {
            updateFields.schools = Array.from(
                new Set(
                    schools
                        .map((s: any) => String(s).trim())
                        .filter((s: string) => s.length > 0)
                )
            );
        }

        const updatedSetting = await ScholarshipSetting.findOneAndUpdate(
            {},
            {
                $set: updateFields
            },
            { upsert: true, new: true, runValidators: true }
        );

        return NextResponse.json(updatedSetting, { status: 200 });
    } catch (error: any) {
        console.error("Error updating admin scholarship settings:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
