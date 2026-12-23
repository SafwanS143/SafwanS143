// Grouped from the résumé.
const SKILLS = [
  ['Cloud and delivery', 'AWS (Lambda, AppConfig, IAM, EC2), Terraform, Terragrunt, Kubernetes, Helm, Argo CD, Docker, GitHub Actions, GitLab CI, Jenkins, nginx, Linux'],
  ['Observability', 'OpenTelemetry, Prometheus, Alertmanager, Grafana, SLOs and error budgets, runbooks, anomaly detection'],
  ['Languages', 'Python, TypeScript, JavaScript, C, C++, C#, SQL, Bash, PowerShell, Dart'],
  ['Frameworks and data', 'Node.js, FastAPI, ASP.NET Core, Flask, React, Next.js, Flutter, MQTT, PostgreSQL, Redis, SQLite, Supabase'],
]

export default function About() {
  return (
    <section id="about" className="indoors about" aria-labelledby="about-title">
      <div>
        <h2 id="about-title" className="big">About me</h2>
        <p className="lead">
          I study Mechatronics at the University of Waterloo, which covers circuits, control systems and software. I like
          the place where they meet, and I keep ending up on the same questions: what breaks, how you find out, and how it
          recovers.
        </p>
        <p className="lead">
          My GPA is 3.7, I hold the President’s Scholarship of Distinction, and I graduate in 2029.
        </p>
      </div>
      <div>
        <h3 className="sr-only">Toolkit</h3>
        <dl className="toolkit">
          {SKILLS.map(([group, items]) => (
            <div key={group}>
              <dt>{group}</dt>
              <dd>{items}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
