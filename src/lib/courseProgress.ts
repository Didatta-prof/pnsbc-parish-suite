import { Course, CourseChapter, CourseEpisode } from '../data/coursesData';

const STORAGE_KEY = 'pnsbc_course_progress_v2';

export interface CourseLastAccess {
  chapterId: string;
  episodeId: string;
  updatedAt: string;
}

export interface CourseProgressState {
  completedEpisodes: Record<string, string[]>;
  lastAccessed: Record<string, CourseLastAccess>;
  lastCourseId?: string;
  answers: Record<string, number>;
}

const emptyState: CourseProgressState = {
  completedEpisodes: {},
  lastAccessed: {},
  answers: {},
};

export function loadCourseProgress(): CourseProgressState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState;
    const parsed = JSON.parse(raw) as Partial<CourseProgressState>;
    return {
      completedEpisodes: parsed.completedEpisodes ?? {},
      lastAccessed: parsed.lastAccessed ?? {},
      lastCourseId: parsed.lastCourseId,
      answers: parsed.answers ?? {},
    };
  } catch {
    return emptyState;
  }
}

export function saveCourseProgress(state: CourseProgressState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function isEpisodeCompleted(
  state: CourseProgressState,
  courseId: string,
  episodeId: string
): boolean {
  return Boolean(state.completedEpisodes[courseId]?.includes(episodeId));
}

export function getEpisodeScore(
  state: CourseProgressState,
  episode: CourseEpisode
) {
  let correct = 0;
  let wrong = 0;
  let answered = 0;

  for (const q of episode.questions) {
    const selected = state.answers[q.id];
    if (selected !== undefined) {
      answered += 1;
      if (selected === q.correctIndex) {
        correct += 1;
      } else {
        wrong += 1;
      }
    }
  }

  return {
    correct,
    wrong,
    answered,
    total: episode.questions.length,
    allAnswered: episode.questions.length > 0 && answered === episode.questions.length,
  };
}

export function getCourseQuizTotals(state: CourseProgressState, course: Course) {
  let correct = 0;
  let wrong = 0;
  let totalQuestions = 0;

  for (const chapter of course.chapters) {
    for (const ep of chapter.episodes) {
      const score = getEpisodeScore(state, ep);
      correct += score.correct;
      wrong += score.wrong;
      totalQuestions += score.total;
    }
  }

  return { correct, wrong, totalQuestions };
}

export function getChapterStats(
  state: CourseProgressState,
  courseId: string,
  chapter: CourseChapter
) {
  const total = chapter.episodes.length;
  const completed = chapter.episodes.filter((ep) =>
    isEpisodeCompleted(state, courseId, ep.id)
  ).length;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  return {
    completed,
    total,
    percentage,
    isDone: total > 0 && completed === total,
  };
}

export function getCourseStats(state: CourseProgressState, course: Course) {
  const allEpisodes: { chapter: CourseChapter; episode: CourseEpisode }[] = [];
  for (const chapter of course.chapters) {
    for (const episode of chapter.episodes) {
      allEpisodes.push({ chapter, episode });
    }
  }

  const total = allEpisodes.length;
  const completed = allEpisodes.filter(({ episode }) =>
    isEpisodeCompleted(state, course.id, episode.id)
  ).length;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  const last = state.lastAccessed[course.id];
  const lastEntry = last
    ? allEpisodes.find(
        ({ chapter, episode }) =>
          chapter.id === last.chapterId && episode.id === last.episodeId
      )
    : undefined;

  const firstPending = allEpisodes.find(
    ({ episode }) => !isEpisodeCompleted(state, course.id, episode.id)
  );

  const resumeEntry = lastEntry || firstPending || allEpisodes[0];

  return {
    completed,
    total,
    percentage,
    isCompleted: total > 0 && completed === total,
    resumeChapterId: resumeEntry?.chapter.id,
    resumeEpisodeId: resumeEntry?.episode.id,
    resumeChapterTitle: resumeEntry?.chapter.title,
    resumeEpisodeTitle: resumeEntry?.episode.title,
  };
}

export function getNextEpisodeLocation(
  course: Course,
  currentChapterId: string,
  currentEpisodeId: string
): { chapterId: string; episodeId: string } | null {
  const chapterIndex = course.chapters.findIndex((c) => c.id === currentChapterId);
  if (chapterIndex === -1) return null;

  const chapter = course.chapters[chapterIndex];
  const epIndex = chapter.episodes.findIndex((e) => e.id === currentEpisodeId);
  if (epIndex === -1) return null;

  if (epIndex + 1 < chapter.episodes.length) {
    return {
      chapterId: chapter.id,
      episodeId: chapter.episodes[epIndex + 1].id,
    };
  }

  if (chapterIndex + 1 < course.chapters.length) {
    const nextChapter = course.chapters[chapterIndex + 1];
    if (nextChapter.episodes.length > 0) {
      return {
        chapterId: nextChapter.id,
        episodeId: nextChapter.episodes[0].id,
      };
    }
  }

  return null;
}

export function getPrevEpisodeLocation(
  course: Course,
  currentChapterId: string,
  currentEpisodeId: string
): { chapterId: string; episodeId: string } | null {
  const chapterIndex = course.chapters.findIndex((c) => c.id === currentChapterId);
  if (chapterIndex === -1) return null;

  const chapter = course.chapters[chapterIndex];
  const epIndex = chapter.episodes.findIndex((e) => e.id === currentEpisodeId);
  if (epIndex === -1) return null;

  if (epIndex - 1 >= 0) {
    return {
      chapterId: chapter.id,
      episodeId: chapter.episodes[epIndex - 1].id,
    };
  }

  if (chapterIndex - 1 >= 0) {
    const prevChapter = course.chapters[chapterIndex - 1];
    if (prevChapter.episodes.length > 0) {
      return {
        chapterId: prevChapter.id,
        episodeId: prevChapter.episodes[prevChapter.episodes.length - 1].id,
      };
    }
  }

  return null;
}
