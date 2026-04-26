import { NextRequest, NextResponse } from "next/server";
import { getCollections } from "@/lib/db/collections";
import { ObjectId } from "mongodb";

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

// GET all phases
export async function GET() {
    try {
        const { phases } = await getCollections();
        const allPhases = await phases.find({}).sort({ version: -1 }).toArray();

        // Normalize tasks: convert old 'day' field to 'days' array
        const normalizedPhases = allPhases.map((program: any) => ({
            ...program,
            phases: program.phases?.map((phase: any) => ({
                ...phase,
                tasks: phase.tasks?.map((task: any) => {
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
        }));

        return NextResponse.json(normalizedPhases, { status: 200 });
    } catch (error) {
        console.error("Error fetching phases:", error);
        return NextResponse.json(
            { error: "Failed to fetch phases" },
            { status: 500 }
        );
    }
}

// POST new phase program
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { phases } = await getCollections();

        // Process phases array for simplified structure (keep provided IDs or generate string IDs)
        const processedPhases = ensureUniquePhaseTaskIds(
            body.phases?.map((phase: any) => ({
                ...phase,
                phaseId: phase.phaseId || new ObjectId().toString(),
                tasks: phase.tasks?.map((task: any) => ({
                    ...task,
                    taskId: task.taskId || new ObjectId().toString(),
                    // Migrate from day to days
                    days: task.days || (task.day !== undefined ? [task.day] : [1])
                })) || [],
                questions: phase.questions || []
            })) || []
        );

        const newPhaseProgram = {
            pathologyId: body.pathologyId,
            version: body.version || 1,
            phases: processedPhases,
            createdAt: new Date(),
            updatedAt: new Date()
        };

        const result = await phases.insertOne(newPhaseProgram);

        return NextResponse.json(
            { message: "Phase program created", id: result.insertedId },
            { status: 201 }
        );
    } catch (error) {
        console.error("Error creating phase program:", error);
        return NextResponse.json(
            { error: "Failed to create phase program" },
            { status: 500 }
        );
    }
}
