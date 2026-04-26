import { getCollections } from "@/lib/db/collections";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { aboutApp } = await getCollections();
        const body = await request.json();

        if (!body.platform || !body.url) {
            return NextResponse.json({
                error: "Platform and URL are required"
            }, { status: 400 });
        }

        const result = await aboutApp.updateOne(
            { "links.id": id },
            {
                $set: {
                    "links.$.platform": body.platform,
                    "links.$.url": body.url
                }
            }
        );

        if (result.matchedCount === 0) {
            return NextResponse.json({ error: "Link not found" }, { status: 404 });
        }

        return NextResponse.json({ message: "Link updated successfully" });
    } catch (error) {
        console.error('PATCH error:', error);
        return NextResponse.json({ error: "Failed to update link" }, { status: 500 });
    }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const { id } = await params;
        const { aboutApp } = await getCollections();

        const result = await aboutApp.updateOne(
            {},
            { $pull: { links: { id: id } } } as any
        );

        if (result.modifiedCount === 0) {
            return NextResponse.json({ error: "Link not found" }, { status: 404 });
        }

        return NextResponse.json({ message: "Link deleted successfully" });
    } catch (error) {
        console.error('DELETE error:', error);
        return NextResponse.json({ error: "Failed to delete link" }, { status: 500 });
    }
}
