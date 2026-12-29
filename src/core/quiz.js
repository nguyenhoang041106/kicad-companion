// Quiz rules without any page.

/** Fisher and Yates. `dice` returns a number from 0 up to, not including, 1. */
export function shuffled(list, dice = Math.random) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

export const paper = (questions, dice) => shuffled(questions, dice).map((q) => ({ ...q, options: shuffled([q.right, ...q.wrong], dice) }));

export function recordQuiz(progress, id, right, of) {
  const old = progress.quiz[id];
  const best = old && old.of === of ? Math.max(old.best, right) : right;
  progress.quiz[id] = { best, last: right, of, tries: (old?.tries ?? 0) + 1 };
}
