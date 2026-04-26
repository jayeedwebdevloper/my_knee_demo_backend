import { NextRequest, NextResponse } from "next/server";
import { getCollections } from "@/lib/db/collections";

export async function GET() {
    try {
        const { termsConditions } = await getCollections();
        const data = await termsConditions.findOne({});

        if (!data) {
            return NextResponse.json({
                content: { EN: '', ES: '' },
                bg: { type: 'image', url: '', key: '' }
            });
        }

        return NextResponse.json(data, { status: 200 });
    } catch (error) {
        console.error("Error fetching terms and conditions data:", error);
        return NextResponse.json(
            { error: "Failed to fetch terms and conditions data" },
            { status: 500 }
        );
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const body = await request.json();
        const { termsConditions } = await getCollections();

        const updateData = {
            ...body,
            updatedAt: new Date()
        };

        const existing = await termsConditions.findOne({});

        if (existing) {
            await termsConditions.updateOne({}, { $set: updateData });
        } else {
            await termsConditions.insertOne({ ...updateData, createdAt: new Date() });
        }

        return NextResponse.json(
            { message: "Terms and conditions data updated successfully" },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error updating terms and conditions data:", error);
        return NextResponse.json(
            { error: "Failed to update terms and conditions data" },
            { status: 500 }
        );
    }
}
