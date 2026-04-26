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
  titleEN: string;
  titleES: string;
  textEN: string;
  textES: string;
}

export function TrackingControl() {
  const [fileType, setFileType] = React.useState<'image' | 'video'>('image');
  const [uploadedFile, setUploadedFile] = React.useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = React.useState<string>('');
  const [mediaKey, setMediaKey] = React.useState<string>('');
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [previewLang, setPreviewLang] = React.useState<'EN' | 'ES'>('EN');
  const [isAddWarningOpen, setIsAddWarningOpen] = React.useState(false);
  const [editingWarning, setEditingWarning] = React.useState<Warning | null>(null);
  const [loading, setLoading] = React.useState(false);

  const [warnings, setWarnings] = React.useState<Warning[]>([]);

  const [warningForm, setWarningForm] = React.useState({
    titleEN: '', titleES: '', textEN: '', textES: ''
  });

  // Fetch data from backend
  React.useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get('/api/tracking');
        const data = response.data;

        if (data.bg) {
          setFileType(data.bg.type || 'image');
          if (data.bg.url) {
            setMediaUrl(data.bg.url);
            setMediaKey(data.bg.key || '');
          }
        }

        if (data.tips && Array.isArray(data.tips)) {
          const formattedTips = data.tips.map((tip: any, index: number) => ({
            id: tip.id || index + 1,
            titleEN: tip.title?.english || '',
            titleES: tip.title?.español || '',
            textEN: tip.text?.english || '',
            textES: tip.text?.español || ''
          }));
          setWarnings(formattedTips);
        }
      } catch (error) {
        console.error('Error fetching tracking data:', error);
        toast.error('Failed to load data');
      }
    };

    fetchData();
  }, []);

  // Upload to Cloudflare R2
  const uploadToR2 = async (file: File, folder: string = 'tracking-bg'): Promise<{ url: string; key: string } | null> => {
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
        const result = await uploadToR2(uploadedFile, 'tracking-bg');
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
      await axios.patch('/api/tracking', {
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

  const handleAddWarning = async () => {
    if (!warningForm.titleEN || !warningForm.titleES || !warningForm.textEN || !warningForm.textES) {
      toast.error('Please fill in all fields');
      return;
    }

    try {
      let newWarnings: Warning[];

      if (editingWarning) {
        // Update existing warning
        newWarnings = warnings.map(w =>
          w.id === editingWarning.id
            ? { id: w.id, ...warningForm }
            : w
        );
        toast.success('Tip updated successfully');
      } else {
        // Add new warning
        const newId = Math.max(...warnings.map(w => w.id), 0) + 1;
        newWarnings = [...warnings, { id: newId, ...warningForm }];
        toast.success('Tip added successfully');
      }

      setWarnings(newWarnings);

      // Save to backend
      await saveTips(newWarnings);

      setWarningForm({ titleEN: '', titleES: '', textEN: '', textES: '' });
      setEditingWarning(null);
      setIsAddWarningOpen(false);
    } catch (error) {
      console.error('Error saving tip:', error);
      toast.error('Failed to save tip');
    }
  };

  const handleEditWarning = (warning: Warning) => {
    setEditingWarning(warning);
    setWarningForm({
      titleEN: warning.titleEN,
      titleES: warning.titleES,
      textEN: warning.textEN,
      textES: warning.textES
    });
    setIsAddWarningOpen(true);
  };

  const handleCloseDialog = () => {
    setIsAddWarningOpen(false);
    setEditingWarning(null);
    setWarningForm({ titleEN: '', titleES: '', textEN: '', textES: '' });
  };

  const handleDeleteWarning = async (id: number) => {
    try {
      const newWarnings = warnings.filter(w => w.id !== id);
      setWarnings(newWarnings);

      // Save to backend
      await saveTips(newWarnings);

      toast.success('Tip deleted successfully');
    } catch (error) {
      console.error('Error deleting tip:', error);
      toast.error('Failed to delete tip');
    }
  };

  const saveTips = async (tipsData: Warning[]) => {
    const formattedTips = tipsData.map(tip => ({
      id: tip.id,
      title: {
        english: tip.titleEN,
        español: tip.titleES
      },
      text: {
        english: tip.textEN,
        español: tip.textES
      }
    }));

    await axios.patch('/api/tracking', {
      tips: formattedTips
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[#0A1F44] mb-2">Tracking Control</h1>
        <p className="text-[#64748B]">Manage progress tracking screen background and tip messages</p>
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
                {loading ? 'Saving...' : 'Save Background'}
              </Button>
            </CardContent>
          </Card>

          {/* Warning Manager */}
          <Card className="border-[#E2E8F0] shadow-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-[#0A1F44]">Tip Messages</CardTitle>
                <Dialog open={isAddWarningOpen} onOpenChange={(open) => {
                  if (!open) {
                    handleCloseDialog();
                  } else {
                    setIsAddWarningOpen(true);
                  }
                }}>
                  <DialogTrigger asChild>
                    <Button size="sm" className="bg-[#10B981] hover:bg-[#0EA472] text-white">
                      <MdAdd className="w-4 h-4 mr-2" />
                      Add
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader>
                      <DialogTitle className="text-[#0A1F44]">
                        {editingWarning ? 'Edit Tip Message' : 'Add Tip Message'}
                      </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Title (EN)</Label>
                          <Input
                            value={warningForm.titleEN}
                            onChange={(e) => setWarningForm({ ...warningForm, titleEN: e.target.value })}
                            className="border-[#E2E8F0]"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Title (ES)</Label>
                          <Input
                            value={warningForm.titleES}
                            onChange={(e) => setWarningForm({ ...warningForm, titleES: e.target.value })}
                            className="border-[#E2E8F0]"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Text (EN)</Label>
                        <Textarea
                          value={warningForm.textEN}
                          onChange={(e) => setWarningForm({ ...warningForm, textEN: e.target.value })}
                          className="border-[#E2E8F0]"
                          rows={3}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Text (ES)</Label>
                        <Textarea
                          value={warningForm.textES}
                          onChange={(e) => setWarningForm({ ...warningForm, textES: e.target.value })}
                          className="border-[#E2E8F0]"
                          rows={3}
                        />
                      </div>
                      <div className="flex justify-end gap-3">
                        <Button variant="outline" onClick={handleCloseDialog}>
                          Cancel
                        </Button>
                        <Button onClick={handleAddWarning} className="bg-[#10B981] hover:bg-[#0EA472] text-white">
                          {editingWarning ? 'Update Tip' : 'Add Tip'}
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
                  <p className="text-center text-[#64748B] py-8">No tips yet. Click "Add" to create one.</p>
                )}
                {warnings.map((warning) => (
                  <div key={warning.id} className="p-4 border border-[#0A1F44]/20 bg-[#F8FAFC] rounded-lg">
                    <div className="flex items-start gap-3">
                      <MdWarning className="w-5 h-5 text-[#0A1F44] shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <h4 className="text-[#0F172A] mb-1">
                          {previewLang === 'EN' ? warning.titleEN : warning.titleES}
                        </h4>
                        <p className="text-sm text-[#64748B]">
                          {previewLang === 'EN' ? warning.textEN : warning.textES}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-[#10B981] hover:text-[#0EA472]"
                          onClick={() => handleEditWarning(warning)}
                        >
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
