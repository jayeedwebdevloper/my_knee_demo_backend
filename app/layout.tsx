'use client';

import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider, useAuth } from '@/lib/firebase/AuthContext';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const isAuthPage = pathname.startsWith('/auth/');
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = React.useState(false);

  const ProtectedShell = ({ children }: { children: React.ReactNode }) => {
    const { user, loading } = useAuth();
    const router = useRouter();

    React.useEffect(() => {
      if (!loading && !user) {
        router.replace('/auth/login');
      }
    }, [loading, user, router]);

    if (loading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-[#0A1F44]">
          <div className="flex flex-col items-center gap-3">
            <div className="h-10 w-10 rounded-full border-4 border-[#0A1F44]/20 border-t-[#0A1F44] animate-spin" />
            <p className="text-sm font-medium">Checking session…</p>
          </div>
        </div>
      );
    }

    if (!user) return null;

    return (
      <div className="flex h-screen overflow-hidden">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
          mobileOpen={mobileSidebarOpen}
          onMobileClose={() => setMobileSidebarOpen(false)}
        />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header
            onMobileMenuToggle={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          />
          <main className="flex-1 overflow-auto bg-[#F8FAFC] p-4 sm:p-6 md:p-8">
            {children}
          </main>
        </div>
        <Toaster />
      </div>
    );
  };

  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <AuthProvider>
          {isAuthPage ? (
            <div className="min-h-screen bg-[#F8FAFC]">
              {children}
              <Toaster />
            </div>
          ) : (
            <ProtectedShell>{children}</ProtectedShell>
          )}
        </AuthProvider>
      </body>
    </html>
  );
}
