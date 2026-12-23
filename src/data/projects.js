export const repoUrl = (repo) => `https://github.com/SafwanS143/${repo}`

export const projects = [
  {
    repo: 'Fleetwright',
    name: 'Fleetwright',
    line: 'Watches a fleet of devices and restarts the ones that fail',
    text: 'A sensor board sends readings through a Raspberry Pi to a monitoring stack on Kubernetes. When a device goes quiet, a controller reboots it, and after three failed tries it stops and hands the problem to a person. Every deploy and rollback is a git commit.',
    stack: 'C, Python, MQTT, Prometheus, Kubernetes, Argo CD, Terraform',
  },
  {
    repo: 'SRE-Monitor',
    name: 'SRE-Monitor',
    line: 'Notices a crashed service and brings it back on its own',
    text: 'Five containers on AWS, one of which checks on the others every few seconds. After three failed checks it opens an incident, restarts the container and posts to Slack, all in under 30 seconds.',
    stack: 'Python, FastAPI, Prometheus, Docker, Terraform, AWS',
  },
  {
    repo: 'Generational-Political-Turnout',
    name: 'Generational Turnout',
    line: 'Maps how voter turnout differs by age in Canada',
    text: 'Interactive maps of the gap between younger and older voters in federal elections, backed by a geographic database. It’s embedded on the GLOCAL Foundation’s site.',
    stack: 'Next.js, FastAPI, PostGIS, Leaflet',
  },
  {
    repo: 'alfalahkitchener',
    name: 'Al-Falah Display',
    line: 'The prayer-times screen a mosque relied on for two years',
    text: 'It ran on a TV that more than 700 worshippers a day relied on. The whole schedule is stored on the device, so it didn’t need the internet, and it came through every outage without anyone touching it.',
    stack: 'Flutter, Orange Pi',
  },
  {
    repo: 'Property-Tax-Calculator',
    name: 'Property Tax Calculator',
    line: 'Works out municipal and education tax for a property',
    text: 'A web app for keeping property records and calculating what each one owes under its municipality’s rates. Caching and batching made it load 25% faster.',
    stack: 'Flask, SQLite, React',
  },
  {
    repo: 'Projectile-Motion-Simulator',
    name: 'Projectile Simulator',
    line: 'Finds the launch speed that hits a target',
    text: 'Set up a shot and watch whether it lands, or give it a target and it solves for the speed. Velocity and flight time update as the projectile moves.',
    stack: 'Processing',
  },
]
