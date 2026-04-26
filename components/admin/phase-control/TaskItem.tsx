"use client";

import React, { useState } from "react";
import { MdDelete, MdDragIndicator, MdPlayCircle, MdAdd, MdClose, MdExpandMore, MdExpandLess, MdContentCopy } from "react-icons/md";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Task, DIFFICULTY_OPTIONS } from "./types";

interface TaskItemProps {
    task: Task;
    taskIdx: number;
    phaseIdx: number;
    phaseDurationDays: number | null;
    isExpanded: boolean;
    isDragging: boolean;
    onToggleExpand: () => void;
    onRemove: () => void;
    onCopy: () => void;
    onDragStart: () => void;
    onDragOver: (e: React.DragEvent) => void;
    onDragEnd: () => void;
    onUpdate: (updates: Partial<Task>) => void;
    onVideoUpload: (file: File) => void;
    uploadingVideo: boolean;
}

export function TaskItem({
    task,
    taskIdx,
    phaseIdx,
    phaseDurationDays,
    isExpanded,
    isDragging,
    onToggleExpand,
    onRemove,
    onCopy,
    onDragStart,
    onDragOver,
    onDragEnd,
    onUpdate,
    onVideoUpload,
    uploadingVideo
}: TaskItemProps) {
    const [keyPointInput, setKeyPointInput] = useState({ english: '', español: '' });
    const [daysDialogOpen, setDaysDialogOpen] = useState(false);

    const addKeyPoint = (lang: 'english' | 'español') => {
        if (!keyPointInput[lang].trim()) return;

        const newKeyPoints = { ...task.keyPoints };
        newKeyPoints[lang] = [...newKeyPoints[lang], keyPointInput[lang]];
        onUpdate({ keyPoints: newKeyPoints });
        setKeyPointInput({ ...keyPointInput, [lang]: '' });
    };

    const removeKeyPoint = (lang: 'english' | 'español', idx: number) => {
        const newKeyPoints = { ...task.keyPoints };
        newKeyPoints[lang] = newKeyPoints[lang].filter((_, i) => i !== idx);
        onUpdate({ keyPoints: newKeyPoints });
    };

    const handleVideoSelect = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'video/*';
        input.onchange = (e) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (file) onVideoUpload(file);
        };
        input.click();
    };

    return (
        <Card
            className={`border ${isDragging ? 'opacity-50' : ''}`}
            draggable
            onDragStart={onDragStart}
            onDragOver={onDragOver}
            onDragEnd={onDragEnd}
        >
            <CardHeader className="py-3 bg-gray-50 cursor-move">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 flex-1" onClick={onToggleExpand}>
                        <MdDragIndicator className="text-gray-400" />
                        <span className="text-sm font-medium">Task {taskIdx + 1}</span>
                        <Badge variant="outline" className="text-xs">
                            {DIFFICULTY_OPTIONS.find(d => d.value === task.difficulty)?.label.english}
                        </Badge>
                        {task.title.english && (
                            <span className="text-sm text-gray-600">- {task.title.english}</span>
                        )}
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="ml-auto"
                        >
                            {isExpanded ? (
                                <MdExpandLess className="text-xl" />
                            ) : (
                                <MdExpandMore className="text-xl" />
                            )}
                        </Button>
                    </div>
                    <div className="flex gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={onCopy}
                            title="Copy task to clipboard"
                        >
                            <MdContentCopy size={16} />
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            size="sm"
                            onClick={onRemove}
                        >
                            <MdDelete size={16} />
                        </Button>
                    </div>
                </div>
            </CardHeader>

            {isExpanded && (
                <CardContent className="space-y-4 pt-4">
                    {/* Task Title & Difficulty */}
                    <div className="grid grid-cols-4 gap-4">
                        <div className="space-y-2">
                            <Label>Title (English)</Label>
                            <Input
                                value={task.title.english}
                                onChange={(e) => onUpdate({ title: { ...task.title, english: e.target.value } })}
                                placeholder="Task name"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Title (Español)</Label>
                            <Input
                                value={task.title.español}
                                onChange={(e) => onUpdate({ title: { ...task.title, español: e.target.value } })}
                                placeholder="Nombre de tarea"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Difficulty</Label>
                            <Select
                                value={task.difficulty}
                                onValueChange={(value) => onUpdate({ difficulty: value })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {DIFFICULTY_OPTIONS.map(opt => (
                                        <SelectItem key={opt.value} value={opt.value}>
                                            {opt.label.english} / {opt.label.español}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>{phaseDurationDays ? 'Days of Phase' : 'Loop Days'}</Label>
                            <Dialog open={daysDialogOpen} onOpenChange={setDaysDialogOpen}>
                                <DialogTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="w-full justify-start text-left font-normal"
                                    >
                                        {task.days.length > 0 ? `${task.days.length} day(s) selected` : 'Select days...'}
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-sm">
                                    <DialogHeader>
                                        <DialogTitle>{phaseDurationDays ? 'Days of Phase' : 'Loop Days'}</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-3 max-h-96 overflow-y-auto">
                                        {Array.from({ length: (phaseDurationDays || 10) }, (_, i) => i + 1).map(d => (
                                            <div key={d} className="flex items-center space-x-3 p-2 hover:bg-gray-100 rounded transition-colors cursor-pointer">
                                                <Checkbox
                                                    id={`day-${d}`}
                                                    checked={task.days.includes(d)}
                                                    onCheckedChange={(checked) => {
                                                        const newDays = checked
                                                            ? [...task.days, d].sort((a, b) => a - b)
                                                            : task.days.filter(day => day !== d);
                                                        onUpdate({ days: newDays });
                                                    }}
                                                />
                                                <label
                                                    htmlFor={`day-${d}`}
                                                    className="text-sm font-medium cursor-pointer flex-1"
                                                >
                                                    Day {d}
                                                </label>
                                            </div>
                                        ))}
                                    </div>
                                </DialogContent>
                            </Dialog>
                        </div>
                    </div>

                    {/* Task Description */}
                    <div className="space-y-3">
                        <Label className="font-semibold">Description</Label>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label className="text-sm">English</Label>
                                <Textarea
                                    value={task.description?.english || ''}
                                    onChange={(e) => onUpdate({ description: { ...task.description, english: e.target.value } })}
                                    placeholder="Enter task description..."
                                    rows={3}
                                    className="resize-none"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-sm">Español</Label>
                                <Textarea
                                    value={task.description?.español || ''}
                                    onChange={(e) => onUpdate({ description: { ...task.description, español: e.target.value } })}
                                    placeholder="Ingrese la descripción de la tarea..."
                                    rows={3}
                                    className="resize-none"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Repetitions & Sets */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Repetitions</Label>
                            <Input
                                type="number"
                                value={task.reps}
                                onChange={(e) => onUpdate({ reps: parseInt(e.target.value) || 1 })}
                                min={1}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Sets</Label>
                            <Input
                                type="number"
                                value={task.sets}
                                onChange={(e) => onUpdate({ sets: parseInt(e.target.value) || 1 })}
                                min={1}
                            />
                        </div>
                    </div>

                    {/* Video Upload */}
                    <div className="space-y-2">
                        <Label>Exercise Video</Label>
                        {task.videoUrl ? (
                            <div className="space-y-2">
                                <video
                                    src={task.videoUrl}
                                    controls
                                    className="w-full h-64 bg-black rounded-lg"
                                />
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleVideoSelect}
                                >
                                    Replace Video
                                </Button>
                            </div>
                        ) : (
                            <Button
                                type="button"
                                variant="outline"
                                disabled={uploadingVideo}
                                onClick={handleVideoSelect}
                                className="w-full h-32 border-2 border-dashed"
                            >
                                <div className="text-center">
                                    <MdPlayCircle className="mx-auto text-4xl text-gray-400 mb-2" />
                                    <span>{uploadingVideo ? 'Uploading...' : 'Click to upload video'}</span>
                                </div>
                            </Button>
                        )}
                    </div>

                    {/* Key Points */}
                    <div className="space-y-3">
                        <Label className="font-semibold">Key Points</Label>
                        <div className="grid grid-cols-2 gap-4">
                            {['english', 'español'].map((lang) => (
                                <div key={lang} className="space-y-2">
                                    <Label className="text-sm capitalize">{lang}</Label>
                                    <div className="flex gap-2">
                                        <Input
                                            value={keyPointInput[lang as 'english' | 'español']}
                                            onChange={(e) => setKeyPointInput({ ...keyPointInput, [lang]: e.target.value })}
                                            placeholder={`Add key point`}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    addKeyPoint(lang as 'english' | 'español');
                                                }
                                            }}
                                        />
                                        <Button
                                            type="button"
                                            size="sm"
                                            onClick={() => addKeyPoint(lang as 'english' | 'español')}
                                        >
                                            <MdAdd />
                                        </Button>
                                    </div>
                                    <div className="space-y-1">
                                        {task.keyPoints[lang as 'english' | 'español'].map((point, idx) => (
                                            <div key={idx} className="flex items-center gap-2 text-sm bg-blue-50 p-2 rounded">
                                                <span className="flex-1">{point}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => removeKeyPoint(lang as 'english' | 'español', idx)}
                                                    className="text-red-600"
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
                </CardContent>
            )}
        </Card>
    );
}
