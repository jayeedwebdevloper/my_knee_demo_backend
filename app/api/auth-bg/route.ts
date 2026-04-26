import { NextRequest, NextResponse } from "next/server";
import { getCollections } from "@/lib/db/collections";

export async function GET() {
    try {
        const { authBackground } = await getCollections();
        const data = await authBackground.findOne({});

        if (!data) {
            return NextResponse.json({
                url: '',
                key: ''
            });
        }

        return NextResponse.json(data, { status: 200 });
    } catch (error) {
        console.error("Error fetching auth background data:", error);
        return NextResponse.json(
            { error: "Failed to fetch auth background data" },
            { status: 500 }
        );
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const body = await request.json();
        const { authBackground } = await getCollections();

        const updateData = {
            ...body,
            updatedAt: new Date()
        };

        const existing = await authBackground.findOne({});

        if (existing) {
            await authBackground.updateOne({}, { $set: updateData });
        } else {
            await authBackground.insertOne({ ...updateData, createdAt: new Date() });
        }

        return NextResponse.json(
            { message: "Auth background updated successfully" },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error updating auth background:", error);
        return NextResponse.json(
            { error: "Failed to update auth background" },
            { status: 500 }
        );
    }
}
