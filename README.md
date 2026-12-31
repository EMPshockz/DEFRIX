# Defrix

**A SOC analyst simulator for students and new graduates.**

Defrix puts you on a simulated overnight shift in a Security Operations Center. Alerts arrive in a SIEM-style queue. Some are real attacks and some are everyday noise. You investigate each one, decide whether it is a real threat, rate its severity, choose a response, link related alerts, and write case notes. At the end of the shift you get a scored report that explains what you got right, what you missed, and why.

It is built for the first thing a junior analyst actually does: triage.

> Senior project, Cybersecurity, Modern College of Business and Science (MCBS), Oman.

![The Defrix workstation, investigating a brute force alert](docs/workstation.png)

## Why Defrix

Most entry-level SOC practice either needs a full lab environment or leaves out the judgment calls. Defrix is the opposite. It is a desktop app that runs offline, and every scenario is scripted, so every learner sees the same shift and gets scored the same way. That makes it suitable for self-study, classrooms and assessments.

The point of each scenario is to teach a habit, for example:

- Count the events before you react. One failed login is noise. Forty-six is an attack.
- A "low severity" alert can be the most important one of the night once you connect it to the others.
- Check the change calendar before you treat a risky tool as an attack.
- Do not isolate a production server over an alert that has not succeeded.

## Features

- **Guided tutorial.** A short first shift with step-by-step instructions. It waits for you to do each step. Start here.
- **Realistic alert queue.** Wazuh-style alerts with rule IDs, levels, hosts and raw logs, arriving over a simulated clock. You can pause the clock and choose the pace.
- **Investigation tools.**
  - *Logs:* searchable host logs with timestamps, filtered by host.
  - *Enrichment:* simulated threat-intelligence lookups for addresses, accounts, files and hashes.
  - *Assets:* a directory of hosts and accounts, including what is normal for each and any approved changes.
- **Real decisions.** Mark an alert a real threat or a false positive, rate its severity, pick response actions (block an address, disable an account, isolate a host, escalate, open a patch ticket), link related alerts into one incident, and write notes.
- **Three difficulties.** Easy shows hints. Medium removes them. Hard adds more alerts and hides the Wazuh severity level.
- **Scored report.** A score out of 100, time to open and respond, threats found, unjustified actions, written feedback, and a review of every alert with the correct answer and an explanation.
- **Custom scenarios.** Write your own shift as a JSON file and import it from the setup screen. A built-in guide and a downloadable template explain every field, and the importer lists each mistake and where it is. See [Creating scenarios](docs/CREATING_SCENARIOS.md).
- **Fully offline.** No accounts, no servers and no API keys.

![The scored report](docs/report.png)

## Scenarios

| Scenario | Status | What it teaches |
| --- | --- | --- |
| Your first shift (guided) | Available | The workstation, step by step |
| SSH brute force on the customer portal | Available | Brute force, valid accounts, privilege escalation, persistence, and telling real activity from maintenance noise |
| SQL injection against the web store | Available | Reading web, firewall and database logs, telling approved scans and reports from the attack, and following it from probe to web shell |
| Malicious file dropped on an HR workstation | Available | Why "quarantined" is not the end of an incident: persistence, beaconing, credential theft and lateral movement |

## How scoring works

Every alert has a known correct answer, so scoring is deterministic and repeatable. Nothing is judged by an AI.

| Category | Points | What it measures |
| --- | --- | --- |
| Triage accuracy | 35 | Real threat or false positive, correctly called |
| Severity rating | 15 | How close your rating is, for real threats |
| Response actions | 20 | Required steps taken, and no unjustified actions |
| Linking related alerts | 10 | Connecting the alerts that belong to one incident |
| Evidence gathered | 10 | Looking things up before you decide |
| Case notes | 10 | A real note that mentions the key facts |

Alerts that matter more, such as the attacker's successful login, carry more weight.

## Getting started

### Requirements

- [Node.js](https://nodejs.org) (current LTS)
- [Git](https://git-scm.com)
- Windows, macOS or Linux

### Run it

```bash
git clone https://github.com/EMPshockz/DEFRIX.git
cd DEFRIX
npm install
npm run electron:dev
```

This starts the Vite dev server and opens the desktop app. To work on the interface in a normal browser instead, run `npm run dev` and open http://localhost:5173.

### Other commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server only |
| `npm run build` | Production build into `dist/` |
| `npm run dist:portable` | Build the portable Windows app into `release/` |
| `npm run dist` | Build the portable app and the Windows installer into `release/` |
| `node scripts/make-guide-md.mjs` | Regenerate `docs/CREATING_SCENARIOS.md` and the template after editing the guide |

## Tech stack

- [Electron](https://www.electronjs.org) for the desktop shell
- [React](https://react.dev) 19 and [Vite](https://vitejs.dev)
- [Tailwind CSS](https://tailwindcss.com) 3
- React Router (hash routing, so it works when packaged)

## Project structure

```
electron/            Desktop shell
src/
  data/              Scenarios, alerts, logs, threat intel, response actions
  engine/            Scoring and written feedback
  store/             Simulation state and clock
  pages/             Home, Setup, Simulation, Report
  components/soc/    Alert queue, alert detail, decision panel, tutorial guide
docs/                Screenshots, scenario guide and template
scripts/             Regenerates the guide and template files
```

## Roadmap

- More built-in scenarios: phishing, ransomware, insider threat
- A classroom mode for instructors, with results per student
- Sharing and packaging custom scenarios for organisations

## Author

Imran, Cybersecurity, MCBS Oman.

## License

Copyright (c) 2026. All rights reserved. This repository is private and has no open-source license. Please do not copy or redistribute it without permission.
