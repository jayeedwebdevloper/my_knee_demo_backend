import { NextRequest, NextResponse } from "next/server";
import { getCollections } from "@/lib/db/collections";
import { ObjectId } from "mongodb";

// GET recovery progress by userId
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const userId = searchParams.get('userId');

        if (!userId) {
            return NextResponse.json(
                { error: "userId is required" },
                { status: 400 }
            );
        }

        if (!ObjectId.isValid(userId)) {
            return NextResponse.json(
                { error: "Invalid userId format" },
                { status: 400 }
            );
        }

        const { recoveryProgress } = await getCollections();
        const progress = await recoveryProgress.findOne({
            userId: new ObjectId(userId)
        });

        if (!progress) {
            return NextResponse.json(
                { message: "No recovery progress found for this user" },
                { status: 404 }
            );
        }

        return NextResponse.json(progress, { status: 200 });
    } catch (error) {
        console.error("Error fetching recovery progress:", error);
        return NextResponse.json(
            { error: "Failed to fetch recovery progress" },
            { status: 500 }
        );
    }
}

// POST - Create or update recovery progress
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { userId, pathologyId, programId, surgeryDate, phases } = body;

        if (!userId) {
            return NextResponse.json(
                { error: "userId is required" },
                { status: 400 }
            );
        }

        if (!ObjectId.isValid(userId)) {
            return NextResponse.json(
                { error: "Invalid userId format" },
                { status: 400 }
            );
        }

        const { recoveryProgress } = await getCollections();

        // Upsert recovery progress (create or update)
        const result = await recoveryProgress.findOneAndUpdate(
            { userId: new ObjectId(userId) },
            {
                $set: {
                    pathologyId,
                    programId,
                    surgeryDate,
                    phases,
                    lastUpdated: new Date().toISOString()
                },
                $setOnInsert: {
                    userId: new ObjectId(userId),
                    createdAt: new Date().toISOString()
                }
            },
            {
                upsert: true,
                returnDocument: 'after'
            }
        );

        return NextResponse.json(result, { status: 200 });
    } catch (error) {
        console.error("Error saving recovery progress:", error);
        return NextResponse.json(
            { error: "Failed to save recovery progress" },
            { status: 500 }
        );
    }
}
