'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '@/lib/firebase/config';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!auth) return;
        setLoading(true);
        try {
            await sendPasswordResetEmail(auth, email);
            toast.success('Reset email sent. Check your inbox.');
        } catch (error: any) {
            console.error(error);
            toast.error(error?.message || 'Failed to send reset email');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
            <Card className="w-full max-w-md shadow-lg border border-gray-100">
                <CardHeader>
                    <CardTitle className="text-center text-[#0A1F44]">Forgot Password</CardTitle>
                    <p className="text-center text-sm text-[#64748B]">Send a password reset email.</p>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label>Email</Label>
                            <Input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                        <Button type="submit" className="w-full" disabled={loading}>
                            {loading ? 'Sending...' : 'Send reset link'}
                        </Button>
                    </form>
                    <div className="text-center text-sm text-[#64748B] mt-4">
                        <Link href="/auth/login" className="hover:text-[#0A1F44]">Back to login</Link>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
