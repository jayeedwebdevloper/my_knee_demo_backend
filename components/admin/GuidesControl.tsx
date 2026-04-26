"use client";

import React, { useState, useEffect } from "react";
import { MdAdd, MdDelete, MdEdit, MdClose, MdWarning } from "react-icons/md";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import axios from "axios";
import { PhoneMockup } from "@/components/PhoneMockup";
import { FileUploader } from "@/components/FileUploader";
import { LanguageToggle } from "@/components/LanguageToggle";

interface ContentBlock {
  _id: string;
  data: {
    pdfs?: { [lang: string]: { url: string; key: string } }; // Per-language PDF assets
    video?: { url: string; key: string }; // Optional single video (no language variants)
  };
}

interface GuideContent {
  _id: string;
  title: { [lang: string]: string };
  blocks: ContentBlock[]; // Single block containing per-language PDFs
}

interface Guide {
  _id: string;
  title: { [lang: string]: string };
  subtitle: { [lang: string]: string };
  highlightedFeatures: { [lang: string]: string[] };
  contents: GuideContent[];
  categoryId: string; // Disease/Pathology ID
  createdAt: string;
  updatedAt: string;
}


export function GuidesControl() {
  const [guides, setGuides] = useState<Guide[]>([]);
  const [languages, setLanguages] = useState<string[]>([]);
  const [diseases, setDiseases] = useState<Array<{ _id: string; title: { [key: string]: string } }>>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingGuide, setEditingGuide] = useState<Guide | null>(null);
  const [currentGuideForm, setCurrentGuideForm] = useState({
    title: {} as { [lang: string]: string },
    subtitle: {} as { [lang: string]: string },
    highlightedFeatures: {} as { [lang: string]: string[] },
    contents: [] as GuideContent[],
    categoryId: ''
  });
  // Removed unused uploadingImage state
  const [currentFeatureInput, setCurrentFeatureInput] = useState<{ [lang: string]: string }>({});

  // Background & Warnings state
  const [fileType, setFileType] = useState<'image' | 'video'>('image');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = useState<string>('');
  const [mediaKey, setMediaKey] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [previewLang, setPreviewLang] = useState<'EN' | 'ES'>('EN');
  const [isAddWarningOpen, setIsAddWarningOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [warnings, setWarnings] = useState<Array<{
    id: number;
    title: {
      english: string;
      español: string;
    };
    text: {
      english: string;
      español: string;
    };
  }>>([]);
  const [warningForm, setWarningForm] = useState({
    title: { english: '', español: '' },
    text: { english: '', español: '' }
  });

  useEffect(() => {
    fetchLanguages();
    fetchGuides();
    fetchDiseases();
    fetchGuidesBackground();
  }, []);

  const fetchGuidesBackground = async () => {
    try {
      const response = await axios.get('/api/guides-bg');
      const data = response.data;

      console.log('Fetched guides background:', data);

      if (data.bg) {
        setFileType(data.bg.type || 'image');
        if (data.bg.url) {
          setMediaUrl(data.bg.url);
          setMediaKey(data.bg.key || '');
        }
      }

      if (data.messages && Array.isArray(data.messages)) {
        console.log('Setting warnings to:', data.messages);
        setWarnings(data.messages);
      }
    } catch (error) {
      console.error('Error fetching guides background:', error);
    }
  };

  const fetchDiseases = async () => {
    try {
      const response = await axios.get('/api/pathology');
      setDiseases(response.data);
    } catch (error) {
      console.error('Error fetching diseases:', error);
      toast.error('Failed to fetch diseases');
    }
  };

  const fetchLanguages = async () => {
    try {
      const response = await axios.get('/api/languages');
      setLanguages(response.data.languages || ['english', 'español']);
    } catch (error) {
      console.error('Error fetching languages:', error);
      setLanguages(['english', 'español']);
    }
  };

  const fetchGuides = async () => {
    try {
      const response = await axios.get('/api/guides');
      setGuides(response.data);
    } catch (error) {
      console.error('Error fetching guides:', error);
      toast.error('Failed to fetch guides');
    }
  };

  // PDF handlers replacing text & image blocks
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);

  const handlePdfUpload = async (file: File, contentIndex: number, lang: string) => {
    setUploadingPdf(true);
    try {
      if (file.type !== 'application/pdf') {
        toast.error('Please select a PDF file');
        setUploadingPdf(false);
        return;
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'guides-pdfs');

      const response = await axios.post('/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const newContents = [...currentGuideForm.contents];
      if (!newContents[contentIndex].blocks[0]) {
        newContents[contentIndex].blocks = [{ _id: Date.now().toString(), data: { pdfs: {} } }];
      }
      const block = newContents[contentIndex].blocks[0];
      if (!block.data.pdfs) block.data.pdfs = {};
      // Delete previous PDF for this language if exists
      const previous = block.data.pdfs[lang];
      if (previous?.key) {
        try { await axios.delete('/api/upload', { data: { key: previous.key } }); } catch (err) { console.error('Delete old PDF failed', err); }
      }
      block.data.pdfs[lang] = { url: response.data.url, key: response.data.key };
      setCurrentGuideForm({ ...currentGuideForm, contents: newContents });
      toast.success('PDF uploaded successfully');
    } catch (error) {
      console.error('Error uploading PDF:', error);
      toast.error('Failed to upload PDF');
    } finally {
      setUploadingPdf(false);
    }
  };

  const removePdf = async (contentIndex: number, lang: string) => {
    const newContents = [...currentGuideForm.contents];
    const block = newContents[contentIndex].blocks[0];
    if (block?.data.pdfs?.[lang]) {
      const key = block.data.pdfs[lang].key;
      if (key) {
        try { await axios.delete('/api/upload', { data: { key } }); } catch (err) { console.error('Delete PDF failed', err); }
      }
      delete block.data.pdfs[lang];
      // If no language PDFs left, remove the block entirely
      if (Object.keys(block.data.pdfs).length === 0) {
        newContents[contentIndex].blocks = [];
      }
      setCurrentGuideForm({ ...currentGuideForm, contents: newContents });
      toast.success('PDF removed');
    }
  };

  const handleVideoUpload = async (file: File, contentIndex: number) => {
    setUploadingVideo(true);
    try {
      if (!file.type.startsWith('video/')) {
        toast.error('Please select a video file');
        setUploadingVideo(false);
        return;
      }

      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'guides-videos');

      const response = await axios.post('/api/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      const newContents = [...currentGuideForm.contents];
      if (!newContents[contentIndex].blocks[0]) {
        newContents[contentIndex].blocks = [{ _id: Date.now().toString(), data: { pdfs: {} } }];
      }
      const block = newContents[contentIndex].blocks[0];
      // Delete previous video if exists
      const previous = block.data.video;
      if (previous?.key) {
        try { await axios.delete('/api/upload', { data: { key: previous.key } }); } catch (err) { console.error('Delete old video failed', err); }
      }
      block.data.video = { url: response.data.url, key: response.data.key };
      setCurrentGuideForm({ ...currentGuideForm, contents: newContents });
      toast.success('Video uploaded successfully');
    } catch (error) {
      console.error('Error uploading video:', error);
      toast.error('Failed to upload video');
    } finally {
      setUploadingVideo(false);
    }
  };

  const removeVideo = async (contentIndex: number) => {
    const newContents = [...currentGuideForm.contents];
    const block = newContents[contentIndex].blocks[0];
    if (block?.data.video) {
      const key = block.data.video.key;
      if (key) {
        try { await axios.delete('/api/upload', { data: { key } }); } catch (err) { console.error('Delete video failed', err); }
      }
      delete block.data.video;
      setCurrentGuideForm({ ...currentGuideForm, contents: newContents });
      toast.success('Video removed');
    }
  };

  const openDialog = (guide?: Guide) => {
    if (guide) {
      setEditingGuide(guide);
      setCurrentGuideForm({
        title: guide.title,
        subtitle: guide.subtitle || {},
        highlightedFeatures: guide.highlightedFeatures,
        contents: guide.contents,
        categoryId: guide.categoryId || ''
      });
    } else {
      setEditingGuide(null);
      const emptyTitle: { [lang: string]: string } = {};
      const emptySubtitle: { [lang: string]: string } = {};
      const emptyFeatures: { [lang: string]: string[] } = {};
      languages.forEach(lang => {
        emptyTitle[lang] = '';
        emptySubtitle[lang] = '';
        emptyFeatures[lang] = [];
      });
      setCurrentGuideForm({
        title: emptyTitle,
        subtitle: emptySubtitle,
        highlightedFeatures: emptyFeatures,
        contents: [],
        categoryId: ''
      });
    }
    setIsDialogOpen(true);
  };

  const addContent = () => {
    const emptyContent: GuideContent = {
      _id: Date.now().toString(),
      title: {},
      blocks: []
    };
    languages.forEach(lang => {
      emptyContent.title[lang] = '';
    });
    setCurrentGuideForm({
      ...currentGuideForm,
      contents: [...currentGuideForm.contents, emptyContent]
    });
  };

  const removeContent = (index: number) => {
    const newContents = currentGuideForm.contents.filter((_, i) => i !== index);
    setCurrentGuideForm({ ...currentGuideForm, contents: newContents });
  };

  const addFeature = (lang: string) => {
    if (!currentFeatureInput[lang]?.trim()) return;

    const newFeatures = { ...currentGuideForm.highlightedFeatures };
    if (!newFeatures[lang]) newFeatures[lang] = [];
    newFeatures[lang] = [...newFeatures[lang], currentFeatureInput[lang]];

    setCurrentGuideForm({ ...currentGuideForm, highlightedFeatures: newFeatures });
    setCurrentFeatureInput({ ...currentFeatureInput, [lang]: '' });
  };

  const removeFeature = (lang: string, index: number) => {
    const newFeatures = { ...currentGuideForm.highlightedFeatures };
    newFeatures[lang] = newFeatures[lang].filter((_, i) => i !== index);
    setCurrentGuideForm({ ...currentGuideForm, highlightedFeatures: newFeatures });
  };

  // Background & Warnings handlers
  const handleFileSelect = (file: File) => {
    setUploadedFile(file);
    const url = URL.createObjectURL(file);
    setMediaUrl(url);
  };

  // Upload to Cloudflare R2
  const uploadToR2 = async (file: File, folder: string = 'guides-bg'): Promise<{ url: string; key: string } | null> => {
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

      console.log('Saving with warnings:', warnings);

      // Upload new file if selected
      if (uploadedFile) {
        const result = await uploadToR2(uploadedFile, 'guides-bg');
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
      const payload = {
        bg: {
          type: fileType,
          url: bgUrl,
          key: bgKey
        },
        messages: warnings
      };

      console.log('Sending payload:', payload);
      const response = await axios.patch('/api/guides-bg', payload);
      console.log('Response:', response.data);

      toast.success('Background and messages saved successfully');
      setUploadedFile(null);
    } catch (error) {
      console.error('Error saving background:', error);
      toast.error('Failed to save background');
    } finally {
      setLoading(false);
    }
  };

  const handleAddWarning = () => {
    if (!warningForm.title.english || !warningForm.title.español || !warningForm.text.english || !warningForm.text.español) {
      toast.error('Please fill in all fields');
      return;
    }

    const newId = Math.max(...warnings.map(w => w.id), 0) + 1;
    setWarnings([...warnings, { id: newId, ...warningForm }]);
    setWarningForm({ title: { english: '', español: '' }, text: { english: '', español: '' } });
    setIsAddWarningOpen(false);
    toast.success('Information message added (click Save to persist)');
  };

  const handleDeleteWarning = (id: number) => {
    setWarnings(warnings.filter(w => w.id !== id));
    toast.success('Information message removed (click Save to persist)');
  };

  const handleSubmit = async () => {
    try {
      if (editingGuide) {
        await axios.patch(`/api/guides/${editingGuide._id}`, currentGuideForm);
        toast.success('Guide updated successfully');
      } else {
        await axios.post('/api/guides', currentGuideForm);
        toast.success('Guide created successfully');
      }
      fetchGuides();
      setIsDialogOpen(false);
    } catch (error) {
      console.error('Error saving guide:', error);
      toast.error('Failed to save guide');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this guide?')) return;

    try {
      // Get the guide to find all images
      const guide = guides.find(g => g._id === id);

      // Delete all PDFs (per language) and videos from R2
      if (guide) {
        for (const content of guide.contents) {
          const block = content.blocks[0];
          if (block) {
            // Delete PDFs
            if (block.data.pdfs) {
              for (const lang in block.data.pdfs) {
                const key = block.data.pdfs[lang].key;
                if (key) {
                  try { await axios.delete('/api/upload', { data: { key } }); } catch (error) { console.error('Error deleting pdf', error); }
                }
              }
            }
            // Delete video if exists
            if (block.data.video?.key) {
              try { await axios.delete('/api/upload', { data: { key: block.data.video.key } }); } catch (error) { console.error('Error deleting video', error); }
            }
          }
        }
      }

      // Delete the guide from database
      await axios.delete(`/api/guides/${id}`);
      toast.success('Guide deleted successfully');
      fetchGuides();
    } catch (error) {
      console.error('Error deleting guide:', error);
      toast.error('Failed to delete guide');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold mb-2">Guides Management</h1>
        <p className="text-gray-600">Manage exercise guides, background media, and information messages</p>
      </div>

      <Tabs defaultValue="background" className="w-full">
        <TabsList>
          <TabsTrigger value="background">Background & Warnings</TabsTrigger>
          <TabsTrigger value="guides">Guide Content</TabsTrigger>
        </TabsList>

        {/* BACKGROUND & WARNINGS TAB */}
        <TabsContent value="background">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Phone Preview */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Live Preview</CardTitle>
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

            {/* Right: Upload Form & Warnings */}
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Background Upload</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Media Type</Label>
                    <Select value={fileType} onValueChange={(v) => setFileType(v as 'image' | 'video')}>
                      <SelectTrigger>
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
                    className="w-full"
                    onClick={handleSaveBackground}
                    disabled={loading}
                  >
                    {loading ? 'Saving...' : 'Save Background'}
                  </Button>
                </CardContent>
              </Card>

              {/* Warning Manager */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Information Messages</CardTitle>
                    <Button size="sm" onClick={() => setIsAddWarningOpen(true)}>
                      <MdAdd className="mr-2" /> Add
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {warnings.map((warning) => (
                      <div key={warning.id} className="p-4 border border-green-200 bg-green-50 rounded-lg">
                        <div className="flex items-start gap-3">
                          <MdWarning className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <h4 className="font-semibold mb-1">
                              {previewLang === 'EN' ? warning.title.english : warning.title.español}
                            </h4>
                            <p className="text-sm text-gray-600">
                              {previewLang === 'EN' ? warning.text.english : warning.text.español}
                            </p>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteWarning(warning.id)}
                            >
                              <MdDelete className="w-4 h-4 text-red-600" />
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
        </TabsContent>

        {/* GUIDE CONTENT TAB */}
        <TabsContent value="guides" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Content Guides</h2>
            <Button onClick={() => openDialog()}>
              <MdAdd className="mr-2" /> Add New Guide
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {guides.map((guide) => (
              <Card key={guide._id}>
                <CardHeader>
                  <CardTitle>{guide.title[languages[0]] || 'Untitled'}</CardTitle>
                  {guide.subtitle && guide.subtitle[languages[0]] && (
                    <p className="text-sm text-gray-600 mt-1">{guide.subtitle[languages[0]]}</p>
                  )}
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-gray-600 mb-2">
                    {guide.contents.length} content section{guide.contents.length !== 1 ? 's' : ''}
                  </p>
                  <p className="text-xs text-gray-500 mb-4">
                    Category: {diseases.find(d => d._id === guide.categoryId)?.title[languages[0]] || 'None'}
                  </p>
                  <p className="text-xs text-gray-500 mb-4">
                    Updated: {new Date(guide.updatedAt).toLocaleDateString()}
                  </p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => openDialog(guide)}>
                      <MdEdit className="mr-1" /> Edit
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => handleDelete(guide._id)}>
                      <MdDelete className="mr-1" /> Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Add Warning Dialog */}
      <Dialog open={isAddWarningOpen} onOpenChange={setIsAddWarningOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Add Information Message</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Title (English)</Label>
                <Input
                  value={warningForm.title.english}
                  onChange={(e) => setWarningForm({ ...warningForm, title: { ...warningForm.title, english: e.target.value } })}
                  placeholder="Information title"
                />
              </div>
              <div className="space-y-2">
                <Label>Title (Español)</Label>
                <Input
                  value={warningForm.title.español}
                  onChange={(e) => setWarningForm({ ...warningForm, title: { ...warningForm.title, español: e.target.value } })}
                  placeholder="Título de información"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Text (English)</Label>
              <Textarea
                value={warningForm.text.english}
                onChange={(e) => setWarningForm({ ...warningForm, text: { ...warningForm.text, english: e.target.value } })}
                rows={3}
                placeholder="Enter information message in English"
              />
            </div>
            <div className="space-y-2">
              <Label>Text (Español)</Label>
              <Textarea
                value={warningForm.text.español}
                onChange={(e) => setWarningForm({ ...warningForm, text: { ...warningForm.text, español: e.target.value } })}
                rows={3}
                placeholder="Ingrese mensaje de información en español"
              />
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="outline" onClick={() => setIsAddWarningOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddWarning}>
                Add Message
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Guide Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingGuide ? 'Edit Guide' : 'Create New Guide'}</DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Category Selection */}
            <div className="space-y-2">
              <h3 className="font-semibold text-lg">Category</h3>
              <Label>Select Disease/Pathology Category</Label>
              <Select
                value={currentGuideForm.categoryId}
                onValueChange={(value) => setCurrentGuideForm({ ...currentGuideForm, categoryId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {diseases.map(disease => (
                    <SelectItem key={disease._id} value={disease._id}>
                      {disease.title[languages[0]] || disease.title.english || 'Untitled'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Titles */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Guide Title</h3>
              {languages.map(lang => (
                <div key={lang}>
                  <Label>{lang.charAt(0).toUpperCase() + lang.slice(1)}</Label>
                  <Input
                    value={currentGuideForm.title[lang] || ''}
                    onChange={(e) => setCurrentGuideForm({
                      ...currentGuideForm,
                      title: { ...currentGuideForm.title, [lang]: e.target.value }
                    })}
                    placeholder={`Title in ${lang}`}
                  />
                </div>
              ))}
            </div>

            {/* Subtitles */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Guide Subtitle</h3>
              {languages.map(lang => (
                <div key={lang}>
                  <Label>{lang.charAt(0).toUpperCase() + lang.slice(1)}</Label>
                  <Input
                    value={currentGuideForm.subtitle[lang] || ''}
                    onChange={(e) => setCurrentGuideForm({
                      ...currentGuideForm,
                      subtitle: { ...currentGuideForm.subtitle, [lang]: e.target.value }
                    })}
                    placeholder={`Subtitle in ${lang}`}
                  />
                </div>
              ))}
            </div>

            {/* Highlighted Features */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Highlighted Features</h3>
              {languages.map(lang => (
                <div key={lang} className="space-y-2">
                  <Label>{lang.charAt(0).toUpperCase() + lang.slice(1)}</Label>
                  <div className="flex gap-2">
                    <Input
                      value={currentFeatureInput[lang] || ''}
                      onChange={(e) => setCurrentFeatureInput({ ...currentFeatureInput, [lang]: e.target.value })}
                      placeholder={`Add feature in ${lang}`}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addFeature(lang))}
                    />
                    <Button type="button" onClick={() => addFeature(lang)}>
                      <MdAdd />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(currentGuideForm.highlightedFeatures[lang] || []).map((feature, idx) => (
                      <div key={idx} className="flex items-center gap-1 bg-blue-100 px-3 py-1 rounded-full">
                        <span className="text-sm">{feature}</span>
                        <button
                          type="button"
                          onClick={() => removeFeature(lang, idx)}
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

            {/* Content Sections */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-lg">Content Sections</h3>
                <Button type="button" onClick={addContent}>
                  <MdAdd className="mr-2" /> Add Content Section
                </Button>
              </div>

              {currentGuideForm.contents.map((content, contentIdx) => (
                <Card key={content._id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">Section {contentIdx + 1}</CardTitle>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={() => removeContent(contentIdx)}
                      >
                        <MdDelete />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Section Title */}
                    <div className="space-y-2">
                      <Label className="font-semibold">Section Title</Label>
                      {languages.map(lang => (
                        <div key={lang}>
                          <Label className="text-sm">{lang}</Label>
                          <Input
                            value={content.title[lang] || ''}
                            onChange={(e) => {
                              const newContents = [...currentGuideForm.contents];
                              newContents[contentIdx].title[lang] = e.target.value;
                              setCurrentGuideForm({ ...currentGuideForm, contents: newContents });
                            }}
                            placeholder={`Title in ${lang}`}
                          />
                        </div>
                      ))}
                    </div>

                    {/* PDF Content (Per Language) */}
                    <div className="space-y-4">
                      <Label className="font-semibold">Section PDFs (EN & ES)</Label>
                      {languages.map(lang => {
                        const block = content.blocks[0];
                        const pdfEntry = block?.data.pdfs?.[lang];
                        return (
                          <div key={lang} className="border rounded p-3 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium">{lang.toUpperCase()} PDF</span>
                              {pdfEntry && (
                                <Button
                                  type="button"
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => removePdf(contentIdx, lang)}
                                >
                                  <MdDelete className="mr-1" /> Remove
                                </Button>
                              )}
                            </div>
                            {pdfEntry ? (
                              <div className="space-y-3">
                                <iframe
                                  src={pdfEntry.url}
                                  className="w-full h-72 border rounded"
                                  title={`PDF ${lang} Section ${contentIdx + 1}`}
                                />
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    const input = document.createElement('input');
                                    input.type = 'file';
                                    input.accept = 'application/pdf';
                                    input.onchange = (e) => {
                                      const file = (e.target as HTMLInputElement).files?.[0];
                                      if (file) handlePdfUpload(file, contentIdx, lang);
                                    };
                                    input.click();
                                  }}
                                >
                                  Replace {lang.toUpperCase()} PDF
                                </Button>
                              </div>
                            ) : (
                              <div className="space-y-2">
                                <p className="text-xs text-gray-600">No PDF uploaded for {lang}.</p>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={uploadingPdf}
                                  onClick={() => {
                                    const input = document.createElement('input');
                                    input.type = 'file';
                                    input.accept = 'application/pdf';
                                    input.onchange = (e) => {
                                      const file = (e.target as HTMLInputElement).files?.[0];
                                      if (file) handlePdfUpload(file, contentIdx, lang);
                                    };
                                    input.click();
                                  }}
                                >
                                  <MdAdd className="mr-1" /> Upload {lang.toUpperCase()} PDF
                                </Button>
                                {uploadingPdf && <p className="text-xs text-gray-500">Uploading...</p>}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Video Content (Optional, Single Language) */}
                    <div className="space-y-4">
                      <Label className="font-semibold">Section Video (Optional)</Label>
                      <div className="border rounded p-3 space-y-3">
                        {content.blocks[0]?.data.video ? (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-medium">Video Uploaded</span>
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={() => removeVideo(contentIdx)}
                              >
                                <MdDelete className="mr-1" /> Remove
                              </Button>
                            </div>
                            <video
                              src={content.blocks[0].data.video.url}
                              controls
                              className="w-full h-64 border rounded"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                const input = document.createElement('input');
                                input.type = 'file';
                                input.accept = 'video/*';
                                input.onchange = (e) => {
                                  const file = (e.target as HTMLInputElement).files?.[0];
                                  if (file) handleVideoUpload(file, contentIdx);
                                };
                                input.click();
                              }}
                            >
                              Replace Video
                            </Button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <p className="text-xs text-gray-600">No video uploaded (optional).</p>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={uploadingVideo}
                              onClick={() => {
                                const input = document.createElement('input');
                                input.type = 'file';
                                input.accept = 'video/*';
                                input.onchange = (e) => {
                                  const file = (e.target as HTMLInputElement).files?.[0];
                                  if (file) handleVideoUpload(file, contentIdx);
                                };
                                input.click();
                              }}
                            >
                              <MdAdd className="mr-1" /> Upload Video
                            </Button>
                            {uploadingVideo && <p className="text-xs text-gray-500">Uploading...</p>}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="button" onClick={handleSubmit}>
                {editingGuide ? 'Update' : 'Create'} Guide
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}



export default GuidesControl;
