import { useEffect, useState, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  Award,
  Camera,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Lock,
  Send,
  Upload,
} from 'lucide-react';
import { createMediaObjectUrl, saveMediaBlob } from '../store/idb';
import type {
  AppDatabase,
  CertificateExam,
  CertificateSectionId,
  CertificateSubmission,
  UserProfile,
} from '../types';
import { CERTIFICATE_SECTIONS, formatSeconds, formatUzDate } from '../utils/chemistry';

interface CertificateViewProps {
  db: AppDatabase;
  user: UserProfile;
  onSubmitCertificate: (sub: Omit<CertificateSubmission, 'id' | 'submittedAt'>) => void;
}

const GRACE_SECONDS = 5 * 60; // 5 minutes to upload answer photo after timer ends

export function CertificateView({ db, user, onSubmitCertificate }: CertificateViewProps) {
  const [selectedSection, setSelectedSection] = useState<CertificateSectionId | null>(null);
  const [activeExam, setActiveExam] = useState<CertificateExam | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  // Timer & phase
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [graceSeconds, setGraceSeconds] = useState(GRACE_SECONDS);
  const [phase, setPhase] = useState<'exam' | 'upload' | 'locked' | 'submitted'>('exam');

  // Uploaded photos
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);

  // Load PDF blob when entering exam
  useEffect(() => {
    let active = true;
    let objUrl: string | null = null;
    if (activeExam?.pdfMediaKey) {
      createMediaObjectUrl(activeExam.pdfMediaKey).then((url) => {
        if (!active) {
          if (url) URL.revokeObjectURL(url);
          return;
        }
        objUrl = url;
        setPdfUrl(url);
      });
    } else {
      setPdfUrl(null);
    }
    return () => {
      active = false;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [activeExam]);

  // Countdown tick
  useEffect(() => {
    if (!activeExam || phase === 'submitted' || phase === 'locked') return;

    const timer = window.setInterval(() => {
      if (phase === 'exam') {
        setRemainingSeconds((prev) => {
          if (prev <= 1) {
            setPhase('upload');
            setGraceSeconds(GRACE_SECONDS);
            return 0;
          }
          return prev - 1;
        });
      } else if (phase === 'upload') {
        setGraceSeconds((prev) => {
          if (prev <= 1) {
            setPhase('locked');
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeExam, phase]);

  // Manage local photo previews
  useEffect(() => {
    const urls = selectedFiles.map((f) => URL.createObjectURL(f));
    setPreviewUrls(urls);
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [selectedFiles]);

  function startExam(exam: CertificateExam) {
    setActiveExam(exam);
    setRemainingSeconds(exam.durationMinutes * 60);
    setGraceSeconds(GRACE_SECONDS);
    setPhase('exam');
    setSelectedFiles([]);
  }

  function handleFilePick(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setSelectedFiles((prev) => [...prev, ...files].slice(0, 10));
  }

  async function handleSendPhotos() {
    if (!activeExam || selectedFiles.length === 0 || phase === 'locked') return;
    setUploading(true);
    try {
      const keys: string[] = [];
      for (let i = 0; i < selectedFiles.length; i++) {
        const key = `cert-sub-${user.id}-${activeExam.id}-${Date.now()}-${i}`;
        await saveMediaBlob(key, selectedFiles[i]);
        keys.push(key);
      }

      onSubmitCertificate({
        examId: activeExam.id,
        examTitle: activeExam.title,
        sectionId: activeExam.sectionId,
        studentId: user.id,
        studentName: `${user.firstName} ${user.lastName}`,
        groupName: user.groupName,
        photoMediaKeys: keys,
        withinGrace: remainingSeconds > 0 || graceSeconds > 0,
        status: 'pending',
      });

      setPhase('submitted');
    } finally {
      setUploading(false);
    }
  }

  // Section chooser (7 required sections)
  if (!selectedSection && !activeExam) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#152520] dark:text-[#EAF3EF]">
            Sertifikat oynasi
          </h1>
          <p className="mt-1 text-sm text-[#4F665E] dark:text-[#98B2A8]">
            Kerakli bo‘limni tanlang. Taymer testga kirishingiz bilan boshlanadi; vaqt tugagach{' '}
            <strong>5 daqiqa ichida</strong> javob rasmlarini yuklab yuborishingiz shart.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {CERTIFICATE_SECTIONS.map((sec) => {
            const count = db.certExams.filter((e) => e.sectionId === sec.id).length;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSelectedSection(sec.id)}
                className="group text-left bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 hover:border-[#2F7D5D]/60 dark:hover:border-[#57B68E]/60 transition-colors flex flex-col justify-between min-h-[168px]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#8E691E] dark:text-[#E5BC64] tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      {sec.durationLabel}
                    </span>
                    <Award className="w-4 h-4 text-[#6B857B] dark:text-[#7D9B90]" />
                  </div>
                  <h2 className="font-display text-base font-bold text-[#152520] dark:text-[#EAF3EF] group-hover:text-[#246148] dark:group-hover:text-[#57B68E] leading-snug">
                    {sec.title}
                  </h2>
                  <p className="mt-1.5 text-xs sm:text-sm text-[#4F665E] dark:text-[#98B2A8] leading-relaxed">
                    {sec.subtitle}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E6EFEA] dark:border-[#1F312B] text-xs text-[#5E766E] dark:text-[#86A398] tabular-nums">
                  {count} ta PDF variant · +5 daqiqa yuklash
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Exam list inside chosen section
  if (selectedSection && !activeExam) {
    const secMeta = CERTIFICATE_SECTIONS.find((s) => s.id === selectedSection)!;
    const exams = db.certExams.filter((e) => e.sectionId === selectedSection);

    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSelectedSection(null)}
            className="p-2 rounded-xl border border-[#CBE0D6] dark:border-[#2A4038] bg-white/80 dark:bg-[#15221E] text-[#284038] dark:text-[#CFE1DA]"
            aria-label="Orqaga"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#152520] dark:text-[#EAF3EF]">
              {secMeta.title}
            </h1>
            <p className="text-xs text-[#556E65] dark:text-[#8FA99F]">
              Vaqt: {secMeta.durationLabel} · tugagach 5 daqiqa yuklash muhlati
            </p>
          </div>
        </div>

        {exams.length === 0 ? (
          <div className="bg-white/90 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-10 text-center text-sm text-[#5A736A] dark:text-[#8FA99F]">
            Bu bo‘limga hali PDF variant yuklanmagan.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exams.map((ex) => {
              const mySub = db.certSubmissions.find(
                (s) => s.examId === ex.id && s.studentId === user.id
              );
              return (
                <div
                  key={ex.id}
                  className="bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-[#5B736A] dark:text-[#8BA69C]">
                      <span className="font-mono tabular-nums">{ex.durationMinutes} daqiqa</span>
                      <span>{ex.questionCount} ta savol</span>
                    </div>
                    <h2 className="mt-1.5 font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
                      {ex.title}
                    </h2>
                    <p className="mt-1 text-sm text-[#4F665E] dark:text-[#98B2A8]">
                      {ex.description}
                    </p>
                    {mySub && (
                      <p className="mt-2.5 text-xs font-medium text-[#246148] dark:text-[#57B68E]">
                        Yuborilgan ({formatUzDate(mySub.submittedAt)}) ·{' '}
                        {mySub.status === 'reviewed'
                          ? `Tekshirilgan (+${mySub.awardedStars || 0} ball)`
                          : 'Admin tekshiruvida'}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => startExam(ex)}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#2F7D5D] hover:bg-[#246148] text-white text-sm font-medium transition-colors"
                  >
                    Imtihonni boshlash
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Active timed exam view
  if (!activeExam) return null;

  return (
    <div className="space-y-5">
      {/* Persistent countdown header inside exam */}
      <div className="bg-white/95 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setActiveExam(null)}
            className="p-2 rounded-xl border border-[#CBE0D6] dark:border-[#2A4038] text-[#284038] dark:text-[#CFE1DA] shrink-0"
            aria-label="Ro‘yxatga qaytish"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className="font-display text-base sm:text-lg font-bold text-[#152520] dark:text-[#EAF3EF] truncate">
              {activeExam.title}
            </h2>
            <p className="text-xs text-[#556E65] dark:text-[#8FA99F]">
              {phase === 'exam' && 'Imtihon davom etmoqda'}
              {phase === 'upload' && 'Vaqt tugadi! Javob rasmini yuklash uchun 5 daqiqa muhlat'}
              {phase === 'locked' && 'Yuklash muhlati tugadi — yuborish bloklandi'}
              {phase === 'submitted' && 'Javoblaringiz o‘qituvchi admin paneliga yuborildi'}
            </p>
          </div>
        </div>

        <div
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl font-mono text-base font-semibold tabular-nums shrink-0 ${
            phase === 'locked'
              ? 'bg-[#FCECEC] dark:bg-[#3A1E1E] text-[#B83B3B] dark:text-[#F07A7A]'
              : phase === 'upload'
              ? 'bg-[#FDF4DE] dark:bg-[#362B14] text-[#9E6E10] dark:text-[#F2BE4A]'
              : phase === 'submitted'
              ? 'bg-[#E5F2EC] dark:bg-[#1E352B] text-[#246148] dark:text-[#57B68E]'
              : 'bg-[#EEF5F2] dark:bg-[#192823] text-[#1D4E3B] dark:text-[#7CD0A8]'
          }`}
        >
          {phase === 'locked' ? (
            <Lock className="w-4 h-4" />
          ) : phase === 'submitted' ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <Clock className="w-4 h-4" />
          )}
          {phase === 'exam' && formatSeconds(remainingSeconds)}
          {phase === 'upload' && `Yuklash: ${formatSeconds(graceSeconds)}`}
          {phase === 'locked' && 'Bloklandi'}
          {phase === 'submitted' && 'Yuborildi'}
        </div>
      </div>

      {/* Phase: PDF Exam reading */}
      {phase === 'exam' && (
        <div className="space-y-4">
          <div className="bg-white/95 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl overflow-hidden">
            {pdfUrl ? (
              <div className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-medium text-[#1C322B] dark:text-[#DCEAE4]">
                    <FileText className="w-4 h-4 text-[#2F7D5D] dark:text-[#57B68E]" />
                    {activeExam.pdfName || 'Imtihon PDF fayli'}
                  </span>
                  <a
                    href={pdfUrl}
                    download={activeExam.pdfName || 'mock-test.pdf'}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2F7D5D] text-white text-xs font-medium"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PDF yuklab olish
                  </a>
                </div>
                <iframe
                  src={pdfUrl}
                  title={activeExam.title}
                  className="w-full h-[560px] rounded-xl border border-[#DCE7E2] dark:border-[#263A33] bg-white"
                />
              </div>
            ) : (
              <div className="p-6 sm:p-8 space-y-4">
                <div className="flex items-center gap-2 text-xs font-medium text-[#2F7D5D] dark:text-[#57B68E]">
                  <FileText className="w-4 h-4" />
                  <span>Namunaviy varaqa ko‘rinishi (Admin PDF yuklashi bilan to‘liq fayl ochiladi)</span>
                </div>
                <div className="space-y-3 pt-2">
                  {(activeExam.samplePreviewLines || []).map((line, i) => (
                    <p
                      key={i}
                      className="text-sm sm:text-[15px] text-[#223831] dark:text-[#D5E6DF] leading-relaxed p-3 rounded-xl bg-[#F5FAF8] dark:bg-[#0F1916] border border-[#E2ECE7] dark:border-[#21332C]"
                    >
                      {line}
                    </p>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setPhase('upload');
                setGraceSeconds(GRACE_SECONDS);
              }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#246148] hover:bg-[#1C4D39] text-white text-sm font-semibold"
            >
              <CheckCircle2 className="w-4 h-4" />
              Yakunlash va javob rasmini yuklash
            </button>
          </div>
        </div>
      )}

      {/* Phase: Photo Upload (with 5-min grace period) */}
      {phase === 'upload' && (
        <div className="max-w-2xl mx-auto bg-white/95 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 sm:p-8 space-y-5">
          <div>
            <h3 className="font-display text-xl font-bold text-[#152520] dark:text-[#EAF3EF]">
              Javoblarni rasmga ol, yukla va yubor
            </h3>
            <p className="mt-1.5 text-sm text-[#4F665E] dark:text-[#98B2A8]">
              Ishlangan varaq rasmlarini kameraga oling yoki qurilmangizdan tanlang. Qolgan vaqt:{' '}
              <span className="font-mono font-semibold text-[#9E6E10] dark:text-[#F2BE4A] tabular-nums">
                {formatSeconds(graceSeconds)}
              </span>
              . Bu rasmlar faqat o‘qituvchining Admin paneliga tushadi.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-center justify-center gap-2 px-4 py-4 rounded-xl border border-dashed border-[#2F7D5D]/60 bg-[#F2F9F6] dark:bg-[#162721] text-sm font-medium text-[#246148] dark:text-[#57B68E] cursor-pointer hover:bg-[#E7F3EE] dark:hover:bg-[#1D322A]">
              <Camera className="w-4 h-4" />
              Rasmga olish
              <input
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                onChange={handleFilePick}
                className="hidden"
              />
            </label>
            <label className="flex items-center justify-center gap-2 px-4 py-4 rounded-xl border border-dashed border-[#9BB9AC] dark:border-[#324D43] bg-[#F8FBFA] dark:bg-[#101A16] text-sm font-medium text-[#2C443C] dark:text-[#CFE1DA] cursor-pointer hover:bg-[#EEF5F2] dark:hover:bg-[#192822]">
              <Upload className="w-4 h-4" />
              Galereyadan tanlash
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleFilePick}
                className="hidden"
              />
            </label>
          </div>

          {previewUrls.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {previewUrls.map((url, idx) => (
                <div key={idx} className="relative rounded-xl overflow-hidden border border-[#D4E3DC] dark:border-[#243831]">
                  <img
                    src={url}
                    alt={`Javob rasmi ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-32 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedFiles((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="absolute top-1.5 right-1.5 px-2 py-0.5 rounded-md bg-black/70 text-white text-[11px]"
                  >
                    O‘chirish
                  </button>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            disabled={selectedFiles.length === 0 || uploading}
            onClick={handleSendPhotos}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#2F7D5D] hover:bg-[#246148] text-white text-sm font-semibold disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
            {uploading ? 'Yuborilmoqda...' : 'Admin paneliga yuborish'}
          </button>
        </div>
      )}

      {/* Phase: Locked after 5-min expiration */}
      {phase === 'locked' && (
        <div className="max-w-lg mx-auto bg-white/95 dark:bg-[#14201C] border border-[#EBCACA] dark:border-[#5C2E2E] rounded-2xl p-8 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[#FCECEC] dark:bg-[#3A1E1E] flex items-center justify-center text-[#B83B3B] dark:text-[#F07A7A]">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="font-display text-xl font-bold text-[#152520] dark:text-[#EAF3EF]">
            Yuborish bloklandi
          </h3>
          <p className="text-sm text-[#4F665E] dark:text-[#98B2A8]">
            Imtihon vaqti tugaganidan keyingi 5 daqiqalik yuklash muhlati o‘tib ketdi. Yangi urinish uchun o‘qituvchi bilan bog‘laning.
          </p>
          <button
            type="button"
            onClick={() => setActiveExam(null)}
            className="mt-2 px-5 py-2 rounded-xl bg-[#2F7D5D] text-white text-sm font-medium"
          >
            Bo‘limga qaytish
          </button>
        </div>
      )}

      {/* Phase: Submitted */}
      {phase === 'submitted' && (
        <div className="max-w-lg mx-auto bg-white/95 dark:bg-[#14201C] border border-[#BFE0D0] dark:border-[#284D3D] rounded-2xl p-8 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[#E5F2EC] dark:bg-[#1E352B] flex items-center justify-center text-[#246148] dark:text-[#57B68E]">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="font-display text-xl font-bold text-[#152520] dark:text-[#EAF3EF]">
            Javoblaringiz yuborildi!
          </h3>
          <p className="text-sm text-[#4F665E] dark:text-[#98B2A8]">
            Rasmlar faqat o‘qituvchining Admin paneliga tushdi. Tekshirilgach, yulduz ballaringiz Reyting jadvalida aks etadi.
          </p>
          <button
            type="button"
            onClick={() => setActiveExam(null)}
            className="mt-2 px-5 py-2 rounded-xl bg-[#2F7D5D] text-white text-sm font-medium"
          >
            Sertifikat bo‘limiga qaytish
          </button>
        </div>
      )}
    </div>
  );
}
