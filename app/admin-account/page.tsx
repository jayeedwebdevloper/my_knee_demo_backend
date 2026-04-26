'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/lib/firebase/AuthContext';
import { auth } from '@/lib/firebase/config';
import {
    updateProfile,
    updateEmail,
    updatePassword,
    reauthenticateWithCredential,
    EmailAuthProvider,
    sendEmailVerification,
} from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export default function AdminAccountPage() {
    const { user, loading } = useAuth();
    const router = useRouter();

    const [displayName, setDisplayName] = useState(user?.displayName || '');
    const [newEmail, setNewEmail] = useState(user?.email || '');
    const [currentPasswordForEmail, setCurrentPasswordForEmail] = useState('');
    const [currentPasswordForPassword, setCurrentPasswordForPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [savingDisplay, setSavingDisplay] = useState(false);
    const [savingEmail, setSavingEmail] = useState(false);
    const [savingPassword, setSavingPassword] = useState(false);

    if (!auth) return null;

    useEffect(() => {
        if (!loading && !user) {
            // Redirect unauthenticated users after initial auth check
            router.replace('/auth/login');
        }
    }, [loading, user, router]);

    useEffect(() => {
        if (user) {
            setDisplayName(user.displayName || '');
            setNewEmail(user.email || '');
        }
    }, [user]);

    const handleUpdateDisplayName = async () => {
        if (!user) return;
        setSavingDisplay(true);
        try {
            await updateProfile(user, { displayName });
            toast.success('Display name updated');
        } catch (error: any) {
            console.error(error);
            toast.error(error?.message || 'Failed to update display name');
        } finally {
            setSavingDisplay(false);
        }
    };

    const handleUpdateEmail = async () => {
        if (!user || !user.email) return;
        if (!currentPasswordForEmail) {
            toast.error('Please enter your current password to change email');
            return;
        }
        setSavingEmail(true);
        try {
            const credential = EmailAuthProvider.credential(user.email, currentPasswordForEmail);
            await reauthenticateWithCredential(user, credential);
            await updateEmail(user, newEmail);
            await sendEmailVerification(user);
            toast.success('Email updated. Verification email sent to new address.');
            setCurrentPasswordForEmail('');
        } catch (error: any) {
            console.error(error);
            toast.error(error?.message || 'Failed to update email');
        } finally {
            setSavingEmail(false);
        }
    };

    const handleUpdatePassword = async () => {
        if (!user || !user.email) return;
        if (!currentPasswordForPassword || !newPassword) {
            toast.error('Please provide current and new passwords');
            return;
        }
        setSavingPassword(true);
        try {
            const credential = EmailAuthProvider.credential(user.email, currentPasswordForPassword);
            await reauthenticateWithCredential(user, credential);
            await updatePassword(user, newPassword);
            toast.success('Password updated');
            setCurrentPasswordForPassword('');
            setNewPassword('');
        } catch (error: any) {
            console.error(error);
            toast.error(error?.message || 'Failed to update password');
        } finally {
            setSavingPassword(false);
        }
    };

    if (loading) {
        return <div className="p-6">Checking session...</div>;
    }

    if (!user) {
        return null;
    }

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-semibold text-[#0A1F44]">Admin Account</h1>
            <p className="text-sm text-[#64748B]">Manage your admin account, email, and password.</p>

            <div className="grid gap-6 md:grid-cols-2">
                <Card className="shadow-sm border border-gray-100">
                    <CardHeader>
                        <CardTitle>Profile</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>Display Name</Label>
                            <Input
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                                placeholder="Admin name"
                            />
                        </div>
                        <Button onClick={handleUpdateDisplayName} disabled={savingDisplay}>
                            {savingDisplay ? 'Saving...' : 'Save Name'}
                        </Button>
                    </CardContent>
                </Card>

                <Card className="shadow-sm border border-gray-100">
                    <CardHeader>
                        <CardTitle>Email</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>New Email</Label>
                            <Input
                                type="email"
                                value={newEmail}
                                onChange={(e) => setNewEmail(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Current Password (for verification)</Label>
                            <Input
                                type="password"
                                value={currentPasswordForEmail}
                                onChange={(e) => setCurrentPasswordForEmail(e.target.value)}
                                placeholder="••••••••"
                            />
                        </div>
                        <Button onClick={handleUpdateEmail} disabled={savingEmail}>
                            {savingEmail ? 'Updating...' : 'Update Email'}
                        </Button>
                    </CardContent>
                </Card>

                <Card className="shadow-sm border border-gray-100">
                    <CardHeader>
                        <CardTitle>Password</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label>Current Password</Label>
                            <Input
                                type="password"
                                value={currentPasswordForPassword}
                                onChange={(e) => setCurrentPasswordForPassword(e.target.value)}
                                placeholder="••••••••"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>New Password</Label>
                            <Input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="••••••••"
                            />
                        </div>
                        <Button onClick={handleUpdatePassword} disabled={savingPassword}>
                            {savingPassword ? 'Updating...' : 'Update Password'}
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
