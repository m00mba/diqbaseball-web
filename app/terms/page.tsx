// terms-page-v1
export const metadata = {
  title: 'Terms of Service — Diamond IQ Baseball',
  description: 'The rules for using Diamond IQ Baseball.',
}

const SUPPORT_EMAIL = 'info@iqbio.io'
const UPDATED = 'December 10, 2026'

type Section = { title: string; body: string[] }

const SECTIONS: Section[] = [
  {
    title: '1. Agreeing to these terms',
    body: [
      "These Terms of Service (the “Terms”) are the rules for using Diamond IQ Baseball, including our mobile app and our websites at iqbio.io (together, the “Service”). By creating an account or using the Service, you agree to these Terms and to our Privacy Policy. If you do not agree, please do not use the Service.",
    ],
  },
  {
    title: '2. Who can use Diamond IQ',
    body: [
      "You must be at least 13 years old to create an account. If you are under 18, you may use the Service only with the permission of a parent or legal guardian, who is responsible for your use of it.",
      "Parents and guardians can link to a player’s profile by invitation. A linked parent or guardian agrees to these Terms on the player’s behalf and for their own use.",
      "You agree to give accurate information when you sign up and to keep it up to date.",
    ],
  },
  {
    title: '3. Your account',
    body: [
      "Keep your password private. You are responsible for what happens under your account. Tell us right away if you think someone else has used it.",
      "Coaches and scouts may be reviewed before they receive a verified badge. We decide who is verified and may approve, deny, or remove verification at any time. A verified badge means we reviewed an account, not that we endorse the person.",
      "You may delete your account at any time from the app’s settings. We may suspend or end accounts that break these Terms.",
    ],
  },
  {
    title: '4. Your content and our zero-tolerance rule',
    body: [
      "You keep ownership of the photos, videos, posts, messages, stats and other content you add (“Your Content”). You give Diamond IQ a limited, non-exclusive license to host, display, and share Your Content within the Service according to the visibility settings you choose, so the Service can work.",
      "We have no tolerance for objectionable content or abusive behavior. You may not post, send, or share content that is harassing, bullying, threatening, hateful, sexually explicit, violent, or that targets or endangers a child; that shares someone’s private information; that impersonates another person or organization; or that is false, misleading, or spam. Messages between adults and players must always be appropriate and related to baseball and recruiting.",
      "Only post stats, videos, and information that are accurate and that you have the right to share.",
    ],
  },
  {
    title: '5. Reporting, blocking, and removal',
    body: [
      "Every post and conversation has tools to report content and to block a user. Reports are reviewed, and we may remove content, limit features, or suspend or end accounts, without notice when needed to keep people safe.",
      "To report a problem that the in-app tools do not cover, email us at the address in section 15.",
    ],
  },
  {
    title: '6. Stats, scores, rankings, and AI-generated content',
    body: [
      "The DIQ Score, team scores, rankings, and badges are our own calculations from the information in the Service. They are provided for general information only. We may change how they are calculated at any time, and they are not a guarantee or prediction of a player’s ability or future results.",
      "Some text in the Service, such as bios, scouting reports, and development reports, is generated with artificial intelligence. It can be wrong or incomplete. Review it before you rely on it or share it.",
      "Stats marked as verified were confirmed by a coach, scout, or facility using the process described in the app. We do not guarantee that any stat, measurement, or profile is accurate.",
    ],
  },
  {
    title: '7. Recruiting',
    body: [
      "Diamond IQ is a tool for showing a player’s work. We do not guarantee scholarships, offers, roster spots, or any recruiting result, and we do not act as an agent or representative for any player, coach, or school.",
      "Players, parents, coaches, and scouts are responsible for following the rules of the NCAA, NAIA, NJCAA, state athletic associations, and any other governing body that applies to them, including the rules about contact and communication with recruits.",
    ],
  },
  {
    title: '8. Privacy and academic information',
    body: [
      "Our Privacy Policy explains what we collect and how we use it. A player’s GPA, SAT, and ACT are hidden from the public unless the player chooses to share them. Verified coaches and verified scouts, the player, linked parents, and our administrators can still see them.",
      "Public profile pages and public rankings show only the information described in the app’s visibility settings.",
    ],
  },
  {
    title: '9. Messaging',
    body: [
      "Messaging is limited to people the Service allows to contact each other, such as a coach and the players and parents on that coach’s roster. Use it respectfully. Do not use messages to harass anyone, to sell things, or to send spam.",
    ],
  },
  {
    title: '10. Things you may not do',
    body: [
      "You may not copy, scrape, or collect data from the Service by automated means; try to break, overload, or get around its security or visibility settings; reverse engineer it; create fake or duplicate accounts; or use it to break the law or the rights of others.",
    ],
  },
  {
    title: '11. Free beta and future fees',
    body: [
      "The Service is currently free. We may add paid features in the future. If we do, we will tell you before you are charged, and you will not be charged for anything without your agreement.",
    ],
  },
  {
    title: '12. Other services',
    body: [
      "The Service relies on other providers for things like hosting, email, and notifications, and may link to other websites. We are not responsible for services we do not run.",
    ],
  },
  {
    title: '13. Disclaimers',
    body: [
      "The Service is provided “as is” and “as available,” without promises of any kind, to the fullest extent the law allows. We do not promise that it will always work, be error-free, or be secure.",
    ],
  },
  {
    title: '14. Limits on our responsibility',
    body: [
      "To the fullest extent the law allows, Diamond IQ Baseball and the people who run it are not responsible for indirect or consequential losses, lost opportunities, or lost data arising from your use of the Service. If we are found responsible for a loss, our total responsibility to you is limited to the greater of $100 or the amount you paid us in the 12 months before the claim. Some places do not allow these limits, so they may not apply to you.",
      "You agree to be responsible for Your Content and for your own use of the Service, and to cover losses to us that result from your breaking these Terms.",
    ],
  },
  {
    title: '15. Changes, contact, and governing law',
    body: [
      "We may update these Terms. When we make a significant change we will tell you in the app or by email, and the date at the top of this page will change. Using the Service after a change means you accept it.",
      "These Terms are governed by the laws of the State of North Carolina, without regard to its conflict-of-laws rules. Disputes will be handled in the state or federal courts located in North Carolina.",
      "Questions, reports, or requests: " + SUPPORT_EMAIL,
    ],
  },
]

export default function TermsPage() {
  return (
    <div style={{ minHeight: '100vh', background: '#f4f3ef', fontFamily: '-apple-system, BlinkMacSystemFont, Segoe UI, sans-serif', color: '#2b2a27' }}>
      <header style={{ background: '#042C53', padding: '14px 24px' }}>
        <a href="https://iqbio.io" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <span style={{ color: '#fff', fontSize: 18, fontWeight: 800 }}>Diamond IQ</span>
          <span style={{ color: '#C9A227', fontSize: 9, fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', border: '1px solid #C9A227', padding: '1px 5px', borderRadius: 3 }}>Baseball</span>
        </a>
      </header>
      <main style={{ maxWidth: 760, margin: '0 auto', padding: '32px 20px 64px' }}>
        <h1 style={{ fontSize: 30, fontWeight: 800, color: '#042C53', margin: '0 0 6px' }}>Terms of Service</h1>
        <p style={{ fontSize: 13, color: '#73726c', margin: '0 0 28px' }}>Last updated {UPDATED}</p>
        {SECTIONS.map(s => (
          <section key={s.title} style={{ marginBottom: 26 }}>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#042C53', margin: '0 0 8px' }}>{s.title}</h2>
            {s.body.map((p, i) => (
              <p key={i} style={{ fontSize: 15, lineHeight: 1.65, margin: '0 0 10px' }}>{p}</p>
            ))}
          </section>
        ))}
        <p style={{ fontSize: 14, marginTop: 36 }}>
          See also our <a href="/privacy" style={{ color: '#185FA5' }}>Privacy Policy</a>.
        </p>
      </main>
    </div>
  )
}
