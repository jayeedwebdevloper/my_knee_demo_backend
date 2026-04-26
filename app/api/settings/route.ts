import { NextRequest, NextResponse } from "next/server";
import { getCollections } from "@/lib/db/collections";

export async function GET() {
    try {
        const { settings } = await getCollections();
        const data = await settings.findOne({});

        if (!data) {
            return NextResponse.json({
                bg: { type: 'image', url: '', key: '' }
            });
        }

        return NextResponse.json(data, { status: 200 });
    } catch (error) {
        console.error("Error fetching settings data:", error);
        return NextResponse.json(
            { error: "Failed to fetch settings data" },
            { status: 500 }
        );
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const body = await request.json();
        const { settings } = await getCollections();

        const updateData = {
            ...body,
            updatedAt: new Date()
        };

        const existing = await settings.findOne({});

        if (existing) {
            await settings.updateOne({}, { $set: updateData });
        } else {
            await settings.insertOne({ ...updateData, createdAt: new Date() });
        }

        return NextResponse.json(
            { message: "Settings data updated successfully" },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error updating settings data:", error);
        return NextResponse.json(
            { error: "Failed to update settings data" },
            { status: 500 }
        );
    }
}
