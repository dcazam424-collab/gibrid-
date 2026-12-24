export type UserRole = 'student' | 'admin';

export type AvatarPresetId = 'boy' | 'girl_loose' | 'girl_hijab' | 'custom';

export type TrackId =
  | 'umumiy'
  | 'organik'
  | 'anorganik'
  | 'reaksiyalar'
  | 'laboratoriya';

export type LessonTab = 'theory' | 'practice';

export type CertificateSectionId =
  | 'past_exams'
  | 'sample_mocks'
  | 'medium_mocks'
  | 'easy_mocks'
  | 'part_1_35'
  | 'part_36_45'
  | 'written';

export type StarPoints = 1 | 3 | 5;

export type AppView =
  | 'home'
  | 'lessons'
  | 'tests'
  | 'certificate'
  | 'rating'
  | 'kelbirga'
  | 'roster'
  | 'admin'
  | 'settings';

export type DeviceMode = 'desktop' | 'mobile';

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  groupName: string;
  role: UserRole;
  avatarPreset: AvatarPresetId;
  customAvatarId?: string; // IndexedDB key for uploaded photo
  registeredAt: string;
  adminToken?: string;
}

export interface StudentRecord {
  id: string;
  firstName: string;
  lastName: string;
  groupName: string;
  avatarPreset: AvatarPresetId;
  customAvatarId?: string;
  joinedAt: string;
  isNewRegistration?: boolean;
}

export interface LessonAttachment {
  id: string;
  name: string;
  kind: 'video' | 'pdf' | 'image' | 'file';
  mimeType: string;
  sizeBytes?: number;
  mediaKey?: string; // IndexedDB blob key
  externalUrl?: string;
  uploadedAt: string;
}

export interface LessonTopic {
  id: string;
  track: TrackId;
  tab: LessonTab;
  title: string;
  summary: string;
  body: string;
  formulas?: string[];
  attachments: LessonAttachment[];
  createdAt: string;
}

export interface MCQQuestion {
  id: string;
  text: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  imageUrl?: string; // static asset path or data/object URL
  imageMediaKey?: string; // IndexedDB key
}

export interface ReactionQuestion {
  id: string;
  prompt: string; // e.g. "NaOH + HCl ->"
  answer: string; // e.g. "NaCl + H2O"
  acceptedAnswers?: string[];
  explanation: string;
}

export interface TestSet {
  id: string;
  track: TrackId;
  title: string;
  description: string;
  mode: 'mcq' | 'reaction';
  questions?: MCQQuestion[];
  reactions?: ReactionQuestion[];
  createdAt: string;
}

export interface TestAttempt {
  id: string;
  studentId: string;
  testSetId: string;
  track: TrackId;
  testTitle: string;
  correctCount: number;
  totalCount: number;
  accuracyPercent: number;
  awardedStars: StarPoints;
  completedAt: string;
}

export interface CertificateExam {
  id: string;
  sectionId: CertificateSectionId;
  title: string;
  description: string;
  durationMinutes: number;
  questionCount: number;
  pdfName?: string;
  pdfMediaKey?: string; // IndexedDB blob key
  samplePreviewLines?: string[]; // Built-in readable chemistry exam preview lines
  createdAt: string;
}

export interface CertificateSubmission {
  id: string;
  examId: string;
  examTitle: string;
  sectionId: CertificateSectionId;
  studentId: string;
  studentName: string;
  groupName: string;
  photoMediaKeys: string[];
  submittedAt: string;
  withinGrace: boolean;
  status: 'pending' | 'reviewed';
  awardedStars?: StarPoints;
  teacherNote?: string;
}

export type AttendanceMark = '+' | '-' | '';

export interface AttendanceMap {
  // key: `${studentId}::${YYYY-MM-DD}`
  [key: string]: AttendanceMark;
}

export interface PaymentRecord {
  id: string;
  studentId: string;
  amount: number; // in UZS
  monthLabel: string;
  paidAt: string;
  note?: string;
}

export interface StarEntry {
  id: string;
  studentId: string;
  points: StarPoints; // 1 = Qizil, 3 = Sariq, 5 = Yashil
  source: 'auto' | 'manual';
  reason: string;
  createdAt: string;
}

export interface KelBirgaItem {
  id: string;
  kind: 'iq' | 'video' | 'qa' | 'file';
  title: string;
  description: string;
  answer?: string;
  externalUrl?: string;
  mediaKey?: string;
  mediaName?: string;
  createdAt: string;
}

export interface AppDatabase {
  students: StudentRecord[];
  groups: string[];
  lessons: LessonTopic[];
  completedLessonKeys: Record<string, string[]>; // studentId -> lessonId[]
  tests: TestSet[];
  attempts: TestAttempt[];
  certExams: CertificateExam[];
  certSubmissions: CertificateSubmission[];
  attendance: AttendanceMap;
  payments: PaymentRecord[];
  stars: StarEntry[];
  kelBirga: KelBirgaItem[];
  lastUpdated: string;
}
