import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminPanel } from './components/AdminPanel';
import { AuthGate } from './components/AuthGate';
import { CertificateView } from './components/CertificateView';
import { HomeDashboard } from './components/HomeDashboard';
import { KelBirgaView } from './components/KelBirgaView';
import { Layout } from './components/Layout';
import { LessonsView } from './components/LessonsView';
import { RatingView } from './components/RatingView';
import { RosterView } from './components/RosterView';
import { SettingsView } from './components/SettingsView';
import { TestsView } from './components/TestsView';
import {
  loadDatabase,
  loadDeviceMode,
  loadSessionUser,
  loadTheme,
  saveDatabase,
  saveDeviceMode,
  saveSessionUser,
  saveTheme,
  subscribeDatabaseUpdates,
} from './store/storage';
import type {
  AppDatabase,
  AppView,
  CertificateSubmission,
  DeviceMode,
  LessonTopic,
  TestAttempt,
  UserProfile,
} from './types';

export default function App() {
  const [db, setDb] = useState<AppDatabase>(() => loadDatabase());
  const [user, setUser] = useState<UserProfile | null>(() => loadSessionUser());
  const [view, setView] = useState<AppView>('home');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [deviceMode, setDeviceMode] = useState<DeviceMode>(() => loadDeviceMode());

  // Sync Tailwind v4 dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  // Persist device preview mode
  useEffect(() => {
    saveDeviceMode(deviceMode);
  }, [deviceMode]);

  // Real-time sync across tabs (admin uploads appear immediately in student tabs)
  useEffect(() => {
    return subscribeDatabaseUpdates(() => {
      setDb(loadDatabase());
    });
  }, []);

  const updateDb = useCallback((updater: (prev: AppDatabase) => AppDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      saveDatabase(next);
      return next;
    });
  }, []);

  function handleAuthenticated(profile: UserProfile, isNewStudentRegistration: boolean) {
    saveSessionUser(profile);
    setUser(profile);
    setView('home');

    if (isNewStudentRegistration && profile.role === 'student') {
      updateDb((prev) => ({
        ...prev,
        students: [
          {
            id: profile.id,
            firstName: profile.firstName,
            lastName: profile.lastName,
            groupName: profile.groupName,
            avatarPreset: profile.avatarPreset,
            customAvatarId: profile.customAvatarId,
            joinedAt: profile.registeredAt,
            isNewRegistration: true,
          },
          ...prev.students,
        ],
      }));
    }
  }

  function handleUpdateUser(next: UserProfile) {
    setUser(next);
    saveSessionUser(next);
    if (next.role === 'student') {
      updateDb((prev) => ({
        ...prev,
        students: prev.students.map((s) =>
          s.id === next.id
            ? {
                ...s,
                avatarPreset: next.avatarPreset,
                customAvatarId: next.customAvatarId,
              }
            : s
        ),
      }));
    }
  }

  async function handleLogout() {
    if (user?.adminToken) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${user.adminToken}` },
      }).catch(() => {});
    }
    saveSessionUser(null);
    setUser(null);
    setView('home');
  }

  function handleCompleteLesson(lesson: LessonTopic) {
    if (!user || user.role !== 'student') return;
    updateDb((prev) => {
      const existing = prev.completedLessonKeys[user.id] || [];
      if (existing.includes(lesson.id)) return prev;
      return {
        ...prev,
        completedLessonKeys: {
          ...prev.completedLessonKeys,
          [user.id]: [...existing, lesson.id],
        },
        stars: [
          {
            id: `star-les-${Date.now()}`,
            studentId: user.id,
            points: 3,
            source: 'auto',
            reason: `Dars yakunlandi: ${lesson.title}`,
            createdAt: new Date().toISOString(),
          },
          ...prev.stars,
        ],
      };
    });
  }

  function handleSaveAttempt(attemptData: Omit<TestAttempt, 'id' | 'completedAt'>) {
    const attempt: TestAttempt = {
      ...attemptData,
      id: `att-${Date.now()}`,
      completedAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      attempts: [attempt, ...prev.attempts],
      stars:
        user?.role === 'student'
          ? [
              {
                id: `star-test-${Date.now()}`,
                studentId: attempt.studentId,
                points: attempt.awardedStars,
                source: 'auto',
                reason: `${attempt.testTitle} (${attempt.accuracyPercent}%)`,
                createdAt: attempt.completedAt,
              },
              ...prev.stars,
            ]
          : prev.stars,
    }));
  }

  function handleSubmitCertificate(
    subData: Omit<CertificateSubmission, 'id' | 'submittedAt'>
  ) {
    const sub: CertificateSubmission = {
      ...subData,
      id: `sub-${Date.now()}`,
      submittedAt: new Date().toISOString(),
    };
    updateDb((prev) => ({
      ...prev,
      certSubmissions: [sub, ...prev.certSubmissions],
    }));
  }

  const totalStarsForUser = useMemo(() => {
    if (!user) return 0;
    return db.stars
      .filter((s) => s.studentId === user.id)
      .reduce((sum, s) => sum + s.points, 0);
  }, [db.stars, user]);

  const pendingSubmissionsCount = db.certSubmissions.filter(
    (s) => s.status === 'pending'
  ).length;

  if (!user) {
    return (
      <AuthGate
        groups={db.groups}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <Layout
      user={user}
      currentView={view}
      onNavigate={setView}
      theme={theme}
      onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      deviceMode={deviceMode}
      onToggleDeviceMode={setDeviceMode}
      pendingSubmissionsCount={pendingSubmissionsCount}
    >
      {view === 'home' && (
        <HomeDashboard
          user={user}
          db={db}
          onNavigate={setView}
          totalStarsForUser={totalStarsForUser}
        />
      )}

      {view === 'lessons' && (
        <LessonsView
          db={db}
          user={user}
          onCompleteLesson={handleCompleteLesson}
        />
      )}

      {view === 'tests' && (
        <TestsView
          db={db}
          studentId={user.id}
          onSaveAttempt={handleSaveAttempt}
        />
      )}

      {view === 'certificate' && (
        <CertificateView
          db={db}
          user={user}
          onSubmitCertificate={handleSubmitCertificate}
        />
      )}

      {view === 'rating' && (
        <RatingView db={db} currentUserId={user.id} />
      )}

      {view === 'kelbirga' && <KelBirgaView db={db} />}

      {view === 'roster' && <RosterView db={db} />}

      {view === 'admin' && user.role === 'admin' && (
        <AdminPanel db={db} user={user} onUpdateDb={updateDb} />
      )}

      {view === 'settings' && (
        <SettingsView
          user={user}
          theme={theme}
          deviceMode={deviceMode}
          onUpdateUser={handleUpdateUser}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onToggleDeviceMode={setDeviceMode}
          onLogout={handleLogout}
        />
      )}
    </Layout>
  );
}
