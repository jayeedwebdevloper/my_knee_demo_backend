'use client';

import React from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MdAdd, MdEdit, MdDelete } from 'react-icons/md';
import { toast } from 'sonner';

interface Language {
  _id: string;
  name: string;
}

export function LanguagesManager() {
  const [languages, setLanguages] = React.useState<Language[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [editingLanguageId, setEditingLanguageId] = React.useState<string | null>(null);
  const [formData, setFormData] = React.useState({ name: '' });

  React.useEffect(() => {
    fetchLanguages();
  }, []);

  const fetchLanguages = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/languages');
      setLanguages(response.data);
    } catch (error) {
      toast.error('Failed to fetch languages');
      console.error('Error fetching languages:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!formData.name || !formData.name.trim()) {
      toast.error('Please enter language name');
      return;
    }

    try {
      await axios.post('/api/languages', {
        name: formData.name
      });

      setFormData({ name: '' });
      setIsAddModalOpen(false);
      toast.success('Language added successfully');
      fetchLanguages();
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || 'Failed to add language';
      toast.error(errorMsg);
      console.error('Error adding language:', error);
    }
  };

  const handleEdit = (language: Language) => {
    setEditingLanguageId(language._id);
    setFormData({
      name: language.name
    });
  };

  const handleUpdate = async () => {
    if (!editingLanguageId) return;

    if (!formData.name || !formData.name.trim()) {
      toast.error('Please enter language name');
      return;
    }

    try {
      await axios.patch(`/api/languages/${editingLanguageId}`, {
        name: formData.name
      });

      setEditingLanguageId(null);
      setFormData({ name: '' });
      toast.success('Language updated successfully');
      fetchLanguages();
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || 'Failed to update language';
      toast.error(errorMsg);
      console.error('Error updating language:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this language?')) {
      return;
    }

    try {
      await axios.delete(`/api/languages/${id}`);
      toast.success('Language deleted successfully');
      fetchLanguages();
    } catch (error) {
      toast.error('Failed to delete language');
      console.error('Error deleting language:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[#0A1F44] mb-2">Languages Manager</h1>
          <p className="text-[#64748B]">Manage available languages for the application</p>
        </div>

        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#10B981] hover:bg-[#0EA472] text-white">
              <MdAdd className="w-4 h-4 mr-2" />
              Add Language
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="text-[#0A1F44]">Add New Language</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="language-name">Language Name</Label>
                <Input
                  id="language-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ name: e.target.value })}
                  placeholder="e.g., english, español, français"
                  className="border-[#E2E8F0]"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setIsAddModalOpen(false)}
                  className="border-[#E2E8F0]"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAdd}
                  className="bg-[#10B981] hover:bg-[#0EA472] text-white"
                >
                  Add Language
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-[#E2E8F0] shadow-sm">
        <CardHeader>
          <CardTitle className="text-[#0A1F44]">Available Languages</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center py-8">
              <p className="text-[#64748B]">Loading languages...</p>
            </div>
          ) : languages.length === 0 ? (
            <div className="flex justify-center items-center py-8">
              <p className="text-[#64748B]">No languages found. Add your first language!</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[#0A1F44]">Language Name</TableHead>
                    <TableHead className="text-[#0A1F44]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {languages.map((language) => (
                    <TableRow key={language._id}>
                      <TableCell className="text-[#0F172A] font-medium">{language.name}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Dialog
                            open={editingLanguageId === language._id}
                            onOpenChange={(open) => {
                              if (!open) {
                                setEditingLanguageId(null);
                                setFormData({ name: '' });
                              }
                            }}
                          >
                            <DialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-[#10B981] hover:text-[#0EA472]"
                                onClick={() => handleEdit(language)}
                              >
                                <MdEdit className="w-4 h-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[500px]">
                              <DialogHeader>
                                <DialogTitle className="text-[#0A1F44]">Edit Language</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                  <Label htmlFor="edit-language-name">Language Name</Label>
                                  <Input
                                    id="edit-language-name"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ name: e.target.value })}
                                    className="border-[#E2E8F0]"
                                  />
                                </div>
                                <div className="flex justify-end gap-3 pt-4">
                                  <Button
                                    variant="outline"
                                    className="border-[#E2E8F0]"
                                    onClick={() => {
                                      setEditingLanguageId(null);
                                      setFormData({ name: '' });
                                    }}
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    onClick={handleUpdate}
                                    className="bg-[#10B981] hover:bg-[#0EA472] text-white"
                                  >
                                    Update Language
                                  </Button>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-[#EF4444] hover:text-[#DC2626]"
                            onClick={() => handleDelete(language._id)}
                          >
                            <MdDelete className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Language Statistics */}
      <Card className="border-[#E2E8F0] shadow-sm">
        <CardContent className="pt-6">
          <div className="text-center">
            <p className="text-3xl text-[#10B981] mb-2">{languages.length}</p>
            <p className="text-[#64748B]">Total Languages</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
