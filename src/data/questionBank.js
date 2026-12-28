import { qurl } from './qurl'

// Question bank for the NCERT (History + Political Science, Class 6-12) app.
// Data is produced by scripts/build-questions.mjs:
//   public/questions/manifest.json            Class -> Subject -> Part -> Chapter -> Topic tree
//   public/questions/<vol>/chNN.json          questions of one chapter (each has a topic id)

let manifestPromise = null
const chapterCache = new Map()

export function loadManifest() {
  if (!manifestPromise) {
    manifestPromise = fetch(qurl('/questions/manifest.json')).then((r) => r.json())
  }
  return manifestPromise
}

/** Flattens the manifest into one entry per topic, with everything a quiz scope needs. */
export function flattenTopics(manifest) {
  const out = []
  for (const cls of manifest.classes) {
    for (const subj of cls.subjects) {
      for (const part of subj.parts) {
        for (const ch of part.chapters) {
          for (const t of ch.topics) {
            out.push({
              key: `${part.vol}|${ch.file}|${t.id}`,
              topicId: t.id,
              topicName: t.title,
              count: t.count,
              vol: part.vol,
              file: ch.file,
              chapterNo: ch.no,
              chapterTitle: ch.title,
              partLabel: part.label,
              subject: subj.subject,
              classNo: cls.class,
            })
          }
        }
      }
    }
  }
  return out
}

function loadChapter(file) {
  if (!chapterCache.has(file)) {
    chapterCache.set(
      file,
      fetch(qurl(`/questions/${file}`)).then((r) => r.json())
    )
  }
  return chapterCache.get(file)
}

/**
 * Loads all questions for the given topic refs (each ref = an entry from flattenTopics).
 * Each question is tagged with its class/subject/part/chapter/topic labels for the Review screen.
 */
export async function loadQuestionsForTopics(topicRefs) {
  const byFile = new Map()
  for (const ref of topicRefs) {
    if (!byFile.has(ref.file)) byFile.set(ref.file, new Set())
    byFile.get(ref.file).add(ref.topicId)
  }
  const refByKey = new Map(topicRefs.map((r) => [`${r.file}|${r.topicId}`, r]))
  const groups = await Promise.all(
    [...byFile.entries()].map(async ([file, topicIds]) => {
      const data = await loadChapter(file)
      return data.questions
        .filter((q) => topicIds.has(q.topic))
        .map((q) => {
          const ref = refByKey.get(`${file}|${q.topic}`)
          return {
            ...q,
            unitName: ref ? `${ref.chapterTitle} (${ref.partLabel})` : '',
            topicName: ref ? ref.topicName : '',
            topicKey: ref ? ref.key : '',
          }
        })
    })
  )
  return groups.flat()
}

let setsIndexPromise = null
/** Index of all fixed practice sets (built by scripts/build-questions.mjs). */
export function loadSetsIndex() {
  if (!setsIndexPromise) {
    setsIndexPromise = fetch(qurl('/questions/sets/index.json')).then((r) => r.json())
  }
  return setsIndexPromise
}

/**
 * Loads one fixed practice set as a list of questions, in the set's fixed order.
 * Each question gets the same topic/chapter labels as loadQuestionsForTopics (used by Review and PDFs).
 */
export async function loadFixedSet(slug) {
  const set = await fetch(qurl(`/questions/sets/${slug}.json`)).then((r) => r.json())
  const out = []
  for (const ref of set.refs) {
    const chapter = await loadChapter(ref.file)
    const byId = new Map(chapter.questions.map((q) => [q.id, q]))
    const topicName = new Map(chapter.topics.map((t) => [t.id, t.title]))
    for (const id of ref.ids) {
      const q = byId.get(id)
      if (!q) continue
      out.push({ ...q, unitName: ref.subject ? `${ref.subject} · ${ref.chapter}` : ref.chapter, topicName: topicName.get(q.topic) ?? '' })
    }
  }
  return { label: set.label, questions: out }
}

/** Fetches the full chapter JSON (used for Chapter view and progress counts). */
export function loadChapterFile(file) {
  return loadChapter(file)
}

export function shuffle(array) {
  const result = [...array]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** Picks `count` random questions from `pool` (or all of it, shuffled, if pool is smaller). */
export function sampleQuestions(pool, count) {
  return shuffle(pool).slice(0, Math.min(count, pool.length))
}

/** Shuffles each question's options and remaps correctIndex accordingly. */
export function shuffleQuestionOptions(question) {
  const order = shuffle([0, 1, 2, 3])
  const options = order.map((i) => question.options[i])
  const correctIndex = order.indexOf(question.correctIndex)
  return { ...question, options, correctIndex }
}

/** Shuffles question order and each question's options (for a fresh quiz run). */
export function prepareQuizQuestions(pool, count) {
  return sampleQuestions(pool, count).map(shuffleQuestionOptions)
}
