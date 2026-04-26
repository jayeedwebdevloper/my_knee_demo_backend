'use client';

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PhoneMockup } from '@/components/PhoneMockup';
import { FileUploader } from '@/components/FileUploader';
import { LanguageToggle } from '@/components/LanguageToggle';
import { ImageWithFallback } from '@/components/figma/ImageWithFallback';
import { MdAdd, MdDelete, MdFormatBold, MdFormatListBulleted } from 'react-icons/md';
import { FaLinkedin } from 'react-icons/fa';
import { FiActivity } from 'react-icons/fi';
import { toast } from 'sonner';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { TextStyle } from '@tiptap/extension-text-style';
import { Color } from '@tiptap/extension-color';
import axios from 'axios';

interface RichTextEditorProps {
  content: string;
  onChange: (html: string) => void;
  label: string;
}

function RichTextEditor({ content, onChange, label }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [StarterKit, TextStyle, Color],
    content: content,
    immediatelyRender: false,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  // Sync editor with backend-provided content when it changes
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
        <div className="flex gap-1 p-2 border-b bg-gray-50">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={editor.isActive('bold') ? 'bg-gray-200' : ''}
          >
            <MdFormatBold />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={editor.isActive('bulletList') ? 'bg-gray-200' : ''}
          >
            <MdFormatListBulleted />
          </Button>
          <Input
            type="color"
            className="w-10 h-8 p-1"
            onChange={(e) => editor.chain().focus().setColor(e.target.value).run()}
            title="Text Color"
          />
        </div>
        <EditorContent
          editor={editor}
          className="prose max-w-none p-4 min-h-[150px] [&_.ProseMirror]:outline-none [&_.ProseMirror_ul]:list-disc [&_.ProseMirror_ul]:pl-6 [&_.ProseMirror_ol]:list-decimal [&_.ProseMirror_ol]:pl-6 [&_.ProseMirror_li]:ml-2"
        />
      </div>
    </div>
  );
}

export function AboutControl() {
  const [fileType, setFileType] = React.useState<'image' | 'video'>('image');
  const [uploadedFile, setUploadedFile] = React.useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = React.useState<string>('');
  const [mediaKey, setMediaKey] = React.useState<string>('');
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [previewLang, setPreviewLang] = React.useState<'EN' | 'ES'>('EN');
  const [profilePhoto, setProfilePhoto] = React.useState<File | null>(null);
  const [photoUrl, setPhotoUrl] = React.useState<string>('');
  const [photoKey, setPhotoKey] = React.useState<string>('');
  const [loading, setLoading] = React.useState(false);

  const [profileForm, setProfileForm] = React.useState({
    nameEN: '',
    nameES: '',
    designationEN: '',
    designationES: '',
    certificateEN: '',
    certificateES: '',
    levelEN: '',
    levelES: '',
    aboutEN: '',
    aboutES: '',
    credentials: [] as Array<{ english: string; español: string }>,
    linkedIn: '',
    strava: '',
    garmin: ''
  });

  const [missionEN, setMissionEN] = React.useState('');
  const [missionES, setMissionES] = React.useState('');
  const [newCredential, setNewCredential] = React.useState({ english: '', español: '' });

  // (warnings removed)

  // Fetch data from backend
  React.useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get('/api/about-app');
        const data = response.data;

        if (data.author) {
          setProfileForm({
            nameEN: data.author.name?.english || '',
            nameES: data.author.name?.español || '',
            designationEN: data.author.designation?.english || '',
            designationES: data.author.designation?.español || '',
            certificateEN: data.author.certificate?.english || '',
            certificateES: data.author.certificate?.español || '',
            levelEN: data.author.level?.english || '',
            levelES: data.author.level?.español || '',
            aboutEN: data.author.about?.english || '',
            aboutES: data.author.about?.español || '',
            credentials: data.author.credentials || [],
            linkedIn: data.author.linkedIn || '',
            strava: data.author.strava || '',
            garmin: data.author.garmin || ''
          });
          if (data.author.photoUrl) {
            setPhotoUrl(data.author.photoUrl);
            setPhotoKey(data.author.photoKey || '');
          }
        }

        if (data.mission) {
          setMissionEN(data.mission.english || '');
          setMissionES(data.mission.español || '');
        }

        // warnings removed

        if (data.bg) {
          setFileType(data.bg.type || 'image');
          if (data.bg.url) {
            setMediaUrl(data.bg.url);
            setMediaKey(data.bg.key || '');
          }
        }
      } catch (error) {
        console.error('Error fetching about data:', error);
        toast.error('Failed to load data');
      }
    };

    fetchData();
  }, []);

  // Upload to Cloudflare R2
  const uploadToR2 = async (file: File, folder: string = 'about'): Promise<{ url: string; key: string } | null> => {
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
        const result = await uploadToR2(uploadedFile, 'about-bg');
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
      }

      // Update MongoDB
      await axios.patch('/api/about-app', {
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

  // Save Profile
  const handleSaveProfile = async () => {
    try {
      setLoading(true);
      let authorPhotoUrl = photoUrl;
      let authorPhotoKey = photoKey;

      // Upload new photo if selected
      if (profilePhoto) {
        const result = await uploadToR2(profilePhoto, 'author-photos');
        if (!result) {
          setLoading(false);
          return;
        }
        authorPhotoUrl = result.url;
        authorPhotoKey = result.key;

        // Delete old photo from R2
        if (photoKey) {
          await deleteFromR2(photoKey);
        }

        setPhotoKey(authorPhotoKey);
        setPhotoUrl(authorPhotoUrl);
      }

      // Update MongoDB
      await axios.patch('/api/about-app', {
        author: {
          name: { english: profileForm.nameEN, español: profileForm.nameES },
          designation: { english: profileForm.designationEN, español: profileForm.designationES },
          certificate: { english: profileForm.certificateEN, español: profileForm.certificateES },
          level: { english: profileForm.levelEN, español: profileForm.levelES },
          about: { english: profileForm.aboutEN, español: profileForm.aboutES },
          credentials: profileForm.credentials,
          linkedIn: profileForm.linkedIn,
          strava: profileForm.strava,
          garmin: profileForm.garmin,
          photoUrl: authorPhotoUrl,
          photoKey: authorPhotoKey
        }
      });

      toast.success('Profile saved successfully');
      setProfilePhoto(null);
    } catch (error) {
      console.error('Error saving profile:', error);
      toast.error('Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  // Save Mission
  const handleSaveMission = async () => {
    try {
      setLoading(true);
      await axios.patch('/api/about-app', {
        mission: {
          english: missionEN,
          español: missionES
        }
      });
      toast.success('Mission statement saved successfully');
    } catch (error) {
      console.error('Error saving mission:', error);
      toast.error('Failed to save mission');
    } finally {
      setLoading(false);
    }
  };

  // Save Warnings
  // (warnings save removed)

  const handleFileSelect = (file: File) => {
    setUploadedFile(file);
    const url = URL.createObjectURL(file);
    setMediaUrl(url);
  };

  const handlePhotoSelect = (file: File) => {
    setProfilePhoto(file);
    const url = URL.createObjectURL(file);
    setPhotoUrl(url);
  };

  const handleAddCredential = () => {
    if (!newCredential.english.trim() || !newCredential.español.trim()) {
      toast.error('Please fill both English and Spanish fields');
      return;
    }
    setProfileForm({
      ...profileForm,
      credentials: [...profileForm.credentials, newCredential]
    });
    setNewCredential({ english: '', español: '' });
    toast.success('Credential added');
  };

  const handleRemoveCredential = (index: number) => {
    setProfileForm({
      ...profileForm,
      credentials: profileForm.credentials.filter((_, i) => i !== index)
    });
    toast.success('Credential removed');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[#0A1F44] mb-2">About Control</h1>
        <p className="text-[#64748B]">Manage about page content and professional profile</p>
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

      {/* Profile Information */}
      <Card className="border-[#E2E8F0] shadow-sm">
        <CardHeader>
          <CardTitle className="text-[#0A1F44]">Professional Profile</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Photo Upload */}
          <div className="flex items-start gap-6">
            <div className="shrink-0">
              {photoUrl ? (
                <ImageWithFallback src={photoUrl} alt="Profile" className="w-32 h-32 rounded-full object-cover border-4 border-[#10B981]" />
              ) : (
                <div className="w-32 h-32 rounded-full bg-[#F1F5F9] flex items-center justify-center border-4 border-[#E2E8F0]">
                  <FiActivity className="w-12 h-12 text-[#64748B]" />
                </div>
              )}
            </div>
            <div className="w-64">
              <FileUploader
                accept="image/*"
                onFileSelect={handlePhotoSelect}
                currentFile={profilePhoto}
                label="Profile Photo"
              />
            </div>
          </div>

          {/* Name Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Name (EN)</Label>
              <Input
                value={profileForm.nameEN}
                onChange={(e) => setProfileForm({ ...profileForm, nameEN: e.target.value })}
                className="border-[#E2E8F0]"
              />
            </div>
            <div className="space-y-2">
              <Label>Name (ES)</Label>
              <Input
                value={profileForm.nameES}
                onChange={(e) => setProfileForm({ ...profileForm, nameES: e.target.value })}
                className="border-[#E2E8F0]"
              />
            </div>
          </div>

          {/* Designation */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Designation (EN)</Label>
              <Input
                value={profileForm.designationEN}
                onChange={(e) => setProfileForm({ ...profileForm, designationEN: e.target.value })}
                className="border-[#E2E8F0]"
              />
            </div>
            <div className="space-y-2">
              <Label>Designation (ES)</Label>
              <Input
                value={profileForm.designationES}
                onChange={(e) => setProfileForm({ ...profileForm, designationES: e.target.value })}
                className="border-[#E2E8F0]"
              />
            </div>
          </div>

          {/* Certificate Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Certificate Type (EN)</Label>
              <Input
                value={profileForm.certificateEN}
                onChange={(e) => setProfileForm({ ...profileForm, certificateEN: e.target.value })}
                className="border-[#E2E8F0]"
              />
            </div>
            <div className="space-y-2">
              <Label>Certificate Type (ES)</Label>
              <Input
                value={profileForm.certificateES}
                onChange={(e) => setProfileForm({ ...profileForm, certificateES: e.target.value })}
                className="border-[#E2E8F0]"
              />
            </div>
          </div>

          {/* Level */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Level (EN)</Label>
              <Input
                value={profileForm.levelEN}
                onChange={(e) => setProfileForm({ ...profileForm, levelEN: e.target.value })}
                className="border-[#E2E8F0]"
              />
            </div>
            <div className="space-y-2">
              <Label>Level (ES)</Label>
              <Input
                value={profileForm.levelES}
                onChange={(e) => setProfileForm({ ...profileForm, levelES: e.target.value })}
                className="border-[#E2E8F0]"
              />
            </div>
          </div>

          {/* About Yourself */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <RichTextEditor
              content={profileForm.aboutEN}
              onChange={(html) => setProfileForm({ ...profileForm, aboutEN: html })}
              label="About Yourself (EN)"
            />
            <RichTextEditor
              content={profileForm.aboutES}
              onChange={(html) => setProfileForm({ ...profileForm, aboutES: html })}
              label="About Yourself (ES)"
            />
          </div>

          {/* Credentials */}
          <div className="space-y-3">
            <Label>Credentials (English & Spanish)</Label>
            <div className="space-y-2">
              {profileForm.credentials.map((cred, index) => (
                <div key={index} className="flex items-center gap-2 p-3 border border-[#E2E8F0] rounded-lg">
                  <div className="flex-1 space-y-1">
                    <p className="text-[#0F172A] text-sm"><strong>EN:</strong> {cred.english}</p>
                    <p className="text-[#64748B] text-sm"><strong>ES:</strong> {cred.español}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveCredential(index)}
                    className="text-[#EF4444] hover:text-[#DC2626]"
                  >
                    <MdDelete className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <Input
                value={newCredential.english}
                onChange={(e) => setNewCredential({ ...newCredential, english: e.target.value })}
                placeholder="Add credential (English)"
                className="border-[#E2E8F0]"
              />
              <Input
                value={newCredential.español}
                onChange={(e) => setNewCredential({ ...newCredential, español: e.target.value })}
                placeholder="Add credential (Spanish)"
                className="border-[#E2E8F0]"
              />
            </div>
            <Button
              onClick={handleAddCredential}
              className="w-full bg-[#10B981] hover:bg-[#0EA472] text-white"
            >
              <MdAdd className="w-4 h-4 mr-2" /> Add Credential
            </Button>
          </div>

          {/* Social Links */}
          <div className="space-y-3">
            <Label>Professional Links</Label>
            <div className="space-y-3">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <FaLinkedin className="w-4 h-4 text-[#0A66C2]" />
                  <Label>LinkedIn</Label>
                </div>
                <Input
                  value={profileForm.linkedIn}
                  onChange={(e) => setProfileForm({ ...profileForm, linkedIn: e.target.value })}
                  placeholder="LinkedIn profile URL"
                  className="border-[#E2E8F0]"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <FiActivity className="w-4 h-4 text-[#FC4C02]" />
                  <Label>Strava</Label>
                </div>
                <Input
                  value={profileForm.strava}
                  onChange={(e) => setProfileForm({ ...profileForm, strava: e.target.value })}
                  placeholder="Strava profile URL"
                  className="border-[#E2E8F0]"
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <FiActivity className="w-4 h-4 text-[#007CC3]" />
                  <Label>Garmin</Label>
                </div>
                <Input
                  value={profileForm.garmin}
                  onChange={(e) => setProfileForm({ ...profileForm, garmin: e.target.value })}
                  placeholder="Garmin profile URL"
                  className="border-[#E2E8F0]"
                />
              </div>
            </div>
          </div>

          <Button
            className="w-full bg-[#10B981] hover:bg-[#0EA472] text-white"
            onClick={handleSaveProfile}
            disabled={loading}
          >
            {loading ? 'Saving...' : 'Save Profile'}
          </Button>
        </CardContent>
      </Card>

      {/* Our Mission */}
      <Card className="border-[#E2E8F0] shadow-sm">
        <CardHeader>
          <CardTitle className="text-[#0A1F44]">Our Mission Statement</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Mission (EN)</Label>
            <Textarea
              value={missionEN}
              onChange={(e) => setMissionEN(e.target.value)}
              className="border-[#E2E8F0]"
              rows={4}
              placeholder="Enter mission statement in English"
            />
          </div>
          <div className="space-y-2">
            <Label>Mission (ES)</Label>
            <Textarea
              value={missionES}
              onChange={(e) => setMissionES(e.target.value)}
              className="border-[#E2E8F0]"
              rows={4}
              placeholder="Ingrese la declaración de misión en español"
            />
          </div>
          <Button
            className="w-full bg-[#10B981] hover:bg-[#0EA472] text-white"
            onClick={handleSaveMission}
            disabled={loading}
          >
            {loading ? 'Saving...' : 'Save Mission'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
