// Progress from quiz history.
//
// Rule (from CLAUDE.md): a topic is COMPLETE when, in the learner's latest answers,
// at least 80% of its questions are answered correctly. Chapter / Part / Subject / Class
// are complete when everything under them is complete.
//
// A question's "latest answer" = its answer in the most recent attempt that contained it.
// Question ids look like  c08_ps_main_ch01_t01_q01  →  vol c08_ps_main, chapter 01, topic t01.

export const COMPLETE_THRESHOLD = 0.8

const ID_RE = /^(.+)_ch(\d+)_(t\d+)_q\d+$/

/** Topic key used by questionBank.flattenTopics: `${vol}|${file}|${topicId}`. */
export function topicKeyFromQuestionId(id) {
  const m = ID_RE.exec(id)
  if (!m) return null
  const [, vol, ch, topic] = m
  return `${vol}|${vol}/ch${ch}.json|${topic}`
}

/**
 * attempts: array from historyService.getAllAttempts() WITH questions, oldest first.
 * Returns { latest: Map<questionId, {correct:boolean, question}> }.
 */
export function latestAnswers(attempts) {
  const latest = new Map()
  const ordered = [...attempts].sort((a, b) => a.timestamp - b.timestamp)
  for (const att of ordered) {
    for (const q of att.questions ?? []) {
      if (q.userAnswer === null || q.userAnswer === undefined) continue
      latest.set(q.id, { correct: q.userAnswer === q.correctIndex, question: q })
    }
  }
  return { latest }
}

/** Per-topic stats: { [topicKey]: { total, correct, complete } } */
export function topicStats(topics, latest) {
  const correctByTopic = new Map()
  for (const [id, v] of latest) {
    if (!v.correct) continue
    const key = topicKeyFromQuestionId(id)
    if (key) correctByTopic.set(key, (correctByTopic.get(key) ?? 0) + 1)
  }
  const out = {}
  for (const t of topics) {
    const correct = correctByTopic.get(t.key) ?? 0
    const total = t.count
    out[t.key] = { total, correct, complete: total > 0 && correct / total >= COMPLETE_THRESHOLD }
  }
  return out
}

/** Question ids whose latest answer was wrong (Galat Notebook). */
export function wrongQuestions(latest) {
  const out = []
  for (const [, v] of latest) if (!v.correct) out.push(v.question)
  return out
}
