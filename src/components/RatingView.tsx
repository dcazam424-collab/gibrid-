import { useMemo, useState } from 'react';
import { Star, Trophy } from 'lucide-react';
import type { AppDatabase, StarPoints } from '../types';
import { STAR_META } from '../utils/chemistry';
import { AvatarDisplay } from './AvatarDisplay';

interface RatingViewProps {
  db: AppDatabase;
  currentUserId: string;
}

export function RatingView({ db, currentUserId }: RatingViewProps) {
  const [groupFilter, setGroupFilter] = useState<string>('all');

  const rows = useMemo(() => {
    return db.students
      .filter((st) => groupFilter === 'all' || st.groupName === groupFilter)
      .map((st) => {
        const entries = db.stars.filter((s) => s.studentId === st.id);
        const totalPoints = entries.reduce((sum, s) => sum + s.points, 0);
        const greenCount = entries.filter((s) => s.points === 5).length;
        const yellowCount = entries.filter((s) => s.points === 3).length;
        const redCount = entries.filter((s) => s.points === 1).length;
        const attempts = db.attempts.filter((a) => a.studentId === st.id);
        const avgAccuracy =
          attempts.length > 0
            ? Math.round(
                attempts.reduce((sum, a) => sum + a.accuracyPercent, 0) / attempts.length
              )
            : 0;
        const doneLessons = (db.completedLessonKeys[st.id] || []).length;

        return {
          student: st,
          totalPoints,
          greenCount,
          yellowCount,
          redCount,
          attemptCount: attempts.length,
          avgAccuracy,
          doneLessons,
        };
      })
      .sort((a, b) => b.totalPoints - a.totalPoints || b.avgAccuracy - a.avgAccuracy);
  }, [db, groupFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#152520] dark:text-[#EAF3EF]">
            Reyting jadvali
          </h1>
          <p className="mt-1 text-sm text-[#4F665E] dark:text-[#98B2A8]">
            Barcha o‘quvchilar uchun ochiq. Kunlik faollik, test samaradorligi va o‘qituvchi bergan yulduzlarga ko‘ra yangilanadi.
          </p>
        </div>

        <select
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#14201C] border border-[#CBE0D6] dark:border-[#243831] text-sm text-[#1F352E] dark:text-[#DCEAE4]"
        >
          <option value="all">Barcha guruhlar</option>
          {db.groups.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </div>

      {/* Star scoring legend */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {([5, 3, 1] as StarPoints[]).map((pts) => {
          const meta = STAR_META[pts];
          return (
            <div
              key={pts}
              className="p-4 rounded-xl bg-white/90 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] flex items-start gap-3"
            >
              <Star className={`w-5 h-5 shrink-0 mt-0.5 ${meta.colorClass} ${meta.fillClass}`} />
              <div>
                <p className="text-sm font-semibold text-[#152520] dark:text-[#EAF3EF]">
                  {meta.label} · {pts} ball
                </p>
                <p className="text-xs text-[#556E65] dark:text-[#8FA99F] mt-0.5">
                  {meta.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Leaderboard table */}
      <div className="bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E3EDE8] dark:border-[#21332C] text-xs font-medium text-[#556E65] dark:text-[#8CA89D]">
                <th className="py-3.5 px-4 w-14">O‘rin</th>
                <th className="py-3.5 px-4">O‘quvchi</th>
                <th className="py-3.5 px-4 hidden md:table-cell">Yulduzlar</th>
                <th className="py-3.5 px-4 hidden sm:table-cell">Test / Dars</th>
                <th className="py-3.5 px-4 text-right">Jami ball</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const isMe = row.student.id === currentUserId;
                return (
                  <tr
                    key={row.student.id}
                    className={`border-b last:border-b-0 border-[#EDF3F0] dark:border-[#1D2D27] transition-colors ${
                      isMe ? 'bg-[#EAF5F0] dark:bg-[#193027]' : ''
                    }`}
                  >
                    <td className="py-3.5 px-4 font-mono text-sm font-semibold tabular-nums text-[#2C443C] dark:text-[#CFE1DA]">
                      {idx === 0 ? (
                        <span className="inline-flex items-center gap-1 text-[#C58A17] dark:text-[#F2BE4A]">
                          <Trophy className="w-4 h-4" />1
                        </span>
                      ) : (
                        idx + 1
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <AvatarDisplay
                          preset={row.student.avatarPreset}
                          customAvatarId={row.student.customAvatarId}
                          alt={`${row.student.firstName} ${row.student.lastName}`}
                          sizeClass="w-9 h-9"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#152520] dark:text-[#EAF3EF] truncate">
                            {row.student.firstName} {row.student.lastName}
                            {isMe && (
                              <span className="ml-1.5 text-xs font-normal text-[#2F7D5D] dark:text-[#57B68E]">
                                (siz)
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-[#5E766E] dark:text-[#86A398]">
                            {row.student.groupName}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 hidden md:table-cell">
                      <div className="inline-flex items-center gap-3 text-xs font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1 text-[#287D57] dark:text-[#54C28E]">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          {row.greenCount}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#C58A17] dark:text-[#F2BE4A]">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          {row.yellowCount}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#C84343] dark:text-[#EE7878]">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          {row.redCount}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 hidden sm:table-cell text-xs text-[#4F665E] dark:text-[#98B2A8] tabular-nums">
                      {row.attemptCount} test · {row.doneLessons} dars
                      {row.attemptCount > 0 ? ` · ${row.avgAccuracy}%` : ''}
                    </td>
                    <td className="py-3.5 px-4 text-right font-display text-base font-bold text-[#152520] dark:text-[#EAF3EF] tabular-nums">
                      {row.totalPoints}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
