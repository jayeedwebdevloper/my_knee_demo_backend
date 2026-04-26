import { getCollections } from "@/lib/db/collections";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
    try {
        const { pathology } = await getCollections();
        const diseases = await pathology.find({}).toArray();
        return NextResponse.json(diseases);
    } catch (error) {
        console.error('Error fetching diseases:', error);
        return NextResponse.json({ error: "Failed to fetch diseases", details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 });
    }
}

export async function POST(request: NextRequest) {
    try {
        const { pathology } = await getCollections();
        const data = await request.json();

        if (!data.title || !data.title.english || !data.title.español) {
            return NextResponse.json({
                error: "Title with both english and español fields are required"
            }, { status: 400 });
        }

        const result = await pathology.insertOne(data);
        return NextResponse.json({ insertedId: result.insertedId }, { status: 201 });
    } catch (error) {
        console.error('Error creating disease:', error);
        return NextResponse.json({ error: "Failed to create disease", details: error instanceof Error ? error.message : 'Unknown error' }, { status: 500 });
    }
}