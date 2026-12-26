import { useState } from 'react'
import { jobTitleOf, scoreTone } from '../lib/format'

export const SCORE_PARTS = [
  ['keyword_score', 'Skills match', 40, 'How many of the skills in the job description your resume shows.'],
  ['bullet_score', 'Bullet points', 30, 'A number, a strong verb, a result and a relevant skill in each line.'],
  ['experience_score', 'Experience', 20, 'Years in your experience section against what the job asks for.'],
  ['format_score', 'Format', 10, 'Standard sections, bullets, dates and an email a system can read.'],
]

const TONE_TEXT = { good: 'text-good', warn: 'text-warn', bad: 'text-bad' }
const TONE_BADGE = { good: 'bg-good-tint text-good', warn: 'bg-warn-tint text-warn', bad: 'bg-bad-tint text-bad' }
const LEVEL_TONE = { High: 'good', Medium: 'warn', Low: 'bad' }

export function ScoreGauge({ score }) {
  const radius = 52
  const length = 2 * Math.PI * radius
  return (
    <div role="img" aria-label={`Score ${score} out of 100`} className={`relative h-32 w-32 shrink-0 ${TONE_TEXT[scoreTone(score)]}`}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={radius} fill="none" className="stroke-line" strokeWidth="10" />
        <circle
          cx="60" cy="60" r={radius} fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round"
          strokeDasharray={length} strokeDashoffset={length * (1 - score / 100)}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <span className="font-display text-4xl font-semibold">{score}</span>
        <span className="text-xs text-ink-soft">out of 100</span>
      </div>
    </div>
  )
}

export function Breakdown({ breakdown }) {
  if (!breakdown) return null
  return (
    <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      {SCORE_PARTS.map(([key, label, max]) => {
        const value = Math.round(breakdown[key] ?? 0)
        return (
          <div key={key} className="flex flex-wrap items-baseline justify-between text-sm">
            <dt className="font-medium">{label}</dt>
            <dd className="tabular-nums text-ink-soft">
              {value} of {max}
            </dd>
            <dd className="mt-1.5 h-2 basis-full rounded-full bg-line" aria-hidden="true">
              <div className="h-2 rounded-full bg-brand" style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

function Chips({ title, items = [], tone, mark, empty }) {
  return (
    <div>
      <p className="mb-2 text-sm font-semibold">
        {title} <span className="font-normal text-ink-soft">({items.length})</span>
      </p>
      {items.length === 0 ? (
        <p className="text-sm text-ink-soft">{empty}</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {items.map((item) => (
            <li key={item} className={`rounded-md px-2.5 py-1 text-sm font-medium ${TONE_BADGE[tone]}`}>
              <span aria-hidden="true">{mark} </span>
              {item}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function Keywords({ matched, missing }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <Chips title="Missing from your resume" items={missing} tone="bad" mark="✕" empty="Nothing missing. Your resume shows every skill we found in the job." />
      <Chips title="Already there" items={matched} tone="good" mark="✓" empty="None of the job’s skills showed up yet." />
    </div>
  )
}

function CopyButton({ text }) {
  const [label, setLabel] = useState('Copy')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setLabel('Copied')
    } catch {
      setLabel('Select the text to copy')
    }
    setTimeout(() => setLabel('Copy'), 2000)
  }

  return (
    <button type="button" onClick={copy} className="no-print min-h-[32px] rounded-md border border-line bg-white px-3 text-xs font-semibold hover:border-ink-soft">
      <span aria-live="polite">{label}</span>
    </button>
  )
}

export function BulletReview({ bullet }) {
  const { original, score, issues = [], improved } = bullet
  return (
    <li className="avoid-break border-t border-line py-5 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex items-start gap-3">
        <span className={`rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ${TONE_BADGE[scoreTone(score * 10)]}`}>
          {score}/10
        </span>
        <p className="text-sm leading-relaxed">{original}</p>
      </div>
      {issues.length > 0 && (
        <ul className="ml-[3.4rem] mt-2 list-disc text-sm text-ink-soft">
          {issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      )}
      {improved && (
        <div className="ml-0 mt-3 rounded-lg bg-brand-tint p-4 sm:ml-[3.4rem]">
          <div className="mb-1 flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-dark">Suggested rewrite</p>
            <CopyButton text={improved} />
          </div>
          <p className="text-sm leading-relaxed">{improved}</p>
          {/\[[^\]]+\]/.test(improved) && (
            <p className="mt-2 text-xs text-ink-soft">Fill in the [brackets] with your real figures. Don’t guess.</p>
          )}
        </div>
      )}
    </li>
  )
}

export default function Report({ result, subtitle }) {
  const bullets = [...(result.bullet_analysis ?? [])].sort((a, b) => a.score - b.score)
  const level = result.hire_probability

  return (
    <div className="space-y-6">
      <section className="sheet space-y-7 p-6 sm:p-8">
        <div className="flex flex-col items-center gap-6 text-center sm:flex-row sm:text-left">
          <ScoreGauge score={result.ats_score} />
          <div className="space-y-2">
            <h1 className="font-display text-3xl font-semibold">{jobTitleOf(result)}</h1>
            {level && (
              <span className={`inline-block rounded-md px-3 py-1 text-sm font-semibold ${TONE_BADGE[LEVEL_TONE[level] ?? 'warn']}`}>
                Match level: {level}
              </span>
            )}
            {subtitle && <p className="text-sm text-ink-soft">{subtitle}</p>}
          </div>
        </div>
        <Breakdown breakdown={result.score_breakdown} />
        {result.overall_feedback && (
          <div className="border-t border-line pt-6">
            <h2 className="mb-2 font-display text-xl font-semibold">What to do next</h2>
            <p className="whitespace-pre-line leading-relaxed">{result.overall_feedback}</p>
          </div>
        )}
      </section>

      <section className="sheet avoid-break p-6 sm:p-8">
        <h2 className="mb-5 font-display text-xl font-semibold">
          Skills {result.match_percentage != null && <span className="text-base font-normal text-ink-soft">· {result.match_percentage}% matched</span>}
        </h2>
        <Keywords matched={result.matched_keywords} missing={result.missing_keywords} />
      </section>

      <section className="sheet p-6 sm:p-8">
        <h2 className="mb-1 font-display text-xl font-semibold">Your bullet points</h2>
        {bullets.length === 0 ? (
          <p className="text-sm text-ink-soft">
            We couldn’t pick out any bullet points. Start each achievement on its own line with an action verb, then scan again.
          </p>
        ) : (
          <>
            <p className="mb-5 text-sm text-ink-soft">We review up to your first 8, weakest shown first.</p>
            <ul>
              {bullets.map((bullet) => (
                <BulletReview key={bullet.original} bullet={bullet} />
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  )
}
