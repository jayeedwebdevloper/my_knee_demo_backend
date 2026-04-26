import { NextRequest, NextResponse } from "next/server";
import { getCollections } from "@/lib/db/collections";

export async function GET() {
    try {
        const { home } = await getCollections();
        const data = await home.findOne({});

        if (!data) {
            return NextResponse.json({
                bg: { type: 'image', url: '', key: '' }
            });
        }

        return NextResponse.json(data, { status: 200 });
    } catch (error) {
        console.error("Error fetching home data:", error);
        return NextResponse.json(
            { error: "Failed to fetch home data" },
            { status: 500 }
        );
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const body = await request.json();
        const { home } = await getCollections();

        const updateData = {
            ...body,
            updatedAt: new Date()
        };

        const existing = await home.findOne({});

        if (existing) {
            await home.updateOne({}, { $set: updateData });
        } else {
            await home.insertOne({ ...updateData, createdAt: new Date() });
        }

        return NextResponse.json(
            { message: "Home data updated successfully" },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error updating home data:", error);
        return NextResponse.json(
            { error: "Failed to update home data" },
            { status: 500 }
        );
    }
}
