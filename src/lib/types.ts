export interface MaterialSourceDTO {
  id: string;
  chapterId: string;
  type: string;
  title: string;
  youtubeId: string | null;
  sourceRef: string | null;
  extractedText: string;
  allowShorts: boolean;
}

export interface SubChapterVideoDTO {
  title: string;
  youtubeId: string;
  webUrl: string;
}

export interface SubChapterModuleDTO {
  title: string;
  type: string;
  url: string;
  webUrl: string;
}

export interface SubChapterDTO {
  id: string;
  chapterId: string;
  orderIndex: number;
  title: string;
  summary: string;
  videosJson: string;
  modulesJson: string;
  questionCount: number;
}

export interface ChapterDTO {
  id: string;
  subjectId: string;
  orderIndex: number;
  semester: number;
  title: string;
  goalSummary: string;
  coreConceptsMd: string;
  flashcardsJson: string;
  isActiveThisWeek: boolean;
  subChapters?: SubChapterDTO[];
  materials?: MaterialSourceDTO[];
  subject?: { id: string; code: string; name: string };
}

export interface SubjectDTO {
  id: string;
  code: string;
  name: string;
  isEnabled: boolean;
  sortOrder: number;
  chapters: ChapterDTO[];
}

export interface ScheduleDTO {
  id: string;
  dayOfWeek: number;
  subjectId: string;
  subject: { id: string; code: string; name: string };
}

export interface AttemptDTO {
  id: string;
  selectedAnswer: string;
  isCorrect: boolean;
  createdAt: string;
}

export interface QuestionDTO {
  id: string;
  orderIndex: number;
  prompt: string;
  visualHint: string | null;
  optionsJson: string;
  correctAnswer: string;
  hintLevel1: string;
  hintLevel2: string;
  explanation: string;
  conceptTag: string;
  attempts: AttemptDTO[];
}

export interface MissionDTO {
  id: string;
  childId: string;
  chapterId: string;
  missionDate: string;
  title: string;
  status: string;
  sourceMode: string;
  estimatedMins: number;
  subChapterTitle?: string | null;
  chapter: ChapterDTO & {
    subject: { id: string; code: string; name: string };
    materials: MaterialSourceDTO[];
    subChapters?: SubChapterDTO[];
  };
  questions: QuestionDTO[];
}

export interface ChildDTO {
  id: string;
  slug: 'lutfi' | 'farid' | 'satria';
  name: string;
  gradeLabel: string;
  phaseLabel: string;
  uiMode: 'JUNIOR' | 'SCHOLAR';
  avatarInitial: string;
  accentColor: string;
  stars: number;
  streakDays: number;
  activeSemester?: '1' | '2' | 'all';
  weakConceptsJson: string;
  subjects: SubjectDTO[];
  schedules: ScheduleDTO[];
}
