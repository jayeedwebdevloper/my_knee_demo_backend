import { NextRequest, NextResponse } from "next/server";
import { getCollections } from "@/lib/db/collections";
import { ObjectId } from "mongodb";
import axios from "axios";

interface RouteParams {
    params: Promise<{ id: string }>;
}

const ensureUniquePhaseTaskIds = (phasesInput: any[] = []) => {
    const phaseIds = new Set<string>();
    return phasesInput.map((phase) => {
        let phaseId = phase.phaseId || new ObjectId().toString();
        if (phaseIds.has(phaseId)) phaseId = new ObjectId().toString();
        phaseIds.add(phaseId);

        const taskIds = new Set<string>();
        const tasks = (phase.tasks || []).map((task: any) => {
            let taskId = task.taskId || new ObjectId().toString();
            if (taskIds.has(taskId)) taskId = new ObjectId().toString();
            taskIds.add(taskId);
            return { ...task, taskId };
        });

        return { ...phase, phaseId, tasks };
    });
};

// GET single phase program
export async function GET(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
        const { id } = await params;
        const { phases } = await getCollections();

        const phase = await phases.findOne({ _id: new ObjectId(id) });

        if (!phase) {
            return NextResponse.json(
                { error: "Phase program not found" },
                { status: 404 }
            );
        }

        // Normalize tasks: convert old 'day' field to 'days' array
        const normalized = {
            ...phase,
            phases: phase.phases?.map((p: any) => ({
                ...p,
                tasks: p.tasks?.map((task: any) => {
                    // Migrate from day to days
                    if (task.day !== undefined && !task.days) {
                        return {
                            ...task,
                            days: [task.day]
                        };
                    }
                    return {
                        ...task,
                        days: task.days || [1]
                    };
                }) || []
            })) || []
        };

        return NextResponse.json(normalized, { status: 200 });
    } catch (error) {
        console.error("Error fetching phase program:", error);
        return NextResponse.json(
            { error: "Failed to fetch phase program" },
            { status: 500 }
        );
    }
}

// PATCH update phase program
export async function PATCH(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
        const { id } = await params;
        const body = await request.json();
        const { phases } = await getCollections();

        // Fetch current document to preserve updatedAt if no meaningful changes
        const currentProgram = await phases.findOne({ _id: new ObjectId(id) });
        if (!currentProgram) {
            return NextResponse.json(
                { error: "Phase program not found" },
                { status: 404 }
            );
        }

        // Updated processing for simplified structure; keep string IDs if not valid ObjectIds
        const processedPhases = ensureUniquePhaseTaskIds(
            body.phases?.map((phase: any) => ({
                ...phase,
                phaseId: ObjectId.isValid(phase.phaseId) ? new ObjectId(phase.phaseId) : phase.phaseId,
                tasks: phase.tasks?.map((task: any) => ({
                    ...task,
                    taskId: ObjectId.isValid(task.taskId) ? new ObjectId(task.taskId) : task.taskId,
                    // Migrate from day to days and remove old day field
                    days: task.days || (task.day !== undefined ? [task.day] : [1])
                })) || [],
                // Preserve questions array if present (assessment module)
                questions: phase.questions || []
            })) || []
        );

        const updateData = {
            ...body,
            phases: processedPhases,
            updatedAt: new Date()
        };

        const result = await phases.updateOne(
            { _id: new ObjectId(id) },
            { $set: updateData }
        );

        if (result.matchedCount === 0) {
            return NextResponse.json(
                { error: "Phase program not found" },
                { status: 404 }
            );
        }

        return NextResponse.json(
            { message: "Phase program updated" },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error updating phase program:", error);
        return NextResponse.json(
            { error: "Failed to update phase program" },
            { status: 500 }
        );
    }
}

// DELETE phase program (with R2 video cleanup)
export async function DELETE(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
        const { id } = await params;
        const { phases } = await getCollections();

        // Get the phase program to find all videos
        const phaseProgram = await phases.findOne({ _id: new ObjectId(id) });

        if (!phaseProgram) {
            return NextResponse.json(
                { error: "Phase program not found" },
                { status: 404 }
            );
        }

        // Delete all videos from R2 (new single-video structure)
        for (const phase of phaseProgram.phases || []) {
            for (const task of phase.tasks || []) {
                if (task.videoKey) {
                    try {
                        await axios.delete(`${request.nextUrl.origin}/api/upload`, {
                            data: { key: task.videoKey }
                        });
                    } catch (error) {
                        console.error('Error deleting task video:', error);
                    }
                }
            }
        }

        // Delete the phase program from database
        await phases.deleteOne({ _id: new ObjectId(id) });

        return NextResponse.json(
            { message: "Phase program deleted" },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error deleting phase program:", error);
        return NextResponse.json(
            { error: "Failed to delete phase program" },
            { status: 500 }
        );
    }
}
