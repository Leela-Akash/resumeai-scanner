// Describes what the code actually does. Update it if data handling changes
// (backend/services/firebase_service.py is where data is stored).

const SECTIONS = [
  [
    'What we collect',
    <ul key="list" className="list-disc space-y-1 pl-5">
      <li>From Google sign-in: your name, email address and profile photo.</li>
      <li>From each scan: the report, including the bullet points quoted from your resume, the job title, your experience dates and the written feedback.</li>
      <li>A count of how many scans you have run.</li>
    </ul>,
  ],
  [
    'What we don’t keep',
    <p key="p">Your PDF file and the job description you paste are used to build the report and are not saved.</p>,
  ],
  [
    'Who processes it',
    <p key="p">
      The text of your resume and the job description is sent to{' '}
      <a className="prose-link" href="https://groq.com/privacy-policy/" target="_blank" rel="noreferrer">
        Groq
      </a>
      , our AI provider, to extract skills and suggest rewrites. Sign-in and storage use{' '}
      <a className="prose-link" href="https://firebase.google.com/support/privacy" target="_blank" rel="noreferrer">
        Google Firebase
      </a>
      . The server runs on Render and this website on GitHub Pages.
    </p>,
  ],
  [
    'Deleting your data',
    <p key="p">
      Open History to delete one report, or choose “Delete all my data” to remove every report and the name, email and photo we stored. Your Google sign-in
      record and your scan count remain.
    </p>,
  ],
  [
    'A tip',
    <p key="p">You don’t need your home address, date of birth or ID numbers on a resume. Leave them off before uploading.</p>,
  ],
]

export default function Privacy() {
  return (
    <div className="container-page max-w-2xl py-10">
      <h1 className="font-display text-3xl font-semibold">Privacy and your data</h1>
      {SECTIONS.map(([title, body]) => (
        <section key={title} className="mt-8">
          <h2 className="mb-2 font-display text-xl font-semibold">{title}</h2>
          <div className="leading-relaxed">{body}</div>
        </section>
      ))}
    </div>
  )
}
