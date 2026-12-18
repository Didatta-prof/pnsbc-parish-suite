import React, { useState } from 'react';
import {
  Clock,
  ChevronRight,
  Play,
  GraduationCap,
  HeartHandshake,
  Flame,
  Award,
  Layers,
  PlayCircle,
  ClipboardList,
  MapPin,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { RegistrationModal, RegistrationTarget } from '../components/RegistrationModal';
import { useAppContext } from '../context/AppContext';
import { Course, CourseCategory, INITIAL_COURSES } from '../data/coursesData';
import {
  CourseProgressState,
  getCourseStats,
  loadCourseProgress,
  saveCourseProgress,
} from '../lib/courseProgress';
import { CourseDetailView } from '../components/courses/CourseDetailView';
import { LessonPlayerView } from '../components/courses/LessonPlayerView';

type FilterOption = 'Todos' | CourseCategory;

const categoryOptions: FilterOption[] = ['Todos', 'Sacramentos', 'Matrimônio', 'Liturgia'];

function getCourseIcon(courseId: string) {
  if (courseId === 'curso-noivado') return HeartHandshake;
  if (courseId === 'curso-coroinhas') return Flame;
  return GraduationCap;
}

export function Catequese({ onBack }: { onBack?: () => void }) {
  const { parish } = useAppContext();
  const [categoryFilter, setCategoryFilter] = useState<FilterOption>('Todos');
  const [regTarget, setRegTarget] = useState<RegistrationTarget | null>(null);
  const [progress, setProgress] = useState<CourseProgressState>(() =>
    loadCourseProgress()
  );
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null);
  const [activeEpisodeLoc, setActiveEpisodeLoc] = useState<{
    chapterId: string;
    episodeId: string;
  } | null>(null);

  const updateProgress = (
    updater: (prev: CourseProgressState) => CourseProgressState
  ) => {
    setProgress((prev) => {
      const next = updater(prev);
      saveCourseProgress(next);
      return next;
    });
  };

  const recordEpisodeAccess = (
    courseId: string,
    chapterId: string,
    episodeId: string
  ) => {
    updateProgress((prev) => ({
      ...prev,
      lastCourseId: courseId,
      lastAccessed: {
        ...prev.lastAccessed,
        [courseId]: {
          chapterId,
          episodeId,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
  };

  const handleOpenCourse = (course: Course) => {
    setActiveCourseId(course.id);
    setActiveEpisodeLoc(null);
  };

  const handleOpenEpisode = (
    courseId: string,
    chapterId: string,
    episodeId: string
  ) => {
    setActiveCourseId(courseId);
    setActiveEpisodeLoc({ chapterId, episodeId });
    recordEpisodeAccess(courseId, chapterId, episodeId);
  };

  const handleAnswerQuestion = (
    courseId: string,
    episodeId: string,
    questionId: string,
    selectedIndex: number,
    allEpisodeQuestionsAnswered: boolean
  ) => {
    updateProgress((prev) => {
      const currentDone = prev.completedEpisodes[courseId] || [];
      const nextDone =
        allEpisodeQuestionsAnswered && !currentDone.includes(episodeId)
          ? [...currentDone, episodeId]
          : currentDone;

      return {
        ...prev,
        lastCourseId: courseId,
        answers: {
          ...prev.answers,
          [questionId]: selectedIndex,
        },
        completedEpisodes: {
          ...prev.completedEpisodes,
          [courseId]: nextDone,
        },
      };
    });
  };

  const activeCourse = activeCourseId
    ? INITIAL_COURSES.find((c) => c.id === activeCourseId)
    : undefined;

  if (activeCourse && activeEpisodeLoc) {
    return (
      <LessonPlayerView
        course={activeCourse}
        chapterId={activeEpisodeLoc.chapterId}
        episodeId={activeEpisodeLoc.episodeId}
        progress={progress}
        onBackToCourse={() => setActiveEpisodeLoc(null)}
        onNavigateEpisode={(chapId, epId) =>
          handleOpenEpisode(activeCourse.id, chapId, epId)
        }
        onAnswerQuestion={handleAnswerQuestion}
      />
    );
  }

  if (activeCourse) {
    return (
      <>
        <CourseDetailView
          course={activeCourse}
          progress={progress}
          onBack={() => setActiveCourseId(null)}
          onSelectEpisode={(chapId, epId) =>
            handleOpenEpisode(activeCourse.id, chapId, epId)
          }
          onRegister={() =>
            setRegTarget({
              origem: 'Curso',
              referenciaId: activeCourse.id,
              referenciaTitulo: activeCourse.title,
              subtitle: activeCourse.category,
            })
          }
        />
        <RegistrationModal target={regTarget} onClose={() => setRegTarget(null)} />
      </>
    );
  }

  const lastCourse = progress.lastCourseId
    ? INITIAL_COURSES.find((c) => c.id === progress.lastCourseId)
    : undefined;
  const lastCourseStats = lastCourse
    ? getCourseStats(progress, lastCourse)
    : undefined;

  const filteredCourses =
    categoryFilter === 'Todos'
      ? INITIAL_COURSES
      : INITIAL_COURSES.filter((c) => c.category === categoryFilter);

  return (
    <div className="pb-28 md:pb-8 min-h-screen bg-transparent flex flex-col">
      <PageHeader
        title="Cursos"
        subtitle="Capítulos, videoaulas e perguntas"
        onBack={onBack}
      />

      <main className="max-w-7xl mx-auto w-full flex-1 p-4 md:px-6 lg:px-8 space-y-5">
        {lastCourse &&
          lastCourseStats &&
          lastCourseStats.resumeChapterId &&
          lastCourseStats.resumeEpisodeId && (
            <section className="parish-card-crimson rounded-[22px] p-4 text-white space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-gold-bright">
                  Continuar
                </span>
                <span className="text-xs font-extrabold text-gold-light">
                  {lastCourseStats.percentage}%
                </span>
              </div>

              <div>
                <h2 className="text-base font-extrabold leading-snug">
                  {lastCourse.title}
                </h2>
                <p className="text-xs text-white/80 line-clamp-1 mt-0.5">
                  {lastCourseStats.resumeChapterTitle} • {lastCourseStats.resumeEpisodeTitle}
                </p>
              </div>

              <div className="h-2 w-full rounded-full bg-black/30 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gold-bright transition-all duration-500"
                  style={{ width: `${lastCourseStats.percentage}%` }}
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  handleOpenEpisode(
                    lastCourse.id,
                    lastCourseStats.resumeChapterId!,
                    lastCourseStats.resumeEpisodeId!
                  )
                }
                className="w-full py-2.5 px-4 rounded-2xl bg-white text-primary font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 hover:bg-gold-light active:scale-[0.985] transition-all shadow-md"
              >
                <Play size={15} fill="currentColor" />
                Retomar episódio
              </button>
            </section>
          )}

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {categoryOptions.map((cat) => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border ${
                  active
                    ? 'parish-btn-primary text-white border-transparent'
                    : 'bg-white/75 text-stone-700 border-gold/25 hover:border-primary/35'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCourses.map((course) => {
            const stats = getCourseStats(progress, course);
            const CourseIcon = getCourseIcon(course.id);

            return (
              <button
                key={course.id}
                type="button"
                onClick={() => handleOpenCourse(course)}
                className="parish-card text-left rounded-[22px] p-5 flex flex-col justify-between gap-4 hover:border-primary/35 active:scale-[0.988] transition-all group"
              >
                <div className="space-y-3 w-full">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-[15px] parish-icon-medallion text-primary flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                        <CourseIcon size={21} strokeWidth={1.85} />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-primary block">
                          {course.category}
                        </span>
                        <h3 className="font-extrabold text-stone-900 text-[16px] leading-snug line-clamp-1 group-hover:text-primary transition-colors">
                          {course.title}
                        </h3>
                      </div>
                    </div>

                    {stats.isCompleted ? (
                      <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1 shrink-0">
                        <Award size={11} />
                        Concluído
                      </span>
                    ) : (
                      <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-primary-soft text-primary border border-primary/15 shrink-0">
                        {stats.percentage}%
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-stone-500">
                    <span className="inline-flex items-center gap-1">
                      <Layers size={12} className="text-primary" />
                      {course.chapters.length} capítulos
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <PlayCircle size={12} className="text-primary" />
                      {stats.total} episódios
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} className="text-primary" />
                      {course.estimatedHours}
                    </span>
                  </div>
                </div>

                <div className="w-full space-y-2.5 pt-2 border-t border-gold/15">
                  <div className="h-1.5 w-full rounded-full bg-stone-200/80 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        stats.isCompleted ? 'bg-emerald-500' : 'bg-primary'
                      }`}
                      style={{ width: `${stats.percentage}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-stone-500">
                      {stats.completed}/{stats.total} episódios
                    </span>
                    <span className="font-bold text-primary inline-flex items-center gap-0.5 shrink-0 group-hover:translate-x-0.5 transition-transform">
                      {stats.completed > 0 ? 'Continuar' : 'Acessar'}
                      <ChevronRight size={14} />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Turmas de Catequese com Inscrições */}
        {parish.catequese.length > 0 && (
          <section className="space-y-3 pt-2">
            <div className="flex items-center justify-between gap-2 px-1">
              <h2 className="text-xs font-extrabold uppercase tracking-[0.14em] text-primary">
                Turmas de Catequese na Paróquia
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {parish.catequese.map((turma) => (
                <div
                  key={turma.id}
                  className="parish-card rounded-[22px] p-5 flex flex-col justify-between gap-3.5"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="bg-primary-soft text-primary border border-primary/15 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase">
                        {turma.idadePublico}
                      </span>
                      {turma.inscricoesAbertas && (
                        <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">
                          Inscrições Abertas
                        </span>
                      )}
                    </div>
                    <h3 className="font-extrabold text-stone-900 text-[16px] leading-snug">
                      {turma.turma}
                    </h3>
                    <p className="text-xs text-stone-600 leading-relaxed">
                      {turma.descricao}
                    </p>
                    <div className="space-y-1 pt-1 text-[11px] font-semibold text-stone-500">
                      <p className="flex items-center gap-1.5">
                        <Clock size={12} className="text-primary shrink-0" />
                        <span>{turma.diaHorario}</span>
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPin size={12} className="text-primary shrink-0" />
                        <span>{turma.local}</span>
                      </p>
                    </div>
                  </div>

                  {turma.inscricoesAbertas && (
                    <button
                      type="button"
                      onClick={() =>
                        setRegTarget({
                          origem: 'Catequese',
                          referenciaId: turma.id,
                          referenciaTitulo: turma.turma,
                          subtitle: `${turma.diaHorario} • ${turma.idadePublico}`,
                        })
                      }
                      className="w-full py-2.5 px-4 rounded-xl parish-btn-primary font-bold text-xs flex items-center justify-center gap-1.5"
                    >
                      <ClipboardList size={14} strokeWidth={2} />
                      Fazer Inscrição
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <RegistrationModal target={regTarget} onClose={() => setRegTarget(null)} />
    </div>
  );
}
