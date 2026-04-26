// getting pathology by id and delete by id and edit by patch

import { getCollections } from "@/lib/db/collections";
import { ObjectId } from "mongodb";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { pathology } = await getCollections();

        console.log('GET request for ID:', id);

        if (!ObjectId.isValid(id)) {
            console.log('Invalid ID format:', id);
            return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });
        }

        const disease = await pathology.findOne({ _id: new ObjectId(id) });
        if (!disease) {
            return NextResponse.json({ error: "Disease not found" }, { status: 404 });
        }
        return NextResponse.json(disease);
    } catch (error) {
        console.error('GET error:', error);
        return NextResponse.json({ error: "Failed to fetch disease" }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { pathology } = await getCollections();

        console.log('DELETE request for ID:', id);

        if (!ObjectId.isValid(id)) {
            console.log('Invalid ID format:', id);
            return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });
        }

        const result = await pathology.deleteOne({ _id: new ObjectId(id) });
        if (result.deletedCount === 0) {
            return NextResponse.json({ error: "Disease not found" }, { status: 404 });
        }
        return NextResponse.json({ message: "Disease deleted successfully" });
    } catch (error) {
        console.error('DELETE error:', error);
        return NextResponse.json({ error: "Failed to delete disease" }, { status: 500 });
    }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { pathology } = await getCollections();

        console.log('PATCH request for ID:', id);

        if (!ObjectId.isValid(id)) {
            console.log('Invalid ID format:', id);
            return NextResponse.json({ error: "Invalid ID format" }, { status: 400 });
        }

        const body = await request.json();
        console.log('PATCH body:', body);

        if (!body.title || !body.title.english || !body.title.español) {
            return NextResponse.json({
                error: "Title with both english and español fields are required"
            }, { status: 400 });
        }

        const result = await pathology.updateOne(
            { _id: new ObjectId(id) },
            {
                $set: {
                    "title.english": body.title.english,
                    "title.español": body.title.español
                }
            }
        );

        console.log('Update result:', result);

        if (result.matchedCount === 0) {
            return NextResponse.json({ error: "Disease not found" }, { status: 404 });
        }

        return NextResponse.json({ message: "Title updated successfully" });
    } catch (error) {
        console.error('PATCH error:', error);
        return NextResponse.json({ error: "Failed to update title" }, { status: 500 });
    }
}
