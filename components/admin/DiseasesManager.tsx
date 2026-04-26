'use client';

import React from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MdAdd, MdEdit, MdDelete, MdRemoveRedEye } from 'react-icons/md';
import { toast } from 'sonner';

interface Disease {
  _id: string;
  title: {
    english: string;
    español: string;
  };
}

export function DiseasesManager() {
  const [diseases, setDiseases] = React.useState<Disease[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [editingDiseaseId, setEditingDiseaseId] = React.useState<string | null>(null);
  const [formData, setFormData] = React.useState({ nameEN: '', nameES: '' });

  // Fetch diseases on component mount
  React.useEffect(() => {
    fetchDiseases();
  }, []);

  const fetchDiseases = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/pathology');
      setDiseases(response.data);
    } catch (error) {
      toast.error('Failed to fetch diseases');
      console.error('Error fetching diseases:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!formData.nameEN || !formData.nameES) {
      toast.error('Please fill in all fields');
      return;
    }

    try {
      await axios.post('/api/pathology', {
        title: {
          english: formData.nameEN,
          español: formData.nameES
        }
      });

      setFormData({ nameEN: '', nameES: '' });
      setIsAddModalOpen(false);
      toast.success('Disease added successfully');
      fetchDiseases();
    } catch (error) {
      toast.error('Failed to add disease');
      console.error('Error adding disease:', error);
    }
  };

  const handleEdit = (disease: Disease) => {
    setEditingDiseaseId(disease._id);
    setFormData({
      nameEN: disease.title.english,
      nameES: disease.title.español
    });
  };

  const handleUpdate = async () => {
    if (!editingDiseaseId) return;

    if (!formData.nameEN || !formData.nameES) {
      toast.error('Please fill in all fields');
      return;
    }

    try {
      console.log('Updating disease with:', {
        id: editingDiseaseId,
        title: {
          english: formData.nameEN,
          español: formData.nameES
        }
      });

      await axios.patch(`/api/pathology/${editingDiseaseId}`, {
        title: {
          english: formData.nameEN,
          español: formData.nameES
        }
      });

      setEditingDiseaseId(null);
      setFormData({ nameEN: '', nameES: '' });
      toast.success('Disease updated successfully');
      fetchDiseases();
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || 'Failed to update disease';
      toast.error(errorMsg);
      console.error('Error updating disease:', error.response?.data || error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this disease?')) {
      return;
    }

    try {
      await axios.delete(`/api/pathology/${id}`);
      toast.success('Disease deleted successfully');
      fetchDiseases();
    } catch (error) {
      toast.error('Failed to delete disease');
      console.error('Error deleting disease:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[#0A1F44] mb-2">Diseases Manager</h1>
          <p className="text-[#64748B]">Manage knee-related conditions and injuries</p>
        </div>

        <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#10B981] hover:bg-[#0EA472] text-white">
              <MdAdd className="w-4 h-4 mr-2" />
              Add Disease
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="text-[#0A1F44]">Add New Disease</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="disease-en">Disease Name (English)</Label>
                <Input
                  id="disease-en"
                  value={formData.nameEN}
                  onChange={(e) => setFormData({ ...formData, nameEN: e.target.value })}
                  placeholder="Enter disease name in English"
                  className="border-[#E2E8F0]"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="disease-es">Disease Name (Spanish)</Label>
                <Input
                  id="disease-es"
                  value={formData.nameES}
                  onChange={(e) => setFormData({ ...formData, nameES: e.target.value })}
                  placeholder="Ingrese el nombre de la enfermedad en español"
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
                  Add Disease
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-[#E2E8F0] shadow-sm">
        <CardHeader>
          <CardTitle className="text-[#0A1F44]">All Diseases</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center items-center py-8">
              <p className="text-[#64748B]">Loading diseases...</p>
            </div>
          ) : diseases.length === 0 ? (
            <div className="flex justify-center items-center py-8">
              <p className="text-[#64748B]">No diseases found. Add your first disease!</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-[#0A1F44]">Disease Name (EN)</TableHead>
                    <TableHead className="text-[#0A1F44]">Disease Name (ES)</TableHead>
                    <TableHead className="text-[#0A1F44]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {diseases.map((disease) => (
                    <TableRow key={disease._id}>
                      <TableCell className="text-[#0F172A]">{disease.title.english}</TableCell>
                      <TableCell className="text-[#0F172A]">{disease.title.español}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Dialog
                            open={editingDiseaseId === disease._id}
                            onOpenChange={(open) => {
                              if (!open) {
                                setEditingDiseaseId(null);
                                setFormData({ nameEN: '', nameES: '' });
                              }
                            }}
                          >
                            <DialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-[#10B981] hover:text-[#0EA472]"
                                onClick={() => handleEdit(disease)}
                              >
                                <MdEdit className="w-4 h-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-[500px]">
                              <DialogHeader>
                                <DialogTitle className="text-[#0A1F44]">Edit Disease</DialogTitle>
                              </DialogHeader>
                              <div className="space-y-4 py-4">
                                <div className="space-y-2">
                                  <Label htmlFor="edit-disease-en">Disease Name (English)</Label>
                                  <Input
                                    id="edit-disease-en"
                                    value={formData.nameEN}
                                    onChange={(e) => setFormData({ ...formData, nameEN: e.target.value })}
                                    className="border-[#E2E8F0]"
                                  />
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor="edit-disease-es">Disease Name (Spanish)</Label>
                                  <Input
                                    id="edit-disease-es"
                                    value={formData.nameES}
                                    onChange={(e) => setFormData({ ...formData, nameES: e.target.value })}
                                    className="border-[#E2E8F0]"
                                  />
                                </div>
                                <div className="flex justify-end gap-3 pt-4">
                                  <Button
                                    variant="outline"
                                    className="border-[#E2E8F0]"
                                    onClick={() => {
                                      setEditingDiseaseId(null);
                                      setFormData({ nameEN: '', nameES: '' });
                                    }}
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    onClick={handleUpdate}
                                    className="bg-[#10B981] hover:bg-[#0EA472] text-white"
                                  >
                                    Update Disease
                                  </Button>
                                </div>
                              </div>
                            </DialogContent>
                          </Dialog>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-[#EF4444] hover:text-[#DC2626]"
                            onClick={() => handleDelete(disease._id)}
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
    </div>
  );
}
