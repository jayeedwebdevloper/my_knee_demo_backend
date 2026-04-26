import { NextRequest, NextResponse } from "next/server";
import { getCollections } from "@/lib/db/collections";
import { ObjectId } from "mongodb";

// PATCH - Update specific phase or task in recovery progress
export async function PATCH(request: NextRequest) {
    try {
        const body = await request.json();
        const { userId, phaseId, taskId, completedAt, completionDate, action } = body;

        if (!userId || !phaseId) {
            return NextResponse.json(
                { error: "userId and phaseId are required" },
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

        // Action: Mark task as completed
        if (action === 'completeTask' && taskId) {
            const result = await recoveryProgress.findOneAndUpdate(
                {
                    userId: new ObjectId(userId),
                    "phases.phaseId": phaseId
                },
                {
                    $push: {
                        "phases.$.completedTasks": {
                            taskId,
                            completedAt: completedAt || new Date().toISOString(),
                            completionDate: completionDate || new Date().toISOString().split('T')[0]
                        }
                    } as any,
                    $set: {
                        lastUpdated: new Date().toISOString()
                    }
                },
                { returnDocument: 'after' }
            );

            if (!result) {
                return NextResponse.json(
                    { error: "Recovery progress not found" },
                    { status: 404 }
                );
            }

            return NextResponse.json(result, { status: 200 });
        }

        // Action: Update phase status
        if (action === 'updatePhaseStatus') {
            const { status, currentDay, completedDays } = body;

            const updateFields: any = {
                lastUpdated: new Date().toISOString()
            };

            if (status) updateFields["phases.$.status"] = status;
            if (currentDay !== undefined) updateFields["phases.$.currentDay"] = currentDay;
            if (completedDays) updateFields["phases.$.completedDays"] = completedDays;

            const result = await recoveryProgress.findOneAndUpdate(
                {
                    userId: new ObjectId(userId),
                    "phases.phaseId": phaseId
                },
                { $set: updateFields },
                { returnDocument: 'after' }
            );

            if (!result) {
                return NextResponse.json(
                    { error: "Recovery progress not found" },
                    { status: 404 }
                );
            }

            return NextResponse.json(result, { status: 200 });
        }

        return NextResponse.json(
            { error: "Invalid action" },
            { status: 400 }
        );
    } catch (error) {
        console.error("Error updating recovery progress:", error);
        return NextResponse.json(
            { error: "Failed to update recovery progress" },
            { status: 500 }
        );
    }
}
