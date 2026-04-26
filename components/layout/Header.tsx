import React from 'react';
import { FiMenu } from 'react-icons/fi';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { Button } from '../ui/button';
import { useAuth } from '@/lib/firebase/AuthContext';

interface HeaderProps {
  onMobileMenuToggle: () => void;
}

export function Header({ onMobileMenuToggle }: HeaderProps) {
  const { user, signOut } = useAuth();
  const displayName = user?.displayName || 'Admin User';
  const email = user?.email || '';

  return (
    <header className="h-14 sm:h-16 bg-white border-b border-[#E2E8F0] flex items-center justify-between px-4 sm:px-6 md:px-8">
      {/* Mobile Menu Button */}
      <button
        onClick={onMobileMenuToggle}
        className="lg:hidden p-2 -ml-2 text-[#0A1F44] hover:bg-gray-100 rounded-lg transition-colors"
        aria-label="Toggle menu"
      >
        <FiMenu className="w-6 h-6" />
      </button>

      <div className="flex items-center gap-4">
        <h2 className="text-[#0A1F44] text-sm sm:text-base md:text-lg">Admin Dashboard</h2>
      </div>

      <div className="flex items-center gap-3 sm:gap-6">
        {/* Admin Avatar */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="text-right hidden sm:block">
            <p className="text-sm text-[#0F172A]">{displayName}</p>
            <p className="text-xs text-[#64748B] truncate max-w-[180px]">{email}</p>
          </div>
          <Avatar className="h-8 w-8 sm:h-10 sm:w-10 border-2 border-[#10B981]">
            <AvatarImage src="" alt="Admin" />
            <AvatarFallback className="bg-[#10B981] text-white text-xs sm:text-sm">
              {displayName.slice(0, 2).toUpperCase() || 'AD'}
            </AvatarFallback>
          </Avatar>
          <Button variant="outline" size="sm" onClick={signOut} className="hidden sm:inline-flex">
            Logout
          </Button>
        </div>
      </div>
    </header>
  );
}
