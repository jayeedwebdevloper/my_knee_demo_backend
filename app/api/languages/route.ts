import { getCollections } from "@/lib/db/collections";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
    try {
        const { languages } = await getCollections();
        const languagesList = await languages.find({}).toArray();
        return NextResponse.json(languagesList);
    } catch (error) {
        console.error('Error fetching languages:', error);
        return NextResponse.json({ error: "Failed to fetch languages" }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const { languages } = await getCollections();
        const data = await request.json();

        if (!data.name || !data.name.trim()) {
            return NextResponse.json({
                error: "Language name is required"
            }, { status: 400 });
        }

        // Check if language already exists
        const existing = await languages.findOne({ name: data.name });
        if (existing) {
            return NextResponse.json({
                error: "Language already exists"
            }, { status: 400 });
        }

        const result = await languages.insertOne({ name: data.name });
        return NextResponse.json({ insertedId: result.insertedId }, { status: 201 });
    } catch (error) {
        console.error('Error creating language:', error);
        return NextResponse.json({ error: "Failed to create language" }, { status: 500 });
    }
}