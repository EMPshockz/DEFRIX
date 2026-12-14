// Response actions an analyst can take. Labels use the alert's own fields so
// the analyst always sees the concrete target of the action.

export const ACTIONS = [
  {
    id: 'escalate',
    needs: null,
    label: () => 'Escalate to incident response',
    help: 'Hands the case to the Tier 2 team.',
  },
  {
    id: 'block-ip',
    needs: 'srcIp',
    label: (a) => `Block ${a.srcIp} at the edge firewall`,
    help: 'Stops new connections from this address.',
  },
  {
    id: 'reset-account',
    needs: 'user',
    label: (a) => `Disable ${a.user} and force a password reset`,
    help: 'Cuts off access, but can lock out the real owner.',
  },
  {
    id: 'isolate-host',
    needs: 'host',
    label: (a) => `Isolate ${a.host} from the network`,
    help: 'Contains the machine, but takes its services offline.',
  },
  {
    id: 'patch-ticket',
    needs: null,
    label: (a) => `Open a patch ticket for ${a.host}`,
    help: 'Sends the fix to the IT team without raising an incident.',
  },
]

export function availableActions(alert) {
  return ACTIONS.filter((a) => a.needs === null || alert[a.needs])
}

export const ACTION_NAMES = {
  escalate: 'Escalate',
  'block-ip': 'Block IP',
  'reset-account': 'Reset account',
  'isolate-host': 'Isolate host',
  'patch-ticket': 'Patch ticket',
}
