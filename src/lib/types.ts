export type OptionKey = "A" | "B" | "C" | "D";

export interface QuizQuestion {
  id: number;
  category: "caso_practico" | "excepcion" | "concepto_fino";
  question: string;
  options: Record<OptionKey, string>;
  correct: OptionKey;
  explanation: string;
  distractorAnalysis: Record<OptionKey, string>;
}

export interface QuotaInfo {
  used: number;
  limit: number;
  remaining: number;
  ipUsed?: number;
  ipLimit: number;
  storage: "upstash" | "memory";
}

export interface StudyPackage {
  title: string;
  notesMarkdown: string;
  quiz: QuizQuestion[];
  charCount: number;
}
