"use client";

import React, { useState, useEffect } from "react";
import { MdAdd, MdDelete, MdEdit, MdClose, MdDragIndicator, MdCheckCircle, MdExpandMore, MdExpandLess } from "react-icons/md";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import axios from "axios";
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import { TaskItem } from "./phase-control/TaskItem";
import { DeleteConfirmDialog } from "./phase-control/DeleteConfirmDialog";
import { Task, Phase, PhaseProgram, Question, DIFFICULTY_OPTIONS, DeleteAction } from "./phase-control/types";

interface RichTextEditorProps {
    content: string;
    onChange: (html: string) => void;
}

function RichTextEditor({ content, onChange }: RichTextEditorProps) {
    const editor = useEditor({
        extensions: [StarterKit, TextStyle, Color],
        content: content,
        immediatelyRender: false,
        onUpdate: ({ editor }) => {
            onChange(editor.getHTML());
        },
    });

    // Keep editor in sync when `content` prop updates from backend
    useEffect(() => {
        if (!editor) return;
        const current = editor.getHTML();
        if (content && content !== current) {
            editor.commands.setContent(content);
        }
    }, [content, editor]);

    if (!editor) return null;

    return (
        <div className="border rounded-lg">
            <div className="flex gap-1 p-2 border-b bg-gray-50">
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => editor.chain().focus().toggleBold().run()}
                    className={editor.isActive('bold') ? 'bg-gray-200' : ''}
                >
                    <strong>B</strong>
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                    className={editor.isActive('heading', { level: 2 }) ? 'bg-gray-200' : ''}
                >
                    H2
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                    className={editor.isActive('heading', { level: 3 }) ? 'bg-gray-200' : ''}
                >
                    H3
                </Button>
                <Input
                    type="color"
                    className="w-10 h-8 p-1"
                    onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
                    title="Text Color"
                />
            </div>
            <EditorContent editor={editor} className="prose max-w-none p-4 min-h-[150px]" />
        </div>
    );
}

export function PhaseControl() {
    const [programs, setPrograms] = useState<PhaseProgram[]>([]);
    const [pathologies, setPathologies] = useState<Array<{ _id: string; title: { [key: string]: string } }>>([]);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [editingProgram, setEditingProgram] = useState<PhaseProgram | null>(null);
    const [copiedTask, setCopiedTask] = useState<Task | null>(null);
    const [copiedPhase, setCopiedPhase] = useState<Phase | null>(null);

    // Alert Dialog states
    const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
    const [deleteAction, setDeleteAction] = useState<DeleteAction | null>(null);

    const [currentForm, setCurrentForm] = useState({
        pathologyId: "",
        version: 1,
        phases: [] as Phase[]
    });

    const [uploadingVideo, setUploadingVideo] = useState(false);
    const [draggedPhase, setDraggedPhase] = useState<number | null>(null);
    const [draggedTask, setDraggedTask] = useState<{ phaseIdx: number; taskIdx: number } | null>(null);
    const [expandedPhases, setExpandedPhases] = useState<string | null>(null); // Only one phase open at a time
    const [expandedTasks, setExpandedTasks] = useState<{ [phaseId: string]: string | null }>({}); // phaseId -> taskId or null

    useEffect(() => {
        fetchPrograms();
        fetchPathologies();
    }, []);

    const fetchPathologies = async () => {
        try {
            const response = await axios.get('/api/pathology');
            setPathologies(response.data);
        } catch (error) {
            console.error('Error fetching pathologies:', error);
            toast.error('Failed to fetch pathologies');
        }
    };

    const fetchPrograms = async () => {
        try {
            const response = await axios.get('/api/phase');
            const normalizeTask = (task: any): Task => {
                // Normalize task description
                if (!task.description) {
                    task.description = {
                        english: '',
                        español: ''
                    };
                }
                // Normalize day to days array for backward compatibility
                if (task.day !== undefined && !task.days) {
                    task.days = [task.day];
                    delete task.day;
                } else if (!task.days) {
                    task.days = [1];
                }
                return task;
            };
            const normalizePhase = (phase: any): Phase => {
                // Normalize safetyWarnings at phase level
                if (!phase.safetyWarnings || phase.safetyWarnings.titleEnglish !== undefined) {
                    const sw = phase.safetyWarnings || {};
                    phase.safetyWarnings = {
                        title: {
                            english: sw.titleEnglish || 'Safety Warnings',
                            español: sw.titleEspañol || 'Advertencias de Seguridad'
                        },
                        text: {
                            english: sw.textEnglish || '',
                            español: sw.textEspañol || ''
                        }
                    };
                }
                // Normalize materials at phase level
                if (!phase.materials || phase.materials.titleEnglish !== undefined) {
                    const mt = phase.materials || {};
                    phase.materials = {
                        title: {
                            english: mt.titleEnglish || 'Required Materials',
                            español: mt.titleEspañol || 'Materiales Requeridos'
                        },
                        text: {
                            english: mt.textEnglish || '',
                            español: mt.textEspañol || ''
                        }
                    };
                }
                // Normalize tasks
                if (phase.tasks) {
                    phase.tasks = phase.tasks.map(normalizeTask);
                }
                return phase;
            };
            const normalized = response.data.map((program: PhaseProgram) => ({
                ...program,
                phases: program.phases.map(phase => normalizePhase({ ...phase }))
            }));
            setPrograms(normalized);
        } catch (error) {
            console.error('Error fetching programs:', error);
            toast.error('Failed to fetch phase programs');
        }
    };

    const openDialog = (program?: PhaseProgram) => {
        if (program) {
            setEditingProgram(program);
            // Normalize phases for editing
            const normalizeTask = (task: any): Task => {
                if (!task.description) {
                    task.description = {
                        english: '',
                        español: ''
                    };
                }
                // Normalize day to days array for backward compatibility
                if (task.day !== undefined && !task.days) {
                    task.days = [task.day];
                    delete task.day;
                } else if (!task.days) {
                    task.days = [1];
                }
                return task;
            };
            const normalizePhase = (phase: any): Phase => {
                if (!phase.safetyWarnings || phase.safetyWarnings.titleEnglish !== undefined) {
                    const sw = phase.safetyWarnings || {};
                    phase.safetyWarnings = {
                        title: {
                            english: sw.titleEnglish || 'Safety Warnings',
                            español: sw.titleEspañol || 'Advertencias de Seguridad'
                        },
                        text: {
                            english: sw.textEnglish || '',
                            español: sw.textEspañol || ''
                        }
                    };
                }
                if (!phase.materials || phase.materials.titleEnglish !== undefined) {
                    const mt = phase.materials || {};
                    phase.materials = {
                        title: {
                            english: mt.titleEnglish || 'Required Materials',
                            español: mt.titleEspañol || 'Materiales Requeridos'
                        },
                        text: {
                            english: mt.textEnglish || '',
                            español: mt.textEspañol || ''
                        }
                    };
                }
                // Normalize tasks
                if (phase.tasks) {
                    phase.tasks = phase.tasks.map(normalizeTask);
                }
                return phase;
            };
            setCurrentForm({
                pathologyId: program.pathologyId,
                version: program.version,
                phases: program.phases.map(phase => normalizePhase({ ...phase }))
            });
        } else {
            setEditingProgram(null);
            setCurrentForm({
                pathologyId: "",
                version: 1,
                phases: []
            });
        }
        setIsDialogOpen(true);
    };

    // Phase management
    const addPhase = () => {
        const newPhase: Phase = {
            phaseId: Date.now().toString(),
            title: { english: "", español: "" },
            order: currentForm.phases.length + 1,
            durationDays: null,
            description: { english: "", español: "" },
            goals: { english: [], español: [] },
            safetyWarnings: {
                title: { english: "Safety Warnings", español: "Advertencias de Seguridad" },
                text: { english: "", español: "" }
            },
            materials: {
                title: { english: "Required Materials", español: "Materiales Requeridos" },
                text: { english: "", español: "" }
            },
            hasDischarge: false,
            tasks: [],
            hasModule: false,
            questions: []
        };
        const newPhases = [...currentForm.phases, newPhase];
        setCurrentForm({
            ...currentForm,
            phases: newPhases
        });
        // Auto-expand new phase (close others)
        setExpandedPhases(newPhase.phaseId);
    };

    const copyPhase = (phaseIndex: number) => {
        const phase = currentForm.phases[phaseIndex];
        const phaseCopy: Phase = {
            ...phase,
            title: { ...phase.title },
            description: { ...phase.description },
            goals: {
                english: [...phase.goals.english],
                español: [...phase.goals.español]
            },
            safetyWarnings: {
                title: { ...phase.safetyWarnings.title },
                text: { ...phase.safetyWarnings.text }
            },
            materials: {
                title: { ...phase.materials.title },
                text: { ...phase.materials.text }
            },
            tasks: phase.tasks.map((t) => ({
                ...t,
                title: { ...t.title },
                description: { ...t.description },
                keyPoints: {
                    english: [...t.keyPoints.english],
                    español: [...t.keyPoints.español]
                },
                days: [...t.days],
                // Clear video references to prevent shared deletion
                videoUrl: '',
                videoKey: '',
            })),
            questions: phase.questions.map((q) => ({
                ...q,
                question: { ...q.question },
                options: q.options.map((o) => ({
                    ...o,
                    text: { ...o.text }
                }))
            }))
        };
        setCopiedPhase(phaseCopy);
        toast.success('Phase copied (videos not included - please upload separately).');
    };

    const pastePhase = () => {
        if (!copiedPhase) return;

        const newPhaseId = Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9);

        // Map tasks first to ensure video references are cleared
        const cleanedTasks = copiedPhase.tasks.map((t, idx) => ({
            taskId: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9) + idx,
            order: idx + 1,
            title: { ...t.title },
            description: { ...t.description },
            difficulty: t.difficulty,
            keyPoints: {
                english: [...t.keyPoints.english],
                español: [...t.keyPoints.español]
            },
            reps: t.reps,
            sets: t.sets,
            days: [...t.days],
            videoUrl: '',
            videoKey: '',
        }));

        const newPhase: Phase = {
            phaseId: newPhaseId,
            order: currentForm.phases.length + 1,
            title: { ...copiedPhase.title },
            description: { ...copiedPhase.description },
            durationDays: copiedPhase.durationDays,
            goals: {
                english: [...copiedPhase.goals.english],
                español: [...copiedPhase.goals.español]
            },
            safetyWarnings: {
                title: { ...copiedPhase.safetyWarnings.title },
                text: { ...copiedPhase.safetyWarnings.text }
            },
            materials: {
                title: { ...copiedPhase.materials.title },
                text: { ...copiedPhase.materials.text }
            },
            hasDischarge: copiedPhase.hasDischarge,
            tasks: cleanedTasks,
            hasModule: copiedPhase.hasModule,
            questions: copiedPhase.questions.map((q) => ({
                ...q,
                questionId: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9),
                question: { ...q.question },
                options: q.options.map((o) => ({
                    ...o,
                    text: { ...o.text }
                }))
            }))
        };

        const newPhases = [...currentForm.phases, newPhase].map((p, idx) => ({ ...p, order: idx + 1 }));
        setCurrentForm({ ...currentForm, phases: newPhases });
        setExpandedPhases(newPhaseId);
        toast.success('Phase pasted successfully (re-upload videos)');
    };

    const togglePhaseExpand = (phaseId: string) => {
        // Accordion behavior: close if already open, otherwise open this one and close others
        setExpandedPhases(prev => prev === phaseId ? null : phaseId);
    };

    const toggleTaskExpand = (phaseId: string, taskId: string) => {
        setExpandedTasks(prev => ({
            ...prev,
            [phaseId]: prev[phaseId] === taskId ? null : taskId
        }));
    };

    const removePhase = (phaseIndex: number) => {
        const phase = currentForm.phases[phaseIndex];
        setDeleteAction({
            type: 'phase',
            phaseIdx: phaseIndex,
            label: phase.title.english || phase.title.español || `Phase ${phaseIndex + 1}`
        });
        setDeleteConfirmOpen(true);
    };

    const executeRemovePhase = async (phaseIndex: number) => {
        const phase = currentForm.phases[phaseIndex];
        // Delete all videos from phase tasks only if they have valid keys
        for (const task of phase.tasks) {
            if (task.videoKey && task.videoKey.trim() !== '') {
                try {
                    await axios.delete('/api/upload', { data: { key: task.videoKey } });
                    console.log('Deleted video:', task.videoKey);
                } catch (error) {
                    console.error('Error deleting video:', error);
                }
            }
        }

        const newPhases = currentForm.phases.filter((_, i) => i !== phaseIndex);
        setCurrentForm({ ...currentForm, phases: newPhases });
    };

    // Drag and drop for phases
    const handlePhaseDragStart = (index: number) => {
        setDraggedPhase(index);
    };

    const handlePhaseDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        if (draggedPhase === null || draggedPhase === index) return;

        const newPhases = [...currentForm.phases];
        const draggedItem = newPhases[draggedPhase];
        newPhases.splice(draggedPhase, 1);
        newPhases.splice(index, 0, draggedItem);

        // Update order
        newPhases.forEach((phase, idx) => {
            phase.order = idx + 1;
        });

        setCurrentForm({ ...currentForm, phases: newPhases });
        setDraggedPhase(index);
    };

    const handlePhaseDragEnd = () => {
        setDraggedPhase(null);
    };

    // Task management
    const addTask = (phaseIndex: number) => {
        const newTask: Task = {
            taskId: Date.now().toString(),
            order: currentForm.phases[phaseIndex].tasks.length + 1,
            title: { english: "", español: "" },
            description: { english: "", español: "" },
            difficulty: "easy",
            keyPoints: { english: [], español: [] },
            videoUrl: "",
            videoKey: "",
            reps: 10,
            sets: 3,
            days: [1]
        };

        const newPhases = [...currentForm.phases];
        newPhases[phaseIndex].tasks.push(newTask);
        setCurrentForm({ ...currentForm, phases: newPhases });
    };

    const removeTask = (phaseIndex: number, taskIndex: number) => {
        const task = currentForm.phases[phaseIndex].tasks[taskIndex];
        setDeleteAction({
            type: 'task',
            phaseIdx: phaseIndex,
            taskIdx: taskIndex,
            label: task.title.english || task.title.español || `Task ${taskIndex + 1}`
        });
        setDeleteConfirmOpen(true);
    };

    const executeRemoveTask = async (phaseIndex: number, taskIndex: number) => {
        const task = currentForm.phases[phaseIndex].tasks[taskIndex];

        // Delete video from R2 only if videoKey exists and is not empty
        if (task.videoKey && task.videoKey.trim() !== '') {
            try {
                await axios.delete('/api/upload', { data: { key: task.videoKey } });
                console.log('Deleted video:', task.videoKey);
            } catch (error) {
                console.error('Error deleting video:', error);
            }
        }

        const newPhases = [...currentForm.phases];
        newPhases[phaseIndex].tasks = newPhases[phaseIndex].tasks.filter((_, i) => i !== taskIndex);
        setCurrentForm({ ...currentForm, phases: newPhases });
    };

    const duplicateTask = (phaseIndex: number, taskIndex: number) => {
        const originalTask = currentForm.phases[phaseIndex].tasks[taskIndex];

        // Create a deep copy of the task with a new unique ID
        const duplicatedTask: Task = {
            ...originalTask,
            taskId: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9),
            title: { ...originalTask.title },
            description: { ...originalTask.description },
            keyPoints: {
                english: [...originalTask.keyPoints.english],
                español: [...originalTask.keyPoints.español]
            },
            days: [...originalTask.days],
            // Clear video references to prevent shared file deletion
            videoUrl: '',
            videoKey: '',
            // Keep the same order initially, will be updated below
            order: originalTask.order + 1
        };

        const newPhases = [...currentForm.phases];
        const tasks = [...newPhases[phaseIndex].tasks];

        // Insert duplicated task right after the original
        tasks.splice(taskIndex + 1, 0, duplicatedTask);

        // Update order for all tasks starting from the duplicated one
        tasks.forEach((task, idx) => {
            task.order = idx + 1;
        });

        newPhases[phaseIndex].tasks = tasks;
        setCurrentForm({ ...currentForm, phases: newPhases });

        toast.success('Task duplicated successfully (video not copied - please upload separately)');
    };

    const copyTask = (phaseIndex: number, taskIndex: number) => {
        const task = currentForm.phases[phaseIndex].tasks[taskIndex];
        const taskCopy: Task = {
            ...task,
            title: { ...task.title },
            description: { ...task.description },
            keyPoints: {
                english: [...task.keyPoints.english],
                español: [...task.keyPoints.español]
            },
            days: [...task.days],
            // Clear video references to prevent shared deletion
            videoUrl: '',
            videoKey: '',
        };

        setCopiedTask(taskCopy);
        toast.success('Task copied (video not included - please upload separately).');
    };

    const pasteTask = (phaseIndex: number) => {
        if (!copiedTask) return;

        const newTask: Task = {
            taskId: Date.now().toString() + '-' + Math.random().toString(36).substr(2, 9),
            order: currentForm.phases[phaseIndex].tasks.length + 1,
            title: { ...copiedTask.title },
            description: { ...copiedTask.description },
            difficulty: copiedTask.difficulty,
            keyPoints: {
                english: [...copiedTask.keyPoints.english],
                español: [...copiedTask.keyPoints.español]
            },
            reps: copiedTask.reps,
            sets: copiedTask.sets,
            days: [...copiedTask.days],
            videoUrl: '',
            videoKey: '',
        };

        const newPhases = [...currentForm.phases];
        newPhases[phaseIndex].tasks.push(newTask);
        setCurrentForm({ ...currentForm, phases: newPhases });
        setExpandedTasks(prev => ({ ...prev, [newPhases[phaseIndex].phaseId]: newTask.taskId }));
        toast.success('Task pasted (re-upload video if needed)');
    };

    // Drag and drop for tasks
    const handleTaskDragStart = (phaseIdx: number, taskIdx: number) => {
        setDraggedTask({ phaseIdx, taskIdx });
    };

    const handleTaskDragOver = (e: React.DragEvent, phaseIdx: number, taskIdx: number) => {
        e.preventDefault();
        if (!draggedTask || draggedTask.phaseIdx !== phaseIdx || draggedTask.taskIdx === taskIdx) return;

        const newPhases = [...currentForm.phases];
        const tasks = newPhases[phaseIdx].tasks;
        const draggedItem = tasks[draggedTask.taskIdx];
        tasks.splice(draggedTask.taskIdx, 1);
        tasks.splice(taskIdx, 0, draggedItem);

        // Update order
        tasks.forEach((task, idx) => {
            task.order = idx + 1;
        });

        setCurrentForm({ ...currentForm, phases: newPhases });
        setDraggedTask({ phaseIdx, taskIdx });
    };

    const handleTaskDragEnd = () => {
        setDraggedTask(null);
    };

    // Video upload
    const handleVideoUpload = async (file: File, phaseIndex: number, taskIndex: number) => {
        setUploadingVideo(true);
        try {
            if (!file.type.startsWith('video/')) {
                toast.error('Please select a video file');
                return;
            }

            const formData = new FormData();
            formData.append('file', file);
            formData.append('folder', 'phase-videos');

            const response = await axios.post('/api/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            const newPhases = [...currentForm.phases];
            const task = newPhases[phaseIndex].tasks[taskIndex];

            // Delete old video if exists
            if (task.videoKey) {
                try {
                    await axios.delete('/api/upload', { data: { key: task.videoKey } });
                } catch (error) {
                    console.error('Error deleting old video:', error);
                }
            }

            task.videoUrl = response.data.url;
            task.videoKey = response.data.key;

            setCurrentForm({ ...currentForm, phases: newPhases });
            toast.success('Video uploaded successfully');
        } catch (error) {
            console.error('Error uploading video:', error);
            toast.error('Failed to upload video');
        } finally {
            setUploadingVideo(false);
        }
    };

    // Array helpers
    const addArrayItem = (phaseIndex: number, type: 'goals', lang: 'english' | 'español', value: string) => {
        if (!value.trim()) return;

        const newPhases = [...currentForm.phases];
        newPhases[phaseIndex][type][lang] = [...newPhases[phaseIndex][type][lang], value];
        setCurrentForm({ ...currentForm, phases: newPhases });
    };

    const removeArrayItem = (phaseIndex: number, type: 'goals', lang: 'english' | 'español', itemIndex: number) => {
        const newPhases = [...currentForm.phases];
        newPhases[phaseIndex][type][lang] = newPhases[phaseIndex][type][lang].filter((_, i) => i !== itemIndex);
        setCurrentForm({ ...currentForm, phases: newPhases });
    };

    const addTaskKeyPoint = (phaseIndex: number, taskIndex: number, lang: 'english' | 'español', value: string) => {
        if (!value.trim()) return;

        const newPhases = [...currentForm.phases];
        newPhases[phaseIndex].tasks[taskIndex].keyPoints[lang].push(value);
        setCurrentForm({ ...currentForm, phases: newPhases });
    };

    const removeTaskKeyPoint = (phaseIndex: number, taskIndex: number, lang: 'english' | 'español', itemIndex: number) => {
        const newPhases = [...currentForm.phases];
        newPhases[phaseIndex].tasks[taskIndex].keyPoints[lang] =
            newPhases[phaseIndex].tasks[taskIndex].keyPoints[lang].filter((_, i) => i !== itemIndex);
        setCurrentForm({ ...currentForm, phases: newPhases });
    };

    // Question management
    const addQuestion = (phaseIndex: number) => {
        const newPhases = [...currentForm.phases];
        const newQuestion: Question = {
            questionId: Date.now().toString(),
            question: { english: "", español: "" },
            options: [
                { id: "option1", text: { english: "", español: "" } },
                { id: "option2", text: { english: "", español: "" } }
            ],
            correctOptionId: "option1"
        };

        newPhases[phaseIndex].questions.push(newQuestion);
        setCurrentForm({ ...currentForm, phases: newPhases });
    };

    const removeQuestion = (phaseIndex: number, questionIndex: number) => {
        const question = currentForm.phases[phaseIndex].questions[questionIndex];
        setDeleteAction({
            type: 'question',
            phaseIdx: phaseIndex,
            questionIdx: questionIndex,
            label: question.question.english || question.question.español || `Question ${questionIndex + 1}`
        });
        setDeleteConfirmOpen(true);
    };

    const executeRemoveQuestion = (phaseIndex: number, questionIndex: number) => {
        const newPhases = [...currentForm.phases];
        newPhases[phaseIndex].questions = newPhases[phaseIndex].questions.filter((_, i) => i !== questionIndex);
        setCurrentForm({ ...currentForm, phases: newPhases });
    };

    const addQuestionOption = (phaseIndex: number, questionIndex: number) => {
        const newPhases = [...currentForm.phases];
        const question = newPhases[phaseIndex].questions[questionIndex];
        const newOptionId = `option${question.options.length + 1}`;
        question.options.push({
            id: newOptionId,
            text: { english: "", español: "" }
        });
        setCurrentForm({ ...currentForm, phases: newPhases });
    };

    const removeQuestionOption = (phaseIndex: number, questionIndex: number, optionIndex: number) => {
        const newPhases = [...currentForm.phases];
        const question = newPhases[phaseIndex].questions[questionIndex];

        if (question.options.length <= 2) {
            toast.error('Questions must have at least 2 options');
            return;
        }

        const option = question.options[optionIndex];
        setDeleteAction({
            type: 'option',
            phaseIdx: phaseIndex,
            questionIdx: questionIndex,
            optionIdx: optionIndex,
            label: option.text.english || option.text.español || `Option ${optionIndex + 1}`
        });
        setDeleteConfirmOpen(true);
    };

    const executeRemoveQuestionOption = (phaseIndex: number, questionIndex: number, optionIndex: number) => {
        const newPhases = [...currentForm.phases];
        const question = newPhases[phaseIndex].questions[questionIndex];
        question.options = question.options.filter((_, i) => i !== optionIndex);
        setCurrentForm({ ...currentForm, phases: newPhases });
    };

    const handleSubmit = async () => {
        try {
            if (!currentForm.pathologyId) {
                toast.error('Please select a pathology');
                return;
            }

            if (editingProgram) {
                await axios.patch(`/api/phase/${editingProgram._id}`, currentForm);
                toast.success('Phase program updated');
            } else {
                await axios.post('/api/phase', currentForm);
                toast.success('Phase program created');
            }

            fetchPrograms();
            setIsDialogOpen(false);
        } catch (error) {
            console.error('Error saving program:', error);
            toast.error('Failed to save phase program');
        }
    };

    const handleDelete = async (id: string) => {
        const program = programs.find(p => p._id === id);
        if (!program) return;

        if (!confirm(`Are you sure you want to delete this phase program? This will delete all videos from storage.`)) return;

        try {
            await axios.delete(`/api/phase/${id}`);
            toast.success('Phase program deleted');
            fetchPrograms();
        } catch (error) {
            console.error('Error deleting program:', error);
            toast.error('Failed to delete phase program');
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteAction) return;

        try {
            switch (deleteAction.type) {
                case 'phase':
                    if (deleteAction.phaseIdx !== undefined) {
                        await executeRemovePhase(deleteAction.phaseIdx);
                        toast.success('Phase removed successfully');
                    }
                    break;
                case 'task':
                    if (deleteAction.phaseIdx !== undefined && deleteAction.taskIdx !== undefined) {
                        await executeRemoveTask(deleteAction.phaseIdx, deleteAction.taskIdx);
                        toast.success('Task removed successfully');
                    }
                    break;
                case 'question':
                    if (deleteAction.phaseIdx !== undefined && deleteAction.questionIdx !== undefined) {
                        executeRemoveQuestion(deleteAction.phaseIdx, deleteAction.questionIdx);
                        toast.success('Question removed successfully');
                    }
                    break;
                case 'option':
                    if (deleteAction.phaseIdx !== undefined && deleteAction.questionIdx !== undefined && deleteAction.optionIdx !== undefined) {
                        executeRemoveQuestionOption(deleteAction.phaseIdx, deleteAction.questionIdx, deleteAction.optionIdx);
                        toast.success('Option removed successfully');
                    }
                    break;
            }
        } catch (error) {
            console.error('Error during delete:', error);
            toast.error('Failed to remove item');
        } finally {
            setDeleteConfirmOpen(false);
            setDeleteAction(null);
        }
    };

    return (
        <div className="space-y-6 p-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Phase Training Control</h1>
                    <p className="text-gray-600 mt-1">Manage patient rehabilitation phase programs</p>
                </div>
                <Button onClick={() => openDialog()} size="lg">
                    <MdAdd className="mr-2" /> Create Phase Program
                </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {programs.map((program) => (
                    <Card key={program._id} className="hover:shadow-lg transition-shadow">
                        <CardHeader className="pb-3">
                            <div className="flex items-start justify-between">
                                <CardTitle className="text-lg">
                                    {pathologies.find(p => p._id === program.pathologyId)?.title.english || 'Unknown'}
                                </CardTitle>
                                <Badge variant="secondary">v{program.version}</Badge>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="text-sm text-gray-600">
                                <div className="flex items-center gap-2">
                                    <span className="font-medium">{program.phases.length}</span>
                                    <span>Phase{program.phases.length !== 1 ? 's' : ''}</span>
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                    Updated: {new Date(program.updatedAt).toLocaleDateString()}
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Button variant="outline" size="sm" onClick={() => openDialog(program)} className="flex-1">
                                    <MdEdit className="mr-1" /> Edit
                                </Button>
                                <Button variant="destructive" size="sm" onClick={() => handleDelete(program._id)}>
                                    <MdDelete />
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Edit/Create Dialog */}
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogContent className="max-w-[95vw] sm:max-w-[95vw] lg:max-w-[85vw] xl:max-w-7xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="text-2xl">
                            {editingProgram ? 'Edit Phase Program' : 'Create Phase Program'}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="space-y-8">
                        {/* Pathology & Version */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg">Program Details</CardTitle>
                            </CardHeader>
                            <CardContent className="grid grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label>Pathology *</Label>
                                    <Select
                                        value={currentForm.pathologyId}
                                        onValueChange={(value) => setCurrentForm({ ...currentForm, pathologyId: value })}
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select pathology" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {pathologies.map(p => (
                                                <SelectItem key={p._id} value={p._id}>
                                                    {p.title.english || p.title.español}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Version</Label>
                                    <Input
                                        type="number"
                                        value={currentForm.version}
                                        onChange={(e) => setCurrentForm({ ...currentForm, version: parseInt(e.target.value) || 1 })}
                                        min={1}
                                    />
                                </div>
                            </CardContent>
                        </Card>

                        {/* Phases */}
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-xl font-semibold">Phases</h3>
                                <div className="flex items-center gap-2">
                                    <Button type="button" variant="outline" disabled={!copiedPhase} onClick={pastePhase}>
                                        Paste Phase
                                    </Button>
                                    <Button type="button" onClick={addPhase}>
                                        <MdAdd className="mr-2" /> Add Phase
                                    </Button>
                                </div>
                            </div>

                            {currentForm.phases.length === 0 && (
                                <Card className="border-dashed">
                                    <CardContent className="py-12 text-center text-gray-500">
                                        No phases yet. Click "Add Phase" to create one.
                                    </CardContent>
                                </Card>
                            )}

                            {currentForm.phases.map((phase, phaseIdx) => (
                                <Card
                                    key={phase.phaseId}
                                    className={`border-2 ${draggedPhase === phaseIdx ? 'opacity-50' : ''}`}
                                    draggable
                                    onDragStart={() => handlePhaseDragStart(phaseIdx)}
                                    onDragOver={(e) => handlePhaseDragOver(e, phaseIdx)}
                                    onDragEnd={handlePhaseDragEnd}
                                >
                                    <CardHeader className="bg-linear-to-r from-blue-50 to-indigo-50 cursor-move">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3 flex-1" onClick={() => togglePhaseExpand(phase.phaseId)}>
                                                <MdDragIndicator className="text-gray-400 text-xl" />
                                                <div className="flex-1">
                                                    <CardTitle className="text-lg">
                                                        Phase {phaseIdx + 1}
                                                    </CardTitle>
                                                    <p className="text-sm text-gray-600 mt-1">
                                                        {phase.title.english || 'Untitled Phase'}
                                                    </p>
                                                </div>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="ml-auto"
                                                >
                                                    {expandedPhases === phase.phaseId ? (
                                                        <MdExpandLess className="text-xl" />
                                                    ) : (
                                                        <MdExpandMore className="text-xl" />
                                                    )}
                                                </Button>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="mr-2"
                                                onClick={() => copyPhase(phaseIdx)}
                                            >
                                                Copy
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="destructive"
                                                size="sm"
                                                onClick={() => removePhase(phaseIdx)}
                                            >
                                                <MdDelete />
                                            </Button>
                                        </div>
                                    </CardHeader>

                                    {expandedPhases === phase.phaseId && (
                                        <CardContent className="space-y-6 pt-6">
                                            {/* Phase Title */}
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-2">
                                                    <Label>Title (English) *</Label>
                                                    <Input
                                                        value={phase.title.english}
                                                        onChange={(e) => {
                                                            const newPhases = [...currentForm.phases];
                                                            newPhases[phaseIdx].title.english = e.target.value;
                                                            setCurrentForm({ ...currentForm, phases: newPhases });
                                                        }}
                                                        placeholder="Enter phase title"
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label>Title (Español) *</Label>
                                                    <Input
                                                        value={phase.title.español}
                                                        onChange={(e) => {
                                                            const newPhases = [...currentForm.phases];
                                                            newPhases[phaseIdx].title.español = e.target.value;
                                                            setCurrentForm({ ...currentForm, phases: newPhases });
                                                        }}
                                                        placeholder="Ingrese el título de la fase"
                                                    />
                                                </div>
                                            </div>

                                            {/* Duration */}
                                            <div className="space-y-2">
                                                <Label>Duration (Days) - Leave empty for continuous loop</Label>
                                                <Input
                                                    type="number"
                                                    value={phase.durationDays || ""}
                                                    onChange={(e) => {
                                                        const newPhases = [...currentForm.phases];
                                                        const newVal = e.target.value ? parseInt(e.target.value) : null;
                                                        newPhases[phaseIdx].durationDays = newVal;
                                                        // Clamp task days to new max
                                                        const maxDays = newVal ?? 10;
                                                        newPhases[phaseIdx].tasks.forEach(t => {
                                                            t.days = t.days.filter(d => d <= maxDays && d >= 1);
                                                            if (t.days.length === 0) t.days = [1];
                                                        });
                                                        setCurrentForm({ ...currentForm, phases: newPhases });
                                                    }}
                                                    min={1}
                                                    placeholder="Leave empty for loop mode"
                                                    className="max-w-xs"
                                                />
                                                {phase.durationDays === null && (
                                                    <p className="text-xs text-blue-600">🔄 Loop mode: Phase will repeat indefinitely</p>
                                                )}
                                            </div>

                                            {/* Description */}
                                            <div className="space-y-3">
                                                <Label className="text-base font-semibold">Description</Label>
                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="space-y-2">
                                                        <Label className="text-sm">English</Label>
                                                        <RichTextEditor
                                                            content={phase.description.english}
                                                            onChange={(html) => {
                                                                const newPhases = [...currentForm.phases];
                                                                newPhases[phaseIdx].description.english = html;
                                                                setCurrentForm({ ...currentForm, phases: newPhases });
                                                            }}
                                                        />
                                                    </div>
                                                    <div className="space-y-2">
                                                        <Label className="text-sm">Español</Label>
                                                        <RichTextEditor
                                                            content={phase.description.español}
                                                            onChange={(html) => {
                                                                const newPhases = [...currentForm.phases];
                                                                newPhases[phaseIdx].description.español = html;
                                                                setCurrentForm({ ...currentForm, phases: newPhases });
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Goals */}
                                            <div className="space-y-3">
                                                <Label className="text-base font-semibold">Goals</Label>
                                                <div className="grid grid-cols-2 gap-4">
                                                    {['english', 'español'].map((lang) => (
                                                        <div key={lang} className="space-y-2">
                                                            <Label className="text-sm capitalize">{lang}</Label>
                                                            <div className="flex gap-2">
                                                                <Input
                                                                    placeholder={`Add goal in ${lang}`}
                                                                    onKeyDown={(e) => {
                                                                        if (e.key === 'Enter') {
                                                                            e.preventDefault();
                                                                            addArrayItem(phaseIdx, 'goals', lang as 'english' | 'español', e.currentTarget.value);
                                                                            e.currentTarget.value = '';
                                                                        }
                                                                    }}
                                                                />
                                                                <Button
                                                                    type="button"
                                                                    size="sm"
                                                                    onClick={(e) => {
                                                                        const input = e.currentTarget.previousElementSibling as HTMLInputElement;
                                                                        addArrayItem(phaseIdx, 'goals', lang as 'english' | 'español', input.value);
                                                                        input.value = '';
                                                                    }}
                                                                >
                                                                    <MdAdd />
                                                                </Button>
                                                            </div>
                                                            <div className="space-y-1">
                                                                {phase.goals[lang as 'english' | 'español'].map((goal, idx) => (
                                                                    <div key={idx} className="flex items-center gap-2 text-sm bg-green-50 p-2 rounded border border-green-200">
                                                                        <MdCheckCircle className="text-green-600" />
                                                                        <span className="flex-1">{goal}</span>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => removeArrayItem(phaseIdx, 'goals', lang as 'english' | 'español', idx)}
                                                                            className="text-red-600 hover:text-red-800"
                                                                        >
                                                                            <MdClose size={16} />
                                                                        </button>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Phase-level Safety Warnings */}
                                            <div className="space-y-3 border-t pt-6">
                                                <Label className="text-base font-semibold text-orange-600">⚠️ Safety Warnings (Phase Level)</Label>
                                                <p className="text-xs text-gray-600 mb-2">These warnings apply to all tasks in this phase</p>
                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="space-y-2">
                                                        <Label className="text-sm">Title (English)</Label>
                                                        <Input
                                                            value={phase.safetyWarnings.title.english}
                                                            onChange={(e) => {
                                                                const newPhases = [...currentForm.phases];
                                                                newPhases[phaseIdx].safetyWarnings.title.english = e.target.value;
                                                                setCurrentForm({ ...currentForm, phases: newPhases });
                                                            }}
                                                            placeholder="Safety Warnings"
                                                        />
                                                        <Textarea
                                                            value={phase.safetyWarnings.text.english}
                                                            onChange={(e) => {
                                                                const newPhases = [...currentForm.phases];
                                                                newPhases[phaseIdx].safetyWarnings.text.english = e.target.value;
                                                                setCurrentForm({ ...currentForm, phases: newPhases });
                                                            }}
                                                            placeholder="Enter safety warnings for this phase..."
                                                            rows={4}
                                                            className="resize-none"
                                                        />
                                                    </div>
                                                    <div className="space-y-2">
                                                        <Label className="text-sm">Title (Español)</Label>
                                                        <Input
                                                            value={phase.safetyWarnings.title.español}
                                                            onChange={(e) => {
                                                                const newPhases = [...currentForm.phases];
                                                                newPhases[phaseIdx].safetyWarnings.title.español = e.target.value;
                                                                setCurrentForm({ ...currentForm, phases: newPhases });
                                                            }}
                                                            placeholder="Advertencias de Seguridad"
                                                        />
                                                        <Textarea
                                                            value={phase.safetyWarnings.text.español}
                                                            onChange={(e) => {
                                                                const newPhases = [...currentForm.phases];
                                                                newPhases[phaseIdx].safetyWarnings.text.español = e.target.value;
                                                                setCurrentForm({ ...currentForm, phases: newPhases });
                                                            }}
                                                            placeholder="Ingrese advertencias de seguridad para esta fase..."
                                                            rows={4}
                                                            className="resize-none"
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Phase-level Materials */}
                                            <div className="space-y-3 border-t pt-6">
                                                <Label className="text-base font-semibold text-blue-600">🛠️ Required Materials (Phase Level)</Label>
                                                <p className="text-xs text-gray-600 mb-2">These materials are needed for all tasks in this phase</p>
                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="space-y-2">
                                                        <Label className="text-sm">Title (English)</Label>
                                                        <Input
                                                            value={phase.materials.title.english}
                                                            onChange={(e) => {
                                                                const newPhases = [...currentForm.phases];
                                                                newPhases[phaseIdx].materials.title.english = e.target.value;
                                                                setCurrentForm({ ...currentForm, phases: newPhases });
                                                            }}
                                                            placeholder="Required Materials"
                                                        />
                                                        <Textarea
                                                            value={phase.materials.text.english}
                                                            onChange={(e) => {
                                                                const newPhases = [...currentForm.phases];
                                                                newPhases[phaseIdx].materials.text.english = e.target.value;
                                                                setCurrentForm({ ...currentForm, phases: newPhases });
                                                            }}
                                                            placeholder="List required materials for this phase..."
                                                            rows={4}
                                                            className="resize-none"
                                                        />
                                                    </div>
                                                    <div className="space-y-2">
                                                        <Label className="text-sm">Title (Español)</Label>
                                                        <Input
                                                            value={phase.materials.title.español}
                                                            onChange={(e) => {
                                                                const newPhases = [...currentForm.phases];
                                                                newPhases[phaseIdx].materials.title.español = e.target.value;
                                                                setCurrentForm({ ...currentForm, phases: newPhases });
                                                            }}
                                                            placeholder="Materiales Requeridos"
                                                        />
                                                        <Textarea
                                                            value={phase.materials.text.español}
                                                            onChange={(e) => {
                                                                const newPhases = [...currentForm.phases];
                                                                newPhases[phaseIdx].materials.text.español = e.target.value;
                                                                setCurrentForm({ ...currentForm, phases: newPhases });
                                                            }}
                                                            placeholder="Lista de materiales requeridos para esta fase..."
                                                            rows={4}
                                                            className="resize-none"
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Has Discharge Toggle */}
                                            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                                                <div>
                                                    <Label className="text-base font-semibold">Discharge Option</Label>
                                                    <p className="text-sm text-gray-600">Allow patients to complete discharge after this phase</p>
                                                </div>
                                                <Switch
                                                    checked={phase.hasDischarge}
                                                    onCheckedChange={(checked) => {
                                                        const newPhases = [...currentForm.phases];
                                                        newPhases[phaseIdx].hasDischarge = checked;
                                                        setCurrentForm({ ...currentForm, phases: newPhases });
                                                    }}
                                                />
                                            </div>

                                            {/* Tasks/Exercises */}
                                            <div className="space-y-3 border-t pt-6">
                                                <div className="flex items-center justify-between">
                                                    <Label className="text-base font-semibold">Tasks / Exercises</Label>
                                                    <div className="flex items-center gap-2">
                                                        <Button type="button" size="sm" variant="outline" disabled={!copiedTask} onClick={() => pasteTask(phaseIdx)}>
                                                            Paste Task
                                                        </Button>
                                                        <Button type="button" size="sm" onClick={() => addTask(phaseIdx)}>
                                                            <MdAdd className="mr-1" /> Add Task
                                                        </Button>
                                                    </div>
                                                </div>

                                                {phase.tasks.length === 0 && (
                                                    <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg border-2 border-dashed">
                                                        No tasks yet. Click "Add Task" to create one.
                                                    </div>
                                                )}

                                                {phase.tasks.map((task, taskIdx) => (
                                                    <TaskItem
                                                        key={task.taskId}
                                                        task={task}
                                                        taskIdx={taskIdx}
                                                        phaseIdx={phaseIdx}
                                                        phaseDurationDays={phase.durationDays}
                                                        isExpanded={expandedTasks[phase.phaseId] === task.taskId}
                                                        isDragging={draggedTask?.taskIdx === taskIdx && draggedTask.phaseIdx === phaseIdx}
                                                        onToggleExpand={() => toggleTaskExpand(phase.phaseId, task.taskId)}
                                                        onRemove={() => removeTask(phaseIdx, taskIdx)}
                                                        onCopy={() => copyTask(phaseIdx, taskIdx)}
                                                        onDragStart={() => handleTaskDragStart(phaseIdx, taskIdx)}
                                                        onDragOver={(e) => handleTaskDragOver(e, phaseIdx, taskIdx)}
                                                        onDragEnd={handleTaskDragEnd}
                                                        onUpdate={(updates) => {
                                                            const newPhases = [...currentForm.phases];
                                                            newPhases[phaseIdx].tasks[taskIdx] = { ...task, ...updates };
                                                            setCurrentForm({ ...currentForm, phases: newPhases });
                                                        }}
                                                        onVideoUpload={(file) => handleVideoUpload(file, phaseIdx, taskIdx)}
                                                        uploadingVideo={uploadingVideo}
                                                    />
                                                ))}
                                            </div>

                                            {/* Module/Test Section */}
                                            <div className="space-y-3 border-t pt-6">
                                                <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
                                                    <div>
                                                        <Label className="text-base font-semibold">Phase Assessment Module</Label>
                                                        <p className="text-sm text-gray-600">Enable knowledge test for this phase</p>
                                                    </div>
                                                    <Switch
                                                        checked={phase.hasModule}
                                                        onCheckedChange={(checked) => {
                                                            const newPhases = [...currentForm.phases];
                                                            newPhases[phaseIdx].hasModule = checked;
                                                            setCurrentForm({ ...currentForm, phases: newPhases });
                                                        }}
                                                    />
                                                </div>

                                                {phase.hasModule && (
                                                    <div className="space-y-3 pl-4 border-l-4 border-purple-200">
                                                        <div className="flex items-center justify-between">
                                                            <Label className="text-base font-semibold">Questions</Label>
                                                            <Button type="button" size="sm" onClick={() => addQuestion(phaseIdx)}>
                                                                <MdAdd className="mr-1" /> Add Question
                                                            </Button>
                                                        </div>

                                                        {phase.questions.length === 0 && (
                                                            <div className="text-center py-6 text-gray-500 bg-purple-50 rounded-lg border-2 border-dashed">
                                                                No questions yet. Add questions to test patient knowledge.
                                                            </div>
                                                        )}

                                                        {phase.questions.map((question, qIdx) => (
                                                            <Card key={question.questionId} className="bg-purple-50/50">
                                                                <CardHeader className="py-3">
                                                                    <div className="flex items-center justify-between">
                                                                        <span className="text-sm font-medium">Question {qIdx + 1}</span>
                                                                        <Button
                                                                            type="button"
                                                                            variant="destructive"
                                                                            size="sm"
                                                                            onClick={() => removeQuestion(phaseIdx, qIdx)}
                                                                        >
                                                                            <MdDelete size={16} />
                                                                        </Button>
                                                                    </div>
                                                                </CardHeader>
                                                                <CardContent className="space-y-4">
                                                                    {/* Question Text */}
                                                                    <div className="grid grid-cols-2 gap-4">
                                                                        <div className="space-y-2">
                                                                            <Label>Question (English)</Label>
                                                                            <Input
                                                                                value={question.question.english}
                                                                                onChange={(e) => {
                                                                                    const newPhases = [...currentForm.phases];
                                                                                    newPhases[phaseIdx].questions[qIdx].question.english = e.target.value;
                                                                                    setCurrentForm({ ...currentForm, phases: newPhases });
                                                                                }}
                                                                                placeholder="Enter question"
                                                                            />
                                                                        </div>
                                                                        <div className="space-y-2">
                                                                            <Label>Question (Español)</Label>
                                                                            <Input
                                                                                value={question.question.español}
                                                                                onChange={(e) => {
                                                                                    const newPhases = [...currentForm.phases];
                                                                                    newPhases[phaseIdx].questions[qIdx].question.español = e.target.value;
                                                                                    setCurrentForm({ ...currentForm, phases: newPhases });
                                                                                }}
                                                                                placeholder="Ingrese la pregunta"
                                                                            />
                                                                        </div>
                                                                    </div>

                                                                    {/* Options */}
                                                                    <div className="space-y-2">
                                                                        <div className="flex items-center justify-between">
                                                                            <Label>Answer Options</Label>
                                                                            <Button type="button" size="sm" onClick={() => addQuestionOption(phaseIdx, qIdx)}>
                                                                                <MdAdd size={16} />
                                                                            </Button>
                                                                        </div>

                                                                        {question.options.map((option, optIdx) => (
                                                                            <div key={option.id} className="flex gap-2 items-center">
                                                                                <input
                                                                                    type="radio"
                                                                                    checked={question.correctOptionId === option.id}
                                                                                    onChange={() => {
                                                                                        const newPhases = [...currentForm.phases];
                                                                                        newPhases[phaseIdx].questions[qIdx].correctOptionId = option.id;
                                                                                        setCurrentForm({ ...currentForm, phases: newPhases });
                                                                                    }}
                                                                                    className="w-4 h-4"
                                                                                    title="Mark as correct answer"
                                                                                />
                                                                                <Input
                                                                                    value={option.text.english}
                                                                                    onChange={(e) => {
                                                                                        const newPhases = [...currentForm.phases];
                                                                                        newPhases[phaseIdx].questions[qIdx].options[optIdx].text.english = e.target.value;
                                                                                        setCurrentForm({ ...currentForm, phases: newPhases });
                                                                                    }}
                                                                                    placeholder="Option (EN)"
                                                                                    className="flex-1"
                                                                                />
                                                                                <Input
                                                                                    value={option.text.español}
                                                                                    onChange={(e) => {
                                                                                        const newPhases = [...currentForm.phases];
                                                                                        newPhases[phaseIdx].questions[qIdx].options[optIdx].text.español = e.target.value;
                                                                                        setCurrentForm({ ...currentForm, phases: newPhases });
                                                                                    }}
                                                                                    placeholder="Opción (ES)"
                                                                                    className="flex-1"
                                                                                />
                                                                                <Button
                                                                                    type="button"
                                                                                    variant="ghost"
                                                                                    size="sm"
                                                                                    onClick={() => removeQuestionOption(phaseIdx, qIdx, optIdx)}
                                                                                >
                                                                                    <MdClose size={16} />
                                                                                </Button>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </CardContent>
                                                            </Card>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </CardContent>
                                    )}
                                </Card>
                            ))}
                        </div>

                        {/* Submit Buttons */}
                        <div className="flex justify-end gap-3 pt-6 border-t">
                            <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="button" onClick={handleSubmit} size="lg">
                                {editingProgram ? 'Update Program' : 'Create Program'}
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <DeleteConfirmDialog
                open={deleteConfirmOpen}
                deleteAction={deleteAction}
                onOpenChange={setDeleteConfirmOpen}
                onConfirm={handleConfirmDelete}
            />
        </div>
    );
}

export default PhaseControl;
