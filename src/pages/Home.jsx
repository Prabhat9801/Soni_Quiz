import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loadManifest, flattenTopics } from '../data/questionBank'
import { getAttemptsWithQuestions } from '../db/historyService'
import { latestAnswers, topicStats, wrongQuestions, COMPLETE_THRESHOLD } from '../lib/progress'

const TIMERS = [
  { label: 'Koi timer nahi', value: null },
  { label: '15 min', value: 15 * 60 },
  { label: '30 min', value: 30 * 60 },
  { label: '60 min', value: 60 * 60 },
]

function Badge({ complete, correct, total }) {
  if (complete) {
    return <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">✅ Ab padhne ki zarurat nahi</span>
  }
  if (!total) return null
  return (
    <span className="shrink-0 text-xs text-slate-500">
      {correct}/{total} sahi
    </span>
  )
}

export default function Home() {
  const navigate = useNavigate()
  const [manifest, setManifest] = useState(null)
  const [attempts, setAttempts] = useState([])
  const [selected, setSelected] = useState(() => new Set())
  const [isExam, setIsExam] = useState(false)
  const [timer, setTimer] = useState(null)
  const [count, setCount] = useState(20)
  const [openNodes, setOpenNodes] = useState(() => new Set())

  useEffect(() => {
    let cancelled = false
    Promise.all([loadManifest(), getAttemptsWithQuestions()]).then(([m, a]) => {
      if (cancelled) return
      setManifest(m)
      setAttempts(a)
    })
    return () => { cancelled = true }
  }, [])

  const topics = useMemo(() => (manifest ? flattenTopics(manifest) : []), [manifest])
  const { latest } = useMemo(() => latestAnswers(attempts), [attempts])
  const stats = useMemo(() => topicStats(topics, latest), [topics, latest])
  const wrong = useMemo(() => wrongQuestions(latest), [latest])
  const topicByKey = useMemo(() => new Map(topics.map((t) => [t.key, t])), [topics])

  const selectedTopics = useMemo(() => [...selected].map((k) => topicByKey.get(k)).filter(Boolean), [selected, topicByKey])
  const selectedQuestionCount = selectedTopics.reduce((n, t) => n + t.count, 0)

  function toggleSet(keys, on) {
    setSelected((prev) => {
      const next = new Set(prev)
      for (const k of keys) {
        if (on) next.add(k)
        else next.delete(k)
      }
      return next
    })
  }

  function toggleOpen(id) {
    setOpenNodes((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function startQuiz() {
    if (!selectedTopics.length) return
    const n = Math.max(1, Math.min(Number(count) || 1, selectedQuestionCount))
    const label = selectedTopics.length === 1
      ? `${selectedTopics[0].chapterTitle} · ${selectedTopics[0].topicName}`
      : `${selectedTopics.length} topics (${selectedQuestionCount} questions)`
    navigate('/quiz', {
      state: {
        mode: 'quiz',
        topicRefs: selectedTopics,
        questionCount: n,
        timerSeconds: timer,
        scopeLabel: label,
        isExam,
      },
    })
  }

  function startGalat() {
    if (!wrong.length) return
    const n = Math.max(1, Math.min(Number(count) || 1, wrong.length))
    navigate('/quiz', {
      state: {
        mode: 'galat',
        pool: wrong.map((q) => ({ ...q, userAnswer: undefined })),
        questionCount: n,
        timerSeconds: timer,
        scopeLabel: `Galat Notebook (${wrong.length} galat)`,
        isExam,
      },
    })
  }

  if (!manifest) {
    return <div className="text-slate-500">Loading…</div>
  }

  const doneTopics = topics.filter((t) => stats[t.key]?.complete).length

  return (
    <div className="pb-40">
      <h1 className="text-xl sm:text-2xl font-bold text-slate-900 mb-1">Class 6–12 · History & Political Science</h1>
      <p className="text-sm sm:text-base text-slate-600 mb-1">
        NCERT (pre-2020 editions), Hindi medium. Har topic ke {Math.round(COMPLETE_THRESHOLD * 100)}% se zyada sahi jawab = topic complete.
      </p>
      <p className="text-sm text-slate-500 mb-4">
        {doneTopics}/{topics.length} topics complete · {manifest.totals.questions.toLocaleString('en-IN')} questions · {manifest.totals.chapters} chapters
      </p>

      <div className="flex flex-wrap gap-2 mb-4">
        <Link to="/history" className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700">📊 History</Link>
        <button
          type="button"
          disabled={!wrong.length}
          onClick={startGalat}
          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-800 disabled:opacity-40"
        >
          ❌ Galat Notebook ({wrong.length})
        </button>
      </div>

      <div className="space-y-3">
        {manifest.classes.map((cls) => {
          const clsId = `c${cls.class}`
          const clsTopics = topics.filter((t) => t.classNo === cls.class)
          return (
            <Node
              key={clsId}
              id={clsId}
              open={openNodes.has(clsId)}
              onToggle={() => toggleOpen(clsId)}
              title={`Class ${cls.class}`}
              keys={clsTopics.map((t) => t.key)}
              selected={selected}
              onCheck={toggleSet}
              stats={stats}
              total={clsTopics.length}
              level={0}
            >
              {cls.subjects.map((subj) => {
                const sId = `${clsId}-${subj.subject}`
                const sTopics = clsTopics.filter((t) => t.subject === subj.subject)
                return (
                  <Node
                    key={sId}
                    id={sId}
                    open={openNodes.has(sId)}
                    onToggle={() => toggleOpen(sId)}
                    title={subj.subject === 'History' ? 'इतिहास (History)' : 'राजनीति विज्ञान / नागरिक शास्त्र (Political Science)'}
                    keys={sTopics.map((t) => t.key)}
                    selected={selected}
                    onCheck={toggleSet}
                    stats={stats}
                    total={sTopics.length}
                    level={1}
                  >
                    {subj.parts.map((part) => {
                      const pId = `${sId}-${part.vol}`
                      const pTopics = sTopics.filter((t) => t.vol === part.vol)
                      return (
                        <Node
                          key={pId}
                          id={pId}
                          open={openNodes.has(pId)}
                          onToggle={() => toggleOpen(pId)}
                          title={part.label}
                          keys={pTopics.map((t) => t.key)}
                          selected={selected}
                          onCheck={toggleSet}
                          stats={stats}
                          total={pTopics.length}
                          level={2}
                        >
                          {part.chapters.map((ch) => {
                            const cId = `${pId}-${ch.no}`
                            const cTopics = pTopics.filter((t) => t.file === ch.file)
                            const cDone = cTopics.length > 0 && cTopics.every((t) => stats[t.key]?.complete)
                            return (
                              <Node
                                key={cId}
                                id={cId}
                                open={openNodes.has(cId)}
                                onToggle={() => toggleOpen(cId)}
                                title={`${ch.no ? `अध्याय ${ch.no}: ` : ''}${ch.title}`}
                                keys={cTopics.map((t) => t.key)}
                                selected={selected}
                                onCheck={toggleSet}
                                stats={stats}
                                total={cTopics.length}
                                level={3}
                                done={cDone}
                                count={ch.count}
                              >
                                {cTopics.map((t) => {
                                  const st = stats[t.key] ?? { correct: 0, total: t.count, complete: false }
                                  return (
                                    <label key={t.key} className="flex items-start gap-2 py-1.5 pl-4 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        className="mt-1"
                                        checked={selected.has(t.key)}
                                        onChange={(e) => toggleSet([t.key], e.target.checked)}
                                      />
                                      <span className="flex-1 min-w-0 text-sm text-slate-800">{t.topicName}</span>
                                      <span className="text-xs text-slate-500 shrink-0">{t.count} प्र.</span>
                                      <Badge complete={st.complete} correct={st.correct} total={st.total} />
                                    </label>
                                  )
                                })}
                              </Node>
                            )
                          })}
                        </Node>
                      )
                    })}
                  </Node>
                )
              })}
            </Node>
          )
        })}
      </div>

      <div className="fixed bottom-0 inset-x-0 border-t border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-4xl px-3 sm:px-4 py-3 space-y-2">
          <div className="text-sm text-slate-700">
            {selectedTopics.length
              ? `${selectedTopics.length} topic chune · ${selectedQuestionCount} questions`
              : 'Koi topic nahi chuna — chapter ya topic par tick lagao'}
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <label className="flex items-center gap-1">
              <input type="checkbox" checked={isExam} onChange={(e) => setIsExam(e.target.checked)} />
              Exam mode (end mein hi result)
            </label>
            <label className="flex items-center gap-1">
              Questions:
              <input
                type="number"
                min={1}
                max={Math.max(1, selectedQuestionCount)}
                value={count}
                onChange={(e) => setCount(e.target.value)}
                className="w-20 rounded border border-slate-300 px-2 py-1"
              />
            </label>
            <label className="flex items-center gap-1">
              Timer:
              <select
                value={timer ?? ''}
                onChange={(e) => setTimer(e.target.value ? Number(e.target.value) : null)}
                className="rounded border border-slate-300 px-2 py-1"
              >
                {TIMERS.map((t) => <option key={t.label} value={t.value ?? ''}>{t.label}</option>)}
              </select>
            </label>
          </div>
          <button
            type="button"
            disabled={!selectedTopics.length}
            onClick={startQuiz}
            className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white disabled:opacity-40"
          >
            Quiz shuru karo
          </button>
        </div>
      </div>
    </div>
  )
}

/** One collapsible node of the tree, with a tri-state checkbox that selects all topics beneath it. */
function Node({ id, open, onToggle, title, keys, selected, onCheck, stats, total, level, done, count, children }) {
  const selCount = keys.filter((k) => selected.has(k)).length
  const allSel = keys.length > 0 && selCount === keys.length
  const someSel = selCount > 0 && !allSel
  const correct = keys.reduce((n, k) => n + (stats[k]?.correct ?? 0), 0)
  const qTotal = keys.reduce((n, k) => n + (stats[k]?.total ?? 0), 0)
  const doneTopics = keys.filter((k) => stats[k]?.complete).length
  const indent = ['pl-0', 'pl-3', 'pl-6', 'pl-4'][level] ?? ''
  const ref = (el) => { if (el) el.indeterminate = someSel }
  const isChapter = level === 3
  return (
    <div className={`rounded-lg border border-slate-200 bg-white ${level === 0 ? 'shadow-sm' : ''}`}>
      <div className={`flex items-center gap-2 px-3 py-2 ${indent}`}>
        <input
          ref={ref}
          type="checkbox"
          checked={allSel}
          disabled={!keys.length}
          onChange={(e) => onCheck(keys, e.target.checked)}
          aria-label={`select ${title}`}
        />
        <button type="button" onClick={onToggle} className="flex-1 min-w-0 text-left">
          <span className={`${level === 0 ? 'text-base font-semibold' : 'text-sm font-medium'} text-slate-900`}>
            {open ? '▾' : '▸'} {title}
          </span>
          <span className="ml-2 text-xs text-slate-500">
            {isChapter ? `${count ?? total} प्र.` : `${doneTopics}/${keys.length} topics`}
          </span>
        </button>
        <Badge complete={done ?? (keys.length > 0 && doneTopics === keys.length)} correct={correct} total={qTotal} />
      </div>
      {open && <div className="px-3 pb-2">{children}</div>}
    </div>
  )
}
