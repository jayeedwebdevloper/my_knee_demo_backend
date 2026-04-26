'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PhoneMockup } from '@/components/PhoneMockup';
import { FileUploader } from '@/components/FileUploader';
import { LanguageToggle } from '@/components/LanguageToggle';
import { toast } from 'sonner';
import axios from 'axios';

export function SettingsControl() {
  const [fileType, setFileType] = React.useState<'image' | 'video'>('image');
  const [uploadedFile, setUploadedFile] = React.useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = React.useState<string>('');
  const [mediaKey, setMediaKey] = React.useState<string>('');
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [previewLang, setPreviewLang] = React.useState<'EN' | 'ES'>('EN');
  const [loading, setLoading] = React.useState(false);

  // Fetch data from backend
  React.useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get('/api/settings');
        const data = response.data;

        if (data.bg) {
          setFileType(data.bg.type || 'image');
          if (data.bg.url) {
            setMediaUrl(data.bg.url);
            setMediaKey(data.bg.key || '');
          }
        }
      } catch (error) {
        console.error('Error fetching settings data:', error);
        toast.error('Failed to load data');
      }
    };

    fetchData();
  }, []);

  // Upload to Cloudflare R2
  const uploadToR2 = async (file: File, folder: string = 'settings-bg'): Promise<{ url: string; key: string } | null> => {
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
        const result = await uploadToR2(uploadedFile, 'settings-bg');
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
      await axios.patch('/api/settings', {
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

  const handleFileSelect = (file: File) => {
    setUploadedFile(file);
    const url = URL.createObjectURL(file);
    setMediaUrl(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[#0A1F44] mb-2">Settings Control</h1>
        <p className="text-[#64748B]">Manage settings screen background media</p>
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

        {/* Right: MdUpload Form */}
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
    </div>
  );
}
