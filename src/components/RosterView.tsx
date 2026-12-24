import { useState } from 'react';
import type { AppDatabase } from '../types';
import { AvatarDisplay } from './AvatarDisplay';

interface RosterViewProps {
  db: AppDatabase;
}

export function RosterView({ db }: RosterViewProps) {
  const [selectedGroup, setSelectedGroup] = useState<string>('all');

  const visibleGroups =
    selectedGroup === 'all' ? db.groups : db.groups.filter((g) => g === selectedGroup);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#152520] dark:text-[#EAF3EF]">
            O‘quvchilar ro‘yxati
          </h1>
          <p className="mt-1 text-sm text-[#4F665E] dark:text-[#98B2A8]">
            Guruhlar bo‘yicha shakllangan o‘quvchilar tarkibi.
          </p>
        </div>

        <select
          value={selectedGroup}
          onChange={(e) => setSelectedGroup(e.target.value)}
          className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#14201C] border border-[#CBE0D6] dark:border-[#243831] text-sm text-[#1F352E] dark:text-[#DCEAE4]"
        >
          <option value="all">Barcha guruhlar ({db.students.length})</option>
          {db.groups.map((g) => (
            <option key={g} value={g}>
              {g} ({db.students.filter((s) => s.groupName === g).length})
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-6">
        {visibleGroups.map((group) => {
          const members = db.students.filter((s) => s.groupName === group);
          return (
            <section
              key={group}
              className="bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E6EFEA] dark:border-[#20322C] pb-3">
                <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
                  {group}
                </h2>
                <span className="text-xs font-mono text-[#5B736A] dark:text-[#8BA69C] tabular-nums">
                  {members.length} nafar o‘quvchi
                </span>
              </div>

              {members.length === 0 ? (
                <p className="text-sm text-[#5E766E] dark:text-[#86A398]">
                  Bu guruhda hali o‘quvchilar yo‘q.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {members.map((st, idx) => (
                    <div
                      key={st.id}
                      className="flex items-center gap-3 p-3 rounded-xl bg-[#F6FAF8] dark:bg-[#0F1916] border border-[#E2ECE7] dark:border-[#21332C]"
                    >
                      <AvatarDisplay
                        preset={st.avatarPreset}
                        customAvatarId={st.customAvatarId}
                        alt={`${st.firstName} ${st.lastName}`}
                        sizeClass="w-10 h-10"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#152520] dark:text-[#EAF3EF] truncate">
                          {idx + 1}. {st.firstName} {st.lastName}
                        </p>
                        <p className="text-xs text-[#5E766E] dark:text-[#86A398]">
                          {st.groupName}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
