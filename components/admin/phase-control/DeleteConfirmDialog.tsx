"use client";

import React from "react";
import { MdDelete } from "react-icons/md";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { DeleteAction } from "./types";

interface DeleteConfirmDialogProps {
    open: boolean;
    deleteAction: DeleteAction | null;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
}

export function DeleteConfirmDialog({
    open,
    deleteAction,
    onOpenChange,
    onConfirm
}: DeleteConfirmDialogProps) {
    return (
        <AlertDialog open={open} onOpenChange={onOpenChange}>
            <AlertDialogContent className="max-w-md">
                <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2 text-red-600">
                        <MdDelete className="text-2xl" />
                        Confirm Deletion
                    </AlertDialogTitle>
                    <AlertDialogDescription className="space-y-3 pt-4">
                        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                            <p className="text-sm font-medium text-gray-900 mb-2">
                                Are you sure you want to delete this {deleteAction?.type}?
                            </p>
                            {deleteAction?.label && (
                                <p className="text-sm text-gray-700 font-semibold mb-2">
                                    &quot;{deleteAction.label}&quot;
                                </p>
                            )}
                            <div className="space-y-1 text-xs text-gray-600">
                                {deleteAction?.type === 'phase' && (
                                    <>
                                        <p>• All tasks in this phase will be removed</p>
                                        <p>• All videos will be permanently deleted from storage</p>
                                        <p>• All assessment questions will be removed</p>
                                    </>
                                )}
                                {deleteAction?.type === 'task' && (
                                    <>
                                        <p>• The task will be permanently removed</p>
                                        <p>• Associated video will be deleted from storage</p>
                                    </>
                                )}
                                {deleteAction?.type === 'question' && (
                                    <p>• The question and all its options will be removed</p>
                                )}
                                {deleteAction?.type === 'option' && (
                                    <p>• This answer option will be removed from the question</p>
                                )}
                            </div>
                        </div>
                        <p className="text-sm font-semibold text-red-700">
                            ⚠️ This action cannot be undone!
                        </p>
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel className="font-medium">
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                        onClick={onConfirm}
                        className="bg-red-600 hover:bg-red-700 font-medium"
                    >
                        Yes, Delete
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
