import { getCollections } from "@/lib/db/collections";
import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { languages } = await getCollections();

        if (!ObjectId.isValid(id)) {
            return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });
        }

        const language = await languages.findOne({ _id: new ObjectId(id) });
        if (!language) {
            return NextResponse.json({ error: "Language not found" }, { status: 404 });
        }
        return NextResponse.json(language);
    } catch (error) {
        console.error('GET error:', error);
        return NextResponse.json({ error: "Failed to fetch language" }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { languages } = await getCollections();

        if (!ObjectId.isValid(id)) {
            return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });
        }

        const result = await languages.deleteOne({ _id: new ObjectId(id) });
        if (result.deletedCount === 0) {
            return NextResponse.json({ error: "Language not found" }, { status: 404 });
        }
        return NextResponse.json({ message: "Language deleted successfully" });
    } catch (error) {
        console.error('DELETE error:', error);
        return NextResponse.json({ error: "Failed to delete language" }, { status: 500 });
    }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { languages } = await getCollections();

        if (!ObjectId.isValid(id)) {
            return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });
        }

        const body = await request.json();

        if (!body.name || !body.name.trim()) {
            return NextResponse.json({
                error: "Language name is required"
            }, { status: 400 });
        }

        const result = await languages.updateOne(
            { _id: new ObjectId(id) },
            { $set: { name: body.name } }
        );

        if (result.matchedCount === 0) {
            return NextResponse.json({ error: "Language not found" }, { status: 404 });
        }

        return NextResponse.json({ message: "Language updated successfully" });
    } catch (error) {
        console.error('PATCH error:', error);
        return NextResponse.json({ error: "Failed to update language" }, { status: 500 });
    }
}