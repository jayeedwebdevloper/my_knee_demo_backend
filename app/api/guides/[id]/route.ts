import { getCollections } from "@/lib/db/collections";
import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { guides } = await getCollections();

        if (!ObjectId.isValid(id)) {
            return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });
        }

        const guide = await guides.findOne({ _id: new ObjectId(id) });
        if (!guide) {
            return NextResponse.json({ error: "Guide not found" }, { status: 404 });
        }
        return NextResponse.json(guide);
    } catch (error) {
        console.error('GET error:', error);
        return NextResponse.json({ error: "Failed to fetch guide" }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { guides } = await getCollections();

        if (!ObjectId.isValid(id)) {
            return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });
        }

        const result = await guides.deleteOne({ _id: new ObjectId(id) });
        if (result.deletedCount === 0) {
            return NextResponse.json({ error: "Guide not found" }, { status: 404 });
        }
        return NextResponse.json({ message: "Guide deleted successfully" });
    } catch (error) {
        console.error('DELETE error:', error);
        return NextResponse.json({ error: "Failed to delete guide" }, { status: 500 });
    }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { guides } = await getCollections();

        if (!ObjectId.isValid(id)) {
            return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });
        }

        const body = await request.json();

        const result = await guides.updateOne(
            { _id: new ObjectId(id) },
            {
                $set: {
                    ...body,
                    updatedAt: new Date()
                }
            }
        );

        if (result.matchedCount === 0) {
            return NextResponse.json({ error: "Guide not found" }, { status: 404 });
        }

        return NextResponse.json({ message: "Guide updated successfully" });
    } catch (error) {
        console.error('PATCH error:', error);
        return NextResponse.json({ error: "Failed to update guide" }, { status: 500 });
    }
}
