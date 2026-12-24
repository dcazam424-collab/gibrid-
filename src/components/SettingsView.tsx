import { useState, type ChangeEvent } from 'react';
import { LogOut, Monitor, Moon, Smartphone, Sun, Upload } from 'lucide-react';
import { AVATAR_PRESETS } from '../data/assets';
import { saveMediaBlob } from '../store/idb';
import type { AvatarPresetId, DeviceMode, UserProfile } from '../types';
import { AvatarDisplay } from './AvatarDisplay';

interface SettingsViewProps {
  user: UserProfile;
  theme: 'light' | 'dark';
  deviceMode: DeviceMode;
  onUpdateUser: (next: UserProfile) => void;
  onToggleTheme: () => void;
  onToggleDeviceMode: (mode: DeviceMode) => void;
  onLogout: () => void;
}

export function SettingsView({
  user,
  theme,
  deviceMode,
  onUpdateUser,
  onToggleTheme,
  onToggleDeviceMode,
  onLogout,
}: SettingsViewProps) {
  const [savedMsg, setSavedMsg] = useState('');

  function flashSaved(msg: string) {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(''), 2500);
  }

  function handlePresetSelect(preset: AvatarPresetId) {
    onUpdateUser({ ...user, avatarPreset: preset });
    flashSaved('Avatar yangilandi.');
  }

  async function handleCustomPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const key = `avatar-${user.id}-${Date.now()}`;
    await saveMediaBlob(key, file);
    onUpdateUser({ ...user, avatarPreset: 'custom', customAvatarId: key });
    flashSaved('Shaxsiy rasm yuklandi va saqlandi.');
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#152520] dark:text-[#EAF3EF]">
          Profil va sozlamalar
        </h1>
        <p className="mt-1 text-sm text-[#4F665E] dark:text-[#98B2A8]">
          Avataringizni almashtiring, shaxsiy rasm yuklang yoki ko‘rinish rejimini sozlang.
        </p>
      </div>

      {/* Current profile card */}
      <div className="bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-4">
          <AvatarDisplay
            preset={user.avatarPreset}
            customAvatarId={user.customAvatarId}
            alt={`${user.firstName} ${user.lastName}`}
            sizeClass="w-16 h-16"
          />
          <div>
            <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
              {user.firstName} {user.lastName}
            </h2>
            <p className="text-xs text-[#5A736A] dark:text-[#8CA89D]">
              {user.role === 'admin' ? 'O‘qituvchi (Admin)' : `O‘quvchi · ${user.groupName}`}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[#E6EFEA] dark:border-[#20322C]">
          <p className="text-xs font-medium text-[#2F463E] dark:text-[#C5DAD2] mb-3">
            Tayyor avatarlar (3 xil)
          </p>
          <div className="grid grid-cols-3 gap-3">
            {AVATAR_PRESETS.map((preset) => {
              const active = user.avatarPreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePresetSelect(preset.id)}
                  className={`p-3 rounded-xl border text-center transition-colors ${
                    active
                      ? 'border-[#2F7D5D] bg-[#E5F2EC] dark:border-[#57B68E] dark:bg-[#1E362D]'
                      : 'border-[#DCE7E2] bg-[#F7FAF9] dark:border-[#263A33] dark:bg-[#101A16] hover:border-[#9CC0B1]'
                  }`}
                >
                  <img
                    src={preset.src}
                    alt={preset.label}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 mx-auto rounded-full object-cover"
                  />
                  <span className="mt-2 block text-xs font-medium text-[#243932] dark:text-[#D5E6DF]">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-4 border-t border-[#E6EFEA] dark:border-[#20322C] flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-[#152520] dark:text-[#EAF3EF]">
              Shaxsiy rasm yuklash
            </p>
            <p className="text-xs text-[#5B736A] dark:text-[#8CA89D]">
              JPG yoki PNG rasm avatar o‘rnida ko‘rsatiladi.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2F7D5D] hover:bg-[#25654B] text-white text-xs font-medium cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5" />
            Rasm tanlash
            <input
              type="file"
              accept="image/*"
              onChange={handleCustomPhoto}
              className="hidden"
            />
          </label>
        </div>

        {savedMsg && (
          <p className="text-xs font-medium text-[#246148] dark:text-[#57B68E]">{savedMsg}</p>
        )}
      </div>

      {/* Appearance & Layout */}
      <div className="bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#152520] dark:text-[#EAF3EF]">
              Yorug‘ / Tungi rejim
            </p>
            <p className="text-xs text-[#5B736A] dark:text-[#8CA89D]">
              Hozirgi holat: {theme === 'dark' ? 'Tungi' : 'Yorug‘'}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#CBE0D6] dark:border-[#2A4038] bg-[#F5FAF8] dark:bg-[#0F1916] text-xs font-medium text-[#1E352D] dark:text-[#DCEAE4]"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            Almashtirish
          </button>
        </div>

        <div className="pt-4 border-t border-[#E6EFEA] dark:border-[#20322C] flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#152520] dark:text-[#EAF3EF]">
              Ekran ko‘rinishi
            </p>
            <p className="text-xs text-[#5B736A] dark:text-[#8CA89D]">
              Kompyuter yoki mobil o‘lchamda ko‘rish
            </p>
          </div>
          <div className="inline-flex items-center p-1 rounded-xl bg-[#E8F1ED] dark:bg-[#182722]">
            <button
              type="button"
              onClick={() => onToggleDeviceMode('desktop')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                deviceMode === 'desktop'
                  ? 'bg-white dark:bg-[#243831] text-[#152520] dark:text-[#EAF3EF]'
                  : 'text-[#556E65] dark:text-[#8CA89D]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              Kompyuter
            </button>
            <button
              type="button"
              onClick={() => onToggleDeviceMode('mobile')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                deviceMode === 'mobile'
                  ? 'bg-white dark:bg-[#243831] text-[#152520] dark:text-[#EAF3EF]'
                  : 'text-[#556E65] dark:text-[#8CA89D]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Mobil
            </button>
          </div>
        </div>
      </div>

      {/* Sign out */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#EBCACA] dark:border-[#5C2E2E] text-sm font-medium text-[#B33A3A] dark:text-[#F07A7A] hover:bg-[#FDF2F2] dark:hover:bg-[#351B1B]/60 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Chiqish
        </button>
      </div>
    </div>
  );
}
