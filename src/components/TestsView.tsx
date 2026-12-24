import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
  Star,
  XCircle,
} from 'lucide-react';
import { createMediaObjectUrl } from '../store/idb';
import type {
  AppDatabase,
  MCQQuestion,
  TestAttempt,
  TestSet,
  TrackId,
} from '../types';
import {
  calculateStarFromAccuracy,
  isReactionAnswerCorrect,
  STAR_META,
  TRACK_META,
  TRACK_ORDER,
} from '../utils/chemistry';

interface TestsViewProps {
  db: AppDatabase;
  studentId: string;
  onSaveAttempt: (attempt: Omit<TestAttempt, 'id' | 'completedAt'>) => void;
}

function QuestionImage({ question }: { question: MCQQuestion }) {
  const [src, setSrc] = useState<string | null>(question.imageUrl || null);

  useEffect(() => {
    let active = true;
    let objUrl: string | null = null;
    if (question.imageMediaKey) {
      createMediaObjectUrl(question.imageMediaKey).then((url) => {
        if (!active) {
          if (url) URL.revokeObjectURL(url);
          return;
        }
        objUrl = url;
        setSrc(url);
      });
    } else {
      setSrc(question.imageUrl || null);
    }
    return () => {
      active = false;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [question.imageUrl, question.imageMediaKey]);

  if (!src) return null;

  return (
    <div className="rounded-xl overflow-hidden border border-[#D4E3DC] dark:border-[#243831] bg-white dark:bg-[#0F1916]">
      <img
        src={src}
        alt="Savolga tegishli rasm"
        referrerPolicy="no-referrer"
        className="w-full max-h-[300px] object-contain mx-auto"
      />
    </div>
  );
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function TestsView({ db, studentId, onSaveAttempt }: TestsViewProps) {
  const [selectedTrack, setSelectedTrack] = useState<TrackId | null>(null);
  const [activeTest, setActiveTest] = useState<TestSet | null>(null);

  // Runner state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [reactionAnswers, setReactionAnswers] = useState<Record<string, string>>({});
  const [finished, setFinished] = useState(false);

  function startTest(test: TestSet) {
    setActiveTest(test);
    setCurrentIndex(0);
    setMcqAnswers({});
    setReactionAnswers({});
    setFinished(false);
  }

  function finishTest() {
    if (!activeTest) return;
    const isReaction = activeTest.mode === 'reaction';
    const items = isReaction ? activeTest.reactions || [] : activeTest.questions || [];
    const total = items.length;
    if (total === 0) return;

    let correct = 0;
    if (isReaction) {
      (activeTest.reactions || []).forEach((rx) => {
        if (isReactionAnswerCorrect(reactionAnswers[rx.id] || '', rx.answer, rx.acceptedAnswers)) {
          correct += 1;
        }
      });
    } else {
      (activeTest.questions || []).forEach((q) => {
        if (mcqAnswers[q.id] === q.correctIndex) {
          correct += 1;
        }
      });
    }

    const accuracy = Math.round((correct / total) * 100);
    const awardedStars = calculateStarFromAccuracy(accuracy);

    onSaveAttempt({
      studentId,
      testSetId: activeTest.id,
      track: activeTest.track,
      testTitle: activeTest.title,
      correctCount: correct,
      totalCount: total,
      accuracyPercent: accuracy,
      awardedStars,
    });

    setFinished(true);
  }

  // Track picker view
  if (!selectedTrack && !activeTest) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#152520] dark:text-[#EAF3EF]">
            Mavzulashtirilgan testlar
          </h1>
          <p className="mt-1 text-sm text-[#4F665E] dark:text-[#98B2A8]">
            Dars bo‘limidagi har bir yo‘nalish bo‘yicha 4 variantli rasmli testlar va 20 talik reaksiya bloklari.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {TRACK_ORDER.map((trackId) => {
            const meta = TRACK_META[trackId];
            const sets = db.tests.filter((t) => t.track === trackId);
            const qCount = sets.reduce(
              (acc, s) => acc + (s.mode === 'reaction' ? s.reactions?.length || 0 : s.questions?.length || 0),
              0
            );
            return (
              <button
                key={trackId}
                type="button"
                onClick={() => setSelectedTrack(trackId)}
                className="group text-left bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 hover:border-[#2F7D5D]/60 dark:hover:border-[#57B68E]/60 transition-colors flex flex-col justify-between min-h-[168px]"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className={`font-mono text-xs font-semibold ${meta.accent}`}>
                      {meta.code}
                    </span>
                    <ClipboardCheck className="w-4 h-4 text-[#6B857B] dark:text-[#7D9B90]" />
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF] group-hover:text-[#246148] dark:group-hover:text-[#57B68E]">
                    {meta.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#4F665E] dark:text-[#98B2A8]">
                    {trackId === 'reaksiyalar'
                      ? 'Har biri 20 ta reaksiyadan iborat yozma mashq bloklari.'
                      : meta.subtitle}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#E6EFEA] dark:border-[#1F312B] text-xs text-[#5E766E] dark:text-[#86A398] tabular-nums">
                  {sets.length} ta to‘plam · {qCount} ta savol
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Test list inside selected track
  if (selectedTrack && !activeTest) {
    const meta = TRACK_META[selectedTrack];
    const sets = db.tests.filter((t) => t.track === selectedTrack);

    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSelectedTrack(null)}
            className="p-2 rounded-xl border border-[#CBE0D6] dark:border-[#2A4038] bg-white/80 dark:bg-[#15221E] text-[#284038] dark:text-[#CFE1DA]"
            aria-label="Orqaga"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold text-[#152520] dark:text-[#EAF3EF]">
              {meta.title} — Testlar
            </h1>
            <p className="text-xs text-[#556E65] dark:text-[#8FA99F]">
              {selectedTrack === 'reaksiyalar'
                ? 'Javoblarni oddiy klaviaturada yozing (masalan: NaCl + H2O).'
                : 'Har bir savolda 4 ta variantdan bittasini tanlang.'}
            </p>
          </div>
        </div>

        {sets.length === 0 ? (
          <div className="bg-white/90 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-10 text-center text-sm text-[#5A736A] dark:text-[#8FA99F]">
            Bu bo‘limga hali test yuklanmagan.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sets.map((t) => {
              const count =
                t.mode === 'reaction' ? t.reactions?.length || 0 : t.questions?.length || 0;
              const lastAttempt = [...db.attempts]
                .filter((a) => a.studentId === studentId && a.testSetId === t.id)
                .sort((a, b) => b.completedAt.localeCompare(a.completedAt))[0];

              return (
                <div
                  key={t.id}
                  className="bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <p className="text-xs font-mono text-[#5B736A] dark:text-[#8BA69C]">
                      {t.mode === 'reaction' ? 'Yozma reaksiya bloki' : '4 variantli test'} · {count} ta savol
                    </p>
                    <h2 className="mt-1 font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
                      {t.title}
                    </h2>
                    <p className="mt-1.5 text-sm text-[#4F665E] dark:text-[#98B2A8]">
                      {t.description}
                    </p>
                    {lastAttempt && (
                      <p className="mt-3 text-xs text-[#2F7D5D] dark:text-[#57B68E] tabular-nums">
                        Oxirgi natija: {lastAttempt.correctCount}/{lastAttempt.totalCount} ({lastAttempt.accuracyPercent}%)
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => startTest(t)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2F7D5D] hover:bg-[#246148] text-white text-sm font-medium transition-colors"
                  >
                    Boshlash
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Active test runner or finished analysis
  if (!activeTest) return null;
  const isReaction = activeTest.mode === 'reaction';
  const total = isReaction
    ? activeTest.reactions?.length || 0
    : activeTest.questions?.length || 0;

  // Finished analysis screen
  if (finished) {
    let correctCount = 0;
    if (isReaction) {
      (activeTest.reactions || []).forEach((rx) => {
        if (isReactionAnswerCorrect(reactionAnswers[rx.id] || '', rx.answer, rx.acceptedAnswers)) {
          correctCount += 1;
        }
      });
    } else {
      (activeTest.questions || []).forEach((q) => {
        if (mcqAnswers[q.id] === q.correctIndex) {
          correctCount += 1;
        }
      });
    }
    const wrongCount = total - correctCount;
    const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const starPoints = calculateStarFromAccuracy(accuracy);
    const starMeta = STAR_META[starPoints];

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-white/95 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 sm:p-8 text-center space-y-4">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#E5F2EC] dark:bg-[#1E352B]">
            <Star className={`w-7 h-7 ${starMeta.colorClass} ${starMeta.fillClass}`} />
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-[#152520] dark:text-[#EAF3EF]">
              Test yakunlandi!
            </h2>
            <p className="mt-1 text-sm text-[#4F665E] dark:text-[#98B2A8]">
              {activeTest.title}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto pt-2">
            <div className="p-3 rounded-xl bg-[#EEF6F2] dark:bg-[#182B24]">
              <span className="block text-xs text-[#4F665E] dark:text-[#96B0A6]">To‘g‘ri</span>
              <span className="font-display text-xl font-bold text-[#246148] dark:text-[#57B68E] tabular-nums">
                {correctCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#FCEFEF] dark:bg-[#2F1B1B]">
              <span className="block text-xs text-[#7D4A4A] dark:text-[#CCA0A0]">Xato</span>
              <span className="font-display text-xl font-bold text-[#B83B3B] dark:text-[#F07A7A] tabular-nums">
                {wrongCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-[#F0F5F7] dark:bg-[#18262B]">
              <span className="block text-xs text-[#4F646B] dark:text-[#93AEB8]">Natija</span>
              <span className="font-display text-xl font-bold text-[#1B576E] dark:text-[#6BC0DC] tabular-nums">
                {accuracy}%
              </span>
            </div>
          </div>

          <p className={`text-sm font-medium ${starMeta.colorClass}`}>
            Reytingga qo‘shildi: {starMeta.label} (+{starPoints} ball)
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startTest(activeTest)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#CBE0D6] dark:border-[#2A4038] text-sm font-medium text-[#1F352E] dark:text-[#DCEAE4] hover:bg-[#F1F7F4] dark:hover:bg-[#1B2C26]"
            >
              <RotateCcw className="w-4 h-4" />
              Qayta ishlash
            </button>
            <button
              type="button"
              onClick={() => setActiveTest(null)}
              className="px-5 py-2 rounded-xl bg-[#2F7D5D] hover:bg-[#246148] text-white text-sm font-medium"
            >
              Testlarga qaytish
            </button>
          </div>
        </div>

        {/* Detailed error analysis */}
        <div className="space-y-3">
          <h3 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
            Savollar va xatolar tahlili
          </h3>

          {isReaction
            ? (activeTest.reactions || []).map((rx, idx) => {
                const userVal = reactionAnswers[rx.id] || '';
                const ok = isReactionAnswerCorrect(userVal, rx.answer, rx.acceptedAnswers);
                return (
                  <div
                    key={rx.id}
                    className={`p-4 rounded-xl border bg-white/92 dark:bg-[#14201C] ${
                      ok
                        ? 'border-[#BFE0D0] dark:border-[#284D3D]'
                        : 'border-[#EBCACA] dark:border-[#5C2E2E]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-mono text-sm font-semibold text-[#152520] dark:text-[#EAF3EF]">
                        {idx + 1}. {rx.prompt}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium shrink-0 ${
                          ok
                            ? 'text-[#246148] dark:text-[#57B68E]'
                            : 'text-[#B83B3B] dark:text-[#F07A7A]'
                        }`}
                      >
                        {ok ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                        {ok ? 'To‘g‘ri' : 'Xato'}
                      </span>
                    </div>
                    <div className="mt-2 text-xs space-y-1 text-[#4A625A] dark:text-[#98B2A8]">
                      <p>
                        Sizning javobingiz:{' '}
                        <span className="font-mono font-medium text-[#152520] dark:text-[#EAF3EF]">
                          {userVal || '(yozilmagan)'}
                        </span>
                      </p>
                      {!ok && (
                        <p>
                          To‘g‘ri javob:{' '}
                          <span className="font-mono font-semibold text-[#246148] dark:text-[#57B68E]">
                            {rx.answer}
                          </span>
                        </p>
                      )}
                      <p className="pt-1 text-[#5E766E] dark:text-[#86A398]">{rx.explanation}</p>
                    </div>
                  </div>
                );
              })
            : (activeTest.questions || []).map((q, idx) => {
                const chosen = mcqAnswers[q.id];
                const ok = chosen === q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className={`p-4 rounded-xl border bg-white/92 dark:bg-[#14201C] ${
                      ok
                        ? 'border-[#BFE0D0] dark:border-[#284D3D]'
                        : 'border-[#EBCACA] dark:border-[#5C2E2E]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-[#152520] dark:text-[#EAF3EF]">
                        {idx + 1}. {q.text}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-medium shrink-0 ${
                          ok
                            ? 'text-[#246148] dark:text-[#57B68E]'
                            : 'text-[#B83B3B] dark:text-[#F07A7A]'
                        }`}
                      >
                        {ok ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                        {ok ? 'To‘g‘ri' : 'Xato'}
                      </span>
                    </div>
                    <div className="mt-2 text-xs space-y-1 text-[#4A625A] dark:text-[#98B2A8]">
                      <p>
                        Sizning javobingiz:{' '}
                        <strong className="text-[#152520] dark:text-[#EAF3EF]">
                          {chosen !== undefined
                            ? `${OPTION_LETTERS[chosen]}) ${q.options[chosen]}`
                            : 'Belgilanmagan'}
                        </strong>
                      </p>
                      {!ok && (
                        <p>
                          To‘g‘ri javob:{' '}
                          <strong className="text-[#246148] dark:text-[#57B68E]">
                            {OPTION_LETTERS[q.correctIndex]}) {q.options[q.correctIndex]}
                          </strong>
                        </p>
                      )}
                      <p className="pt-1 text-[#5E766E] dark:text-[#86A398]">{q.explanation}</p>
                    </div>
                  </div>
                );
              })}
        </div>
      </div>
    );
  }

  // Active Question Card
  const currentMcq = !isReaction ? activeTest.questions?.[currentIndex] : undefined;
  const currentRx = isReaction ? activeTest.reactions?.[currentIndex] : undefined;
  const isLast = currentIndex === total - 1;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setActiveTest(null)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3C584F] dark:text-[#A5BFB5] hover:text-[#152520] dark:hover:text-[#EAF3EF]"
        >
          <ArrowLeft className="w-4 h-4" />
          Chiqish
        </button>
        <span className="text-xs font-mono text-[#4F665E] dark:text-[#96B0A6] tabular-nums">
          Savol {currentIndex + 1} / {total}
        </span>
      </div>

      {/* Question number jumper */}
      <div className="flex flex-wrap gap-1.5">
        {Array.from({ length: total }).map((_, idx) => {
          const id = isReaction
            ? activeTest.reactions![idx].id
            : activeTest.questions![idx].id;
          const answered = isReaction
            ? Boolean((reactionAnswers[id] || '').trim())
            : mcqAnswers[id] !== undefined;
          const isCur = idx === currentIndex;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`w-8 h-8 rounded-lg text-xs font-mono font-medium transition-colors tabular-nums ${
                isCur
                  ? 'bg-[#2F7D5D] text-white'
                  : answered
                  ? 'bg-[#DCEEE6] dark:bg-[#1E362C] text-[#1D5A41] dark:text-[#65C49A]'
                  : 'bg-white dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] text-[#5B736A] dark:text-[#8BA69C]'
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      <div className="bg-white/95 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 sm:p-8 space-y-6">
        <div>
          <p className="text-xs text-[#2F7D5D] dark:text-[#57B68E] font-medium mb-1">
            {activeTest.title}
          </p>

          {currentMcq && (
            <div className="space-y-4">
              <h2 className="font-display text-lg sm:text-xl font-semibold text-[#152520] dark:text-[#EAF3EF] leading-relaxed">
                {currentIndex + 1}. {currentMcq.text}
              </h2>
              <QuestionImage question={currentMcq} />
              <div className="space-y-2.5 pt-2">
                {currentMcq.options.map((opt, optIdx) => {
                  const selected = mcqAnswers[currentMcq.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() =>
                        setMcqAnswers((prev) => ({ ...prev, [currentMcq.id]: optIdx }))
                      }
                      className={`w-full text-left px-4 py-3.5 rounded-xl border transition-colors flex items-center gap-3 ${
                        selected
                          ? 'border-[#2F7D5D] bg-[#E6F3ED] dark:border-[#57B68E] dark:bg-[#1D352B] text-[#152520] dark:text-[#EAF3EF]'
                          : 'border-[#DCE7E2] dark:border-[#243831] bg-[#F8FBFA] dark:bg-[#101A16] text-[#263E36] dark:text-[#D5E6DF] hover:border-[#9EC2B3]'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg font-mono text-xs font-semibold flex items-center justify-center shrink-0 ${
                          selected
                            ? 'bg-[#2F7D5D] text-white dark:bg-[#57B68E] dark:text-[#0C1713]'
                            : 'bg-white dark:bg-[#182722] border border-[#CBE0D6] dark:border-[#2A4038]'
                        }`}
                      >
                        {OPTION_LETTERS[optIdx]}
                      </span>
                      <span className="text-sm">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {currentRx && (
            <div className="space-y-5">
              <div className="p-5 rounded-xl bg-[#EFF6F3] dark:bg-[#0F1916] border border-[#CFE0D6] dark:border-[#243831]">
                <span className="block text-xs text-[#556E65] dark:text-[#8CA89D] mb-1">
                  Reaksiyaning boshlang‘ich qismi:
                </span>
                <p className="font-mono text-xl sm:text-2xl font-semibold text-[#152520] dark:text-[#EAF3EF]">
                  {currentRx.prompt}
                </p>
              </div>

              <div>
                <label
                  htmlFor="rx-input"
                  className="block text-xs font-medium text-[#2F463E] dark:text-[#C5DAD2] mb-1.5"
                >
                  Hosil bo‘ladigan mahsulotlarni klaviaturada yozing (masalan: NaCl + H2O)
                </label>
                <input
                  id="rx-input"
                  type="text"
                  value={reactionAnswers[currentRx.id] || ''}
                  onChange={(e) =>
                    setReactionAnswers((prev) => ({
                      ...prev,
                      [currentRx.id]: e.target.value,
                    }))
                  }
                  placeholder="Masalan: NaCl + H2O"
                  autoComplete="off"
                  className="w-full px-4 py-3.5 rounded-xl bg-[#F8FBFA] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] font-mono text-base text-[#152520] dark:text-[#EAF3EF] focus:outline-none focus:ring-2 focus:ring-[#2F7D5D]/35"
                />
                <p className="mt-2 text-xs text-[#5E766E] dark:text-[#86A398]">
                  Eslatma: mahsulotlar tartibi (masalan: H2O + NaCl) va bo‘shliqlar natijaga ta’sir qilmaydi.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Prev / Next / Finish controls */}
        <div className="pt-4 border-t border-[#E6EFEA] dark:border-[#20322C] flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#CBE0D6] dark:border-[#2A4038] text-sm font-medium text-[#294139] dark:text-[#D0E2DB] disabled:opacity-40"
          >
            <ArrowLeft className="w-4 h-4" />
            Oldingisi
          </button>

          {!isLast ? (
            <button
              type="button"
              onClick={() => setCurrentIndex((i) => Math.min(total - 1, i + 1))}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2F7D5D] hover:bg-[#246148] text-white text-sm font-medium"
            >
              Keyingisi
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={finishTest}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#246148] hover:bg-[#1D4E3A] text-white text-sm font-semibold"
            >
              <CheckCircle2 className="w-4 h-4" />
              Yakunlash
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
