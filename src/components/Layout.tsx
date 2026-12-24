import type { ReactNode } from 'react';
import { Monitor, Moon, Smartphone, Sun } from 'lucide-react';
import type { AppView, DeviceMode, UserProfile } from '../types';
import { AvatarDisplay } from './AvatarDisplay';
import { GibridLogoMark, StethoscopeMark } from './Icons';

interface LayoutProps {
  user: UserProfile;
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  deviceMode: DeviceMode;
  onToggleDeviceMode: (mode: DeviceMode) => void;
  pendingSubmissionsCount?: number;
  children: ReactNode;
}

export function Layout({
  user,
  currentView,
  onNavigate,
  theme,
  onToggleTheme,
  deviceMode,
  onToggleDeviceMode,
  pendingSubmissionsCount = 0,
  children,
}: LayoutProps) {
  const isAdmin = user.role === 'admin';

  const navLinks: Array<{ id: AppView; label: string }> = [
    { id: 'home', label: 'Bosh sahifa' },
    { id: 'lessons', label: 'Darslar' },
    { id: 'tests', label: 'Testlar' },
    { id: 'certificate', label: 'Sertifikat' },
    { id: 'rating', label: 'Reyting' },
  ];

  const isMobilePreview = deviceMode === 'mobile';

  return (
    <div className="min-h-screen dawn-canvas flex flex-col">
      {/* Persistent Top Header across every view */}
      <header className="sticky top-0 z-30 bg-[#F3F8F6]/85 dark:bg-[#0D1614]/88 backdrop-blur-md border-b border-[#D7E5DF] dark:border-[#21332D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Zone 1: Brand + creator mark dc_azam */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <GibridLogoMark className="w-8 h-8 shrink-0" />
            <span className="font-display text-[17px] font-bold tracking-tight text-[#152520] dark:text-[#EAF3EF] whitespace-nowrap">
              Gibrid kimyo
            </span>
          </button>

          {/* Zone 2: Clean single-line navigation */}
          <nav className="hidden lg:flex items-center gap-6">
            {navLinks.map((link) => {
              const active = currentView === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => onNavigate(link.id)}
                  className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
                    active
                      ? 'text-[#246148] dark:text-[#57B68E] border-[#2F7D5D] dark:border-[#57B68E]'
                      : 'text-[#4A625A] dark:text-[#98B2A8] border-transparent hover:text-[#152520] dark:hover:text-[#EAF3EF]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single compact action/profile */}
          <div className="flex items-center gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  currentView === 'admin'
                    ? 'bg-[#246148] text-white dark:bg-[#57B68E] dark:text-[#0C1713]'
                    : 'bg-[#2F7D5D] text-white hover:bg-[#246148] dark:bg-[#3E9A74] dark:hover:bg-[#348563]'
                }`}
              >
                Admin{pendingSubmissionsCount > 0 ? ` (${pendingSubmissionsCount})` : ''}
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              aria-label="Profil va sozlamalar"
              className="inline-flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full border border-[#CBE0D6] dark:border-[#2A4038] bg-white/80 dark:bg-[#15221E] hover:bg-white dark:hover:bg-[#1B2C26] transition-colors shrink-0"
            >
              <AvatarDisplay
                preset={user.avatarPreset}
                customAvatarId={user.customAvatarId}
                alt={`${user.firstName} ${user.lastName}`}
                sizeClass="w-7 h-7"
              />
              <span className="hidden sm:inline text-xs font-medium text-[#1D322B] dark:text-[#E2EEE9] max-w-[110px] truncate whitespace-nowrap">
                {user.firstName}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Secondary workspace utility strip (creator badge, theme toggle, mobile/desktop view switch) */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 pt-3 pb-1 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#4F665E] dark:text-[#96B0A6]">
          <span className="inline-flex items-center gap-1.5 font-mono text-[#2A423A] dark:text-[#CBE0D6]">
            <StethoscopeMark className="w-3.5 h-3.5 text-[#2F7D5D] dark:text-[#57B68E]" />
            dc_azam
          </span>
          <span aria-hidden="true">·</span>
          <span>{user.role === 'admin' ? 'O‘qituvchi boshqaruv rejimi' : user.groupName}</span>
          {currentView !== 'home' && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="text-[#2F7D5D] dark:text-[#57B68E] font-medium hover:underline whitespace-nowrap"
              >
                Bosh sahifaga qaytish
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:inline-flex items-center p-0.5 rounded-lg bg-[#E4EFEA] dark:bg-[#172520] border border-[#CFE0D6] dark:border-[#243831]">
            <button
              type="button"
              onClick={() => onToggleDeviceMode('desktop')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                deviceMode === 'desktop'
                  ? 'bg-white dark:bg-[#233730] text-[#152520] dark:text-[#EAF3EF] shadow-xs'
                  : 'text-[#4F665E] dark:text-[#8CA89D] hover:text-[#152520] dark:hover:text-[#EAF3EF]'
              }`}
              title="Kompyuter ko‘rinishi"
            >
              <Monitor className="w-3.5 h-3.5" />
              Kompyuter
            </button>
            <button
              type="button"
              onClick={() => onToggleDeviceMode('mobile')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                deviceMode === 'mobile'
                  ? 'bg-white dark:bg-[#233730] text-[#152520] dark:text-[#EAF3EF] shadow-xs'
                  : 'text-[#4F665E] dark:text-[#8CA89D] hover:text-[#152520] dark:hover:text-[#EAF3EF]'
              }`}
              title="Mobil ko‘rinishi"
            >
              <Smartphone className="w-3.5 h-3.5" />
              Mobil
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-[#CFE0D6] dark:border-[#243831] bg-white/80 dark:bg-[#172520] text-[#273E36] dark:text-[#D5E6DF] hover:bg-white dark:hover:bg-[#1F312B] transition-colors whitespace-nowrap"
          >
            {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {theme === 'dark' ? 'Yorug‘' : 'Tungi'}
          </button>
        </div>
      </div>

      {/* Main Content Container (supports explicit Mobile preview shell on desktop) */}
      <main
        className={`flex-1 w-full mx-auto px-4 sm:px-6 py-4 sm:py-6 pb-20 lg:pb-10 transition-all ${
          isMobilePreview
            ? 'max-w-[430px] my-3 rounded-[28px] border-2 border-[#B9D1C6] dark:border-[#2B433B] bg-[#F6FAF8]/90 dark:bg-[#101B18]/95 shadow-lg overflow-x-hidden'
            : 'max-w-7xl'
        }`}
      >
        {children}
      </main>

      {/* Compact Mobile Bottom Navigation (visible below lg) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-[#111C18]/95 backdrop-blur-md border-t border-[#D4E3DC] dark:border-[#233630] px-2 py-1.5 flex items-center justify-around">
        {navLinks.map((link) => {
          const active = currentView === link.id;
          return (
            <button
              key={link.id}
              type="button"
              onClick={() => onNavigate(link.id)}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'text-[#246148] dark:text-[#57B68E] bg-[#E6F2EC] dark:bg-[#1C3028]'
                  : 'text-[#556E65] dark:text-[#8CA89D]'
              }`}
            >
              {link.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
