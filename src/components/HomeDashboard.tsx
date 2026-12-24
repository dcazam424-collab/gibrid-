import {
  ArrowRight,
  Award,
  BookOpen,
  ClipboardCheck,
  ShieldCheck,
  SmilePlus,
  Star,
  Users,
} from 'lucide-react';
import { BRAND_ASSETS } from '../data/assets';
import type { AppDatabase, AppView, UserProfile } from '../types';
import { StethoscopeMark } from './Icons';

interface HomeDashboardProps {
  user: UserProfile;
  db: AppDatabase;
  onNavigate: (view: AppView) => void;
  totalStarsForUser: number;
}

export function HomeDashboard({
  user,
  db,
  onNavigate,
  totalStarsForUser,
}: HomeDashboardProps) {
  const isAdmin = user.role === 'admin';
  const pendingSubs = db.certSubmissions.filter((s) => s.status === 'pending').length;
  const newRegs = db.students.filter((s) => s.isNewRegistration).length;
  const totalReactions = db.tests
    .filter((t) => t.mode === 'reaction')
    .reduce((sum, t) => sum + (t.reactions?.length || 0), 0);

  const cards: Array<{
    id: AppView;
    title: string;
    summary: string;
    meta: string;
    sticker: string;
    icon: typeof BookOpen;
    tintClass: string;
  }> = [
    {
      id: 'lessons',
      title: 'Dars bo‘limi',
      summary:
        'Umumiy kimyo, Organikus, Anorganikus, Reaksiyalar va Laboratoriya — har birida Nazariy va Mashqlar bo‘limlari, video va PDF fayllar.',
      meta: `${db.lessons.length} ta mavzu · 5 ta yo‘nalish`,
      sticker: 'H₂O',
      icon: BookOpen,
      tintClass: 'bg-[#E5F2EC] text-[#26694E] dark:bg-[#1C332A] dark:text-[#65C49A]',
    },
    {
      id: 'tests',
      title: 'Mavzulashtirilgan testlar',
      summary:
        '4 variantli rasmli testlar, xatolar tahlili hamda 20 talik reaksiya mahsulotlarini yozish bloklari.',
      meta: `${db.tests.length} ta to‘plam · ${totalReactions} ta reaksiya`,
      sticker: 'pH',
      icon: ClipboardCheck,
      tintClass: 'bg-[#E4F0F6] text-[#1E637D] dark:bg-[#182E38] dark:text-[#72C2DE]',
    },
    {
      id: 'certificate',
      title: 'Sertifikat oynasi',
      summary:
        '7 ta vaqtli mock bo‘lim (PDF topshiriqlar). Vaqt tugagach 5 daqiqada javob rasmini yuklab yuborasiz.',
      meta: `${db.certExams.length} ta variant · 7 ta taymer`,
      sticker: 'MOCK',
      icon: Award,
      tintClass: 'bg-[#F8F1E1] text-[#8E691E] dark:bg-[#312918] dark:text-[#E5BC64]',
    },
    {
      id: 'rating',
      title: 'Reyting',
      summary:
        'Samaradorlik va faollik bo‘yicha kunlik yangilanadigan yulduzli jadval: Qizil (1), Sariq (3), Yashil (5 ball).',
      meta: `${db.students.length} ta o‘quvchi · ochiq jadval`,
      sticker: '★5',
      icon: Star,
      tintClass: 'bg-[#F9EAEA] text-[#A43D3D] dark:bg-[#331E1E] dark:text-[#EA8383]',
    },
    {
      id: 'kelbirga',
      title: 'Kel birga',
      summary:
        'Biroz chalg‘ish va kreativ fikrlash uchun IQ savollar, qiziqarli kimyo faktlari, videolar va hazillar.',
      meta: `${db.kelBirga.length} ta material`,
      sticker: 'IQ',
      icon: SmilePlus,
      tintClass: 'bg-[#E7F2F5] text-[#286875] dark:bg-[#192F33] dark:text-[#72C6D6]',
    },
    {
      id: 'roster',
      title: 'O‘quvchilar ro‘yxati',
      summary:
        'Guruhlar kesimida shakllangan o‘quvchilar ro‘yxati va ularning umumiy o‘quv faolligi.',
      meta: `${db.groups.length} ta guruh · ${db.students.length} nafar`,
      sticker: 'GR',
      icon: Users,
      tintClass: 'bg-[#E8F1EC] text-[#2F6A52] dark:bg-[#1B2F27] dark:text-[#71C09C]',
    },
  ];

  if (isAdmin) {
    cards.push({
      id: 'admin',
      title: 'Admin paneli',
      summary:
        'Dars/video yuklash, AI bilan test ajratish, 30 kunlik yo‘qlama (+/– va 16:00 eslatma), to‘lovlar va yuborilgan mock rasmlarni tekshirish.',
      meta: `${pendingSubs} ta yangi javob · ${newRegs} ta ro‘yxatdan o‘tish`,
      sticker: 'ADM',
      icon: ShieldCheck,
      tintClass: 'bg-[#DCEEE6] text-[#1D5A41] dark:bg-[#1D392E] dark:text-[#65CD9E]',
    });
  }

  return (
    <div className="space-y-6">
      {/* Calm dawn mountain welcome banner */}
      <section className="relative rounded-2xl overflow-hidden border border-[#CEE0D7] dark:border-[#243932]">
        <img
          src={BRAND_ASSETS.dawnValleyHero}
          alt="Tog' cho'qqisidagi tong"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#132922]/85 via-[#132922]/65 to-[#132922]/30" />
        <div className="relative p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6 text-white">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-[#D2E8DE] inline-flex items-center gap-1.5 mb-2">
              <StethoscopeMark className="w-3.5 h-3.5" />
              Gibrid kimyo · dc_azam
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-balance leading-tight">
              Xush kelibsiz, {user.firstName}!
            </h1>
            <p className="mt-2 text-sm text-[#E0EFE8] leading-relaxed">
              {isAdmin
                ? 'Bugungi darslar, yuklangan mock javoblar, yo‘qlama va to‘lovlarni shu yerdan boshqaring.'
                : 'Bugungi rejangizni tanlang: mavzu o‘rganing, test yoki 20 talik reaksiya blokini ishlang va reytingda ko‘tariling.'}
            </p>
          </div>

          <div className="flex items-center gap-6 shrink-0 border-t md:border-t-0 pt-4 md:pt-0 border-white/20">
            <div>
              <span className="block text-xs text-[#CCE3D9]">
                {isAdmin ? 'O‘quvchilar' : 'Sizning balingiz'}
              </span>
              <span className="font-display text-2xl font-bold tabular-nums">
                {isAdmin ? db.students.length : `${totalStarsForUser} ball`}
              </span>
            </div>
            <div className="h-8 w-px bg-white/20" />
            <div>
              <span className="block text-xs text-[#CCE3D9]">
                {isAdmin ? 'Tekshiruvda' : 'Ishlangan testlar'}
              </span>
              <span className="font-display text-2xl font-bold tabular-nums">
                {isAdmin
                  ? pendingSubs
                  : db.attempts.filter((a) => a.studentId === user.id).length}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Main module directory cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigate(card.id)}
              className="group text-left bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 hover:border-[#2F7D5D]/60 dark:hover:border-[#57B68E]/60 transition-colors flex flex-col justify-between min-h-[196px]"
            >
              <div>
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${card.tintClass}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-medium text-[#6C857C] dark:text-[#7D9B90]">
                    {card.sticker}
                  </span>
                </div>

                <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF] group-hover:text-[#246148] dark:group-hover:text-[#57B68E] transition-colors">
                  {card.title}
                </h2>
                <p className="mt-1.5 text-sm text-[#4F665E] dark:text-[#98B2A8] leading-relaxed">
                  {card.summary}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-[#E6EFEA] dark:border-[#1F312B] flex items-center justify-between gap-2">
                <span className="text-xs text-[#5E766E] dark:text-[#86A398] tabular-nums">
                  {card.meta}
                </span>
                <ArrowRight className="w-4 h-4 text-[#2F7D5D] dark:text-[#57B68E] transition-transform group-hover:translate-x-0.5 shrink-0" />
              </div>
            </button>
          );
        })}
      </section>
    </div>
  );
}
