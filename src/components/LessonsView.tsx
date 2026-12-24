import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Download,
  FileText,
  FlaskConical,
  Image as ImageIcon,
  PlayCircle,
} from 'lucide-react';
import { createMediaObjectUrl } from '../store/idb';
import type {
  AppDatabase,
  LessonAttachment,
  LessonTab,
  LessonTopic,
  TrackId,
  UserProfile,
} from '../types';
import { TRACK_META, TRACK_ORDER } from '../utils/chemistry';

interface LessonsViewProps {
  db: AppDatabase;
  user: UserProfile;
  onCompleteLesson: (lesson: LessonTopic) => void;
}

function AttachmentPreview({ att }: { att: LessonAttachment }) {
  const [url, setUrl] = useState<string | null>(att.externalUrl || null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    if (att.mediaKey) {
      createMediaObjectUrl(att.mediaKey).then((res) => {
        if (!active) {
          if (res) URL.revokeObjectURL(res);
          return;
        }
        objectUrl = res;
        setUrl(res);
      });
    }
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [att.mediaKey, att.externalUrl]);

  if (!url) {
    return (
      <div className="p-3 rounded-xl bg-[#F4F8F6] dark:bg-[#101A16] border border-[#DCE7E2] dark:border-[#243831] text-xs text-[#5E766E] dark:text-[#8BA69C]">
        {att.name} — fayl yuklanmoqda yoki ushbu brauzerda topilmadi.
      </div>
    );
  }

  if (att.kind === 'video') {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-medium text-[#2A423A] dark:text-[#CBE0D6]">
          <PlayCircle className="w-4 h-4 text-[#2F7D5D] dark:text-[#57B68E]" />
          <span>{att.name}</span>
        </div>
        {att.externalUrl && (att.externalUrl.includes('youtube.com') || att.externalUrl.includes('youtu.be')) ? (
          <a
            href={att.externalUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2F7D5D] text-white text-xs font-medium"
          >
            Videoni ochish
          </a>
        ) : (
          <video
            controls
            src={url}
            className="w-full max-h-[380px] rounded-xl border border-[#CFE0D6] dark:border-[#263A33] bg-black"
          />
        )}
      </div>
    );
  }

  if (att.kind === 'image') {
    return (
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-medium text-[#2A423A] dark:text-[#CBE0D6]">
          <ImageIcon className="w-4 h-4 text-[#1E6F8C] dark:text-[#65B4D1]" />
          <span>{att.name}</span>
        </div>
        <img
          src={url}
          alt={att.name}
          referrerPolicy="no-referrer"
          className="max-h-[360px] rounded-xl border border-[#CFE0D6] dark:border-[#263A33] object-contain bg-white"
        />
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#F4F8F6] dark:bg-[#101A16] border border-[#D4E3DC] dark:border-[#243831]">
      <div className="flex items-center gap-2.5 min-w-0">
        <FileText className="w-4 h-4 text-[#2F7D5D] dark:text-[#57B68E] shrink-0" />
        <span className="text-sm font-medium text-[#1C322B] dark:text-[#DCEAE4] truncate">
          {att.name}
        </span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {att.kind === 'pdf' && (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#1A2923] border border-[#CBE0D6] dark:border-[#2C423A] text-[#1E362D] dark:text-[#DCEAE4] hover:bg-[#EBF4F0] dark:hover:bg-[#23362F]"
          >
            Ko‘rish
          </a>
        )}
        <a
          href={url}
          download={att.name}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#2F7D5D] text-white hover:bg-[#25654B]"
        >
          <Download className="w-3.5 h-3.5" />
          Yuklab olish
        </a>
      </div>
    </div>
  );
}

export function LessonsView({ db, user, onCompleteLesson }: LessonsViewProps) {
  const [selectedTrack, setSelectedTrack] = useState<TrackId | null>(null);
  const [tab, setTab] = useState<LessonTab>('theory');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);

  const completedSet = new Set(db.completedLessonKeys[user.id] || []);

  if (!selectedTrack) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#152520] dark:text-[#EAF3EF]">
            Dars bo‘limi
          </h1>
          <p className="mt-1 text-sm text-[#4F665E] dark:text-[#98B2A8]">
            Yo‘nalishni tanlang. Har bir bo‘lim ichida <strong>Nazariy bo‘lim</strong> va{' '}
            <strong>Mashqlar bo‘limi</strong> mavjud.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {TRACK_ORDER.map((trackId) => {
            const meta = TRACK_META[trackId];
            const trackLessons = db.lessons.filter((l) => l.track === trackId);
            const theoryCount = trackLessons.filter((l) => l.tab === 'theory').length;
            const practiceCount = trackLessons.filter((l) => l.tab === 'practice').length;
            return (
              <button
                key={trackId}
                type="button"
                onClick={() => {
                  setSelectedTrack(trackId);
                  setTab('theory');
                  setActiveLessonId(null);
                }}
                className="group text-left bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 hover:border-[#2F7D5D]/60 dark:hover:border-[#57B68E]/60 transition-colors flex flex-col justify-between min-h-[172px]"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className={`font-mono text-xs font-semibold ${meta.accent}`}>
                      {meta.code}
                    </span>
                    <FlaskConical className="w-4 h-4 text-[#6B857B] dark:text-[#7D9B90]" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF] group-hover:text-[#246148] dark:group-hover:text-[#57B68E]">
                    {meta.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#4F665E] dark:text-[#98B2A8] leading-relaxed">
                    {meta.subtitle}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E6EFEA] dark:border-[#1F312B] text-xs text-[#5E766E] dark:text-[#86A398] tabular-nums">
                  Nazariy: {theoryCount} · Mashqlar: {practiceCount}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const meta = TRACK_META[selectedTrack];
  const filteredLessons = db.lessons.filter(
    (l) => l.track === selectedTrack && l.tab === tab
  );
  const currentLesson =
    filteredLessons.find((l) => l.id === activeLessonId) || filteredLessons[0] || null;

  return (
    <div className="space-y-5">
      {/* Header & back */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSelectedTrack(null)}
            className="p-2 rounded-xl border border-[#CBE0D6] dark:border-[#2A4038] bg-white/80 dark:bg-[#15221E] text-[#284038] dark:text-[#CFE1DA] hover:bg-white dark:hover:bg-[#1B2C26]"
            aria-label="Yo‘nalishlarga qaytish"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#152520] dark:text-[#EAF3EF]">
              {meta.title}
            </h1>
            <p className="text-xs text-[#556E65] dark:text-[#8FA99F]">{meta.subtitle}</p>
          </div>
        </div>

        {/* Two mandatory tabs: Nazariy & Mashqlar */}
        <div className="inline-flex items-center p-1 rounded-xl bg-[#E4EFEA] dark:bg-[#172520] border border-[#CFE0D6] dark:border-[#243831]">
          <button
            type="button"
            onClick={() => {
              setTab('theory');
              setActiveLessonId(null);
            }}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              tab === 'theory'
                ? 'bg-white dark:bg-[#233730] text-[#152520] dark:text-[#EAF3EF] shadow-xs'
                : 'text-[#4F665E] dark:text-[#8CA89D]'
            }`}
          >
            Nazariy bo‘lim
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('practice');
              setActiveLessonId(null);
            }}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              tab === 'practice'
                ? 'bg-white dark:bg-[#233730] text-[#152520] dark:text-[#EAF3EF] shadow-xs'
                : 'text-[#4F665E] dark:text-[#8CA89D]'
            }`}
          >
            Mashqlar bo‘limi
          </button>
        </div>
      </div>

      {/* Topic list + reading view */}
      {filteredLessons.length === 0 ? (
        <div className="bg-white/90 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-10 text-center">
          <BookOpen className="w-8 h-8 mx-auto text-[#7B978C] mb-2" />
          <p className="text-sm font-medium text-[#2A423A] dark:text-[#CBE0D6]">
            Bu bo‘limda hozircha mavzular yo‘q
          </p>
          <p className="mt-1 text-xs text-[#5E766E] dark:text-[#86A398]">
            O‘qituvchi Admin paneli orqali video va fayl yuklashi bilan bu yerda darhol ko‘rinadi.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Expandable topic list */}
          <div className="lg:col-span-4 space-y-2.5">
            {filteredLessons.map((lesson) => {
              const active = currentLesson?.id === lesson.id;
              const isDone = completedSet.has(lesson.id);
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => setActiveLessonId(lesson.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors ${
                    active
                      ? 'bg-white dark:bg-[#1A2B25] border-[#2F7D5D] dark:border-[#57B68E]'
                      : 'bg-white/80 dark:bg-[#14201C] border-[#D4E3DC] dark:border-[#243831] hover:border-[#9CC0B1]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold text-[#152520] dark:text-[#EAF3EF] leading-snug">
                      {lesson.title}
                    </span>
                    {isDone && (
                      <CheckCircle2 className="w-4 h-4 text-[#2F7D5D] dark:text-[#57B68E] shrink-0 mt-0.5" />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#556E65] dark:text-[#8FA99F] line-clamp-2">
                    {lesson.summary}
                  </p>
                  <div className="mt-2 text-[11px] text-[#6A837A] dark:text-[#7D9B90]">
                    {lesson.attachments.length} ta fayl/video
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active lesson content */}
          {currentLesson && (
            <article className="lg:col-span-8 bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E6EFEA] dark:border-[#20322C] pb-4">
                <div>
                  <p className="text-xs font-medium text-[#2F7D5D] dark:text-[#57B68E] mb-1">
                    {meta.title} · {tab === 'theory' ? 'Nazariy bo‘lim' : 'Mashqlar bo‘limi'}
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#152520] dark:text-[#EAF3EF]">
                    {currentLesson.title}
                  </h2>
                </div>

                {user.role === 'student' && (
                  <button
                    type="button"
                    disabled={completedSet.has(currentLesson.id)}
                    onClick={() => onCompleteLesson(currentLesson)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                      completedSet.has(currentLesson.id)
                        ? 'bg-[#E4F2EC] dark:bg-[#1D352B] text-[#246148] dark:text-[#57B68E]'
                        : 'bg-[#2F7D5D] hover:bg-[#246148] text-white'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {completedSet.has(currentLesson.id)
                      ? 'Yakunlangan'
                      : 'Mavzuni o‘qib bo‘ldim (+3 ball)'}
                  </button>
                )}
              </div>

              <div className="text-sm sm:text-[15px] text-[#243A33] dark:text-[#D5E6DF] leading-relaxed whitespace-pre-line">
                {currentLesson.body}
              </div>

              {currentLesson.formulas && currentLesson.formulas.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#4F665E] dark:text-[#98B2A8]">
                    Asosiy formulalar
                  </p>
                  <div className="flex flex-wrap gap-2.5">
                    {currentLesson.formulas.map((f, i) => (
                      <code
                        key={i}
                        className="px-3 py-1.5 rounded-lg bg-[#EFF6F3] dark:bg-[#0F1916] border border-[#D4E3DC] dark:border-[#243831] font-mono text-xs sm:text-sm text-[#1D4E3B] dark:text-[#7CD0A8]"
                      >
                        {f}
                      </code>
                    ))}
                  </div>
                </div>
              )}

              {currentLesson.attachments.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-[#E6EFEA] dark:border-[#20322C]">
                  <p className="text-xs font-medium text-[#4F665E] dark:text-[#98B2A8]">
                    Biriktirilgan video va fayllar
                  </p>
                  <div className="space-y-3">
                    {currentLesson.attachments.map((att) => (
                      <AttachmentPreview key={att.id} att={att} />
                    ))}
                  </div>
                </div>
              )}
            </article>
          )}
        </div>
      )}
    </div>
  );
}
