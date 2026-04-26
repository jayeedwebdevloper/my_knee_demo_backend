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

interface Warning {
  id: number;
  titleEN: string;
  titleES: string;
  textEN: string;
  textES: string;
}

export function GuidesControl() {
  const [fileType, setFileType] = React.useState<'image' | 'video'>('image');
  const [uploadedFile, setUploadedFile] = React.useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = React.useState<string>('');
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [previewLang, setPreviewLang] = React.useState<'EN' | 'ES'>('EN');
  const [isAddWarningOpen, setIsAddWarningOpen] = React.useState(false);
  
  const [warnings, setWarnings] = React.useState<Warning[]>([
    {
      id: 1,
      titleEN: 'Follow Instructions Carefully',
      titleES: 'Siga las Instrucciones Cuidadosamente',
      textEN: 'Make sure to follow each exercise guide step by step for optimal results.',
      textES: 'Asegúrese de seguir cada guía de ejercicio paso a paso para obtener resultados óptimos.'
    }
  ]);

  const [warningForm, setWarningForm] = React.useState({
    titleEN: '', titleES: '', textEN: '', textES: ''
  });

  const handleFileSelect = (file: File) => {
    setUploadedFile(file);
    const url = URL.createObjectURL(file);
    setMediaUrl(url);
    toast.success('File uploaded successfully');
  };

  const handleAddWarning = () => {
    if (!warningForm.titleEN || !warningForm.titleES || !warningForm.textEN || !warningForm.textES) {
      toast.error('Please fill in all fields');
      return;
    }
    
    const newId = Math.max(...warnings.map(w => w.id), 0) + 1;
    setWarnings([...warnings, { id: newId, ...warningForm }]);
    setWarningForm({ titleEN: '', titleES: '', textEN: '', textES: '' });
    setIsAddWarningOpen(false);
    toast.success('Warning added successfully');
  };

  const handleDeleteWarning = (id: number) => {
    setWarnings(warnings.filter(w => w.id !== id));
    toast.success('Warning deleted successfully');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[#0A1F44] mb-2">Guides Control</h1>
        <p className="text-[#64748B]">Manage exercise guides background and information messages</p>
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
              <CardTitle className="text-[#0A1F44]">Background MdUpload</CardTitle>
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
                label="MdUpload File"
              />
              
              <Button 
                className="w-full bg-[#10B981] hover:bg-[#0EA472] text-white"
                onClick={() => toast.success('Background saved successfully')}
              >
                Save Background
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
                {warnings.map((warning) => (
                  <div key={warning.id} className="p-4 border border-[#10B981]/20 bg-[#F0FDF4] rounded-lg">
                    <div className="flex items-start gap-3">
                      <MdWarning className="w-5 h-5 text-[#10B981] flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <h4 className="text-[#0F172A] mb-1">
                          {previewLang === 'EN' ? warning.titleEN : warning.titleES}
                        </h4>
                        <p className="text-sm text-[#64748B]">
                          {previewLang === 'EN' ? warning.textEN : warning.textES}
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
