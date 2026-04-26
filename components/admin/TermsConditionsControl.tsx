'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PhoneMockup } from '@/components/PhoneMockup';
import { FileUploader } from '@/components/FileUploader';
import { LanguageToggle } from '@/components/LanguageToggle';
import { MdFormatBold, MdFormatItalic, MdFormatListBulleted } from 'react-icons/md';
import { toast } from 'sonner';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import axios from 'axios';

interface RichTextEditorProps {
    content: string;
    onChange: (html: string) => void;
    label: string;
}

function RichTextEditor({ content, onChange, label }: RichTextEditorProps) {
    const editor = useEditor({
        extensions: [StarterKit],
        content: content,
        immediatelyRender: false,
        onUpdate: ({ editor }) => {
            onChange(editor.getHTML());
        },
    });

    // Keep editor content in sync when `content` prop changes (e.g., after backend fetch)
    React.useEffect(() => {
        if (!editor) return;
        const current = editor.getHTML();
        if (content && content !== current) {
            editor.commands.setContent(content);
        }
    }, [content, editor]);

    if (!editor) return null;

    return (
        <div className="space-y-2">
            <Label>{label}</Label>
            <div className="border rounded-lg border-[#E2E8F0]">
                <div className="flex gap-1 p-2 border-b bg-gray-50 flex-wrap">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                        className={editor.isActive('heading', { level: 1 }) ? 'bg-gray-200' : ''}
                        title="Heading 1"
                    >
                        <span className="text-sm font-bold">H1</span>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                        className={editor.isActive('heading', { level: 2 }) ? 'bg-gray-200' : ''}
                        title="Heading 2"
                    >
                        <span className="text-sm font-bold">H2</span>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                        className={editor.isActive('heading', { level: 3 }) ? 'bg-gray-200' : ''}
                        title="Heading 3"
                    >
                        <span className="text-sm font-bold">H3</span>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()}
                        className={editor.isActive('heading', { level: 4 }) ? 'bg-gray-200' : ''}
                        title="Heading 4"
                    >
                        <span className="text-sm font-bold">H4</span>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => editor.chain().focus().toggleHeading({ level: 5 }).run()}
                        className={editor.isActive('heading', { level: 5 }) ? 'bg-gray-200' : ''}
                        title="Heading 5"
                    >
                        <span className="text-sm font-bold">H5</span>
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => editor.chain().focus().toggleHeading({ level: 6 }).run()}
                        className={editor.isActive('heading', { level: 6 }) ? 'bg-gray-200' : ''}
                        title="Heading 6"
                    >
                        <span className="text-sm font-bold">H6</span>
                    </Button>
                    <div className="w-px bg-gray-300 mx-1" />
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => editor.chain().focus().toggleBold().run()}
                        className={editor.isActive('bold') ? 'bg-gray-200' : ''}
                        title="Bold"
                    >
                        <MdFormatBold />
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => editor.chain().focus().toggleItalic().run()}
                        className={editor.isActive('italic') ? 'bg-gray-200' : ''}
                        title="Italic"
                    >
                        <MdFormatItalic />
                    </Button>
                    <div className="w-px bg-gray-300 mx-1" />
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => editor.chain().focus().toggleBulletList().run()}
                        className={editor.isActive('bulletList') ? 'bg-gray-200' : ''}
                        title="Bullet List"
                    >
                        <MdFormatListBulleted />
                    </Button>
                </div>
                <EditorContent
                    editor={editor}
                    className="prose max-w-none p-4 min-h-[300px] [&_.ProseMirror]:outline-none [&_.ProseMirror_h1]:text-3xl [&_.ProseMirror_h1]:font-bold [&_.ProseMirror_h2]:text-2xl [&_.ProseMirror_h2]:font-bold [&_.ProseMirror_h3]:text-xl [&_.ProseMirror_h3]:font-bold [&_.ProseMirror_h4]:text-lg [&_.ProseMirror_h4]:font-bold [&_.ProseMirror_h5]:text-base [&_.ProseMirror_h5]:font-bold [&_.ProseMirror_h6]:text-sm [&_.ProseMirror_h6]:font-bold [&_.ProseMirror_ul]:list-disc [&_.ProseMirror_ul]:pl-6 [&_.ProseMirror_li]:ml-2"
                />
            </div>
        </div>
    );
}

export function TermsConditionsControl() {
    const [fileType, setFileType] = React.useState<'image' | 'video'>('image');
    const [uploadedFile, setUploadedFile] = React.useState<File | null>(null);
    const [mediaUrl, setMediaUrl] = React.useState<string>('');
    const [mediaKey, setMediaKey] = React.useState<string>('');
    const [isPlaying, setIsPlaying] = React.useState(false);
    const [previewLang, setPreviewLang] = React.useState<'EN' | 'ES'>('EN');
    const [loading, setLoading] = React.useState(false);

    const [content, setContent] = React.useState({
        EN: '',
        ES: ''
    });

    // Fetch data from backend
    React.useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await axios.get('/api/terms-conditions');
                const data = response.data;

                if (data.content) {
                    setContent({
                        EN: data.content.EN || '',
                        ES: data.content.ES || ''
                    });
                }

                if (data.bg) {
                    setFileType(data.bg.type || 'image');
                    if (data.bg.url) {
                        setMediaUrl(data.bg.url);
                        setMediaKey(data.bg.key || '');
                    }
                }
            } catch (error) {
                console.error('Error fetching terms and conditions data:', error);
                toast.error('Failed to load data');
            }
        };

        fetchData();
    }, []);

    // Upload to Cloudflare R2
    const uploadToR2 = async (file: File, folder: string = 'terms-conditions-bg'): Promise<{ url: string; key: string } | null> => {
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
                const result = await uploadToR2(uploadedFile, 'terms-conditions-bg');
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
            await axios.patch('/api/terms-conditions', {
                bg: {
                    type: fileType,
                    url: bgUrl,
                    key: bgKey
                }
            });

            toast.success('Background saved successfully');
            setUploadedFile(null);
        } catch (error) {
            console.error('Error saving background:', error);
            toast.error('Failed to save background');
        } finally {
            setLoading(false);
        }
    };

    // Save Content
    const handleSaveContent = async () => {
        try {
            if (!content.EN.trim() && !content.ES.trim()) {
                toast.error('Please add content in at least one language');
                return;
            }

            setLoading(true);
            await axios.patch('/api/terms-conditions', {
                content: {
                    EN: content.EN,
                    ES: content.ES
                }
            });

            toast.success('Terms and conditions content saved successfully');
        } catch (error) {
            console.error('Error saving terms and conditions:', error);
            toast.error('Failed to save terms and conditions');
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
                <h1 className="text-[#0A1F44] mb-2">Terms & Conditions Control</h1>
                <p className="text-[#64748B]">Manage terms and conditions page content and background media</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Left: Phone Preview */}
                <Card className="border-[#E2E8F0] shadow-sm">
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <CardTitle className="text-[#0A1F44]">Live Preview</CardTitle>
                            <LanguageToggle value={previewLang} onChange={setPreviewLang} />
                        </div>
                    </CardHeader>
                    <CardContent className="flex justify-center">
                        <PhoneMockup
                            mediaUrl={mediaUrl}
                            mediaType={fileType}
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
                            <Label>Media Type</Label>
                            <Select value={fileType} onValueChange={(v) => setFileType(v as 'image' | 'video')}>
                                <SelectTrigger className="border-[#E2E8F0]">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="image">Image</SelectItem>
                                    <SelectItem value="video">Video</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <FileUploader
                            accept={fileType === 'image' ? 'image/*' : 'video/*'}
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

            {/* Content Editor */}
            <Card className="border-[#E2E8F0] shadow-sm">
                <CardHeader>
                    <CardTitle className="text-[#0A1F44]">Terms & Conditions Content</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-4">
                        <RichTextEditor
                            content={content.EN}
                            onChange={(html) => setContent({ ...content, EN: html })}
                            label="Terms & Conditions (English)"
                        />
                        <RichTextEditor
                            content={content.ES}
                            onChange={(html) => setContent({ ...content, ES: html })}
                            label="Terms & Conditions (Español)"
                        />
                    </div>

                    <Button
                        className="w-full bg-[#10B981] hover:bg-[#0EA472] text-white"
                        onClick={handleSaveContent}
                        disabled={loading}
                    >
                        {loading ? 'Saving...' : 'Save Terms & Conditions'}
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
