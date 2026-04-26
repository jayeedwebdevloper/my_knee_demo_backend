import { getCollections } from "@/lib/db/collections";
import { NextResponse } from "next/server";

/**
 * Migration endpoint to remove 'type' field from guide blocks
 * Changes: blocks[].type = 'pdf' -> removed (data structure contains both pdfs and video)
 */
export async function POST() {
    try {
        const { guides } = await getCollections();

        // Find all guides and remove type field from blocks
        const result = await guides.updateMany(
            { "contents.blocks.type": { $exists: true } },
            {
                $unset: {
                    "contents.$[].blocks.$[].type": ""
                }
            }
        );

        return NextResponse.json({
            message: "Migration completed successfully",
            modifiedCount: result.modifiedCount,
            matchedCount: result.matchedCount
        }, { status: 200 });
    } catch (error) {
        console.error('Migration error:', error);
        return NextResponse.json({ error: "Migration failed" }, { status: 500 });
    }
}
