import { useState, type FormEvent } from 'react';
import { ArrowRight, KeyRound, Moon, Sun, UserPlus } from 'lucide-react';
import { AVATAR_PRESETS, BRAND_ASSETS } from '../data/assets';
import type { AvatarPresetId, UserProfile } from '../types';
import { GibridLogoMark, StethoscopeMark } from './Icons';

interface AuthGateProps {
  groups: string[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onAuthenticated: (profile: UserProfile, isNewStudentRegistration: boolean) => void;
}

export function AuthGate({ groups, theme, onToggleTheme, onAuthenticated }: AuthGateProps) {
  const [step, setStep] = useState<'code' | 'register'>('code');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [groupName, setGroupName] = useState(groups[0] || 'C-3 (Sertifikat)');
  const [avatarPreset, setAvatarPreset] = useState<AvatarPresetId>('boy');

  async function handleVerifyCode(e: FormEvent) {
    e.preventDefault();
    setError('');
    const trimmed = code.trim();
    if (!trimmed) {
      setError('Iltimos, kirish kodini kiriting.');
      return;
    }

    setLoading(true);
    try {
      const resp = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: trimmed }),
      });

      if (resp.ok) {
        const data = (await resp.json()) as { role: 'student' | 'admin'; token?: string };
        if (data.role === 'admin') {
          const adminProfile: UserProfile = {
            id: 'admin-dc-azam',
            firstName: 'Azam',
            lastName: '(Admin)',
            groupName: 'Boshqaruv',
            role: 'admin',
            avatarPreset: 'boy',
            registeredAt: new Date().toISOString(),
            adminToken: data.token,
          };
          onAuthenticated(adminProfile, false);
          return;
        }
        setStep('register');
        return;
      }

      const errData = (await resp.json().catch(() => ({}))) as { error?: string };
      setError(errData.error || "Kirish kodi noto'g'ri. Qaytadan urinib ko'ring.");
    } catch {
      setError("Server bilan aloqa yo'q. Iltimos, birozdan keyin urinib ko'ring.");
    } finally {
      setLoading(false);
    }
  }

  function handleRegisterSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    const fn = firstName.trim();
    const ln = lastName.trim();
    if (!fn || !ln) {
      setError('Ism va familiyangizni to‘liq kiriting.');
      return;
    }

    const profile: UserProfile = {
      id: `st-${Date.now()}`,
      firstName: fn,
      lastName: ln,
      groupName,
      role: 'student',
      avatarPreset,
      registeredAt: new Date().toISOString(),
    };
    onAuthenticated(profile, true);
  }

  return (
    <div className="min-h-screen dawn-canvas flex flex-col justify-between">
      {/* Calm top header */}
      <header className="w-full max-w-6xl mx-auto px-6 py-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <GibridLogoMark className="w-8 h-8 shrink-0" />
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-lg font-bold tracking-tight text-[#152520] dark:text-[#EAF3EF] whitespace-nowrap">
              Gibrid kimyo
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 text-xs font-mono text-[#4B635B] dark:text-[#96B0A6] whitespace-nowrap">
              <StethoscopeMark className="w-3.5 h-3.5 text-[#2F7D5D] dark:text-[#57B68E]" />
              dc_azam
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Yorug‘ rejimga o‘tish' : 'Tungi rejimga o‘tish'}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-[#2E443C] dark:text-[#CFE1DA] bg-white/75 dark:bg-[#172520]/80 border border-[#D4E3DC] dark:border-[#263A33] hover:bg-white dark:hover:bg-[#1E3029] transition-colors whitespace-nowrap shrink-0"
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          {theme === 'dark' ? 'Yorug‘ rejim' : 'Tungi rejim'}
        </button>
      </header>

      {/* Main split hero + entry card */}
      <main className="w-full max-w-6xl mx-auto px-6 py-6 md:py-10 flex-1 flex items-center">
        <div className="w-full grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Serene mountain dawn visual column */}
          <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-[#CFE0D6] dark:border-[#263A33] min-h-[280px] lg:min-h-[480px] flex flex-col justify-end">
            <img
              src={BRAND_ASSETS.dawnValleyHero}
              alt="Tonggi quyosh nurlaridagi tog' cho'qqisi va sokin vodiy"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#12261F]/80 via-[#12261F]/25 to-transparent" />
            <div className="relative p-6 sm:p-8 text-white">
              <p className="text-xs font-medium tracking-wide text-[#DCEEE6] mb-2">
                Milliy sertifikat imtihoniga tizimli tayyorgarlik
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-balance max-w-lg">
                Kimyo bilimlaringizni yangi cho‘qqiga olib chiqing
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#E2EEE9] max-w-lg leading-relaxed">
                Nazariy darslar, rasmli testlar, 20 talik reaksiya bloklari, vaqtli mock imtihonlar va yulduzli reyting — barchasi bitta sokin makonda.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#CFE4DB]">
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <StethoscopeMark className="w-3.5 h-3.5" />
                  dc_azam
                </span>
                <span aria-hidden="true">·</span>
                <span>5 ta asosiy yo‘nalish</span>
                <span aria-hidden="true">·</span>
                <span>7 ta vaqtli sertifikat bo‘limi</span>
              </div>
            </div>
          </div>

          {/* Access code / registration card */}
          <div className="lg:col-span-5 bg-white/90 dark:bg-[#15211D]/95 border border-[#D4E3DC] dark:border-[#263A33] rounded-2xl p-6 sm:p-8 flex flex-col justify-center">
            {step === 'code' ? (
              <form onSubmit={handleVerifyCode} className="space-y-5">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#E5F1EC] dark:bg-[#1F352D] flex items-center justify-center text-[#2F7D5D] dark:text-[#57B68E] mb-4">
                    <KeyRound className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#152520] dark:text-[#EAF3EF]">
                    Platformaga kirish
                  </h2>
                  <p className="mt-1.5 text-sm text-[#4F665E] dark:text-[#98B2A8] leading-relaxed">
                    O‘qituvchi bergan maxsus kirish kodini kiriting. Kodni kiritgach ism-familiya va avataringizni tanlaysiz.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="entry-code"
                    className="block text-xs font-medium text-[#2F463E] dark:text-[#C5DAD2] mb-1.5"
                  >
                    Kirish kodi
                  </label>
                  <input
                    id="entry-code"
                    type="password"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Kirish kodini yozing..."
                    autoComplete="off"
                    className="w-full px-4 py-3 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-[#152520] dark:text-[#EAF3EF] placeholder:text-[#7E968D] focus:outline-none focus:ring-2 focus:ring-[#2F7D5D]/35 focus:border-[#2F7D5D] font-mono text-sm"
                  />
                </div>

                {error && (
                  <p className="text-xs font-medium text-[#B83B3B] dark:text-[#F07A7A] bg-[#FCECEC] dark:bg-[#3A1E1E]/60 border border-[#F0CACA] dark:border-[#5E2E2E] rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#2F7D5D] hover:bg-[#25654B] dark:bg-[#3E9A74] dark:hover:bg-[#348563] text-white font-medium text-sm transition-colors disabled:opacity-60"
                >
                  {loading ? 'Tekshirilmoqda...' : 'Davom etish'}
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="pt-3 border-t border-[#E4EEE9] dark:border-[#22342E] text-xs text-[#5B736A] dark:text-[#8BA69C] leading-relaxed">
                  Kirish kodi faqat <strong className="font-semibold text-[#2E443C] dark:text-[#CFE1DA]">Gibrid kimyo</strong> o‘quvchilari va o‘qituvchi (<span className="font-mono">dc_azam</span>) uchun beriladi.
                </div>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div>
                  <div className="w-10 h-10 rounded-xl bg-[#E5F1EC] dark:bg-[#1F352D] flex items-center justify-center text-[#2F7D5D] dark:text-[#57B68E] mb-3">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#152520] dark:text-[#EAF3EF]">
                    Ro‘yxatdan o‘tish
                  </h2>
                  <p className="mt-1 text-sm text-[#4F665E] dark:text-[#98B2A8]">
                    Ism-familiya, guruhingiz va o‘zingizga mos avatarni tanlang.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="reg-first"
                      className="block text-xs font-medium text-[#2F463E] dark:text-[#C5DAD2] mb-1"
                    >
                      Ism
                    </label>
                    <input
                      id="reg-first"
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="Masalan: Azizbek"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm text-[#152520] dark:text-[#EAF3EF] focus:outline-none focus:ring-2 focus:ring-[#2F7D5D]/35"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="reg-last"
                      className="block text-xs font-medium text-[#2F463E] dark:text-[#C5DAD2] mb-1"
                    >
                      Familiya
                    </label>
                    <input
                      id="reg-last"
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Masalan: Rahimov"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm text-[#152520] dark:text-[#EAF3EF] focus:outline-none focus:ring-2 focus:ring-[#2F7D5D]/35"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-group"
                    className="block text-xs font-medium text-[#2F463E] dark:text-[#C5DAD2] mb-1"
                  >
                    Guruhingiz
                  </label>
                  <select
                    id="reg-group"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm text-[#152520] dark:text-[#EAF3EF] focus:outline-none focus:ring-2 focus:ring-[#2F7D5D]/35"
                  >
                    {groups.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#2F463E] dark:text-[#C5DAD2] mb-2">
                    Avatar tanlang (keyin sozlamalarda o‘zgartirsa bo‘ladi)
                  </span>
                  <div className="grid grid-cols-3 gap-2.5">
                    {AVATAR_PRESETS.map((item) => {
                      const active = avatarPreset === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setAvatarPreset(item.id)}
                          className={`p-2 rounded-xl border text-center transition-colors ${
                            active
                              ? 'border-[#2F7D5D] bg-[#E5F2EC] dark:border-[#57B68E] dark:bg-[#1E362D]'
                              : 'border-[#DCE7E2] bg-[#F8FBFA] dark:border-[#263A33] dark:bg-[#111C18] hover:border-[#9EC2B3]'
                          }`}
                        >
                          <img
                            src={item.src}
                            alt={item.label}
                            referrerPolicy="no-referrer"
                            className="w-14 h-14 mx-auto rounded-full object-cover"
                          />
                          <span className="mt-1.5 block text-[11px] font-medium text-[#243932] dark:text-[#D5E6DF] leading-tight">
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {error && (
                  <p className="text-xs font-medium text-[#B83B3B] dark:text-[#F07A7A] bg-[#FCECEC] dark:bg-[#3A1E1E]/60 border border-[#F0CACA] dark:border-[#5E2E2E] rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('code');
                      setError('');
                    }}
                    className="px-4 py-2.5 rounded-xl border border-[#CBE0D6] dark:border-[#2B4139] text-sm font-medium text-[#304840] dark:text-[#C5DAD2] hover:bg-[#F1F6F4] dark:hover:bg-[#1B2B25]"
                  >
                    Orqaga
                  </button>
                  <button
                    type="submit"
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#2F7D5D] hover:bg-[#25654B] dark:bg-[#3E9A74] dark:hover:bg-[#348563] text-white font-medium text-sm transition-colors"
                  >
                    Boshlash
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-6 py-4 flex items-center justify-between text-xs text-[#5B736A] dark:text-[#86A197]">
        <span>© 2026 Gibrid kimyo</span>
        <span className="inline-flex items-center gap-1.5 font-mono">
          <StethoscopeMark className="w-3.5 h-3.5 text-[#2F7D5D] dark:text-[#57B68E]" />
          dc_azam
        </span>
      </footer>
    </div>
  );
}
