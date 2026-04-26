import { NextRequest, NextResponse } from "next/server";
import { getCollections } from "@/lib/db/collections";

export async function GET() {
    try {
        const { guidesBackground } = await getCollections();
        const data = await guidesBackground.findOne({});

        if (!data) {
            return NextResponse.json({
                bg: { type: 'image', url: '', key: '' },
                messages: []
            });
        }

        // Ensure messages field exists
        if (!data.messages) {
            data.messages = [];
        }

        return NextResponse.json(data, { status: 200 });
    } catch (error) {
        console.error("Error fetching guides background:", error);
        return NextResponse.json(
            { error: "Failed to fetch guides background" },
            { status: 500 }
        );
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const body = await request.json();
        const { guidesBackground } = await getCollections();

        const updateData = {
            ...body,
            updatedAt: new Date()
        };

        const existing = await guidesBackground.findOne({});

        if (existing) {
            await guidesBackground.updateOne({}, { $set: updateData });
        } else {
            await guidesBackground.insertOne({ ...updateData, createdAt: new Date() });
        }

        return NextResponse.json(
            { message: "Guides background updated successfully" },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error updating guides background:", error);
        return NextResponse.json(
            { error: "Failed to update guides background" },
            { status: 500 }
        );
    }
}
