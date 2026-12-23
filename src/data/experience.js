// Work history, newest first. Months count from July 2023 (0) to the end of
// December 2026 (42), which is the scale the timeline is drawn to.

export const MONTHS = 42
export const YEARS = [
  { label: '2026', at: 30 },
  { label: '2025', at: 18 },
  { label: '2024', at: 6 },
]

const NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "Nov 2026" for a point on the scale. */
export function monthAt(m) {
  const n = Math.min(MONTHS - 1, Math.max(0, Math.floor(m))) + 6
  return `${NAMES[n % 12]} ${2023 + Math.floor(n / 12)}`
}

export const magnet = {
  id: 'magnet',
  company: 'Magnet Forensics',
  title: 'Site Reliability Engineering Co-op',
  dates: 'September to December 2026',
  location: 'Waterloo',
  short: 'Sep to Dec 2026',
  from: 38,
  to: 42,
}

export const roles = [
  {
    id: 'wolf',
    company: 'Wolf Advanced Technology',
    title: 'Software Engineer',
    dates: 'January to April 2026',
    location: 'Aurora',
    short: 'Jan to Apr 2026',
    from: 30,
    to: 34,
    text: 'Every circuit board the team designed came with hours of repetitive checking and exporting. I scripted that work, which saves more than 10 hours a board for over 15 engineers. I also built a notification service that sends email and Teams messages and keeps retrying when a delivery fails.',
    tech: 'ASP.NET Core, Docker, Microsoft Graph, PowerShell, TCL',
  },
  {
    id: 'glocal',
    company: 'GLOCAL Foundation of Canada',
    title: 'Data Analyst',
    dates: 'May to August 2025',
    location: 'Waterloo',
    short: 'May to Aug 2025',
    from: 22,
    to: 26,
    text: 'I built and ran a map-based site for exploring Canadian election data, from the cleaning scripts to the database to the hosting, with a pipeline that tested every change before it went out.',
    tech: 'FastAPI, PostgreSQL, React, Docker, Jenkins',
  },
  {
    id: 'inilabs',
    company: 'InI Labs',
    title: 'Full Stack Developer',
    dates: 'July to August 2023',
    location: 'Waterloo',
    short: 'Jul to Aug 2023',
    from: 0,
    to: 2,
    text: 'I looked after the scientific calculator inside an app with more than 150,000 users, fixed over 30 critical bugs, and automated the regression tests that catch them if they come back.',
    tech: 'Flutter, regression testing',
  },
]

/** Contract work that ran beside everything else in 2025, so it isn't on the rail. */
export const aside = 'All through 2025 I also did contract frontend work on a fintech startup’s mobile app, in Flutter. Rebuilding its sign-in flow cut login failures by 30%.'
