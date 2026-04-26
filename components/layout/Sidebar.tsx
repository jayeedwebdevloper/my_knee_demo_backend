'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MdDashboard, MdHome, MdSettings, MdInfo, MdLanguage, MdGavel, MdPrivacyTip, MdImage } from 'react-icons/md';
import { FaStethoscope, FaBook, FaLink, FaChevronLeft, FaChevronRight } from 'react-icons/fa';
import { FiActivity } from 'react-icons/fi';
import { GiProgression } from 'react-icons/gi';
import { cn } from '../ui/utils';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

const menuItems = [
  { id: 'dashboard', label: 'Dashboard', icon: MdDashboard, href: '/' },
  { id: 'diseases', label: 'Diseases', icon: FaStethoscope, href: '/diseases' },
  { id: 'home-control', label: 'Home Control', icon: MdHome, href: '/home-control' },
  { id: 'guides-control', label: 'Guides Control', icon: FaBook, href: '/guides-control' },
  { id: 'phase-control', label: 'Phase Training', icon: GiProgression, href: '/phase-control' },
  { id: 'tracking-control', label: 'Tracking Control', icon: FiActivity, href: '/tracking-control' },
  { id: 'settings-control', label: 'Settings Control', icon: MdSettings, href: '/settings-control' },
  { id: 'about-control', label: 'About Control', icon: MdInfo, href: '/about-control' },
  { id: 'privacy-policy', label: 'Privacy Policy', icon: MdPrivacyTip, href: '/privacy-policy' },
  { id: 'terms-conditions', label: 'Terms & Conditions', icon: MdGavel, href: '/terms-conditions' },
  { id: 'auth-bg-control', label: 'Auth Background', icon: MdImage, href: '/auth-bg-control' },
  { id: 'app-links', label: 'App Links', icon: FaLink, href: '/app-links' },
  { id: 'languages', label: 'Languages', icon: MdLanguage, href: '/languages' },
  { id: 'admin-account', label: 'Admin Account', icon: MdSettings, href: '/admin-account' },
];

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onMobileClose }: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onMobileClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "bg-[#0A1F44] text-white flex flex-col transition-all duration-300 relative z-50",
          // Desktop behavior
          "hidden lg:flex",
          collapsed ? "lg:w-20" : "lg:w-64",
          // Mobile behavior
          "fixed lg:relative inset-y-0 left-0",
          mobileOpen ? "flex w-64" : "hidden lg:flex"
        )}
        style={{ height: '100vh' }}
      >
        {/* Logo */}
        <div className="p-6 border-b border-white/10">
          {!collapsed ? (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#10B981] flex items-center justify-center">
                <FiActivity className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-white">MyKnee</h1>
                <p className="text-xs text-white/60">Admin Panel</p>
              </div>
            </div>
          ) : (
            <div className="w-10 h-10 rounded-lg bg-[#10B981] flex items-center justify-center mx-auto">
              <FiActivity className="w-6 h-6" />
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 overflow-y-auto">
          <ul className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;

              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors",
                      "hover:bg-white/10",
                      isActive && "bg-[#10B981]/20 text-[#10B981]",
                      collapsed && "justify-center"
                    )}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon className={cn("w-5 h-5 shrink-0", isActive && "text-[#10B981]")} />
                    {!collapsed && <span>{item.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Collapse Toggle - Desktop only */}
        <button
          onClick={onToggleCollapse}
          className="hidden lg:flex absolute -right-3 top-24 w-6 h-6 bg-[#10B981] rounded-full items-center justify-center text-white hover:bg-[#0EA472] transition-colors shadow-lg"
        >
          {collapsed ? <FaChevronRight className="w-4 h-4" /> : <FaChevronLeft className="w-4 h-4" />}
        </button>
      </aside>
    </>
  );
}
