import { getCollections } from "@/lib/db/collections";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
    try {
        const { guides } = await getCollections();
        const guidesList = await guides.find({}).sort({ createdAt: -1 }).toArray();
        return NextResponse.json(guidesList);
    } catch (error) {
        console.error('Error fetching guides:', error);
        return NextResponse.json({ error: "Failed to fetch guides" }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const { guides } = await getCollections();
        const data = await request.json();

        if (!data.title || !Object.keys(data.title).length) {
            return NextResponse.json({
                error: "Title is required in at least one language"
            }, { status: 400 });
        }

        const newGuide = {
            ...data,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        const result = await guides.insertOne(newGuide);
        return NextResponse.json({ insertedId: result.insertedId }, { status: 201 });
    } catch (error) {
        console.error('Error creating guide:', error);
        return NextResponse.json({ error: "Failed to create guide" }, { status: 500 });
    }
}
