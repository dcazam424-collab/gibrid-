import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  FileText,
  Plus,
  Sparkles,
  Star,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { createMediaObjectUrl, saveMediaBlob } from '../store/idb';
import type {
  AppDatabase,
  AttendanceMark,
  CertificateExam,
  CertificateSectionId,
  CertificateSubmission,
  KelBirgaItem,
  LessonAttachment,
  LessonTab,
  LessonTopic,
  MCQQuestion,
  PaymentRecord,
  ReactionQuestion,
  StarPoints,
  StudentRecord,
  TestSet,
  TrackId,
  UserProfile,
} from '../types';
import {
  CERTIFICATE_SECTIONS,
  formatUZS,
  formatUzDate,
  getLastNDays,
  getTodayKey,
  STAR_META,
  TRACK_META,
  TRACK_ORDER,
} from '../utils/chemistry';

type AdminTab =
  | 'overview'
  | 'lessons'
  | 'tests'
  | 'certificate'
  | 'attendance'
  | 'payments'
  | 'students'
  | 'stars'
  | 'kelbirga';

interface AdminPanelProps {
  db: AppDatabase;
  user: UserProfile;
  onUpdateDb: (updater: (prev: AppDatabase) => AppDatabase) => void;
}

function SubmissionPhotoGallery({ mediaKeys }: { mediaKeys: string[] }) {
  const [urls, setUrls] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    const created: string[] = [];
    Promise.all(mediaKeys.map((k) => createMediaObjectUrl(k))).then((res) => {
      if (!active) {
        res.forEach((u) => u && URL.revokeObjectURL(u));
        return;
      }
      const valid = res.filter((u): u is string => Boolean(u));
      created.push(...valid);
      setUrls(valid);
    });
    return () => {
      active = false;
      created.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [mediaKeys]);

  if (urls.length === 0) {
    return <p className="text-xs text-[#5E766E] dark:text-[#86A398]">Rasmlar topilmadi.</p>;
  }

  return (
    <div className="flex flex-wrap gap-2.5">
      {urls.map((url, idx) => (
        <a key={idx} href={url} target="_blank" rel="noreferrer">
          <img
            src={url}
            alt={`O'quvchi javobi ${idx + 1}`}
            referrerPolicy="no-referrer"
            className="w-28 h-28 object-cover rounded-xl border border-[#CBE0D6] dark:border-[#2A4038] hover:opacity-90"
          />
        </a>
      ))}
    </div>
  );
}

export function AdminPanel({ db, user, onUpdateDb }: AdminPanelProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [toast, setToast] = useState('');

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  }

  // 16:00 Attendance Reminder logic
  const todayKey = getTodayKey();
  const unmarkedTodayCount = db.students.filter(
    (s) => !db.attendance[`${s.id}::${todayKey}`]
  ).length;
  const isPast1600 = new Date().getHours() >= 16;
  const showAttendanceReminder = unmarkedTodayCount > 0;

  // Derived counters
  const pendingSubs = db.certSubmissions.filter((s) => s.status === 'pending');
  const newRegistrations = db.students.filter((s) => s.isNewRegistration);
  const totalPayments = db.payments.reduce((sum, p) => sum + p.amount, 0);

  // ---- Form states: Lesson ----
  const [lesTrack, setLesTrack] = useState<TrackId>('umumiy');
  const [lesTab, setLesTab] = useState<LessonTab>('theory');
  const [lesTitle, setLesTitle] = useState('');
  const [lesSummary, setLesSummary] = useState('');
  const [lesBody, setLesBody] = useState('');
  const [lesFormulas, setLesFormulas] = useState('');
  const [lesVideoUrl, setLesVideoUrl] = useState('');
  const [lesFiles, setLesFiles] = useState<File[]>([]);

  async function handleCreateLesson(e: FormEvent) {
    e.preventDefault();
    if (!lesTitle.trim()) return;

    const attachments: LessonAttachment[] = [];
    for (let i = 0; i < lesFiles.length; i++) {
      const f = lesFiles[i];
      const key = `les-att-${Date.now()}-${i}`;
      await saveMediaBlob(key, f);
      const kind: LessonAttachment['kind'] = f.type.startsWith('video/')
        ? 'video'
        : f.type.startsWith('image/')
        ? 'image'
        : f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
        ? 'pdf'
        : 'file';
      attachments.push({
        id: `att-${Date.now()}-${i}`,
        name: f.name,
        kind,
        mimeType: f.type || 'application/octet-stream',
        sizeBytes: f.size,
        mediaKey: key,
        uploadedAt: new Date().toISOString(),
      });
    }

    if (lesVideoUrl.trim()) {
      attachments.push({
        id: `att-url-${Date.now()}`,
        name: 'Video dars havolasi',
        kind: 'video',
        mimeType: 'text/url',
        externalUrl: lesVideoUrl.trim(),
        uploadedAt: new Date().toISOString(),
      });
    }

    const newTopic: LessonTopic = {
      id: `les-${Date.now()}`,
      track: lesTrack,
      tab: lesTab,
      title: lesTitle.trim(),
      summary: lesSummary.trim() || lesTitle.trim(),
      body: lesBody.trim() || 'Dars materiallari biriktirilgan fayl va videolarda.',
      formulas: lesFormulas
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean),
      attachments,
      createdAt: new Date().toISOString(),
    };

    onUpdateDb((prev) => ({ ...prev, lessons: [newTopic, ...prev.lessons] }));
    setLesTitle('');
    setLesSummary('');
    setLesBody('');
    setLesFormulas('');
    setLesVideoUrl('');
    setLesFiles([]);
    notify('Dars mavzusi qo‘shildi va o‘quvchilarga darhol ko‘rindi!');
  }

  // ---- Form states: Tests & AI Parser ----
  const [aiTrack, setAiTrack] = useState<TrackId>('umumiy');
  const [aiMode, setAiMode] = useState<'mcq' | 'reaction'>('mcq');
  const [aiRawText, setAiRawText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const [manualTitle, setManualTitle] = useState('');
  const [manualTrack, setManualTrack] = useState<TrackId>('umumiy');
  const [manualQText, setManualQText] = useState('');
  const [manualOpts, setManualOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [manualCorrect, setManualCorrect] = useState<0 | 1 | 2 | 3>(0);
  const [manualExp, setManualExp] = useState('');
  const [manualImgFile, setManualImgFile] = useState<File | null>(null);

  async function handleAiParse() {
    setAiError('');
    if (!aiRawText.trim()) {
      setAiError('Avval kitob yoki savollar matnini joylang.');
      return;
    }

    setAiLoading(true);
    try {
      const resp = await fetch('/api/ai/parse-questions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.adminToken || ''}`,
        },
        body: JSON.stringify({
          rawText: aiRawText,
          mode: aiMode,
          track: aiTrack,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setAiError(data?.error || 'AI tahlilida xatolik yuz berdi.');
        return;
      }

      if (aiMode === 'reaction' && Array.isArray(data.items) && data.items.length > 0) {
        const reactions: ReactionQuestion[] = data.items.map((it: any, i: number) => ({
          id: `rx-ai-${Date.now()}-${i}`,
          prompt: String(it.prompt || ''),
          answer: String(it.answer || ''),
          explanation: String(it.explanation || ''),
        }));
        const setObj: TestSet = {
          id: `test-ai-${Date.now()}`,
          track: 'reaksiyalar',
          title: data.topicTitle || 'AI Reaksiya bloki',
          description: `${reactions.length} ta reaksiya — AI orqali ajratildi.`,
          mode: 'reaction',
          reactions,
          createdAt: new Date().toISOString(),
        };
        onUpdateDb((prev) => ({ ...prev, tests: [setObj, ...prev.tests] }));
        setAiRawText('');
        notify(`${reactions.length} ta reaksiya savoli yaratildi!`);
      } else if (aiMode === 'mcq' && Array.isArray(data.questions) && data.questions.length > 0) {
        const questions: MCQQuestion[] = data.questions.map((q: any, i: number) => ({
          id: `q-ai-${Date.now()}-${i}`,
          text: String(q.text || ''),
          options: [
            String(q.options?.[0] || 'A'),
            String(q.options?.[1] || 'B'),
            String(q.options?.[2] || 'C'),
            String(q.options?.[3] || 'D'),
          ],
          correctIndex: ([0, 1, 2, 3].includes(Number(q.correctIndex))
            ? Number(q.correctIndex)
            : 0) as 0 | 1 | 2 | 3,
          explanation: String(q.explanation || ''),
        }));
        const setObj: TestSet = {
          id: `test-ai-${Date.now()}`,
          track: aiTrack,
          title: data.topicTitle || 'AI Test to‘plami',
          description: `${questions.length} ta 4 variantli savol — AI orqali ajratildi.`,
          mode: 'mcq',
          questions,
          createdAt: new Date().toISOString(),
        };
        onUpdateDb((prev) => ({ ...prev, tests: [setObj, ...prev.tests] }));
        setAiRawText('');
        notify(`${questions.length} ta test savoli yaratildi!`);
      } else {
        setAiError('Matndan savollar ajratib bo‘lmadi. Aniqroq matn kiriting.');
      }
    } catch {
      setAiError('Server bilan aloqa uzildi.');
    } finally {
      setAiLoading(false);
    }
  }

  async function handleAddManualQuestion(e: FormEvent) {
    e.preventDefault();
    if (!manualQText.trim() || manualOpts.some((o) => !o.trim())) return;

    let imageMediaKey: string | undefined;
    if (manualImgFile) {
      imageMediaKey = `q-img-${Date.now()}`;
      await saveMediaBlob(imageMediaKey, manualImgFile);
    }

    const q: MCQQuestion = {
      id: `q-man-${Date.now()}`,
      text: manualQText.trim(),
      options: [manualOpts[0].trim(), manualOpts[1].trim(), manualOpts[2].trim(), manualOpts[3].trim()],
      correctIndex: manualCorrect,
      explanation: manualExp.trim() || 'O‘qituvchi qo‘shgan savol.',
      imageMediaKey,
    };

    const setTitle = manualTitle.trim() || `${TRACK_META[manualTrack].title} — qo‘shimcha test`;
    onUpdateDb((prev) => {
      const existing = prev.tests.find(
        (t) => t.mode === 'mcq' && t.track === manualTrack && t.title === setTitle
      );
      if (existing) {
        return {
          ...prev,
          tests: prev.tests.map((t) =>
            t.id === existing.id
              ? { ...t, questions: [...(t.questions || []), q] }
              : t
          ),
        };
      }
      const created: TestSet = {
        id: `test-man-${Date.now()}`,
        track: manualTrack,
        title: setTitle,
        description: 'O‘qituvchi tomonidan qo‘shilgan test to‘plami.',
        mode: 'mcq',
        questions: [q],
        createdAt: new Date().toISOString(),
      };
      return { ...prev, tests: [created, ...prev.tests] };
    });

    setManualQText('');
    setManualOpts(['', '', '', '']);
    setManualExp('');
    setManualImgFile(null);
    notify('Savol test to‘plamiga qo‘shildi!');
  }

  // ---- Form states: Certificate PDF ----
  const [certSec, setCertSec] = useState<CertificateSectionId>('past_exams');
  const [certTitle, setCertTitle] = useState('');
  const [certDesc, setCertDesc] = useState('');
  const [certQCount, setCertQCount] = useState(45);
  const [certPdfFile, setCertPdfFile] = useState<File | null>(null);

  async function handleAddCertExam(e: FormEvent) {
    e.preventDefault();
    if (!certTitle.trim()) return;
    const secMeta = CERTIFICATE_SECTIONS.find((s) => s.id === certSec)!;

    let pdfMediaKey: string | undefined;
    let pdfName: string | undefined;
    if (certPdfFile) {
      pdfMediaKey = `cert-pdf-${Date.now()}`;
      pdfName = certPdfFile.name;
      await saveMediaBlob(pdfMediaKey, certPdfFile);
    }

    const exam: CertificateExam = {
      id: `cert-${Date.now()}`,
      sectionId: certSec,
      title: certTitle.trim(),
      description: certDesc.trim() || `${secMeta.durationLabel} vaqt ajratilgan variant.`,
      durationMinutes: secMeta.durationMinutes,
      questionCount: Number(certQCount) || 45,
      pdfMediaKey,
      pdfName,
      createdAt: new Date().toISOString(),
    };

    onUpdateDb((prev) => ({ ...prev, certExams: [exam, ...prev.certExams] }));
    setCertTitle('');
    setCertDesc('');
    setCertPdfFile(null);
    notify('Sertifikat PDF varianti yuklandi va o‘quvchilarga ko‘rindi!');
  }

  function handleReviewSubmission(sub: CertificateSubmission, pts: StarPoints) {
    onUpdateDb((prev) => ({
      ...prev,
      certSubmissions: prev.certSubmissions.map((s) =>
        s.id === sub.id ? { ...s, status: 'reviewed', awardedStars: pts } : s
      ),
      stars: [
        {
          id: `star-cert-${Date.now()}`,
          studentId: sub.studentId,
          points: pts,
          source: 'manual',
          reason: `Sertifikat ishi: ${sub.examTitle}`,
          createdAt: new Date().toISOString(),
        },
        ...prev.stars,
      ],
    }));
    notify(`${sub.studentName} ga ${pts} ball yulduz berildi!`);
  }

  // ---- Attendance (30 days) ----
  const [attGroup, setAttGroup] = useState<string>('all');
  const last30 = useMemo(() => getLastNDays(30), []);

  function toggleAttendance(studentId: string, dateKey: string) {
    onUpdateDb((prev) => {
      const k = `${studentId}::${dateKey}`;
      const cur: AttendanceMark = prev.attendance[k] || '';
      const next: AttendanceMark = cur === '' ? '+' : cur === '+' ? '-' : '';
      return {
        ...prev,
        attendance: { ...prev.attendance, [k]: next },
      };
    });
  }

  function markAllPresentToday() {
    onUpdateDb((prev) => {
      const nextAtt = { ...prev.attendance };
      prev.students
        .filter((s) => attGroup === 'all' || s.groupName === attGroup)
        .forEach((s) => {
          nextAtt[`${s.id}::${todayKey}`] = '+';
        });
      return { ...prev, attendance: nextAtt };
    });
    notify('Bugungi yo‘qlama barchaga "+" qilib belgilandi.');
  }

  // ---- Payments ----
  const [payStudentId, setPayStudentId] = useState(db.students[0]?.id || '');
  const [payAmount, setPayAmount] = useState('450000');
  const [payMonth, setPayMonth] = useState('Dekabr 2026');
  const [payNote, setPayNote] = useState('');

  function handleAddPayment(e: FormEvent) {
    e.preventDefault();
    const num = Number(payAmount);
    if (!payStudentId || !num || num <= 0) return;
    const rec: PaymentRecord = {
      id: `pay-${Date.now()}`,
      studentId: payStudentId,
      amount: num,
      monthLabel: payMonth.trim() || 'Joriy oy',
      paidAt: new Date().toISOString(),
      note: payNote.trim(),
    };
    onUpdateDb((prev) => ({ ...prev, payments: [rec, ...prev.payments] }));
    setPayNote('');
    notify('To‘lov yozuvi saqlandi.');
  }

  // ---- Students & Groups ----
  const [newStFirst, setNewStFirst] = useState('');
  const [newStLast, setNewStLast] = useState('');
  const [newStGroup, setNewStGroup] = useState(db.groups[0] || '');
  const [newGroupName, setNewGroupName] = useState('');

  function handleAddStudent(e: FormEvent) {
    e.preventDefault();
    if (!newStFirst.trim() || !newStLast.trim()) return;
    const st: StudentRecord = {
      id: `st-${Date.now()}`,
      firstName: newStFirst.trim(),
      lastName: newStLast.trim(),
      groupName: newStGroup || db.groups[0],
      avatarPreset: 'boy',
      joinedAt: new Date().toISOString(),
    };
    onUpdateDb((prev) => ({ ...prev, students: [st, ...prev.students] }));
    setNewStFirst('');
    setNewStLast('');
    notify('O‘quvchi ro‘yxatga qo‘shildi.');
  }

  async function handleImportRosterFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const added: StudentRecord[] = [];
    const discoveredGroups = new Set<string>();

    lines.forEach((line, idx) => {
      const [namePart, grpPart] = line.split(/[,;\t]/).map((s) => s.trim());
      const tokens = namePart.split(/\s+/).filter(Boolean);
      if (tokens.length === 0) return;
      const firstName = tokens[0];
      const lastName = tokens.slice(1).join(' ') || '—';
      const groupName = grpPart || newStGroup || db.groups[0];
      discoveredGroups.add(groupName);
      added.push({
        id: `st-imp-${Date.now()}-${idx}`,
        firstName,
        lastName,
        groupName,
        avatarPreset: 'boy',
        joinedAt: new Date().toISOString(),
      });
    });

    if (added.length > 0) {
      onUpdateDb((prev) => ({
        ...prev,
        groups: Array.from(new Set([...prev.groups, ...discoveredGroups])),
        students: [...added, ...prev.students],
      }));
      notify(`${added.length} nafar o‘quvchi fayldan import qilindi.`);
    }
  }

  // ---- Manual Star Award ----
  const [starStudentId, setStarStudentId] = useState(db.students[0]?.id || '');
  const [starPts, setStarPts] = useState<StarPoints>(5);
  const [starReason, setStarReason] = useState('');

  function handleAwardStar(e: FormEvent) {
    e.preventDefault();
    if (!starStudentId) return;
    onUpdateDb((prev) => ({
      ...prev,
      stars: [
        {
          id: `star-m-${Date.now()}`,
          studentId: starStudentId,
          points: starPts,
          source: 'manual',
          reason: starReason.trim() || 'Darsda faol ishtirok',
          createdAt: new Date().toISOString(),
        },
        ...prev.stars,
      ],
    }));
    setStarReason('');
    notify(`${STAR_META[starPts].label} (${starPts} ball) reytingga qo‘shildi!`);
  }

  // ---- Kel birga Manager ----
  const [kbKind, setKbKind] = useState<KelBirgaItem['kind']>('iq');
  const [kbTitle, setKbTitle] = useState('');
  const [kbDesc, setKbDesc] = useState('');
  const [kbAnswer, setKbAnswer] = useState('');
  const [kbUrl, setKbUrl] = useState('');
  const [kbFile, setKbFile] = useState<File | null>(null);

  async function handleAddKelBirga(e: FormEvent) {
    e.preventDefault();
    if (!kbTitle.trim()) return;
    let mediaKey: string | undefined;
    let mediaName: string | undefined;
    if (kbFile) {
      mediaKey = `kb-${Date.now()}`;
      mediaName = kbFile.name;
      await saveMediaBlob(mediaKey, kbFile);
    }
    const item: KelBirgaItem = {
      id: `kb-${Date.now()}`,
      kind: kbKind,
      title: kbTitle.trim(),
      description: kbDesc.trim(),
      answer: kbAnswer.trim() || undefined,
      externalUrl: kbUrl.trim() || undefined,
      mediaKey,
      mediaName,
      createdAt: new Date().toISOString(),
    };
    onUpdateDb((prev) => ({ ...prev, kelBirga: [item, ...prev.kelBirga] }));
    setKbTitle('');
    setKbDesc('');
    setKbAnswer('');
    setKbUrl('');
    setKbFile(null);
    notify('«Kel birga» bo‘limiga yangi material qo‘shildi!');
  }

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'overview', label: 'Umumiy' },
    { id: 'lessons', label: 'Dars va video' },
    { id: 'tests', label: 'Test & AI' },
    { id: 'certificate', label: `Sertifikat (${pendingSubs.length})` },
    { id: 'attendance', label: 'Yo‘qlama (30 kun)' },
    { id: 'payments', label: 'To‘lovlar' },
    { id: 'students', label: 'O‘quvchilar' },
    { id: 'stars', label: 'Yulduz berish' },
    { id: 'kelbirga', label: 'Kel birga' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#152520] dark:text-[#EAF3EF]">
            Admin paneli — dc_azam
          </h1>
          <p className="mt-1 text-sm text-[#4F665E] dark:text-[#98B2A8]">
            Barcha darslar, testlar, sertifikat PDFlar, 30 kunlik yo‘qlama va to‘lovlar shu yerdan boshqariladi.
          </p>
        </div>
        {toast && (
          <div className="px-4 py-2 rounded-xl bg-[#246148] text-white text-xs font-medium">
            {toast}
          </div>
        )}
      </div>

      {/* Daily 16:00 Attendance reminder */}
      {showAttendanceReminder && (
        <div
          className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
            isPast1600
              ? 'bg-[#FDF3E3] dark:bg-[#352915] border-[#EACFA0] dark:border-[#634B24] text-[#7D5611] dark:text-[#F2C76B]'
              : 'bg-[#EEF6F2] dark:bg-[#172822] border-[#CBE0D6] dark:border-[#263C34] text-[#244D3D] dark:text-[#BFE3D3]'
          }`}
        >
          <div className="flex items-center gap-2.5 text-sm">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {isPast1600 ? 'Soat 16:00 dan oshdi! ' : 'Eslatma (16:00): '}
              Bugungi yo‘qlamada {unmarkedTodayCount} nafar o‘quvchi hali belgilanmagan.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setTab('attendance')}
            className="px-3.5 py-1.5 rounded-lg bg-[#2F7D5D] text-white text-xs font-medium whitespace-nowrap"
          >
            Yo‘qlamaga o‘tish
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              tab === t.id
                ? 'bg-[#2F7D5D] text-white'
                : 'bg-white/90 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] text-[#354E45] dark:text-[#BDD2C9] hover:border-[#94B9AA]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831]">
              <p className="text-xs text-[#556E65] dark:text-[#8FA99F]">O‘quvchilar</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#152520] dark:text-[#EAF3EF] tabular-nums">
                {db.students.length}
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831]">
              <p className="text-xs text-[#556E65] dark:text-[#8FA99F]">Tekshirilmagan mock</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#9E6E10] dark:text-[#F2BE4A] tabular-nums">
                {pendingSubs.length}
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831]">
              <p className="text-xs text-[#556E65] dark:text-[#8FA99F]">Dars va testlar</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#246148] dark:text-[#57B68E] tabular-nums">
                {db.lessons.length} / {db.tests.length}
              </p>
            </div>
            <div className="p-5 rounded-2xl bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831]">
              <p className="text-xs text-[#556E65] dark:text-[#8FA99F]">Jami to‘lovlar</p>
              <p className="mt-1 font-display text-lg sm:text-xl font-bold text-[#152520] dark:text-[#EAF3EF] tabular-nums">
                {formatUZS(totalPayments)}
              </p>
            </div>
          </div>

          <div className="bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
                Yangi ro‘yxatdan o‘tgan o‘quvchilar ({newRegistrations.length})
              </h2>
              {newRegistrations.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateDb((prev) => ({
                      ...prev,
                      students: prev.students.map((s) => ({ ...s, isNewRegistration: false })),
                    }))
                  }
                  className="text-xs font-medium text-[#2F7D5D] dark:text-[#57B68E] hover:underline"
                >
                  Hammasini ko‘rildi deb belgilash
                </button>
              )}
            </div>
            {newRegistrations.length === 0 ? (
              <p className="text-sm text-[#5E766E] dark:text-[#86A398]">
                Yangi ro‘yxatdan o‘tish xabarlari yo‘q.
              </p>
            ) : (
              <div className="space-y-2">
                {newRegistrations.map((s) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl bg-[#F4F9F6] dark:bg-[#0F1916] border border-[#DCE7E2] dark:border-[#243831] flex items-center justify-between text-sm"
                  >
                    <span className="font-medium text-[#152520] dark:text-[#EAF3EF]">
                      {s.firstName} {s.lastName} · {s.groupName}
                    </span>
                    <span className="text-xs text-[#5E766E] dark:text-[#86A398]">
                      {formatUzDate(s.joinedAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* LESSONS & FILES */}
      {tab === 'lessons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateLesson}
            className="lg:col-span-5 bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
              Yangi mavzu, video yoki fayl yuklash
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <select
                value={lesTrack}
                onChange={(e) => setLesTrack(e.target.value as TrackId)}
                className="px-3 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-xs"
              >
                {TRACK_ORDER.map((id) => (
                  <option key={id} value={id}>
                    {TRACK_META[id].title}
                  </option>
                ))}
              </select>
              <select
                value={lesTab}
                onChange={(e) => setLesTab(e.target.value as LessonTab)}
                className="px-3 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-xs"
              >
                <option value="theory">Nazariy bo‘lim</option>
                <option value="practice">Mashqlar bo‘limi</option>
              </select>
            </div>

            <input
              type="text"
              required
              value={lesTitle}
              onChange={(e) => setLesTitle(e.target.value)}
              placeholder="Mavzu nomi"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
            />
            <input
              type="text"
              value={lesSummary}
              onChange={(e) => setLesSummary(e.target.value)}
              placeholder="Qisqa rezyume"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
            />
            <textarea
              rows={4}
              value={lesBody}
              onChange={(e) => setLesBody(e.target.value)}
              placeholder="Mavzu matni yoki mashq topshiriqlari..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
            />
            <input
              type="text"
              value={lesFormulas}
              onChange={(e) => setLesFormulas(e.target.value)}
              placeholder="Formulalar (vergul bilan): C=n/V, pH=-lg[H+]"
              className="w-full px-3.5 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] font-mono text-xs"
            />
            <input
              type="url"
              value={lesVideoUrl}
              onChange={(e) => setLesVideoUrl(e.target.value)}
              placeholder="Video havolasi (ixtiyoriy)"
              className="w-full px-3.5 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-xs"
            />
            <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-[#2F7D5D]/60 text-xs font-medium text-[#246148] dark:text-[#57B68E] cursor-pointer">
              <Upload className="w-4 h-4" />
              {lesFiles.length > 0
                ? `${lesFiles.length} ta fayl tanlandi`
                : 'Video, PDF, rasm yoki fayl yuklash'}
              <input
                type="file"
                multiple
                onChange={(e) => setLesFiles(Array.from(e.target.files || []))}
                className="hidden"
              />
            </label>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2F7D5D] hover:bg-[#246148] text-white text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              Darsni joylash
            </button>
          </form>

          <div className="lg:col-span-7 bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
              Barcha darslar ({db.lessons.length})
            </h2>
            <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
              {db.lessons.map((l) => (
                <div
                  key={l.id}
                  className="p-3.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#E2ECE7] dark:border-[#21332C] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#152520] dark:text-[#EAF3EF] truncate">
                      {l.title}
                    </p>
                    <p className="text-xs text-[#5B736A] dark:text-[#8BA69C]">
                      {TRACK_META[l.track].title} · {l.tab === 'theory' ? 'Nazariy' : 'Mashqlar'} ·{' '}
                      {l.attachments.length} fayl
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateDb((prev) => ({
                        ...prev,
                        lessons: prev.lessons.filter((x) => x.id !== l.id),
                      }))
                    }
                    className="p-2 text-[#B83B3B] dark:text-[#F07A7A] hover:bg-[#FCECEC] dark:hover:bg-[#3A1E1E] rounded-lg"
                    aria-label="O‘chirish"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TESTS & AI PARSER */}
      {tab === 'tests' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* AI Parser */}
          <div className="lg:col-span-6 bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#2F7D5D] dark:text-[#57B68E]" />
              <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
                AI bilan kitob/savoldan test ajratish
              </h2>
            </div>
            <p className="text-xs text-[#556E65] dark:text-[#8FA99F]">
              Kitob yoki fayldan matnni nusxalab tashlang — server tomonidagi AI uni avtomatik 4 variantli test yoki reaksiya blokiga ajratib joylaydi.
            </p>

            <div className="grid grid-cols-2 gap-3">
              <select
                value={aiMode}
                onChange={(e) => setAiMode(e.target.value as 'mcq' | 'reaction')}
                className="px-3 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-xs"
              >
                <option value="mcq">4 variantli test (MCQ)</option>
                <option value="reaction">Reaksiya bloki (yozma)</option>
              </select>
              {aiMode === 'mcq' && (
                <select
                  value={aiTrack}
                  onChange={(e) => setAiTrack(e.target.value as TrackId)}
                  className="px-3 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-xs"
                >
                  {TRACK_ORDER.filter((t) => t !== 'reaksiyalar').map((id) => (
                    <option key={id} value={id}>
                      {TRACK_META[id].title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <textarea
              rows={6}
              value={aiRawText}
              onChange={(e) => setAiRawText(e.target.value)}
              placeholder="Savollar yoki reaksiyalar matnini shu yerga joylang..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
            />

            {aiError && (
              <p className="text-xs text-[#B83B3B] dark:text-[#F07A7A] bg-[#FCECEC] dark:bg-[#3A1E1E]/60 p-3 rounded-xl">
                {aiError}
              </p>
            )}

            <button
              type="button"
              disabled={aiLoading}
              onClick={handleAiParse}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2F7D5D] hover:bg-[#246148] text-white text-sm font-medium disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              {aiLoading ? 'AI tahlil qilmoqda...' : 'AI bilan ajratib joylash'}
            </button>
          </div>

          {/* Manual MCQ builder with image */}
          <form
            onSubmit={handleAddManualQuestion}
            className="lg:col-span-6 bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-3"
          >
            <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
              Qo‘lda rasmli savol qo‘shish
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <select
                value={manualTrack}
                onChange={(e) => setManualTrack(e.target.value as TrackId)}
                className="px-3 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-xs"
              >
                {TRACK_ORDER.filter((t) => t !== 'reaksiyalar').map((id) => (
                  <option key={id} value={id}>
                    {TRACK_META[id].title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="To‘plam nomi"
                className="px-3 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-xs"
              />
            </div>

            <textarea
              rows={2}
              required
              value={manualQText}
              onChange={(e) => setManualQText(e.target.value)}
              placeholder="Savol matni..."
              className="w-full px-3.5 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              {manualOpts.map((opt, idx) => (
                <input
                  key={idx}
                  type="text"
                  required
                  value={opt}
                  onChange={(e) => {
                    const copy = [...manualOpts] as [string, string, string, string];
                    copy[idx] = e.target.value;
                    setManualOpts(copy);
                  }}
                  placeholder={`Variant ${['A', 'B', 'C', 'D'][idx]}`}
                  className="px-3 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-xs"
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                value={manualCorrect}
                onChange={(e) => setManualCorrect(Number(e.target.value) as 0 | 1 | 2 | 3)}
                className="px-3 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-xs"
              >
                <option value={0}>To‘g‘ri: A</option>
                <option value={1}>To‘g‘ri: B</option>
                <option value={2}>To‘g‘ri: C</option>
                <option value={3}>To‘g‘ri: D</option>
              </select>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-[#2F7D5D]/60 text-xs text-[#246148] dark:text-[#57B68E] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {manualImgFile ? manualImgFile.name : 'Rasm (kolba/rang)'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setManualImgFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>

            <input
              type="text"
              value={manualExp}
              onChange={(e) => setManualExp(e.target.value)}
              placeholder="Tahlil / izoh"
              className="w-full px-3 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-xs"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#2F7D5D] hover:bg-[#246148] text-white text-sm font-medium"
            >
              Savolni qo‘shish
            </button>
          </form>
        </div>
      )}

      {/* CERTIFICATE PDFs & SUBMISSIONS */}
      {tab === 'certificate' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddCertExam}
            className="bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
              Sertifikat bo‘limiga PDF yuklash
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={certSec}
                onChange={(e) => setCertSec(e.target.value as CertificateSectionId)}
                className="px-3 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-xs"
              >
                {CERTIFICATE_SECTIONS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title} ({s.durationLabel})
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={certTitle}
                onChange={(e) => setCertTitle(e.target.value)}
                placeholder="Variant nomi (masalan: Mock №5)"
                className="px-3.5 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
              />
              <input
                type="number"
                value={certQCount}
                onChange={(e) => setCertQCount(Number(e.target.value))}
                placeholder="Savol soni"
                className="px-3.5 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={certDesc}
                onChange={(e) => setCertDesc(e.target.value)}
                placeholder="Qisqa izoh"
                className="flex-1 min-w-[200px] px-3.5 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
              />
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[#2F7D5D]/60 text-xs font-medium text-[#246148] dark:text-[#57B68E] cursor-pointer">
                <FileText className="w-4 h-4" />
                {certPdfFile ? certPdfFile.name : 'PDF fayl tanlash'}
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => setCertPdfFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#2F7D5D] text-white text-sm font-medium"
              >
                Yuklash
              </button>
            </div>
          </form>

          <div className="bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
              O‘quvchilar yuborgan javob rasmlari ({db.certSubmissions.length})
            </h2>

            {db.certSubmissions.length === 0 ? (
              <p className="text-sm text-[#5E766E] dark:text-[#86A398]">
                Hozircha javob rasmlari yuborilmagan.
              </p>
            ) : (
              <div className="space-y-4">
                {db.certSubmissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-4 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#DCE7E2] dark:border-[#243831] space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#152520] dark:text-[#EAF3EF]">
                          {sub.studentName} · {sub.groupName}
                        </p>
                        <p className="text-xs text-[#556E65] dark:text-[#8FA99F]">
                          {sub.examTitle} · {formatUzDate(sub.submittedAt)}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-[#246148] dark:text-[#57B68E]">
                        {sub.status === 'reviewed'
                          ? `Baholangan (+${sub.awardedStars} ball)`
                          : 'Tekshiruv kutilmoqda'}
                      </span>
                    </div>

                    <SubmissionPhotoGallery mediaKeys={sub.photoMediaKeys} />

                    {sub.status !== 'reviewed' && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E3ECE8] dark:border-[#21332C]">
                        <span className="text-xs text-[#556E65] dark:text-[#8FA99F]">
                          Yulduz berish:
                        </span>
                        {([1, 3, 5] as StarPoints[]).map((pts) => (
                          <button
                            key={pts}
                            type="button"
                            onClick={() => handleReviewSubmission(sub, pts)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#CBE0D6] dark:border-[#2A4038] bg-white dark:bg-[#162520] text-xs font-medium"
                          >
                            <Star className={`w-3.5 h-3.5 ${STAR_META[pts].colorClass} ${STAR_META[pts].fillClass}`} />
                            {pts} ball
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 30-DAY ATTENDANCE */}
      {tab === 'attendance' && (
        <div className="bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
                30 kunlik yo‘qlama (+ / –)
              </h2>
              <p className="text-xs text-[#556E65] dark:text-[#8FA99F]">
                Katakchani bosing: bo‘sh → + (bor) → – (yo‘q). Har kuni soat 16:00 da eslatma chiqadi.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={attGroup}
                onChange={(e) => setAttGroup(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-xs"
              >
                <option value="all">Barcha guruhlar</option>
                {db.groups.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={markAllPresentToday}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2F7D5D] text-white text-xs font-medium whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Bugunni barchaga +
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#E2ECE7] dark:border-[#21332C] rounded-xl">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[#F3F8F6] dark:bg-[#101A16] border-b border-[#E2ECE7] dark:border-[#21332C]">
                  <th className="sticky left-0 z-10 bg-[#F3F8F6] dark:bg-[#101A16] text-left py-2.5 px-3 min-w-[160px] font-semibold">
                    O‘quvchi
                  </th>
                  {last30.map((d) => (
                    <th
                      key={d.key}
                      className={`py-2 px-1.5 font-mono text-center min-w-[34px] tabular-nums ${
                        d.key === todayKey
                          ? 'bg-[#DCEEE6] dark:bg-[#1D362C] text-[#1D5A41] dark:text-[#6AD1A2]'
                          : 'text-[#5B736A] dark:text-[#8BA69C]'
                      }`}
                    >
                      {d.dayNum}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {db.students
                  .filter((s) => attGroup === 'all' || s.groupName === attGroup)
                  .map((s) => (
                    <tr
                      key={s.id}
                      className="border-b last:border-b-0 border-[#EDF3F0] dark:border-[#1D2D27]"
                    >
                      <td className="sticky left-0 z-10 bg-white dark:bg-[#14201C] py-2 px-3 font-medium text-[#152520] dark:text-[#EAF3EF] whitespace-nowrap">
                        {s.firstName} {s.lastName}
                      </td>
                      {last30.map((d) => {
                        const mark = db.attendance[`${s.id}::${d.key}`] || '';
                        return (
                          <td
                            key={d.key}
                            className={`p-0.5 text-center ${
                              d.key === todayKey ? 'bg-[#EFF8F4] dark:bg-[#162922]' : ''
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => toggleAttendance(s.id, d.key)}
                              className={`w-7 h-7 rounded-md font-mono font-bold transition-colors ${
                                mark === '+'
                                  ? 'bg-[#2F7D5D]/15 text-[#246148] dark:text-[#57B68E]'
                                  : mark === '-'
                                  ? 'bg-[#C84343]/15 text-[#B83B3B] dark:text-[#F07A7A]'
                                  : 'hover:bg-[#E8F1ED] dark:hover:bg-[#1D2E28] text-[#9BB0A8]'
                              }`}
                              title={`${s.firstName} ${s.lastName} (${d.shortLabel})`}
                            >
                              {mark || '·'}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PAYMENTS */}
      {tab === 'payments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddPayment}
            className="lg:col-span-4 bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-3.5"
          >
            <div className="flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-[#2F7D5D] dark:text-[#57B68E]" />
              <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
                To‘lov qo‘shish
              </h2>
            </div>

            <select
              value={payStudentId}
              onChange={(e) => setPayStudentId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
            >
              {db.students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.firstName} {s.lastName} ({s.groupName})
                </option>
              ))}
            </select>
            <input
              type="number"
              required
              value={payAmount}
              onChange={(e) => setPayAmount(e.target.value)}
              placeholder="Summa (so‘m)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] font-mono text-sm"
            />
            <input
              type="text"
              value={payMonth}
              onChange={(e) => setPayMonth(e.target.value)}
              placeholder="Oy (masalan: Dekabr 2026)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
            />
            <input
              type="text"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              placeholder="Izoh (naqd / karta)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#2F7D5D] text-white text-sm font-medium"
            >
              Saqlash
            </button>
          </form>

          <div className="lg:col-span-8 bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
                To‘lovlar ro‘yxati (faqat admin)
              </h2>
              <span className="font-mono text-sm font-bold text-[#246148] dark:text-[#57B68E] tabular-nums">
                Jami: {formatUZS(totalPayments)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#E3EDE8] dark:border-[#21332C] text-xs text-[#556E65] dark:text-[#8CA89D]">
                    <th className="py-2.5 pr-3">O‘quvchi</th>
                    <th className="py-2.5 px-3">Oy</th>
                    <th className="py-2.5 px-3">Summa</th>
                    <th className="py-2.5 px-3">Sana</th>
                    <th className="py-2.5 pl-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {db.payments.map((p) => {
                    const st = db.students.find((s) => s.id === p.studentId);
                    return (
                      <tr
                        key={p.id}
                        className="border-b last:border-b-0 border-[#EDF3F0] dark:border-[#1D2D27]"
                      >
                        <td className="py-3 pr-3 font-medium">
                          {st ? `${st.firstName} ${st.lastName}` : 'Noma’lum'}
                        </td>
                        <td className="py-3 px-3 text-xs text-[#556E65] dark:text-[#8FA99F]">
                          {p.monthLabel}
                        </td>
                        <td className="py-3 px-3 font-mono font-semibold tabular-nums text-[#246148] dark:text-[#57B68E]">
                          {formatUZS(p.amount)}
                        </td>
                        <td className="py-3 px-3 text-xs font-mono text-[#5B736A] dark:text-[#8BA69C]">
                          {formatUzDate(p.paidAt)}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateDb((prev) => ({
                                ...prev,
                                payments: prev.payments.filter((x) => x.id !== p.id),
                              }))
                            }
                            className="p-1.5 text-[#B83B3B] dark:text-[#F07A7A]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* STUDENTS & IMPORT */}
      {tab === 'students' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-5">
            <form
              onSubmit={handleAddStudent}
              className="bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-3"
            >
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#2F7D5D] dark:text-[#57B68E]" />
                <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
                  O‘quvchi qo‘shish / Import
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={newStFirst}
                  onChange={(e) => setNewStFirst(e.target.value)}
                  placeholder="Ism"
                  className="px-3 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
                />
                <input
                  type="text"
                  required
                  value={newStLast}
                  onChange={(e) => setNewStLast(e.target.value)}
                  placeholder="Familiya"
                  className="px-3 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
                />
              </div>
              <select
                value={newStGroup}
                onChange={(e) => setNewStGroup(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
              >
                {db.groups.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#2F7D5D] text-white text-sm font-medium"
              >
                Qo‘shish
              </button>

              <label className="mt-2 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-[#2F7D5D]/60 text-xs font-medium text-[#246148] dark:text-[#57B68E] cursor-pointer">
                <Upload className="w-4 h-4" />
                CSV/TXT ro‘yxat import qilish (Ism Familiya, Guruh)
                <input
                  type="file"
                  accept=".csv,.txt"
                  onChange={handleImportRosterFile}
                  className="hidden"
                />
              </label>
            </form>

            <div className="bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-3">
              <h3 className="font-display text-base font-bold">Yangi guruh yaratish</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="Masalan: D-4 (Online)"
                  className="flex-1 px-3 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    const g = newGroupName.trim();
                    if (!g) return;
                    onUpdateDb((prev) => ({
                      ...prev,
                      groups: prev.groups.includes(g) ? prev.groups : [...prev.groups, g],
                    }));
                    setNewGroupName('');
                    notify('Yangi guruh qo‘shildi.');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#2F7D5D] text-white text-xs font-medium"
                >
                  Yaratish
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-2.5 max-h-[540px] overflow-y-auto">
            <h2 className="font-display text-lg font-bold mb-2">
              O‘quvchilar ({db.students.length})
            </h2>
            {db.students.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#E2ECE7] dark:border-[#21332C]"
              >
                <div>
                  <p className="text-sm font-semibold">
                    {s.firstName} {s.lastName}
                  </p>
                  <p className="text-xs text-[#5B736A] dark:text-[#8BA69C]">{s.groupName}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateDb((prev) => ({
                      ...prev,
                      students: prev.students.filter((x) => x.id !== s.id),
                    }))
                  }
                  className="p-1.5 text-[#B83B3B] dark:text-[#F07A7A]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MANUAL STARS */}
      {tab === 'stars' && (
        <form
          onSubmit={handleAwardStar}
          className="max-w-xl bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
            O‘quvchiga yulduzli ball berish
          </h2>

          <select
            value={starStudentId}
            onChange={(e) => setStarStudentId(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
          >
            {db.students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.firstName} {s.lastName} ({s.groupName})
              </option>
            ))}
          </select>

          <div className="grid grid-cols-3 gap-3">
            {([1, 3, 5] as StarPoints[]).map((pts) => {
              const active = starPts === pts;
              const m = STAR_META[pts];
              return (
                <button
                  key={pts}
                  type="button"
                  onClick={() => setStarPts(pts)}
                  className={`p-3 rounded-xl border text-center transition-colors ${
                    active
                      ? 'border-[#2F7D5D] bg-[#E5F2EC] dark:border-[#57B68E] dark:bg-[#1D352B]'
                      : 'border-[#DCE7E2] dark:border-[#243831]'
                  }`}
                >
                  <Star className={`w-5 h-5 mx-auto mb-1 ${m.colorClass} ${m.fillClass}`} />
                  <span className="block text-xs font-semibold">{pts} ball</span>
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={starReason}
            onChange={(e) => setStarReason(e.target.value)}
            placeholder="Sabab (masalan: darsda savol-javobda faol qatnashdi)"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
          />

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#2F7D5D] text-white text-sm font-medium"
          >
            Yulduz berish
          </button>
        </form>
      )}

      {/* KEL BIRGA MANAGER */}
      {tab === 'kelbirga' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddKelBirga}
            className="lg:col-span-5 bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-3"
          >
            <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
              «Kel birga» ga material qo‘shish
            </h2>
            <select
              value={kbKind}
              onChange={(e) => setKbKind(e.target.value as KelBirgaItem['kind'])}
              className="w-full px-3 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
            >
              <option value="iq">IQ test / mantiq</option>
              <option value="qa">Qiziqarli savol-javob / hazil</option>
              <option value="video">Video</option>
              <option value="file">Fayl</option>
            </select>
            <input
              type="text"
              required
              value={kbTitle}
              onChange={(e) => setKbTitle(e.target.value)}
              placeholder="Sarlavha"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
            />
            <textarea
              rows={3}
              value={kbDesc}
              onChange={(e) => setKbDesc(e.target.value)}
              placeholder="Savol yoki tavsif..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
            />
            <input
              type="text"
              value={kbAnswer}
              onChange={(e) => setKbAnswer(e.target.value)}
              placeholder="Javob (yashirin holda chiqadi)"
              className="w-full px-3.5 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-sm"
            />
            <input
              type="url"
              value={kbUrl}
              onChange={(e) => setKbUrl(e.target.value)}
              placeholder="Video havolasi (ixtiyoriy)"
              className="w-full px-3.5 py-2 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#CBE0D6] dark:border-[#2A4038] text-xs"
            />
            <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[#2F7D5D]/60 text-xs font-medium text-[#246148] dark:text-[#57B68E] cursor-pointer">
              <Upload className="w-4 h-4" />
              {kbFile ? kbFile.name : 'Video yoki fayl yuklash'}
              <input
                type="file"
                onChange={(e) => setKbFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#2F7D5D] text-white text-sm font-medium"
            >
              Qo‘shish
            </button>
          </form>

          <div className="lg:col-span-7 bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-2.5">
            <h2 className="font-display text-lg font-bold mb-2">
              Mavjud materiallar ({db.kelBirga.length})
            </h2>
            {db.kelBirga.map((it) => (
              <div
                key={it.id}
                className="p-3.5 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#E2ECE7] dark:border-[#21332C] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{it.title}</p>
                  <p className="text-xs text-[#5B736A] dark:text-[#8BA69C]">{it.kind.toUpperCase()}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateDb((prev) => ({
                      ...prev,
                      kelBirga: prev.kelBirga.filter((x) => x.id !== it.id),
                    }))
                  }
                  className="p-1.5 text-[#B83B3B] dark:text-[#F07A7A]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
