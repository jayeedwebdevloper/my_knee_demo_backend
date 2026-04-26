export interface Task {
    taskId: string;
    order: number;
    title: {
        english: string;
        español: string;
    };
    description: {
        english: string;
        español: string;
    };
    difficulty: string;
    keyPoints: {
        english: string[];
        español: string[];
    };
    videoUrl: string;
    videoKey: string;
    reps: number;
    sets: number;
    days: number[];
}

export interface Question {
    questionId: string;
    question: {
        english: string;
        español: string;
    };
    options: Array<{
        id: string;
        text: {
            english: string;
            español: string;
        };
    }>;
    correctOptionId: string;
}

export interface Phase {
    phaseId: string;
    title: {
        english: string;
        español: string;
    };
    order: number;
    durationDays: number | null;
    description: {
        english: string;
        español: string;
    };
    goals: {
        english: string[];
        español: string[];
    };
    safetyWarnings: {
        title: {
            english: string;
            español: string;
        };
        text: {
            english: string;
            español: string;
        };
    };
    materials: {
        title: {
            english: string;
            español: string;
        };
        text: {
            english: string;
            español: string;
        };
    };
    hasDischarge: boolean;
    tasks: Task[];
    hasModule: boolean;
    questions: Question[];
}

export interface PhaseProgram {
    _id: string;
    pathologyId: string;
    version: number;
    phases: Phase[];
    createdAt: string;
    updatedAt: string;
}

export const DIFFICULTY_OPTIONS = [
    { value: "easy", label: { english: "Easy", español: "Fácil" } },
    { value: "medium", label: { english: "Medium", español: "Medio" } },
    { value: "hard", label: { english: "Hard", español: "Difícil" } }
];

export interface DeleteAction {
    type: 'phase' | 'task' | 'question' | 'option';
    phaseIdx?: number;
    taskIdx?: number;
    questionIdx?: number;
    optionIdx?: number;
    label?: string;
}
