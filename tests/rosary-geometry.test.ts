import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrganicRosaryGeometry,
  buildPrayedChainPath,
  DECADE_STEPS,
  getRosaryStepInfo,
  getStepForDecade,
  getStepForLoopBead,
  getStepForTailBead,
  INITIAL_ROSARY_STEPS,
  TOTAL_ROSARY_STEPS,
} from '../src/lib/rosaryGeometry';

test('buildOrganicRosaryGeometry produces 55 valid beads, 5 Pai Nosso, and 4 tail beads inside SVG bounds', () => {
  const geo = buildOrganicRosaryGeometry();

  assert.equal(geo.beads.length, 55, 'Must have 55 beads in the main loop');
  assert.equal(geo.tailBeads.length, 4, 'Must have 4 beads on the tail (1 Pai Nosso + 3 Ave Marias)');
  assert.equal(geo.tailBeads.filter((b) => b.isPaiNosso).length, 1);

  for (let i = 0; i < 55; i++) {
    const b = geo.beads[i];
    assert.equal(b.index, i);
    assert.equal(b.isPaiNosso, i % 11 === 0);
    assert.ok(Number.isFinite(b.x) && b.x > 10 && b.x < 450, `Bead ${i} x=${b.x} within viewBox`);
    assert.ok(Number.isFinite(b.y) && b.y > 10 && b.y < 400, `Bead ${i} y=${b.y} within loop bounds`);
    assert.ok(Number.isFinite(b.angleDeg));
  }

  // Adjacent beads must not overlap
  for (let i = 1; i < geo.beads.length; i++) {
    const prev = geo.beads[i - 1];
    const curr = geo.beads[i];
    const dist = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    const minDist = (prev.isPaiNosso ? 9 : 6.4) + (curr.isPaiNosso ? 9 : 6.4) - 1;
    assert.ok(dist >= minDist, `Beads ${i - 1} and ${i} must not overlap (dist=${dist.toFixed(2)})`);
  }

  // Tail beads must not overlap each other
  for (let i = 1; i < geo.tailBeads.length; i++) {
    const prev = geo.tailBeads[i - 1];
    const curr = geo.tailBeads[i];
    const dist = Math.hypot(curr.x - prev.x, curr.y - prev.y);
    assert.ok(dist >= prev.r + curr.r, `Tail beads ${i - 1} and ${i} must not overlap (dist=${dist.toFixed(2)})`);
  }

  // Chain path must use smooth cubic curves (C) and no straight line segments (L)
  assert.ok(geo.chainPathD.includes(' C '), 'Main chain must use Cubic Bezier curves');
  assert.ok(!geo.chainPathD.includes(' L '), 'Main chain must not use straight line segments');
  assert.ok(geo.tailPathD.includes(' C '), 'Tail must use Cubic Bezier curve');
});

test('rosary loop is organically asymmetric (table-rested, not a perfect circle)', () => {
  const geo = buildOrganicRosaryGeometry();
  const cx = geo.beads.reduce((sum, b) => sum + b.x, 0) / geo.beads.length;
  const cy = geo.beads.reduce((sum, b) => sum + b.y, 0) / geo.beads.length;
  const radii = geo.beads.map((b) => Math.hypot(b.x - cx, b.y - cy));
  const minR = Math.min(...radii);
  const maxR = Math.max(...radii);

  assert.ok(
    maxR - minR > 45,
    `Expected organic non-circular variation in radius, got min=${minR.toFixed(1)}, max=${maxR.toFixed(1)}`
  );

  // Check left/right asymmetry around centroid
  const leftDist = Math.abs(Math.min(...geo.beads.map((b) => b.x)) - cx);
  const rightDist = Math.abs(Math.max(...geo.beads.map((b) => b.x)) - cx);
  assert.ok(
    Math.abs(leftDist - rightDist) > 1.5 || Math.abs(geo.crucifix.x - geo.entremeio.x) > 20,
    'Rosary silhouette and tail should be naturally asymmetric like resting on a table'
  );

  // Tail must curve gently to the left with crucifix tilted to the left
  assert.ok(
    geo.crucifix.x < geo.entremeio.x - 20,
    `Crucifix should curve to the left of entremeio (crucifix.x=${geo.crucifix.x}, entremeio.x=${geo.entremeio.x})`
  );
  assert.ok(
    geo.crucifix.angleDeg > 5 && geo.crucifix.angleDeg < 45,
    `Crucifix should be gently tilted to the left (angleDeg=${geo.crucifix.angleDeg.toFixed(1)})`
  );
});

test('buildPrayedChainPath grows monotonically as step advances and handles boundary steps', () => {
  const geo = buildOrganicRosaryGeometry();

  // At step 0, no prior beads are passed yet
  const atStart = buildPrayedChainPath(geo.samples, geo.startSampleIndex, geo.beads[0].sampleIndex);
  assert.equal(atStart, '');

  // Advancing beads grows the sunlit gold trail
  const atBead10 = buildPrayedChainPath(geo.samples, geo.startSampleIndex, geo.beads[10].sampleIndex);
  const atBead30 = buildPrayedChainPath(geo.samples, geo.startSampleIndex, geo.beads[30].sampleIndex);
  const atBead54 = buildPrayedChainPath(geo.samples, geo.startSampleIndex, geo.beads[54].sampleIndex);

  assert.ok(atBead10.startsWith('M '));
  assert.ok(atBead30.length > atBead10.length, 'Trail at bead 30 must be longer than at bead 10');
  assert.ok(atBead54.length > atBead30.length, 'Trail at bead 54 must be longer than at bead 30');

  // Out-of-bounds endSampleIndex is safely clamped
  const clamped = buildPrayedChainPath(geo.samples, geo.startSampleIndex, 999999);
  assert.ok(clamped.startsWith('M '));
});

test('conventional rosary structure: clear chain margin from entremeio, spaced beads, and Pai Nosso near crucifix on tail', () => {
  const geo = buildOrganicRosaryGeometry();

  // Bead 0 and Bead 54 must have clear chain separation from the entremeio
  const dist0ToEntremeio = Math.hypot(geo.beads[0].x - geo.entremeio.x, geo.beads[0].y - geo.entremeio.y);
  const dist54ToEntremeio = Math.hypot(geo.beads[54].x - geo.entremeio.x, geo.beads[54].y - geo.entremeio.y);
  assert.ok(dist0ToEntremeio >= 30, `Bead 0 must not crowd entremeio (dist=${dist0ToEntremeio.toFixed(1)})`);
  assert.ok(dist54ToEntremeio >= 30, `Bead 54 must not crowd entremeio (dist=${dist54ToEntremeio.toFixed(1)})`);

  // Ave Maria beads must have visible chain separation (center-to-center >= 14.5px for r=5.2)
  for (let i = 1; i < geo.beads.length; i++) {
    const prev = geo.beads[i - 1];
    const curr = geo.beads[i];
    if (!prev.isPaiNosso && !curr.isPaiNosso) {
      const dist = Math.hypot(curr.x - prev.x, curr.y - prev.y);
      assert.ok(dist >= 14.5, `Ave Maria beads ${i - 1} and ${i} must have visible chain gap (dist=${dist.toFixed(2)})`);
    }
  }

  // Conventional tail order: 3 Ave Marias near entremeio, 1 Pai Nosso near crucifix
  assert.equal(geo.tailBeads[0].isPaiNosso, false);
  assert.equal(geo.tailBeads[1].isPaiNosso, false);
  assert.equal(geo.tailBeads[2].isPaiNosso, false);
  assert.equal(geo.tailBeads[3].isPaiNosso, true);
  const paiNossoToCrucifix = Math.hypot(
    geo.tailBeads[3].x - geo.crucifix.x,
    geo.tailBeads[3].y - geo.crucifix.y
  );
  const firstAveToCrucifix = Math.hypot(
    geo.tailBeads[0].x - geo.crucifix.x,
    geo.tailBeads[0].y - geo.crucifix.y
  );
  assert.ok(
    paiNossoToCrucifix < firstAveToCrucifix,
    'Tail Pai Nosso must be closer to crucifix than the 3 Ave Marias'
  );
});

test('rosary prayer progression includes Sinal da Cruz, Oferecimento, Creio, tail + Glória, 5 decades + Glória, and Salve Rainha (no Fátima prayer)', () => {
  const geo = buildOrganicRosaryGeometry();
  assert.equal(INITIAL_ROSARY_STEPS, 8);
  assert.equal(DECADE_STEPS, 12);
  assert.equal(TOTAL_ROSARY_STEPS, 69);

  // Step 0..2: Crucifixo (Sinal da Cruz, Oferecimento, Creio)
  const s0 = getRosaryStepInfo(0);
  assert.equal(s0.phase, 'crucifix');
  assert.equal(s0.prayerType, 'sinal_cruz');
  assert.equal(s0.prayedLoopBeadCount, 0);

  const s1 = getRosaryStepInfo(1);
  assert.equal(s1.phase, 'crucifix');
  assert.equal(s1.prayerType, 'oferecimento');

  const s2 = getRosaryStepInfo(2);
  assert.equal(s2.phase, 'crucifix');
  assert.equal(s2.prayerType, 'creio');
  assert.equal(s2.decade, null);
  assert.equal(s2.loopBeadIndex, null);
  assert.equal(s2.tailBeadIndex, null);

  // Step 3: Pai Nosso inicial (conta grande próxima ao crucifixo: tailBeads[3])
  const s3 = getRosaryStepInfo(3);
  assert.equal(s3.phase, 'tail');
  assert.equal(s3.prayerType, 'pai_nosso');
  assert.equal(s3.isPaiNosso, true);
  assert.equal(s3.tailBeadIndex, 3);
  assert.equal(getStepForTailBead(3), 3);
  assert.equal(geo.tailBeads[s3.tailBeadIndex!].isPaiNosso, true);

  // Steps 4..6: 3 Ave Marias da cauda subindo em direção ao entremeio (tailBeads[2], [1], [0])
  for (let step = 4; step <= 6; step++) {
    const info = getRosaryStepInfo(step);
    assert.equal(info.phase, 'tail');
    assert.equal(info.prayerType, 'ave_maria');
    assert.equal(info.isPaiNosso, false);
    assert.equal(info.tailBeadIndex, 6 - step);
    assert.equal(getStepForTailBead(info.tailBeadIndex!), step);
    assert.equal(geo.tailBeads[info.tailBeadIndex!].isPaiNosso, false);
    assert.equal(info.prayerLabel, `Ave Maria (${step - 3}/3)`);
  }

  // Step 7: Glória ao Pai ao fim da cauda
  const s7 = getRosaryStepInfo(7);
  assert.equal(s7.phase, 'tail_gloria');
  assert.equal(s7.prayerType, 'gloria');
  assert.equal(s7.tailBeadIndex, null);
  assert.equal(s7.loopBeadIndex, null);

  // Step 8: 1º Pai Nosso da 1ª dezena no laço (beads[0])
  const s8 = getRosaryStepInfo(8);
  assert.equal(s8.phase, 'loop');
  assert.equal(s8.prayerType, 'pai_nosso');
  assert.equal(s8.decade, 0);
  assert.equal(s8.beadInDecade, 0);
  assert.equal(s8.loopBeadIndex, 0);
  assert.equal(s8.prayedLoopBeadCount, 0);
  assert.equal(getStepForDecade(0), 8);
  assert.equal(getStepForLoopBead(0), 8);

  // Step 19: Glória ao Pai ao fim da 1ª dezena (sem Jaculatória de Fátima)
  const s19 = getRosaryStepInfo(19);
  assert.equal(s19.phase, 'loop');
  assert.equal(s19.prayerType, 'gloria');
  assert.equal(s19.decade, 0);
  assert.equal(s19.beadInDecade, 11);
  assert.equal(s19.loopBeadIndex, null);
  assert.equal(s19.prayedLoopBeadCount, 11);

  // Step 20: 1º Pai Nosso da 2ª dezena (beads[11])
  const s20 = getRosaryStepInfo(20);
  assert.equal(s20.prayerType, 'pai_nosso');
  assert.equal(s20.decade, 1);
  assert.equal(s20.loopBeadIndex, 11);
  assert.equal(getStepForDecade(1), 20);
  assert.equal(getStepForLoopBead(11), 20);

  // Step 66: Última Ave Maria da 5ª dezena (beads[54])
  const s66 = getRosaryStepInfo(66);
  assert.equal(s66.phase, 'loop');
  assert.equal(s66.prayerType, 'ave_maria');
  assert.equal(s66.decade, 4);
  assert.equal(s66.beadInDecade, 10);
  assert.equal(s66.loopBeadIndex, 54);
  assert.equal(getStepForLoopBead(54), 66);

  // Step 67: Glória ao Pai ao fim da 5ª dezena
  const s67 = getRosaryStepInfo(67);
  assert.equal(s67.phase, 'loop');
  assert.equal(s67.prayerType, 'gloria');
  assert.equal(s67.decade, 4);
  assert.equal(s67.prayedLoopBeadCount, 55);

  // Step 68: Salve Rainha no encerramento
  const s68 = getRosaryStepInfo(68);
  assert.equal(s68.phase, 'closing');
  assert.equal(s68.prayerType, 'salve_rainha');
  assert.equal(s68.decade, null);
  assert.equal(s68.loopBeadIndex, null);
  assert.equal(s68.prayedLoopBeadCount, 55);

  // Clamping out-of-bounds and non-finite steps
  assert.equal(getRosaryStepInfo(-5).step, 0);
  assert.equal(getRosaryStepInfo(999).step, 68);
  assert.equal(getRosaryStepInfo(Number.NaN).step, 0);
  assert.equal(getRosaryStepInfo(Number.POSITIVE_INFINITY).step, 68);
  assert.equal(getRosaryStepInfo(Number.NEGATIVE_INFINITY).step, 0);

  // Tail prayed path grows monotonically from crucifix (t=1) toward entremeio (t=0)
  assert.equal(buildPrayedChainPath(geo.tailSamples, 0, 0), '');
  const p1 = buildPrayedChainPath(geo.tailSamples, 0, geo.tailBeads[3].sampleIndex);
  const p2 = buildPrayedChainPath(geo.tailSamples, 0, geo.tailBeads[2].sampleIndex);
  const p4 = buildPrayedChainPath(geo.tailSamples, 0, geo.tailBeads[0].sampleIndex);
  const pFull = buildPrayedChainPath(geo.tailSamples, 0, geo.tailSamples.length - 1);
  assert.ok(p1.startsWith('M '));
  assert.ok(p2.length > p1.length);
  assert.ok(p4.length > p2.length);
  assert.ok(pFull.length > p4.length);
});
