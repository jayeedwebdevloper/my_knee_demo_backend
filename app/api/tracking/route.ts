import { NextRequest, NextResponse } from "next/server";
import { getCollections } from "@/lib/db/collections";

export async function GET() {
    try {
        const { tracking } = await getCollections();
        const data = await tracking.findOne({});

        if (!data) {
            return NextResponse.json({
                bg: { type: 'image', url: '', key: '' },
                tips: []
            });
        }

        return NextResponse.json(data, { status: 200 });
    } catch (error) {
        console.error("Error fetching tracking data:", error);
        return NextResponse.json(
            { error: "Failed to fetch tracking data" },
            { status: 500 }
        );
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const body = await request.json();
        const { tracking } = await getCollections();

        const updateData = {
            ...body,
            updatedAt: new Date()
        };

        const existing = await tracking.findOne({});

        if (existing) {
            await tracking.updateOne({}, { $set: updateData });
        } else {
            await tracking.insertOne({ ...updateData, createdAt: new Date() });
        }

        return NextResponse.json(
            { message: "Tracking data updated successfully" },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error updating tracking data:", error);
        return NextResponse.json(
            { error: "Failed to update tracking data" },
            { status: 500 }
        );
    }
}
