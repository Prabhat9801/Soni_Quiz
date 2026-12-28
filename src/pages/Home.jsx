import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { loadManifest, flattenTopics } from '../data/questionBank'
import { getAttemptsWithQuestions } from '../db/historyService'
import { latestAnswers, topicStats, wrongQuestions } from '../lib/progress'

const TIMERS = [
  { label: 'Koi timer nahi', value: null },
  { label: '15 min', value: 15 * 60 },
  { label: '30 min', value: 30 * 60 },
  { label: '60 min', value: 60 * 60 },
]

const SUBJECT_LABEL = {
  History: 'इतिहास',
  'Political Science': 'राजनीति विज्ञान / नागरिक शास्त्र',
}

function ProgressBar({ done, total }) {
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
      <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
    </div>
  )
}

function Checkbox({ checked, indeterminate, onChange, label, className = '' }) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={checked}
      ref={(el) => { if (el) el.indeterminate = !!indeterminate }}
      onChange={(e) => onChange(e.target.checked)}
      onClick={(e) => e.stopPropagation()}
      className={`h-5 w-5 shrink-0 accent-indigo-600 ${className}`}
    />
  )
}

export default function Home() {
  const navigate = useNavigate()
  const [manifest, setManifest] = useState(null)
  const [attempts, setAttempts] = useState([])
  const [selected, setSelected] = useState(() => new Set())
  const [view, setView] = useState({ level: 'classes' }) // classes | class | subject
  const [partFilter, setPartFilter] = useState('all')
  const [openChapters, setOpenChapters] = useState(() => new Set())
  const [isExam, setIsExam] = useState(false)
  const [timer, setTimer] = useState(null)
  const [count, setCount] = useState(20)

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

  if (!manifest) return <div className="py-10 text-center text-slate-500">Loading…</div>

  // ----- helpers -----
  const summary = (list) => {
    const total = list.length
    const done = list.filter((t) => stats[t.key]?.complete).length
    const q = list.reduce((n, t) => n + t.count, 0)
    const qCorrect = list.reduce((n, t) => n + (stats[t.key]?.correct ?? 0), 0)
    return { total, done, q, qCorrect }
  }

  function setKeys(keys, on) {
    setSelected((prev) => {
      const next = new Set(prev)
      for (const k of keys) (on ? next.add(k) : next.delete(k))
      return next
    })
  }

  function go(next) {
    setView(next)
    setPartFilter('all')
    setOpenChapters(new Set())
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function startQuiz() {
    if (!selectedTopics.length) return
    const n = Math.max(1, Math.min(Number(count) || 1, selectedQuestionCount))
    const label = selectedTopics.length === 1
      ? `${selectedTopics[0].chapterTitle} · ${selectedTopics[0].topicName}`
      : `${selectedTopics.length} topics (${selectedQuestionCount} questions)`
    navigate('/quiz', {
      state: { mode: 'quiz', topicRefs: selectedTopics, questionCount: n, timerSeconds: timer, scopeLabel: label, isExam },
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

  // ----- data for the current view -----
  const classNos = manifest.classes.map((c) => c.class)
  const currentClass = view.cls != null ? manifest.classes.find((c) => c.class === view.cls) : null
  const currentSubject = view.subject && currentClass
    ? currentClass.subjects.find((s) => s.subject === view.subject)
    : null
  const currentTopics = currentSubject ? topics.filter((t) => t.classNo === view.cls && t.subject === view.subject) : []
  const parts = currentSubject ? currentSubject.parts : []
  const visibleParts = partFilter === 'all' ? parts : parts.filter((p) => p.vol === partFilter)

  const totalDone = topics.filter((t) => stats[t.key]?.complete).length

  // ----- bottom bar -----
  const bottomBar = (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-4xl px-3 py-2.5 sm:px-4 space-y-2">
        <div className="flex items-center justify-between gap-2 text-sm font-medium text-slate-800">
          <span>
            {selectedTopics.length
              ? `${selectedTopics.length} topic chune · ${selectedQuestionCount} sawal`
              : 'Topic/chapter par tick lagao, phir quiz shuru karo'}
          </span>
          {selectedTopics.length > 0 && (
            <button type="button" onClick={() => setSelected(new Set())} className="shrink-0 rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700">
              Saaf karo
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm sm:flex sm:flex-wrap sm:items-center">
          <label className="col-span-2 flex items-center gap-2 sm:col-auto">
            <input type="checkbox" className="h-5 w-5 accent-indigo-600" checked={isExam} onChange={(e) => setIsExam(e.target.checked)} />
            Exam mode (end mein result)
          </label>
          <label className="flex items-center gap-2">
            <span className="text-slate-600">Sawal</span>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={Math.max(1, selectedQuestionCount)}
              value={count}
              onChange={(e) => setCount(e.target.value)}
              className="w-20 rounded-lg border border-slate-300 px-2 py-1.5"
            />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-slate-600">Timer</span>
            <select
              value={timer ?? ''}
              onChange={(e) => setTimer(e.target.value ? Number(e.target.value) : null)}
              className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2 py-1.5"
            >
              {TIMERS.map((t) => <option key={t.label} value={t.value ?? ''}>{t.label}</option>)}
            </select>
          </label>
        </div>
        <button
          type="button"
          disabled={!selectedTopics.length}
          onClick={startQuiz}
          className="w-full rounded-xl bg-indigo-600 py-3 text-base font-semibold text-white shadow disabled:opacity-40"
        >
          Quiz shuru karo
        </button>
      </div>
    </div>
  )

  // ----- Level 1: class cards -----
  if (view.level === 'classes') {
    return (
      <div className="pb-48">
        <div className="mb-4">
          <h1 className="text-2xl font-bold text-slate-900">Class chuno</h1>
          <p className="mt-1 text-sm text-slate-600">
            NCERT (pre-2020 editions) · Hindi medium · {totalDone}/{topics.length} topics complete
          </p>
        </div>

        <div className="mb-4 flex gap-2">
          <Link to="/practice-sets" className="flex-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2.5 text-center text-sm font-medium text-indigo-800 shadow-sm">📝 Practice Sets</Link>
          <Link to="/history" className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-center text-sm font-medium text-slate-700 shadow-sm">📊 History</Link>
          <button
            type="button"
            disabled={!wrong.length}
            onClick={startGalat}
            className="flex-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-medium text-rose-800 shadow-sm disabled:opacity-40"
          >
            ❌ Galat ({wrong.length})
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {manifest.classes.map((cls) => {
            const ct = topics.filter((t) => t.classNo === cls.class)
            const s = summary(ct)
            return (
              <button
                key={cls.class}
                type="button"
                onClick={() => go({ level: 'class', cls: cls.class })}
                className="group rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-indigo-300 hover:shadow-md active:scale-[0.99]"
              >
                <div className="text-3xl font-extrabold text-indigo-700">{cls.class}</div>
                <div className="text-base font-semibold text-slate-900">Class {cls.class}</div>
                <div className="mt-1 text-xs text-slate-500">{s.q.toLocaleString('en-IN')} sawal · {s.total} topics</div>
                <div className="mt-3"><ProgressBar done={s.done} total={s.total} /></div>
                <div className="mt-1.5 text-xs text-slate-600">{s.done}/{s.total} complete</div>
              </button>
            )
          })}
        </div>

        {bottomBar}
      </div>
    )
  }

  // ----- Level 2: subject cards for a class -----
  if (view.level === 'class' && currentClass) {
    const classTopics = topics.filter((t) => t.classNo === currentClass.class)
    const cs = summary(classTopics)
    const allKeys = classTopics.map((t) => t.key)
    const selCount = allKeys.filter((k) => selected.has(k)).length
    return (
      <div className="pb-48">
        <Header onBack={() => go({ level: 'classes' })} title={`Class ${currentClass.class}`} />
        <div className="mb-4 flex items-center justify-between rounded-xl bg-white p-3 shadow-sm border border-slate-200">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <Checkbox
              checked={selCount > 0 && selCount === allKeys.length}
              indeterminate={selCount > 0 && selCount < allKeys.length}
              onChange={(on) => setKeys(allKeys, on)}
              label={`Select all Class ${currentClass.class}`}
            />
            Pura Class {currentClass.class} chuno
          </label>
          <span className="text-xs text-slate-500">{cs.done}/{cs.total} complete</span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {currentClass.subjects.map((subj) => {
            const st = topics.filter((t) => t.classNo === currentClass.class && t.subject === subj.subject)
            const s = summary(st)
            const keys = st.map((t) => t.key)
            const sel = keys.filter((k) => selected.has(k)).length
            return (
              <div key={subj.subject} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <button type="button" onClick={() => go({ level: 'subject', cls: currentClass.class, subject: subj.subject })} className="w-full text-left">
                  <div className="text-lg font-bold text-slate-900">{subj.subject}</div>
                  <div className="text-sm text-slate-600">{SUBJECT_LABEL[subj.subject] ?? ''}</div>
                  <div className="mt-1 text-xs text-slate-500">
                    {subj.parts.length > 1 ? `${subj.parts.length} parts · ` : ''}{s.q.toLocaleString('en-IN')} sawal · {s.total} topics
                  </div>
                  <div className="mt-3"><ProgressBar done={s.done} total={s.total} /></div>
                  <div className="mt-1.5 text-xs text-slate-600">{s.done}/{s.total} complete · tap karke chapters dekho →</div>
                </button>
                <label className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3 text-sm text-slate-700">
                  <Checkbox
                    checked={sel > 0 && sel === keys.length}
                    indeterminate={sel > 0 && sel < keys.length}
                    onChange={(on) => setKeys(keys, on)}
                    label={`Select all ${subj.subject}`}
                  />
                  {subj.subject} ke saare topics chuno
                </label>
              </div>
            )
          })}
        </div>
        {bottomBar}
      </div>
    )
  }

  // ----- Level 3: chapters of a subject (with parts) -----
  if (view.level === 'subject' && currentSubject) {
    const ss = summary(currentTopics)
    const subjKeys = currentTopics.map((t) => t.key)
    const subjSel = subjKeys.filter((k) => selected.has(k)).length
    return (
      <div className="pb-48">
        <Header
          onBack={() => go({ level: 'class', cls: currentClass.class })}
          title={`Class ${currentClass.class} · ${currentSubject.subject}`}
          sub={SUBJECT_LABEL[currentSubject.subject]}
        />

        <div className="mb-3 flex items-center justify-between rounded-xl bg-white p-3 shadow-sm border border-slate-200">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <Checkbox
              checked={subjSel > 0 && subjSel === subjKeys.length}
              indeterminate={subjSel > 0 && subjSel < subjKeys.length}
              onChange={(on) => setKeys(subjKeys, on)}
              label="Select all in subject"
            />
            Is subject ke saare topics
          </label>
          <span className="text-xs text-slate-500">{ss.done}/{ss.total} complete</span>
        </div>

        {parts.length > 1 && (
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {[{ vol: 'all', label: 'Sab parts' }, ...parts.map((p) => ({ vol: p.vol, label: p.label }))].map((p) => (
              <button
                key={p.vol}
                type="button"
                onClick={() => setPartFilter(p.vol)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-sm ${partFilter === p.vol ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white text-slate-700'}`}
              >
                {p.label}
              </button>
            ))}
          </div>
        )}

        <div className="space-y-3">
          {visibleParts.map((part) => (
            <div key={part.vol} className="space-y-2">
              {parts.length > 1 && <div className="px-1 text-sm font-semibold text-indigo-800">{part.label}</div>}
              {part.chapters.map((ch) => {
                const ct = currentTopics.filter((t) => t.file === ch.file)
                const cs = summary(ct)
                const keys = ct.map((t) => t.key)
                const sel = keys.filter((k) => selected.has(k)).length
                const open = openChapters.has(ch.file)
                return (
                  <div key={ch.file} className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex items-start gap-3 p-3 sm:p-4">
                      <Checkbox
                        className="mt-1"
                        checked={sel > 0 && sel === keys.length}
                        indeterminate={sel > 0 && sel < keys.length}
                        onChange={(on) => setKeys(keys, on)}
                        label={`Select chapter ${ch.title}`}
                      />
                      <button
                        type="button"
                        onClick={() => setOpenChapters((prev) => {
                          const next = new Set(prev)
                          next.has(ch.file) ? next.delete(ch.file) : next.add(ch.file)
                          return next
                        })}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="text-xs font-medium text-slate-500">
                          {ch.no ? `अध्याय ${ch.no}` : 'प्रस्तावना'} · {cs.total} topics · {ch.count} sawal
                        </div>
                        <div className="text-base font-semibold leading-snug text-slate-900">{ch.title}</div>
                        <div className="mt-2"><ProgressBar done={cs.done} total={cs.total} /></div>
                        <div className="mt-1 text-xs text-slate-600">
                          {cs.done}/{cs.total} complete {cs.done === cs.total && cs.total > 0 ? '· ✅ Ab padhne ki zarurat nahi' : ''}
                        </div>
                      </button>
                      <button type="button" onClick={() => setOpenChapters((prev) => {
                        const next = new Set(prev)
                        next.has(ch.file) ? next.delete(ch.file) : next.add(ch.file)
                        return next
                      })} className="shrink-0 px-1 text-lg text-slate-500" aria-label="topics dikhao">
                        {open ? '▴' : '▾'}
                      </button>
                    </div>

                    {open && (
                      <div className="border-t border-slate-100 px-3 pb-3 pt-2 sm:px-4">
                        {ct.map((t) => {
                          const st = stats[t.key] ?? { correct: 0, total: t.count, complete: false }
                          return (
                            <label key={t.key} className="flex cursor-pointer items-start gap-3 rounded-lg py-2.5 hover:bg-slate-50">
                              <Checkbox
                                className="mt-0.5"
                                checked={selected.has(t.key)}
                                onChange={(on) => setKeys([t.key], on)}
                                label={`Select topic ${t.topicName}`}
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block text-sm leading-snug text-slate-800">{t.topicName}</span>
                                <span className="mt-0.5 block text-xs text-slate-500">
                                  {t.count} sawal · {st.correct}/{st.total} sahi
                                  {st.complete && <span className="ml-2 font-medium text-emerald-700">✅ complete</span>}
                                </span>
                              </span>
                            </label>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
        {bottomBar}
      </div>
    )
  }

  return null
}

function Header({ onBack, title, sub }) {
  return (
    <div className="sticky top-14 z-10 -mx-3 mb-3 flex items-center gap-3 border-b border-slate-200 bg-slate-50/95 px-3 py-2.5 backdrop-blur sm:-mx-4 sm:px-4">
      <button type="button" onClick={onBack} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700">← Wapas</button>
      <div className="min-w-0">
        <div className="truncate text-base font-bold text-slate-900">{title}</div>
        {sub && <div className="truncate text-xs text-slate-500">{sub}</div>}
      </div>
    </div>
  )
}
