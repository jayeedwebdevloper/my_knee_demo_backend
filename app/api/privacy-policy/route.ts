import { NextRequest, NextResponse } from "next/server";
import { getCollections } from "@/lib/db/collections";

export async function GET() {
    try {
        const { privacyPolicy } = await getCollections();
        const data = await privacyPolicy.findOne({});

        if (!data) {
            return NextResponse.json({
                content: { EN: '', ES: '' },
                bg: { type: 'image', url: '', key: '' }
            });
        }

        return NextResponse.json(data, { status: 200 });
    } catch (error) {
        console.error("Error fetching privacy policy data:", error);
        return NextResponse.json(
            { error: "Failed to fetch privacy policy data" },
            { status: 500 }
        );
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const body = await request.json();
        const { privacyPolicy } = await getCollections();

        const updateData = {
            ...body,
            updatedAt: new Date()
        };

        const existing = await privacyPolicy.findOne({});

        if (existing) {
            await privacyPolicy.updateOne({}, { $set: updateData });
        } else {
            await privacyPolicy.insertOne({ ...updateData, createdAt: new Date() });
        }

        return NextResponse.json(
            { message: "Privacy policy data updated successfully" },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error updating privacy policy data:", error);
        return NextResponse.json(
            { error: "Failed to update privacy policy data" },
            { status: 500 }
        );
    }
}
