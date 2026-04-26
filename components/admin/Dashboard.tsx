'use client';

import React from 'react';
import axios from 'axios';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ProgressRing } from '@/components/ProgressRing';
import { MdCloud, MdDelete, MdEdit, MdAdd, MdRefresh, MdSave } from 'react-icons/md';
import { AiOutlineDatabase } from 'react-icons/ai';
import { FaGooglePlay, FaApple, FaLink } from 'react-icons/fa';
import { toast } from 'sonner';

interface StorageStats {
  dataSize: string;
  dataSizeBytes: number;
  storageSize: string;
  storageSizeBytes: number;
  indexSize: string;
  indexSizeBytes: number;
  totalUsedSize: string;
  totalUsedSizeBytes: number;
  clusterLimit: string;
  clusterLimitBytes: number;
  remainingStorage: string;
  remainingStorageBytes: number;
  usagePercentage: number;
  collections: number;
  documents: number;
  pathologyCount: number;
  usersCount: number;
  avgObjSize: string;
  dbName: string;
}

interface R2Stats {
  totalSize: string;
  totalSizeBytes: number;
  storageLimit: string;
  storageLimitBytes: number;
  remainingStorage: string;
  remainingStorageBytes: number;
  usagePercentage: number;
  objectCount: number;
}

interface AppLink {
  id: string;
  platform: string;
  url: string;
}

interface AboutApp {
  slogan: {
    english: string;
    español: string;
  };
  links?: AppLink[];
}

export function Dashboard() {
  const [storageStats, setStorageStats] = React.useState<StorageStats | null>(null);
  const [loadingStorage, setLoadingStorage] = React.useState(true);
  const [r2Stats, setR2Stats] = React.useState<R2Stats | null>(null);
  const [loadingR2, setLoadingR2] = React.useState(true);

  const [aboutData, setAboutData] = React.useState<AboutApp>({
    slogan: { english: '', español: '' },
    links: []
  });
  const [loadingAbout, setLoadingAbout] = React.useState(true);
  const [isSaving, setIsSaving] = React.useState(false);
  const [isAddLinkModalOpen, setIsAddLinkModalOpen] = React.useState(false);
  const [editingLinkId, setEditingLinkId] = React.useState<string | null>(null);
  const [linkFormData, setLinkFormData] = React.useState({ platform: '', url: '' });

  // Fetch storage stats
  const fetchStorageStats = async () => {
    try {
      setLoadingStorage(true);
      const response = await axios.get('/api/storage');
      setStorageStats(response.data);
    } catch (error) {
      toast.error('Failed to fetch storage stats');
      console.error('Error fetching storage stats:', error);
    } finally {
      setLoadingStorage(false);
    }
  };

  // Fetch R2 storage stats
  const fetchR2Stats = async () => {
    try {
      setLoadingR2(true);
      const response = await axios.get('/api/r2-stats');
      setR2Stats(response.data);
    } catch (error) {
      toast.error('Failed to fetch R2 storage stats');
      console.error('Error fetching R2 stats:', error);
    } finally {
      setLoadingR2(false);
    }
  };

  // Fetch about app data
  const fetchAboutData = async () => {
    try {
      setLoadingAbout(true);
      const response = await axios.get('/api/about-app');
      if (response.data) {
        setAboutData({
          slogan: response.data.slogan || { english: '', español: '' },
          links: response.data.links || []
        });
      }
    } catch (error) {
      console.error('Error fetching about data:', error);
    } finally {
      setLoadingAbout(false);
    }
  };

  React.useEffect(() => {
    fetchStorageStats();
    fetchR2Stats();
    fetchAboutData();
    // Auto-refresh storage stats every 30 seconds
    const interval = setInterval(fetchStorageStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleSaveSlogan = async () => {
    if (!aboutData.slogan.english || !aboutData.slogan.español) {
      toast.error('Please fill in both English and Spanish slogans');
      return;
    }

    try {
      setIsSaving(true);
      await axios.patch('/api/about-app', {
        slogan: aboutData.slogan
      });
      toast.success('Slogan updated successfully');
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || 'Failed to update slogan';
      toast.error(errorMsg);
      console.error('Error updating slogan:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddLink = async () => {
    if (!linkFormData.platform || !linkFormData.url) {
      toast.error('Please fill in all fields');
      return;
    }

    try {
      await axios.post('/api/about-app/links', linkFormData);
      setLinkFormData({ platform: '', url: '' });
      setIsAddLinkModalOpen(false);
      toast.success('Link added successfully');
      fetchAboutData();
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || 'Failed to add link';
      toast.error(errorMsg);
      console.error('Error adding link:', error);
    }
  };

  const handleEditLink = (link: AppLink) => {
    setEditingLinkId(link.id);
    setLinkFormData({
      platform: link.platform,
      url: link.url
    });
  };

  const handleUpdateLink = async () => {
    if (!editingLinkId) return;

    if (!linkFormData.platform || !linkFormData.url) {
      toast.error('Please fill in all fields');
      return;
    }

    try {
      await axios.patch(`/api/about-app/links/${editingLinkId}`, linkFormData);
      setEditingLinkId(null);
      setLinkFormData({ platform: '', url: '' });
      toast.success('Link updated successfully');
      fetchAboutData();
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || 'Failed to update link';
      toast.error(errorMsg);
      console.error('Error updating link:', error);
    }
  };

  const handleDeleteLink = async (id: string) => {
    if (!confirm('Are you sure you want to delete this link?')) {
      return;
    }

    try {
      await axios.delete(`/api/about-app/links/${id}`);
      toast.success('Link deleted successfully');
      fetchAboutData();
    } catch (error) {
      toast.error('Failed to delete link');
      console.error('Error deleting link:', error);
    }
  };

  const getPlatformIcon = (platform: string) => {
    const lowerPlatform = platform.toLowerCase();
    if (lowerPlatform.includes('google') || lowerPlatform.includes('play')) {
      return <FaGooglePlay className="w-5 h-5 text-[#10B981]" />;
    } else if (lowerPlatform.includes('apple') || lowerPlatform.includes('ios') || lowerPlatform.includes('app store')) {
      return <FaApple className="w-5 h-5 text-[#0A1F44]" />;
    }
    return <FaLink className="w-5 h-5 text-[#64748B]" />;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[#0A1F44] mb-2">Dashboard Overview</h1>
        <p className="text-[#64748B]">Monitor your application's storage and manage key settings</p>
      </div>

      {/* Storage Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* MongoDB Storage */}
        <Card className="border-[#E2E8F0] shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-[#0A1F44]">
                <AiOutlineDatabase className="w-5 h-5 text-[#10B981]" />
                MongoDB Storage
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={fetchStorageStats}
                disabled={loadingStorage}
                className="text-[#64748B] hover:text-[#0A1F44]"
              >
                <MdRefresh className={`w-4 h-4 ${loadingStorage ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loadingStorage ? (
              <div className="flex items-center justify-center py-8">
                <p className="text-[#64748B]">Loading storage stats...</p>
              </div>
            ) : storageStats ? (
              <div className="flex items-center gap-6">
                <ProgressRing percentage={storageStats.usagePercentage} size={120} color="#10B981" />
                <div className="flex-1">
                  <div className="space-y-2">
                    <div>
                      <p className="text-sm text-[#64748B]">Used Space</p>
                      <p className="text-[#0F172A]">{storageStats.totalUsedSize} / {storageStats.clusterLimit}</p>
                    </div>
                    <div>
                      <p className="text-sm text-[#64748B]">Remaining</p>
                      <p className="text-[#0F172A]">{storageStats.remainingStorage}</p>
                    </div>
                    <div className="pt-2 space-y-1 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-[#64748B]">Collections:</span>
                        <span className="text-[#0F172A]">{storageStats.collections}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#64748B]">Documents:</span>
                        <span className="text-[#0F172A]">{storageStats.documents}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#64748B]">Pathology:</span>
                        <span className="text-[#0F172A]">{storageStats.pathologyCount}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[#64748B]">Users:</span>
                        <span className="text-[#0F172A]">{storageStats.usersCount}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center py-8">
                <p className="text-[#EF4444]">Failed to load storage stats</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Cloudflare R2 Storage */}
        <Card className="border-[#E2E8F0] shadow-sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-[#0A1F44]">
                <MdCloud className="w-5 h-5 text-[#10B981]" />
                Cloudflare R2 Storage
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={fetchR2Stats}
                disabled={loadingR2}
                className="text-[#64748B] hover:text-[#0A1F44]"
              >
                <MdRefresh className={`w-4 h-4 ${loadingR2 ? 'animate-spin' : ''}`} />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loadingR2 ? (
              <div className="flex items-center justify-center py-8">
                <p className="text-[#64748B]">Loading R2 stats...</p>
              </div>
            ) : r2Stats ? (
              <div className="flex items-center gap-6">
                <ProgressRing percentage={r2Stats.usagePercentage} size={120} color="#10B981" />
                <div className="flex-1">
                  <div className="space-y-2">
                    <div>
                      <p className="text-sm text-[#64748B]">Used Space</p>
                      <p className="text-[#0F172A]">{r2Stats.totalSize} / {r2Stats.storageLimit}</p>
                    </div>
                    <div>
                      <p className="text-sm text-[#64748B]">Remaining</p>
                      <p className="text-[#0F172A]">{r2Stats.remainingStorage}</p>
                    </div>
                    <div className="pt-2 space-y-1 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-[#64748B]">Objects:</span>
                        <span className="text-[#0F172A]">{r2Stats.objectCount}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center py-8">
                <p className="text-[#EF4444]">Failed to load R2 stats</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Slogan Management */}
      <Card className="border-[#E2E8F0] shadow-sm">
        <CardHeader>
          <CardTitle className="text-[#0A1F44]">App Slogan</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingAbout ? (
            <div className="flex items-center justify-center py-4">
              <p className="text-[#64748B]">Loading...</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="slogan-en">Slogan (English)</Label>
                <Input
                  id="slogan-en"
                  value={aboutData.slogan.english}
                  onChange={(e) => setAboutData({
                    ...aboutData,
                    slogan: { ...aboutData.slogan, english: e.target.value }
                  })}
                  className="border-[#E2E8F0]"
                  placeholder="Enter English slogan"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="slogan-es">Slogan (Spanish)</Label>
                <Input
                  id="slogan-es"
                  value={aboutData.slogan.español}
                  onChange={(e) => setAboutData({
                    ...aboutData,
                    slogan: { ...aboutData.slogan, español: e.target.value }
                  })}
                  className="border-[#E2E8F0]"
                  placeholder="Ingrese el eslogan en español"
                />
              </div>
              <div className="flex justify-end">
                <Button
                  onClick={handleSaveSlogan}
                  disabled={isSaving}
                  className="bg-[#10B981] hover:bg-[#0EA472] text-white"
                >
                  <MdSave className="w-4 h-4 mr-2" />
                  {isSaving ? 'Saving...' : 'Save Slogan'}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* App Links */}
      <Card className="border-[#E2E8F0] shadow-sm">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-[#0A1F44]">App Store Links</CardTitle>
            <Dialog open={isAddLinkModalOpen} onOpenChange={setIsAddLinkModalOpen}>
              <DialogTrigger asChild>
                <Button
                  className="bg-[#10B981] hover:bg-[#0EA472] text-white"
                  size="sm"
                >
                  <MdAdd className="w-4 h-4 mr-2" />
                  Add Link
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle className="text-[#0A1F44]">Add App Store Link</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="link-platform">Platform Name</Label>
                    <Input
                      id="link-platform"
                      value={linkFormData.platform}
                      onChange={(e) => setLinkFormData({ ...linkFormData, platform: e.target.value })}
                      placeholder="e.g., Google Play Store, Apple App Store"
                      className="border-[#E2E8F0]"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="link-url">Store URL</Label>
                    <Input
                      id="link-url"
                      value={linkFormData.url}
                      onChange={(e) => setLinkFormData({ ...linkFormData, url: e.target.value })}
                      placeholder="https://..."
                      className="border-[#E2E8F0]"
                    />
                  </div>
                  <div className="flex justify-end gap-3 pt-4">
                    <Button
                      variant="outline"
                      onClick={() => setIsAddLinkModalOpen(false)}
                      className="border-[#E2E8F0]"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleAddLink}
                      className="bg-[#10B981] hover:bg-[#0EA472] text-white"
                    >
                      Add Link
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {loadingAbout ? (
            <div className="flex items-center justify-center py-4">
              <p className="text-[#64748B]">Loading...</p>
            </div>
          ) : !aboutData.links || aboutData.links.length === 0 ? (
            <div className="flex justify-center items-center py-8">
              <p className="text-[#64748B]">No app store links found. Add your first link!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {aboutData.links.map((link) => (
                <div key={link.id} className="flex items-center gap-4 p-4 border border-[#E2E8F0] rounded-lg">
                  {getPlatformIcon(link.platform)}
                  <div className="flex-1">
                    <p className="text-[#0F172A] font-medium">{link.platform}</p>
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-[#10B981] hover:underline truncate block"
                    >
                      {link.url}
                    </a>
                  </div>
                  <div className="flex gap-2">
                    <Dialog
                      open={editingLinkId === link.id}
                      onOpenChange={(open) => {
                        if (!open) {
                          setEditingLinkId(null);
                          setLinkFormData({ platform: '', url: '' });
                        }
                      }}
                    >
                      <DialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-[#10B981] hover:text-[#0EA472]"
                          onClick={() => handleEditLink(link)}
                        >
                          <MdEdit className="w-4 h-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[500px]">
                        <DialogHeader>
                          <DialogTitle className="text-[#0A1F44]">Edit App Store Link</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label htmlFor="edit-link-platform">Platform Name</Label>
                            <Input
                              id="edit-link-platform"
                              value={linkFormData.platform}
                              onChange={(e) => setLinkFormData({ ...linkFormData, platform: e.target.value })}
                              className="border-[#E2E8F0]"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="edit-link-url">Store URL</Label>
                            <Input
                              id="edit-link-url"
                              value={linkFormData.url}
                              onChange={(e) => setLinkFormData({ ...linkFormData, url: e.target.value })}
                              className="border-[#E2E8F0]"
                            />
                          </div>
                          <div className="flex justify-end gap-3 pt-4">
                            <Button
                              variant="outline"
                              className="border-[#E2E8F0]"
                              onClick={() => {
                                setEditingLinkId(null);
                                setLinkFormData({ platform: '', url: '' });
                              }}
                            >
                              Cancel
                            </Button>
                            <Button
                              onClick={handleUpdateLink}
                              className="bg-[#10B981] hover:bg-[#0EA472] text-white"
                            >
                              Update Link
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-[#EF4444] hover:text-[#DC2626]"
                      onClick={() => handleDeleteLink(link.id)}
                    >
                      <MdDelete className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
