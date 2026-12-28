import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { loadSetsIndex, loadFixedSet } from '../data/questionBank'
import { downloadUnitPracticeSetWorksheetPdf, downloadUnitPracticeSetAnswersPdf } from '../pdf/practiceSetPdf'

const SUBJECT_LABEL = { History: 'इतिहास', 'Political Science': 'राजनीति विज्ञान / नागरिक शास्त्र' }

export default function PracticeSets() {
  const navigate = useNavigate()
  const [sets, setSets] = useState(null)
  const [busy, setBusy] = useState(null)
  const [open, setOpen] = useState(() => new Set())

  useEffect(() => {
    let cancelled = false
    loadSetsIndex().then((s) => { if (!cancelled) setSets(s) })
    return () => { cancelled = true }
  }, [])

  const groups = useMemo(() => {
    if (!sets) return []
    const m = new Map()
    for (const s of sets) {
      const key = `${s.class}|${s.subject}`
      if (!m.has(key)) m.set(key, { class: s.class, subject: s.subject, sets: [] })
      m.get(key).sets.push(s)
    }
    return [...m.values()].sort((a, b) => a.class - b.class || (a.subject < b.subject ? -1 : 1))
  }, [sets])

  if (!sets) return <div className="py-10 text-center text-slate-500">Loading…</div>

  function start(s) {
    navigate('/quiz', {
      state: { mode: 'fixedset', setSlug: s.slug, setLabel: s.label, scopeLabel: s.label, questionCount: s.count, isExam: true, timerSeconds: null },
    })
  }

  async function pdf(s, withAnswers) {
    setBusy(`${s.slug}-${withAnswers ? 'a' : 'w'}`)
    try {
      const { label, questions } = await loadFixedSet(s.slug)
      if (withAnswers) await downloadUnitPracticeSetAnswersPdf(label, questions)
      else await downloadUnitPracticeSetWorksheetPdf(label, questions)
    } finally {
      setBusy(null)
    }
  }

  function toggle(key) {
    setOpen((prev) => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  return (
    <div className="pb-10">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-slate-900">Practice Sets</h1>
        <p className="mt-1 text-sm text-slate-600">
          Har set mein ~100 sawal, ek hi baar banaye gaye (fixed). Exam mode: submit ke baad hi result. PDF worksheet ya answer key download kar sakte ho.
        </p>
      </div>

      <div className="space-y-3">
        {groups.map((g) => {
          const key = `${g.class}|${g.subject}`
          const isOpen = open.has(key)
          const total = g.sets.reduce((n, s) => n + s.count, 0)
          return (
            <div key={key} className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <button type="button" onClick={() => toggle(key)} className="flex w-full items-center justify-between gap-3 p-4 text-left">
                <div>
                  <div className="text-base font-bold text-slate-900">Class {g.class} · {g.subject}</div>
                  <div className="text-xs text-slate-500">{SUBJECT_LABEL[g.subject] ?? ''} · {g.sets.length} sets · {total.toLocaleString('en-IN')} sawal</div>
                </div>
                <span className="text-lg text-slate-500">{isOpen ? '▴' : '▾'}</span>
              </button>

              {isOpen && (
                <div className="grid gap-3 border-t border-slate-100 p-3 sm:grid-cols-2">
                  {g.sets.map((s) => (
                    <div key={s.slug} className="rounded-xl border border-slate-200 p-3">
                      <div className="font-semibold text-slate-900">Set {s.number} <span className="text-xs font-normal text-slate-500">· {s.count} sawal</span></div>
                      <div className="mt-1 line-clamp-2 text-xs text-slate-600">{s.chapters.join(' · ')}</div>
                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <button type="button" onClick={() => start(s)} className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white">Shuru karo</button>
                        <button type="button" disabled={busy !== null} onClick={() => pdf(s, false)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 disabled:opacity-40">
                          {busy === `${s.slug}-w` ? '…' : 'Worksheet PDF'}
                        </button>
                        <button type="button" disabled={busy !== null} onClick={() => pdf(s, true)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 disabled:opacity-40">
                          {busy === `${s.slug}-a` ? '…' : 'Answer key PDF'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <button type="button" onClick={() => navigate('/')} className="mt-6 w-full rounded-xl border border-slate-300 bg-white py-2.5 text-sm text-slate-700">← Class chuno</button>
    </div>
  )
}
