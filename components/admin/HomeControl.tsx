'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { PhoneMockup } from '@/components/PhoneMockup';
import { FileUploader } from '@/components/FileUploader';
import { LanguageToggle } from '@/components/LanguageToggle';
import { MdAdd, MdEdit, MdDelete, MdWarning } from 'react-icons/md';
import { toast } from 'sonner';
import axios from 'axios';

interface Warning {
  id: number;
  title: { english: string; español: string };
  description: { english: string; español: string };
}

export function HomeControl() {
  const [fileType, setFileType] = React.useState<'image' | 'video'>('image');
  const [uploadedFile, setUploadedFile] = React.useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = React.useState<string>('');
  const [mediaKey, setMediaKey] = React.useState<string>('');
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [previewLang, setPreviewLang] = React.useState<'EN' | 'ES'>('EN');
  const [isAddWarningOpen, setIsAddWarningOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);

  const [warnings, setWarnings] = React.useState<Warning[]>([]);

  const [warningForm, setWarningForm] = React.useState<{
    title: { english: string; español: string };
    description: { english: string; español: string };
  }>({
    title: { english: '', español: '' },
    description: { english: '', español: '' }
  });

  // Fetch data from backend
  React.useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get('/api/home');
        const data = response.data;

        if (data.bg) {
          setFileType(data.bg.type || 'image');
          if (data.bg.url) {
            setMediaUrl(data.bg.url);
            setMediaKey(data.bg.key || '');
          }
        }

        if (data.messages && Array.isArray(data.messages)) {
          setWarnings(data.messages);
        }
      } catch (error) {
        console.error('Error fetching home data:', error);
        toast.error('Failed to load data');
      }
    };

    fetchData();
  }, []);

  // Upload to Cloudflare R2
  const uploadToR2 = async (file: File, folder: string = 'home-bg'): Promise<{ url: string; key: string } | null> => {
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
        const result = await uploadToR2(uploadedFile, 'home-bg');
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

      // Update MongoDB with background and messages
      await axios.patch('/api/home', {
        bg: {
          type: fileType,
          url: bgUrl,
          key: bgKey
        },
        messages: warnings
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

  const handleFileSelect = (file: File) => {
    setUploadedFile(file);
    const url = URL.createObjectURL(file);
    setMediaUrl(url);
  };

  const handleAddWarning = () => {
    if (!warningForm.title.english || !warningForm.title.español || !warningForm.description.english || !warningForm.description.español) {
      toast.error('Please fill in all fields');
      return;
    }

    const newId = Math.max(...warnings.map(w => w.id), 0) + 1;
    setWarnings([...warnings, { id: newId, title: { ...warningForm.title }, description: { ...warningForm.description } }]);
    setWarningForm({ title: { english: '', español: '' }, description: { english: '', español: '' } });
    setIsAddWarningOpen(false);
    toast.success('Information message added (click Save to persist)');
  };

  const handleDeleteWarning = (id: number) => {
    setWarnings(warnings.filter(w => w.id !== id));
    toast.success('Warning deleted successfully');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[#0A1F44] mb-2">Home Control</h1>
        <p className="text-[#64748B]">Manage home screen background and information messages</p>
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
        <div className="space-y-6">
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
                {loading ? 'Saving...' : 'Save Background & Messages'}
              </Button>
            </CardContent>
          </Card>

          {/* Warning Manager */}
          <Card className="border-[#E2E8F0] shadow-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-[#0A1F44]">Information Messages</CardTitle>
                <Dialog open={isAddWarningOpen} onOpenChange={setIsAddWarningOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="bg-[#10B981] hover:bg-[#0EA472] text-white">
                      <MdAdd className="w-4 h-4 mr-2" />
                      Add
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader>
                      <DialogTitle className="text-[#0A1F44]">Add Information Message</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Title (English)</Label>
                          <Input
                            value={warningForm.title.english}
                            onChange={(e) => setWarningForm({ ...warningForm, title: { ...warningForm.title, english: e.target.value } })}
                            className="border-[#E2E8F0]"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Title (Español)</Label>
                          <Input
                            value={warningForm.title.español}
                            onChange={(e) => setWarningForm({ ...warningForm, title: { ...warningForm.title, español: e.target.value } })}
                            className="border-[#E2E8F0]"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Description (English)</Label>
                        <Textarea
                          value={warningForm.description.english}
                          onChange={(e) => setWarningForm({ ...warningForm, description: { ...warningForm.description, english: e.target.value } })}
                          className="border-[#E2E8F0]"
                          rows={3}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Description (Español)</Label>
                        <Textarea
                          value={warningForm.description.español}
                          onChange={(e) => setWarningForm({ ...warningForm, description: { ...warningForm.description, español: e.target.value } })}
                          className="border-[#E2E8F0]"
                          rows={3}
                        />
                      </div>
                      <div className="flex justify-end gap-3">
                        <Button variant="outline" onClick={() => setIsAddWarningOpen(false)}>
                          Cancel
                        </Button>
                        <Button onClick={handleAddWarning} className="bg-[#10B981] hover:bg-[#0EA472] text-white">
                          Add Message
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {warnings.length === 0 && (
                  <p className="text-center text-[#64748B] py-8">No information messages yet. Click "Add" to create one.</p>
                )}
                {warnings.map((warning) => (
                  <div key={warning.id} className="p-4 border border-[#F97316]/20 bg-[#FFF7ED] rounded-lg">
                    <div className="flex items-start gap-3">
                      <MdWarning className="w-5 h-5 text-[#F97316] shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <h4 className="text-[#0F172A] mb-1">
                          {previewLang === 'EN' ? warning.title.english : warning.title.español}
                        </h4>
                        <p className="text-sm text-[#64748B]">
                          {previewLang === 'EN' ? warning.description.english : warning.description.español}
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
                          onClick={() => handleDeleteWarning(warning.id)}
                        >
                          <MdDelete className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
