'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MdAdd, MdEdit, MdDelete, MdLink } from 'react-icons/md';
import { toast } from 'sonner';

interface AppLink {
    id: number;
    platform: string;
    url: string;
}

export default function AppLinksPage() {
    const [appLinks, setAppLinks] = React.useState<AppLink[]>([
        { id: 1, platform: 'Google Play', url: 'https://play.google.com/store/apps/myknee' },
        { id: 2, platform: 'Apple Store', url: '' }
    ]);

    const handleAddLink = () => {
        const newId = Math.max(...appLinks.map(l => l.id), 0) + 1;
        setAppLinks([...appLinks, { id: newId, platform: 'New Platform', url: '' }]);
    };

    const handleDeleteLink = (id: number) => {
        setAppLinks(appLinks.filter(link => link.id !== id));
        toast.success('Link deleted successfully');
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-[#0A1F44] mb-2">App Store Links</h1>
                <p className="text-[#64748B]">Manage your application download links</p>
            </div>

            <Card className="border-[#E2E8F0] shadow-sm">
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-[#0A1F44]">Download Links</CardTitle>
                        <Button
                            onClick={handleAddLink}
                            className="bg-[#10B981] hover:bg-[#0EA472] text-white"
                            size="sm"
                        >
                            <MdAdd className="w-4 h-4 mr-2" />
                            Add Link
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3">
                        {appLinks.map((link) => (
                            <div key={link.id} className="flex items-center gap-4 p-4 border border-[#E2E8F0] rounded-lg">
                                <MdLink className="w-5 h-5 text-[#64748B]" />
                                <div className="flex-1">
                                    <p className="text-[#0F172A]">{link.platform}</p>
                                    <p className="text-sm text-[#64748B]">
                                        {link.url || <span className="text-[#F97316]">Not added</span>}
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <Button variant="ghost" size="sm" className="text-[#10B981] hover:text-[#0EA472]">
                                        <MdEdit className="w-4 h-4" />
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        className="text-[#EF4444] hover:text-[#DC2626]"
                                        onClick={() => handleDeleteLink(link.id)}
                                    >
                                        <MdDelete className="w-4 h-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
