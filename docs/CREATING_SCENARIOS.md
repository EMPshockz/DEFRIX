# How to build a scenario

A scenario is one simulated shift: a company, a timeline of alerts, the logs behind them, and the correct answer for each alert. You write it as a plain text file in JSON format, then import it on the setup screen. No coding is needed. You only need a text editor.

## Quick start

1. On the setup screen, press **Download template**. This saves a complete example scenario.
2. Open it in any text editor, such as Zed, VS Code or Notepad.
3. Change the text to tell your own story. Keep the structure the same.
4. Press **Import scenario** and pick your file. If something is wrong, Defrix lists every problem and where to find it.
5. Your scenario appears on the setup screen with a Custom tag. Start a shift to test it.

Imported scenarios are saved in the app on your computer, so you only import once. Press Remove on a scenario card to delete it. Keep your original file as a backup.

## Plan the story first

Before writing any JSON, answer these on paper:

- **What is the attack?** Write it as a short chain: how they got in, what they did next, what they left behind.
- **What is the noise?** Real SOCs see far more harmless alerts than attacks. Plan at least as many false positives as real threats.
- **What is the lesson?** One habit per scenario, such as "check the change calendar" or "link alerts that share an address".
- **Is there a trap?** The best scenarios have one alert that looks harmless but matters, or looks scary but is normal.

A good scenario has 8 to 15 alerts across 3 to 6 minutes of shift time. Fewer than 6 feels thin. More than 15 gets tiring.

## File structure

The file has these top-level parts. Items marked optional can be left out.

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | A short name with no spaces, such as `phishing-finance-pc`. Importing the same id again replaces the old copy. |
| `title` | Yes | The name on the setup screen. |
| `summary` | Yes | One or two sentences. Do not give away the answer. |
| `company` | Yes | The organisation the analyst works for. |
| `startClock` | Yes | The clock time the shift starts, such as `"02:14:00"`. |
| `duration` | Yes | Length of the shift in seconds. 240 is four minutes. |
| `mitre` | No | A list of ATT&CK technique names, shown on the setup card. |
| `hosts` | Yes | The machines in the company. At least one. |
| `accounts` | No | The user and service accounts, and what is normal for each. |
| `intel` | No | The threat-intelligence answers for addresses, accounts, files and hashes. |
| `logs` | No | Extra log lines the analyst can search. If you leave this out, Defrix uses each alert's raw line. |
| `alerts` | Yes | The alerts, in any order. See below. |

## Hosts and accounts

These fill the Assets tab. Put the facts that let an analyst tell normal from suspicious into the `note`: who uses a machine, what runs on it, when changes are approved.

```json
"hosts": [
  {
    "name": "fin-ws-03",
    "ip": "10.20.1.33",
    "os": "Windows 11",
    "role": "Finance workstation",
    "criticality": "High",
    "note": "Used by a.hassan. Has access to the payments system."
  }
],
"accounts": [
  { "name": "a.hassan", "kind": "Finance officer", "note": "Works 08:00 to 16:00. Does not use PowerShell." }
]
```

Every alert's `host` must match a `name` in `hosts`.

## Alerts

Each alert is one entry in the queue. This is the full list of fields:

| Field | Required | What it is |
| --- | --- | --- |
| `id` | Yes | Unique within the file, such as `"a1"`. |
| `at` | Yes | The second of the shift when the alert arrives. 0 is the start. |
| `rule` | Yes | A rule number, as text, such as `"5712"`. |
| `level` | Yes | Severity from 0 to 15, like Wazuh. 3 to 5 is low, 7 to 9 is medium, 10 and up is high. It is only a guide, and Hard difficulty hides it. |
| `title` | Yes | The rule's name, as shown in the queue. |
| `host` | Yes | The machine the alert came from. |
| `summary` | Yes | One plain sentence about what happened. |
| `raw` | Yes | The raw log line, as the security tool wrote it. |
| `srcIp` | No | The address involved. Needed if "Block IP" is a required response. |
| `user` | No | The account involved. Needed if "Reset account" is a required response. |
| `observables` | No | The things the analyst can look up. Each has a `type` (`ip`, `user`, `file`, `hash` or `url`) and a `value`. |
| `evidence` | No | The values the analyst should look up before deciding. Used for the "Evidence gathered" score. |
| `keyTerms` | No | Words a good case note would contain. Used for the "Case notes" score. |
| `hint` | No | Shown on Easy difficulty only. |
| `levels` | No | Which difficulties include this alert, for example `["medium", "hard"]`. Default is all three. |
| `weight` | No | How much the alert counts, from 0.5 to 5. Default is 1. Give the key alert 2 or 3. |
| `truth` | Yes | The correct answer. See below. |
| `explain` | No, but write it | Shown in the report. Say why the alert was what it was. |
| `lesson` | No | The habit this alert teaches. Shown in the report. |

## The correct answer: truth

```json
"truth": {
  "verdict": "tp",
  "severity": "high",
  "required": ["block-ip", "escalate"],
  "optional": []
}
```

- `verdict` is `"tp"` for a real threat or `"fp"` for a false positive.
- `severity` is `"low"`, `"medium"`, `"high"` or `"critical"`. Needed only for real threats. Use `null` for false positives.
- `required` lists the actions the analyst must take. Leave it empty for a false positive.
- `optional` lists actions that are reasonable but not needed. They are not penalised.
- Any action in neither list counts as unjustified and costs points.

The available actions are:

| Action | What it does | Needs |
| --- | --- | --- |
| `escalate` | Escalate to incident response | Nothing |
| `block-ip` | Block the address at the firewall | The alert must have `srcIp` |
| `reset-account` | Disable the account and force a password reset | The alert must have `user` |
| `isolate-host` | Take the machine off the network | Nothing |
| `patch-ticket` | Open a patch ticket, for vulnerabilities | Nothing |

Think about collateral damage when you decide what is justified. Isolating a customer-facing server over an attack that has not succeeded is a mistake. Isolating a machine that already has persistence on it is correct.

## Alert example

```json
{
  "id": "a2",
  "at": 40,
  "rule": "31108",
  "level": 8,
  "title": "Web: access to a known phishing domain",
  "host": "fin-ws-03",
  "srcIp": "203.0.113.9",
  "user": "a.hassan",
  "summary": "a.hassan opened a page on 203.0.113.9 from an email link.",
  "raw": "a.hassan GET http://203.0.113.9/invoice-2210.html 200",
  "observables": [
    { "type": "ip", "value": "203.0.113.9" },
    { "type": "user", "value": "a.hassan" }
  ],
  "evidence": ["203.0.113.9"],
  "keyTerms": ["phishing", "invoice", "203.0.113.9", "block"],
  "hint": "Look up the address in Enrichment.",
  "truth": {
    "verdict": "tp",
    "severity": "high",
    "required": ["block-ip", "escalate"],
    "optional": []
  },
  "explain": "The user visited a known phishing site. This is the start of the attack.",
  "lesson": "Check the reputation of any address a user reaches from an email."
}
```

## Threat intelligence

The `intel` object answers lookups. Each key is a value the analyst might look up, written exactly as it appears in the alert. Anything not listed shows "no data".

```json
"intel": {
  "203.0.113.9": {
    "verdict": "malicious",
    "headline": "Phishing and malware hosting",
    "details": ["Reported 312 times in the last 30 days", "Hosts fake invoice pages"]
  }
}
```

`verdict` is `malicious`, `suspicious`, `benign` or `unknown`. Be careful with wording. Real feeds are rarely certain, so use `suspicious` when it fits.

## Logs

Logs are what the analyst searches in the Logs tab. Each line has a time in seconds, a host, a source and a message. A line only appears once its time has passed.

```json
"logs": [
  { "t": 38, "host": "fin-ws-03", "source": "proxy", "msg": "a.hassan GET http://203.0.113.9/invoice-2210.html 200" },
  { "t": 68, "host": "fin-ws-03", "source": "Sysmon", "msg": "Process created: powershell.exe ..." }
]
```

- Include the lines that prove or disprove each alert. For a brute force, that is the failed attempts. For a typo, it is the success that follows.
- Include lines from before the shift starts (use negative times, such as `-600`) to show what normal looks like.
- Do not put the answer in the logs in plain words. The analyst has to read them.

## Writing a good scenario

- **Make the attack a chain.** Each alert should follow from the one before. Learners get points for linking them.
- **Add a decoy.** A scary-looking alert that is normal teaches restraint. Put the proof in the Assets notes or the logs.
- **Make the dangerous alert look quiet.** Give it a low level and a high `weight`, and the report will show learners why severity numbers can mislead.
- **Keep timing fair.** Leave 10 to 20 seconds between alerts so there is time to investigate. Cluster a few together to create pressure.
- **Use safe addresses.** Use the documentation ranges 192.0.2.x, 198.51.100.x and 203.0.113.x, and example names. Never use a real company, person or live address.
- **Use `levels` for difficulty.** Put your core alerts in all three levels and add extra decoys only to `"hard"`.
- **Write `explain` for every alert.** It is the main way learners understand what they missed.

## If the import fails

Defrix checks the whole file and lists every problem at once. The most common ones:

- **"This is not valid JSON".** Usually a missing comma between items, an extra comma after the last item, or a missing closing bracket. Paste the file into any online JSON checker to find the line.
- **Curly quotes.** JSON needs straight quote marks ("). Word processors turn them into curly ones. Use a plain text editor.
- **"host … is not listed in hosts".** The alert's `host` does not match a `name` in `hosts`. Check the spelling.
- **"block-ip is required, but the alert has no srcIp".** Add `srcIp` to the alert, or remove the action from `required`.
- **A time after the end of the shift.** Raise `duration` or lower `at`.

Warnings, such as a missing `explain`, do not stop the import. They are there to help you improve the scenario.

## Test it before you share it

- Play it on Easy and make sure you can find every answer from the Logs, Enrichment and Assets tabs. If an answer is not discoverable, the scenario is unfair.
- Play it again deliberately wrong. Check the report explains each mistake.
- Ask someone else to play it and watch where they get stuck.
