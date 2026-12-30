// Exchanges follow game time, so a pause never discards the next line.
const intercepts = [
  [
    'The west gate log still has his name on it.',
    'Arun? He signed the seal order. Check the records room.',
  ],
  [
    'Why are we locking the doors from outside?',
    'Those trackers go dark, we lose the whole block.',
  ],
  [
    'Someone left a lantern in the upstairs window.',
    'It’s a signal. Watch the bridge.',
  ],
  [
    'Pilot wants a fresh challenge code.',
    'Keep it off the open channel. The patrol carries it.',
  ],
  [
    'The Warden just answered in my voice.',
    'Cut your transmitter. It learns from us.',
  ],
]
const files = [
  [
    'Mira',
    'I kept your key, Arun. I thought you would come back the same night.',
  ],
  ['Ira', 'Your name was on the seal order. So was Sen’s.'],
  ['Asha', 'We lit those windows so our families could find us.'],
  [
    'Nila',
    'The voice on the drone sounded like you. Even the way it breathed.',
  ],
  [
    'Dr Sen',
    'Your shadow tried to reopen the gate. That was the part I copied.',
  ],
]
export class Comms {
  constructor(chapter) {
    this.chapter = chapter
    this.rescues = 0
    this.queue = []
    this.until = 0
    this.lastReport = null
    this.started = false
    this.line = ''
  }
  update(m) {
    if (!this.started && m.time >= 5) {
      this.started = true
      this.queue.push(
        ...intercepts[this.chapter].map((line, i) => [
          i ? 'Watch' : 'Patrol',
          line,
        ]),
      )
    }
    const rescued = m.safe + m.team.length
    if (rescued > this.rescues) {
      if (!this.rescues) this.queue.push(files[this.chapter])
      this.rescues = rescued
    }
    if (m.report && m.report !== this.lastReport && m.report.until > m.time) {
      this.lastReport = m.report
      this.queue.unshift([
        'Watch',
        m.report.text.startsWith('Commander')
          ? 'Split up. Cover both exits.'
          : 'Movement reported. Hold the perimeter.',
      ])
    }
    if (m.time < this.until) return null
    const msg = this.queue.shift()
    this.line = msg ? msg.join('  ·  ') : ''
    this.until = m.time + (msg ? Math.max(3.2, msg[1].length / 14) : 0)
    return msg
  }
}
