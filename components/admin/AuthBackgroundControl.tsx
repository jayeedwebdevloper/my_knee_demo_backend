'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { PhoneMockup } from '@/components/PhoneMockup';
import { FileUploader } from '@/components/FileUploader';
import { toast } from 'sonner';
import axios from 'axios';

export function AuthBackgroundControl() {
    const [uploadedFile, setUploadedFile] = React.useState<File | null>(null);
    const [mediaUrl, setMediaUrl] = React.useState<string>('');
    const [mediaKey, setMediaKey] = React.useState<string>('');
    const [isPlaying, setIsPlaying] = React.useState(false);
    const [loading, setLoading] = React.useState(false);

    // Fetch data from backend
    React.useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await axios.get('/api/auth-bg');
                const data = response.data;

                if (data.url) {
                    setMediaUrl(data.url);
                    setMediaKey(data.key || '');
                }
            } catch (error) {
                console.error('Error fetching auth background data:', error);
                toast.error('Failed to load data');
            }
        };

        fetchData();
    }, []);

    // Upload to Cloudflare R2
    const uploadToR2 = async (file: File, folder: string = 'auth-bg'): Promise<{ url: string; key: string } | null> => {
        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('folder', folder);

            const response = await axios.post('/api/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            return { url: response.data.url, key: response.data.key };
        } catch (error) {
            console.error('Error uploading to R2:', error);
            toast.error('Failed to upload file');
            return null;
        }
    };

    // Delete from Cloudflare R2
    const deleteFromR2 = async (key: string) => {
        if (!key) return;
        try {
            await axios.delete('/api/upload', { data: { key } });
        } catch (error) {
            console.error('Error deleting from R2:', error);
        }
    };

    // Save Background
    const handleSaveBackground = async () => {
        try {
            setLoading(true);
            let bgUrl = mediaUrl;
            let bgKey = mediaKey;

            // Upload new file if selected
            if (uploadedFile) {
                const result = await uploadToR2(uploadedFile, 'auth-bg');
                if (!result) {
                    setLoading(false);
                    return;
                }
                bgUrl = result.url;
                bgKey = result.key;

                // Delete old file from R2
                if (mediaKey) {
                    await deleteFromR2(mediaKey);
                }

                setMediaKey(bgKey);
                setMediaUrl(bgUrl);
            }

            // Update MongoDB
            await axios.patch('/api/auth-bg', {
                url: bgUrl,
                key: bgKey
            });

            toast.success('Auth background saved successfully');
            setUploadedFile(null);
        } catch (error) {
            console.error('Error saving auth background:', error);
            toast.error('Failed to save auth background');
        } finally {
            setLoading(false);
        }
    };

    const handleFileSelect = (file: File) => {
        setUploadedFile(file);
        const url = URL.createObjectURL(file);
        setMediaUrl(url);
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-[#0A1F44] mb-2">Auth Screen Background</h1>
                <p className="text-[#64748B]">Manage background image for login, register, and forgot password screens</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left: Phone Preview */}
                <Card className="border-[#E2E8F0] shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-[#0A1F44]">Live Preview</CardTitle>
                    </CardHeader>
                    <CardContent className="flex justify-center">
                        <PhoneMockup
                            mediaUrl={mediaUrl}
                            mediaType="image"
                            isPlaying={isPlaying}
                            onTogglePlay={() => setIsPlaying(!isPlaying)}
                        />
                    </CardContent>
                </Card>

                {/* Right: Upload Form */}
                <Card className="border-[#E2E8F0] shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-[#0A1F44]">Background Upload</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>Background Image</Label>
                            <p className="text-sm text-[#64748B]">Upload an image to be displayed as background on authentication screens</p>
                        </div>

                        <FileUploader
                            accept="image/*"
                            onFileSelect={handleFileSelect}
                            currentFile={uploadedFile}
                            label="Upload File"
                        />

                        <Button
                            className="w-full bg-[#10B981] hover:bg-[#0EA472] text-white"
                            onClick={handleSaveBackground}
                            disabled={loading}
                        >
                            {loading ? 'Saving...' : 'Save Background'}
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
