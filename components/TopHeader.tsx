'use client';

import React from 'react';
import { Plus } from 'lucide-react';

export type AppView = 'workspace' | 'templates' | 'documents' | 'guide';

interface TopHeaderProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onCreateProject: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'workspace', label: 'Çalışma Masası' },
  { id: 'templates', label: 'Şablonlar' },
  { id: 'documents', label: 'Kaynak Belgeler' },
  { id: 'guide', label: 'Kullanım Kılavuzu' },
];

export default function TopHeader({
  activeView,
  onSelectView,
  onCreateProject,
}: TopHeaderProps) {
  return (
    <header className="no-print sticky top-0 z-30 border-b border-[#E4DDD0] bg-[#FBF9F5]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onSelectView('workspace')}
          className="font-serif text-lg font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 hover:text-[#1E3A8A] transition-colors"
        >
          Okul Proje Asistanı
        </button>

        <nav
          aria-label="Ana gezinme"
          className="hidden md:flex items-center gap-6"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'text-[#1E3A8A] underline decoration-[#1E3A8A] decoration-2 underline-offset-8'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onCreateProject}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#172E6E] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
          >
            <Plus className="h-3.5 w-3.5" />
            Yeni Proje
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <div className="flex md:hidden items-center gap-4 overflow-x-auto border-t border-[#E4DDD0] px-4 py-2">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`text-xs font-medium whitespace-nowrap shrink-0 py-1 ${
                isActive
                  ? 'text-[#1E3A8A] underline decoration-2 underline-offset-4'
                  : 'text-[#57534E]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
