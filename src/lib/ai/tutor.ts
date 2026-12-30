export interface ActiveQuestionGuard {
  correctAnswer: string;
  hintLevel1: string;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function sanitizeAntiJokiResponse(
  reply: string,
  activeQuestion: ActiveQuestionGuard | undefined,
  isSolved: boolean
): string {
  const cleaned = reply.replace(/—/g, ', ').trim();
  if (!activeQuestion || isSolved) {
    return cleaned;
  }

  const answer = activeQuestion.correctAnswer.trim();
  if (!answer) {
    return cleaned;
  }

  const escaped = escapeRegExp(answer);
  const directLeakPatterns = [
    new RegExp(`jawab(?:an(?:nya)?)?(?:\\s+yang\\s+benar)?\\s*(?:adalah|ialah|:|=)\\s*["']?${escaped}["']?`, 'i'),
    new RegExp(`hasil(?:nya)?\\s*(?:adalah|yaitu|=)\\s*["']?${escaped}["']?`, 'i'),
  ];

  const leaked = directLeakPatterns.some((pattern) => pattern.test(cleaned));
  if (leaked) {
    return `Kita belum langsung buka jawaban akhirnya ya. Coba langkah ini dulu: ${activeQuestion.hintLevel1}`;
  }

  return cleaned;
}
