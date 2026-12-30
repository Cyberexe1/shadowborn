import test from 'node:test'
import assert from 'node:assert/strict'
import { garment, quads } from './uniform.js'
import { drawCut, reaction, cutTime } from './capture.js'
import { knifeContact, knifeDuration } from './mission.js'

test('all clothing faces and weights address valid parts of the rig', () => {
  assert.equal(garment.length % 7, 0)
  assert.equal(quads.length % 4, 0)
  assert.ok(quads.length > 10000)
  for (const i of quads) assert.ok(i < garment.length / 7)
  for (let i = 0; i < garment.length; i += 7) {
    for (const j of [3, 4])
      assert.ok(garment[i + j] >= 0 && garment[i + j] < 10)
    assert.ok(garment[i + 5] >= 0 && garment[i + 5] <= 255)
    assert.ok([0, 1].includes(garment[i + 6]))
  }
})
test('captured arm and torso axes remain normalized', () => {
  for (const clip of [drawCut, reaction]) {
    assert.ok(clip.length >= 25)
    for (const row of clip) {
      assert.equal(row.length, 16)
      assert.ok(row.every(Number.isFinite))
      for (let k = 1; k < 16; k += 3)
        assert.ok(Math.abs(Math.hypot(...row.slice(k, k + 3)) - 1) < 0.001)
    }
  }
})
test('cut timing holds contact at sample 16 and recovers without wrapping', () => {
  const sample = (t) =>
    cutTime(t, knifeContact, knifeDuration) * (drawCut.length - 1)
  assert.equal(sample(0), 0)
  assert.equal(sample(knifeContact), 16)
  assert.equal(sample(knifeDuration), drawCut.length - 1)
  for (let i = 1; i <= 120; i++)
    assert.ok(sample(i / 100) >= sample((i - 1) / 100))
})
