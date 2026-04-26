import { getCollections } from "@/lib/db/collections";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
    try {
        const { aboutApp } = await getCollections();
        const aboutData = await aboutApp.findOne({});
        return NextResponse.json(aboutData);
    } catch (error) {
        console.error('Error fetching about app:', error);
        return NextResponse.json({ error: "Failed to fetch about app data" }, { status: 500 });
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const { aboutApp } = await getCollections();
        const data = await request.json();

        // Accept any keys and merge them into the document
        const updateData: any = {};
        for (const key in data) {
            if (data[key] !== undefined) {
                updateData[key] = data[key];
            }
        }

        const result = await aboutApp.updateOne(
            {},
            { $set: updateData },
            { upsert: true }
        );

        return NextResponse.json({ message: "About app updated successfully" });
    } catch (error) {
        console.error('Error updating about app:', error);
        return NextResponse.json({ error: "Failed to update about app" }, { status: 500 });
    }
}
