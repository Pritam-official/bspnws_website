import { NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Volunteer from '@/models/Volunteer';
import ActiveVolunteerSpotlight from '@/models/ActiveVolunteerSpotlight';

export async function GET() {
    try {
        await connectDB();
        const [volunteers, spotlight] = await Promise.all([
            Volunteer.find({}).sort({ createdAt: -1 }).lean(),
            ActiveVolunteerSpotlight.findOne({ enabled: true }).lean(),
        ]);

        const list: any[] = volunteers.map((v: any) => ({ ...v }));

        if (spotlight && (spotlight.email || spotlight.fullName)) {
            const targetEmail = (spotlight.email || '').trim().toLowerCase();
            const targetName = (spotlight.fullName || '').trim().toLowerCase();
            const tagline = spotlight.tagline || `Active Volunteer ${spotlight.year || new Date().getFullYear()}`;

            const matchIndex = list.findIndex((v: any) => {
                const vEmail = (v.email || '').trim().toLowerCase();
                const vName = (v.fullName || '').trim().toLowerCase();
                if (targetEmail && vEmail && vEmail === targetEmail) return true;
                if (!targetEmail && targetName && vName === targetName) return true;
                return false;
            });

            if (matchIndex !== -1) {
                const [featured] = list.splice(matchIndex, 1);
                featured.isActiveVolunteerSpotlight = true;
                featured.spotlightTagline = tagline;
                if (!featured.profilePic && spotlight.profilePic) {
                    featured.profilePic = spotlight.profilePic;
                }
                list.unshift(featured);
            } else if (spotlight.fullName) {
                list.unshift({
                    _id: spotlight.userId || 'active-volunteer-spotlight',
                    fullName: spotlight.fullName,
                    email: spotlight.email || '',
                    profilePic: spotlight.profilePic || '',
                    approvedAt: spotlight.updatedAt || new Date().toISOString(),
                    isActiveVolunteerSpotlight: true,
                    spotlightTagline: tagline,
                });
            }
        }

        return NextResponse.json(list, { status: 200 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
