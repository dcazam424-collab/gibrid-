import { useEffect, useState } from 'react';
import {
  Brain,
  Download,
  Eye,
  EyeOff,
  FileText,
  HelpCircle,
  PlayCircle,
} from 'lucide-react';
import { createMediaObjectUrl } from '../store/idb';
import type { AppDatabase, KelBirgaItem } from '../types';

interface KelBirgaViewProps {
  db: AppDatabase;
}

function KelBirgaMedia({ item }: { item: KelBirgaItem }) {
  const [url, setUrl] = useState<string | null>(item.externalUrl || null);

  useEffect(() => {
    let active = true;
    let objUrl: string | null = null;
    if (item.mediaKey) {
      createMediaObjectUrl(item.mediaKey).then((res) => {
        if (!active) {
          if (res) URL.revokeObjectURL(res);
          return;
        }
        objUrl = res;
        setUrl(res);
      });
    }
    return () => {
      active = false;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [item.mediaKey, item.externalUrl]);

  if (!url) return null;

  if (item.kind === 'video') {
    if (item.externalUrl && (item.externalUrl.includes('http://') || item.externalUrl.includes('https://'))) {
      return (
        <a
          href={item.externalUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#2F7D5D] text-white text-xs font-medium"
        >
          <PlayCircle className="w-4 h-4" />
          Videoni tomosha qilish
        </a>
      );
    }
    return (
      <video
        controls
        src={url}
        className="w-full max-h-[300px] rounded-xl border border-[#D4E3DC] dark:border-[#243831] bg-black"
      />
    );
  }

  return (
    <a
      href={url}
      download={item.mediaName || item.title}
      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#CBE0D6] dark:border-[#2A4038] text-xs font-medium text-[#1F352E] dark:text-[#DCEAE4] hover:bg-[#F0F7F3] dark:hover:bg-[#1B2C26]"
    >
      <Download className="w-3.5 h-3.5" />
      {item.mediaName || 'Faylni yuklab olish'}
    </a>
  );
}

const KIND_LABEL: Record<KelBirgaItem['kind'], { label: string; icon: typeof Brain }> = {
  iq: { label: 'IQ mashq', icon: Brain },
  qa: { label: 'Qiziqarli savol-javob', icon: HelpCircle },
  video: { label: 'Video / hazil', icon: PlayCircle },
  file: { label: 'Fayl', icon: FileText },
};

export function KelBirgaView({ db }: KelBirgaViewProps) {
  const [filter, setFilter] = useState<'all' | KelBirgaItem['kind']>('all');
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const items = db.kelBirga.filter((it) => filter === 'all' || it.kind === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#152520] dark:text-[#EAF3EF]">
            Kel birga
          </h1>
          <p className="mt-1 text-sm text-[#4F665E] dark:text-[#98B2A8]">
            Kreativ fikrlash, aqlni charxlovchi IQ savollar, qiziqarli kimyo hazillari va foydali videolar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#E4EFEA] dark:bg-[#172520] border border-[#CFE0D6] dark:border-[#243831]">
          {(
            [
              { id: 'all', label: 'Barchasi' },
              { id: 'iq', label: 'IQ' },
              { id: 'qa', label: 'Savol-javob' },
              { id: 'video', label: 'Videolar' },
              { id: 'file', label: 'Fayllar' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                filter === t.id
                  ? 'bg-white dark:bg-[#233730] text-[#152520] dark:text-[#EAF3EF]'
                  : 'text-[#4F665E] dark:text-[#8CA89D]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-white/90 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-10 text-center text-sm text-[#5A736A] dark:text-[#8FA99F]">
          Bu bo‘limda hozircha materiallar yo‘q.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {items.map((item) => {
            const meta = KIND_LABEL[item.kind];
            const Icon = meta.icon;
            const isOpen = Boolean(revealed[item.id]);

            return (
              <div
                key={item.id}
                className="bg-white/92 dark:bg-[#14201C] border border-[#D4E3DC] dark:border-[#243831] rounded-2xl p-6 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#2F7D5D] dark:text-[#57B68E]">
                    <Icon className="w-4 h-4" />
                    <span>{meta.label}</span>
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#152520] dark:text-[#EAF3EF]">
                    {item.title}
                  </h2>
                  <p className="text-sm text-[#415950] dark:text-[#B5CBC2] leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="space-y-3 pt-2">
                  <KelBirgaMedia item={item} />

                  {item.answer && (
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() =>
                          setRevealed((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E6F8C] dark:text-[#65B4D1] hover:underline"
                      >
                        {isOpen ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" /> Javobni yashirish
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" /> Javobni ko‘rsatish
                          </>
                        )}
                      </button>

                      {isOpen && (
                        <p className="p-3.5 rounded-xl bg-[#EEF6F2] dark:bg-[#172822] border border-[#CBE0D6] dark:border-[#263C34] text-sm text-[#1F3A30] dark:text-[#D9ECE4] leading-relaxed">
                          {item.answer}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
