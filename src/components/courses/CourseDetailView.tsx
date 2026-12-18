import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  CheckCircle2,
  Circle,
  Play,
  PlayCircle,
  Clock,
  Award,
  ClipboardList,
} from 'lucide-react';
import { Course, CourseEpisode } from '../../data/coursesData';
import {
  CourseProgressState,
  getChapterStats,
  getCourseQuizTotals,
  getCourseStats,
  isEpisodeCompleted,
} from '../../lib/courseProgress';
import { PageHeader } from '../PageHeader';

interface CourseDetailViewProps {
  course: Course;
  progress: CourseProgressState;
  onBack: () => void;
  onSelectEpisode: (chapterId: string, episodeId: string) => void;
  onRegister?: () => void;
}

export function CourseDetailView({
  course,
  progress,
  onBack,
  onSelectEpisode,
  onRegister,
}: CourseDetailViewProps) {
  const stats = getCourseStats(progress, course);
  const quizTotals = getCourseQuizTotals(progress, course);

  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    const targetId = stats.resumeChapterId || course.chapters[0]?.id;
    if (targetId) initial[targetId] = true;
    return initial;
  });

  const toggleChapter = (chapterId: string) => {
    setExpandedChapters((prev) => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }));
  };

  const handleResume = () => {
    if (stats.resumeChapterId && stats.resumeEpisodeId) {
      onSelectEpisode(stats.resumeChapterId, stats.resumeEpisodeId);
    }
  };

  return (
    <div className="pb-28 md:pb-10 min-h-screen bg-transparent flex flex-col">
      <PageHeader
        title={course.title}
        subtitle={`${course.chapters.length} capítulos • ${stats.total} episódios`}
        onBack={onBack}
      />

      <main className="max-w-4xl mx-auto w-full flex-1 p-4 md:px-6 lg:px-8 space-y-5">
        {/* Progress & Resume */}
        <section className="parish-card parish-frame-gold rounded-[22px] p-4 space-y-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-stone-800">
              {stats.isCompleted ? 'Curso concluído' : 'Progresso'}
            </span>
            <span className="font-extrabold text-primary">
              {stats.completed}/{stats.total} episódios ({stats.percentage}%)
            </span>
          </div>

          <div className="h-2.5 w-full rounded-full bg-stone-200/80 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 bg-gradient-to-r from-primary to-primary-light"
              style={{ width: `${stats.percentage}%` }}
            />
          </div>

          {(quizTotals.correct > 0 || quizTotals.wrong > 0) && (
            <div className="flex items-center gap-3 text-xs font-bold pt-0.5">
              <span className="text-emerald-700">Acertos: {quizTotals.correct}</span>
              <span className="text-stone-300">•</span>
              <span className="text-red-600">Erros: {quizTotals.wrong}</span>
            </div>
          )}

          {stats.resumeChapterId && stats.resumeEpisodeId && (
            <button
              type="button"
              onClick={handleResume}
              className="w-full py-3 px-4 rounded-2xl parish-btn-primary font-bold text-sm flex items-center justify-between gap-3 active:scale-[0.985] transition-transform"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Play size={16} fill="currentColor" className="shrink-0" />
                <span className="truncate">
                  {stats.completed === 0
                    ? `Começar: ${stats.resumeEpisodeTitle}`
                    : `Continuar: ${stats.resumeEpisodeTitle}`}
                </span>
              </span>
              <ChevronRight size={18} className="shrink-0" />
            </button>
          )}

          {onRegister && (
            <button
              type="button"
              onClick={onRegister}
              className="w-full py-2.5 px-4 rounded-2xl bg-primary-soft text-primary border border-primary/20 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 hover:bg-primary/10 transition-colors"
            >
              <ClipboardList size={16} strokeWidth={2} />
              Fazer Inscrição neste Curso
            </button>
          )}
        </section>

        {/* Capítulos -> Episódios */}
        <section className="space-y-3">
          {course.chapters.map((chapter) => {
            const chapterStats = getChapterStats(progress, course.id, chapter);
            const isExpanded = Boolean(expandedChapters[chapter.id]);

            return (
              <div
                key={chapter.id}
                className="parish-card rounded-[20px] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleChapter(chapter.id)}
                  className="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-white/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-extrabold shrink-0 ${
                        chapterStats.isDone
                          ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                          : 'parish-icon-medallion text-primary'
                      }`}
                    >
                      {chapterStats.isDone ? (
                        <CheckCircle2 size={18} strokeWidth={2.2} />
                      ) : (
                        String(chapter.order).padStart(2, '0')
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-primary block">
                        Capítulo {chapter.order} • {chapterStats.completed}/{chapterStats.total}
                      </span>
                      <h3 className="font-bold text-stone-900 text-[15px] leading-snug truncate">
                        {chapter.title}
                      </h3>
                    </div>
                  </div>

                  <ChevronDown
                    size={18}
                    className={`text-stone-400 shrink-0 transition-transform duration-200 ${
                      isExpanded ? 'rotate-180 text-primary' : ''
                    }`}
                  />
                </button>

                {isExpanded && (
                  <div className="border-t border-gold/15 bg-white/55 divide-y divide-gold/10">
                    {chapter.episodes.map((ep: CourseEpisode, idx: number) => {
                      const done = isEpisodeCompleted(progress, course.id, ep.id);
                      const isCurrent = stats.resumeEpisodeId === ep.id;

                      return (
                        <button
                          key={ep.id}
                          type="button"
                          onClick={() => onSelectEpisode(chapter.id, ep.id)}
                          className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-primary-soft/40 transition-colors ${
                            isCurrent ? 'bg-primary-soft/30' : ''
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            {done ? (
                              <CheckCircle2
                                size={18}
                                strokeWidth={2.2}
                                className="text-emerald-600 shrink-0"
                              />
                            ) : isCurrent ? (
                              <PlayCircle
                                size={18}
                                strokeWidth={2.2}
                                className="text-primary shrink-0"
                              />
                            ) : (
                              <Circle
                                size={18}
                                strokeWidth={1.8}
                                className="text-stone-300 shrink-0"
                              />
                            )}

                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-bold text-stone-900 truncate">
                                Ep. {idx + 1}: {ep.title}
                              </p>
                              <p className="text-[11px] text-stone-500 flex items-center gap-1 mt-0.5">
                                <Clock size={11} />
                                {ep.durationMin} min • {ep.questions.length}{' '}
                                {ep.questions.length === 1 ? 'pergunta' : 'perguntas'}
                              </p>
                            </div>
                          </div>

                          <ChevronRight size={16} className="text-stone-400 shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {stats.isCompleted && (
          <section className="parish-card rounded-[20px] p-4 flex items-center justify-between gap-3 border-emerald-200 bg-emerald-50/70">
            <div className="flex items-center gap-2.5">
              <Award size={20} className="text-emerald-600 shrink-0" />
              <span className="text-xs font-extrabold text-emerald-900">
                Curso finalizado!
              </span>
            </div>
            <span className="text-xs font-extrabold text-stone-800">
              {quizTotals.correct} acertos / {quizTotals.wrong} erros
            </span>
          </section>
        )}
      </main>
    </div>
  );
}
