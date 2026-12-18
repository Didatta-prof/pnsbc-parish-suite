import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Video,
  Award,
} from 'lucide-react';
import { Course, CourseChapter, CourseEpisode } from '../../data/coursesData';
import {
  CourseProgressState,
  getCourseQuizTotals,
  getCourseStats,
  getEpisodeScore,
  getNextEpisodeLocation,
  getPrevEpisodeLocation,
} from '../../lib/courseProgress';
import { VideoPlayer } from '../VideoPlayer';

interface LessonPlayerViewProps {
  course: Course;
  chapterId: string;
  episodeId: string;
  progress: CourseProgressState;
  onBackToCourse: () => void;
  onNavigateEpisode: (chapterId: string, episodeId: string) => void;
  onAnswerQuestion: (
    courseId: string,
    episodeId: string,
    questionId: string,
    selectedIndex: number,
    allEpisodeQuestionsAnswered: boolean
  ) => void;
}

export function LessonPlayerView({
  course,
  chapterId,
  episodeId,
  progress,
  onBackToCourse,
  onNavigateEpisode,
  onAnswerQuestion,
}: LessonPlayerViewProps) {
  const chapter: CourseChapter | undefined =
    course.chapters.find((c) => c.id === chapterId) || course.chapters[0];
  const epIndex = chapter ? chapter.episodes.findIndex((e) => e.id === episodeId) : -1;
  const episode: CourseEpisode | undefined =
    (epIndex >= 0 ? chapter?.episodes[epIndex] : chapter?.episodes[0]) ||
    course.chapters[0]?.episodes[0];

  const resolvedChapterId = chapter?.id || '';
  const resolvedEpisodeId = episode?.id || '';

  const [videoFinished, setVideoFinished] = useState(false);

  useEffect(() => {
    // If episode already has answered questions, show quiz right away
    const hasAnswers = episode?.questions.some((q) => progress.answers[q.id] !== undefined);
    setVideoFinished(Boolean(hasAnswers));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [resolvedEpisodeId]);

  if (!chapter || !episode) {
    return null;
  }

  const stats = getCourseStats(progress, course);
  const epScore = getEpisodeScore(progress, episode);
  const courseTotals = getCourseQuizTotals(progress, course);
  const nextLoc = getNextEpisodeLocation(course, resolvedChapterId, resolvedEpisodeId);
  const prevLoc = getPrevEpisodeLocation(course, resolvedChapterId, resolvedEpisodeId);

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    if (progress.answers[questionId] !== undefined) return;

    const answeredAfter =
      episode.questions.filter(
        (q) => q.id === questionId || progress.answers[q.id] !== undefined
      ).length === episode.questions.length;

    onAnswerQuestion(
      course.id,
      episode.id,
      questionId,
      optionIndex,
      answeredAfter
    );
  };

  return (
    <div className="min-h-screen bg-transparent flex flex-col pb-32 md:pb-24">
      {/* Header */}
      <header
        className="sticky top-0 z-30 glass-crimson text-white border-b border-gold-bright/35 shadow-[0_6px_22px_rgba(99,5,6,0.26)]"
        style={{ paddingTop: 'max(env(safe-area-inset-top, 0px), 10px)' }}
      >
        <div className="max-w-3xl mx-auto px-3 md:px-6 pb-3 pt-1 space-y-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBackToCourse}
              aria-label="Voltar para capítulos"
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 active:scale-92 flex items-center justify-center transition-all shrink-0 border border-white/25"
            >
              <ChevronLeft size={20} strokeWidth={2.2} />
            </button>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-gold-light truncate">
                {course.title} • Cap. {chapter.order}
              </p>
              <h1 className="text-sm md:text-base font-bold truncate leading-tight">
                {episode.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="h-1.5 flex-1 rounded-full bg-black/30 overflow-hidden">
              <div
                className="h-full rounded-full bg-gold-bright transition-all duration-500"
                style={{ width: `${stats.percentage}%` }}
              />
            </div>
            <span className="text-[10px] font-extrabold text-gold-light tabular-nums">
              {stats.percentage}%
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto w-full flex-1 p-4 md:px-6 space-y-5">
        {/* Player de vídeo único */}
        <div className="rounded-[22px] overflow-hidden border border-gold/30 shadow-md bg-stone-950 aspect-video w-full">
          {episode.youtubeId ? (
            <VideoPlayer videoId={episode.youtubeId} title={episode.title} />
          ) : episode.videoUrl ? (
            <video
              src={episode.videoUrl}
              controls
              playsInline
              onEnded={() => setVideoFinished(true)}
              className="w-full h-full object-contain bg-black"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-primary-dark via-stone-950 to-crimson flex flex-col items-center justify-center text-white p-5 text-center">
              <div className="w-14 h-14 rounded-full bg-white/12 border border-gold-bright/40 flex items-center justify-center mb-3">
                <Video size={24} className="text-gold-bright" />
              </div>
              <p className="text-sm font-bold leading-snug max-w-sm">{episode.title}</p>
              <p className="text-[11px] text-white/75 mt-1">
                Episódio em vídeo ({episode.durationMin} min)
              </p>
            </div>
          )}
        </div>

        {/* Botão para abrir as perguntas após terminar o vídeo */}
        {!videoFinished && (
          <button
            type="button"
            onClick={() => setVideoFinished(true)}
            className="w-full py-3.5 px-4 rounded-2xl parish-btn-primary font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.985] transition-transform"
          >
            Terminei o vídeo • Responder perguntas
          </button>
        )}

        {/* Perguntas após o vídeo */}
        {videoFinished && (
          <section className="space-y-4">
            {episode.questions.map((q, qIdx) => {
              const selected = progress.answers[q.id];
              const isAnswered = selected !== undefined;
              const isCorrect = selected === q.correctIndex;

              return (
                <div
                  key={q.id}
                  className="parish-card rounded-[22px] p-4 space-y-3"
                >
                  <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
                    Pergunta {qIdx + 1} de {episode.questions.length}
                  </p>
                  <h2 className="text-sm md:text-base font-bold text-stone-900 leading-snug">
                    {q.question}
                  </h2>

                  <div className="space-y-2">
                    {q.options.map((opt, optIdx) => {
                      const isThisSelected = selected === optIdx;
                      const isThisCorrect = optIdx === q.correctIndex;

                      let btnStyle =
                        'bg-white/85 border-gold/25 text-stone-800 hover:border-primary/40';
                      if (isAnswered) {
                        if (isThisCorrect) {
                          btnStyle =
                            'bg-emerald-50 border-emerald-500 text-emerald-900 font-bold';
                        } else if (isThisSelected) {
                          btnStyle =
                            'bg-red-50 border-red-500 text-red-900 font-bold';
                        } else {
                          btnStyle = 'bg-white/50 border-stone-200 text-stone-400';
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={isAnswered}
                          onClick={() => handleSelectOption(q.id, optIdx)}
                          className={`w-full text-left px-4 py-3 rounded-xl border text-xs md:text-sm transition-all flex items-center justify-between gap-2 ${btnStyle}`}
                        >
                          <span>{opt}</span>
                          {isAnswered && isThisCorrect && (
                            <CheckCircle2 size={17} className="text-emerald-600 shrink-0" />
                          )}
                          {isAnswered && isThisSelected && !isThisCorrect && (
                            <XCircle size={17} className="text-red-600 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {isAnswered && (
                    <p
                      className={`text-xs font-extrabold ${
                        isCorrect ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {isCorrect ? 'Certo!' : 'Errado!'}
                    </p>
                  )}
                </div>
              );
            })}

            {/* Resultado em números ao final do episódio */}
            {epScore.allAnswered && (
              <div className="parish-card parish-frame-gold rounded-[22px] p-4 space-y-2">
                <p className="text-xs font-extrabold uppercase tracking-wider text-stone-500">
                  Resultado do episódio
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-center">
                    <span className="block text-2xl font-black text-emerald-700">
                      {epScore.correct}
                    </span>
                    <span className="text-xs font-bold text-emerald-800">
                      {epScore.correct === 1 ? 'Acerto' : 'Acertos'}
                    </span>
                  </div>
                  <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-center">
                    <span className="block text-2xl font-black text-red-600">
                      {epScore.wrong}
                    </span>
                    <span className="text-xs font-bold text-red-700">
                      {epScore.wrong === 1 ? 'Erro' : 'Erros'}
                    </span>
                  </div>
                </div>

                {/* Resultado geral no fim de tudo */}
                {!nextLoc && (
                  <div className="pt-2 border-t border-gold/20 flex items-center justify-between text-xs font-extrabold text-stone-900">
                    <span className="flex items-center gap-1.5 text-primary">
                      <Award size={16} />
                      Total do curso:
                    </span>
                    <span>
                      {courseTotals.correct} acertos • {courseTotals.wrong} erros
                    </span>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Apenas botões Anterior e Próximo */}
      <div
        className="fixed bottom-16 md:bottom-0 left-0 right-0 md:left-56 lg:left-64 z-20 glass border-t border-gold/30 px-4 py-3"
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 12px)' }}
      >
        <div className="max-w-3xl mx-auto grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!prevLoc}
            onClick={() => prevLoc && onNavigateEpisode(prevLoc.chapterId, prevLoc.episodeId)}
            className="py-3 px-4 rounded-2xl border border-gold/35 bg-white/85 text-stone-800 font-bold text-sm flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:pointer-events-none active:scale-95 transition-all"
          >
            <ChevronLeft size={17} />
            Anterior
          </button>

          <button
            type="button"
            onClick={() =>
              nextLoc
                ? onNavigateEpisode(nextLoc.chapterId, nextLoc.episodeId)
                : onBackToCourse()
            }
            className="py-3 px-4 rounded-2xl parish-btn-primary font-bold text-sm flex items-center justify-center gap-1.5 active:scale-95 transition-all"
          >
            {nextLoc ? 'Próximo' : 'Finalizar'}
            <ChevronRight size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
