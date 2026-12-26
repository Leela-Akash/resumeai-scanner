import { BulletReview, Breakdown, Keywords, ScoreGauge, SCORE_PARTS } from '../components/Report'
import { GoogleSignIn } from '../components/ui'

// Made-up figures to show what a report looks like. Labelled as an example on screen.
const EXAMPLE = {
  score: 68,
  breakdown: { keyword_score: 27, bullet_score: 17, experience_score: 16, format_score: 8 },
  matched: ['Python', 'SQL', 'Git'],
  missing: ['Docker', 'Kubernetes'],
  bullet: {
    original: 'Worked on the reports page',
    score: 0,
    issues: [
      'Add a number: scale, users, % or time saved',
      'Start with a strong action verb',
      'Say what changed because of your work',
      'Mention the skills this job asks for',
    ],
    improved: 'Developed the reports page, [what this improved].',
  },
}

const STEPS = [
  ['Upload your resume', 'A text PDF, up to 5 MB and 5 pages.'],
  ['Paste the job', 'The whole posting, so we know what it asks for.'],
  ['Fix what matters', 'See missing skills, and a review of your first 8 bullet points with rewrites you can copy.'],
]

const QUESTIONS = [
  [
    'Is this the same score an employer’s system gives?',
    'No. Every hiring system is different and none publishes its rules. This is an estimate of how well your resume matches one job description, to show you what to improve.',
  ],
  [
    'Will it make things up about me?',
    'Rewrites are told to keep your facts, and a new figure written in digits is replaced with a [placeholder] for you to fill in. Read every suggestion before you use it.',
  ],
  ['Why was my PDF rejected?', 'It may be a scanned image, password-protected, over 5 MB or longer than 5 pages. Export a text PDF from your editor and try again.'],
  ['What happens to my resume?', 'The PDF is not saved. Your report is stored in your history until you delete it. See Privacy and your data for the details.'],
]

export default function Landing() {
  return (
    <>
      <section className="container-page grid items-start gap-12 py-12 lg:grid-cols-2 lg:py-20">
        <div>
          <h1 className="font-display text-4xl font-semibold leading-tight sm:text-5xl">
            Find out why your resume isn’t getting <span className="marked">shortlisted</span>.
          </h1>
          <p className="mt-5 max-w-md text-lg text-ink-soft">
            Upload your resume and paste a job description. You’ll get a match score, the skills you’re missing and rewrites for your weak bullet points.
          </p>
          <GoogleSignIn className="mt-8" />
          <p className="mt-3 text-sm text-ink-soft">
            Free, no card needed.{' '}
            <a href="#/privacy" className="prose-link">
              How we handle your data
            </a>
          </p>
        </div>

        <figure className="sheet p-6">
          <figcaption className="mb-5 text-xs font-semibold uppercase tracking-wide text-ink-soft">Example report</figcaption>
          <div className="mb-6 flex items-center gap-5">
            <ScoreGauge score={EXAMPLE.score} />
            <p className="font-display text-xl font-semibold">Junior Backend Developer</p>
          </div>
          <Breakdown breakdown={EXAMPLE.breakdown} />
          <div className="my-6 border-t border-line pt-6">
            <Keywords matched={EXAMPLE.matched} missing={EXAMPLE.missing} />
          </div>
          <ul className="border-t border-line pt-6">
            <BulletReview bullet={EXAMPLE.bullet} />
          </ul>
        </figure>
      </section>

      <section className="border-y border-line bg-white py-14">
        <div className="container-page">
          <h2 className="font-display text-2xl font-semibold">How it works</h2>
          <ol className="mt-8 grid gap-8 sm:grid-cols-3">
            {STEPS.map(([title, text], index) => (
              <li key={title}>
                <span className="font-display text-3xl font-semibold text-brand" aria-hidden="true">
                  {index + 1}
                </span>
                <h3 className="mt-2 font-semibold">{title}</h3>
                <p className="mt-1 text-sm text-ink-soft">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page py-14">
        <h2 className="font-display text-2xl font-semibold">How the score is worked out</h2>
        <p className="mt-2 max-w-2xl text-ink-soft">
          No black box. AI reads the skills and suggests rewrites; the score comes from these fixed weights.
        </p>
        <dl className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {SCORE_PARTS.map(([key, label, max, meaning]) => (
            <div key={key} className="border-t-2 border-ink pt-3">
              <dt className="flex justify-between font-semibold">
                {label} <span className="tabular-nums">{max}%</span>
              </dt>
              <dd className="mt-1 text-sm text-ink-soft">{meaning}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="container-page max-w-3xl py-6">
        <h2 className="font-display text-2xl font-semibold">Questions</h2>
        <div className="mt-6 divide-y divide-line border-y border-line">
          {QUESTIONS.map(([question, answer]) => (
            <details key={question} className="py-4">
              <summary className="cursor-pointer font-medium">{question}</summary>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{answer}</p>
            </details>
          ))}
        </div>
        <div className="mt-10 flex flex-col items-center gap-3 text-center">
          <p className="font-display text-xl font-semibold">Check your resume before you send it.</p>
          <GoogleSignIn />
        </div>
      </section>
    </>
  )
}
