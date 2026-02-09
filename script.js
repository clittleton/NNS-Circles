const CHROMATIC_NOTES = [
  "A",
  "A#/Bb",
  "B",
  "C",
  "C#/Db",
  "D",
  "D#/Eb",
  "E",
  "F",
  "F#/Gb",
  "G",
  "G#/Ab",
];

const FLAT_KEY_TONICS = new Set([1, 6, 8, 11]);
const LETTER_SEQUENCE = ["A", "B", "C", "D", "E", "F", "G"];
const NATURAL_PITCH_CLASS = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};
const ENHARMONIC_TONIC_BY_INDEX = {
  0: { sharp: "A", flat: "A" },
  1: { sharp: "A#", flat: "Bb" },
  2: { sharp: "B", flat: "B" },
  3: { sharp: "C", flat: "C" },
  4: { sharp: "C#", flat: "Db" },
  5: { sharp: "D", flat: "D" },
  6: { sharp: "D#", flat: "Eb" },
  7: { sharp: "E", flat: "E" },
  8: { sharp: "F", flat: "F" },
  9: { sharp: "F#", flat: "Gb" },
  10: { sharp: "G", flat: "G" },
  11: { sharp: "G#", flat: "Ab" },
};

const MAJOR_INTERVALS = [0, 2, 4, 5, 7, 9, 11];
const DIATONIC_QUALITIES = ["", "m", "m", "", "", "m", "dim"];

const SVG_NS = "http://www.w3.org/2000/svg";
const VIEWBOX_SIZE = 500;
const CENTER = VIEWBOX_SIZE / 2;
const STEP_DEGREES = 30;

const RADII = {
  outerOuter: 240,
  outerInner: 184,
  innerOuter: 170,
  innerInner: 72,
  centerCap: 52,
  outerLabel: 212,
  innerDegreeLabel: 131,
  innerNoteLabel: 108,
};

const state = {
  outerRotationSteps: 0,
  innerRotationSteps: 0,
  preferredAccidental: null,
};

const refs = {
  svg: null,
  outerRing: null,
  innerRing: null,
  outerLabels: [],
  innerDegreeLabels: Array(12).fill(null),
  innerNoteLabels: Array(12).fill(null),
  selectedKey: null,
  selectedScale: null,
  selectedChords: null,
  spellingSharp: null,
  spellingFlat: null,
  spellingHint: null,
  outerLeft: null,
  outerRight: null,
  innerLeft: null,
  innerRight: null,
};

const DEGREE_BY_INTERVAL = MAJOR_INTERVALS.reduce((acc, interval, index) => {
  acc[interval] = index + 1;
  return acc;
}, {});

let dragState = null;
let renderQueued = false;

document.addEventListener("DOMContentLoaded", init);

function init() {
  cacheDom();
  buildWheel();
  bindControls();
  runSelfChecks();
  render();
}

function cacheDom() {
  refs.svg = document.getElementById("wheel-svg");
  refs.outerRing = document.getElementById("outer-ring");
  refs.innerRing = document.getElementById("inner-ring");

  refs.selectedKey = document.getElementById("selected-key");
  refs.selectedScale = document.getElementById("selected-scale");
  refs.selectedChords = document.getElementById("selected-chords");
  refs.spellingSharp = document.getElementById("spelling-sharp");
  refs.spellingFlat = document.getElementById("spelling-flat");
  refs.spellingHint = document.getElementById("spelling-hint");

  refs.outerLeft = document.getElementById("outer-left");
  refs.outerRight = document.getElementById("outer-right");
  refs.innerLeft = document.getElementById("inner-left");
  refs.innerRight = document.getElementById("inner-right");
}

function buildWheel() {
  for (let i = 0; i < 12; i += 1) {
    const start = -90 + i * STEP_DEGREES;
    const end = start + STEP_DEGREES;
    const mid = start + STEP_DEGREES / 2;

    const outerSlice = createSvg("path", {
      d: ringSegmentPath(RADII.outerInner, RADII.outerOuter, start, end),
      class: "outer-slice",
    });
    refs.outerRing.append(outerSlice);

    const outerLabelPoint = polarPoint(RADII.outerLabel, mid);
    const outerLabel = createSvg("text", {
      class: "outer-label",
      x: outerLabelPoint.x,
      y: outerLabelPoint.y,
      "data-x": outerLabelPoint.x,
      "data-y": outerLabelPoint.y,
    });
    outerLabel.textContent = CHROMATIC_NOTES[i];
    refs.outerRing.append(outerLabel);
    refs.outerLabels.push(outerLabel);

    const intervalDegree = DEGREE_BY_INTERVAL[i];
    const activeClass = intervalDegree ? "active" : "inactive";
    const innerSlice = createSvg("path", {
      d: ringSegmentPath(RADII.innerInner, RADII.innerOuter, start, end),
      class: `inner-slice ${activeClass}`,
    });
    refs.innerRing.append(innerSlice);

    if (intervalDegree) {
      const degreePoint = polarPoint(RADII.innerDegreeLabel, mid);
      const notePoint = polarPoint(RADII.innerNoteLabel, mid);

      const degreeText = createSvg("text", {
        class: "inner-degree",
        x: degreePoint.x,
        y: degreePoint.y,
        "data-x": degreePoint.x,
        "data-y": degreePoint.y,
      });
      degreeText.textContent = formatDegreeLabel(intervalDegree);
      refs.innerRing.append(degreeText);
      refs.innerDegreeLabels[i] = degreeText;

      const noteText = createSvg("text", {
        class: "inner-note",
        x: notePoint.x,
        y: notePoint.y,
        "data-x": notePoint.x,
        "data-y": notePoint.y,
      });
      noteText.textContent = "";
      refs.innerRing.append(noteText);
      refs.innerNoteLabels[i] = noteText;
    }
  }
}

function bindControls() {
  refs.outerLeft.addEventListener("click", () => rotateRing("outer", -1));
  refs.outerRight.addEventListener("click", () => rotateRing("outer", 1));
  refs.innerLeft.addEventListener("click", () => rotateRing("inner", -1));
  refs.innerRight.addEventListener("click", () => rotateRing("inner", 1));
  refs.spellingSharp.addEventListener("click", () => setPreferredAccidental("sharp"));
  refs.spellingFlat.addEventListener("click", () => setPreferredAccidental("flat"));

  refs.svg.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
}

function setPreferredAccidental(mode) {
  state.preferredAccidental = mode;
  queueRender();
}

function onPointerDown(event) {
  const ring = pickRingFromPointer(event);
  if (!ring) {
    return;
  }

  event.preventDefault();

  const stepsKey = ring === "outer" ? "outerRotationSteps" : "innerRotationSteps";
  dragState = {
    pointerId: event.pointerId,
    ring,
    startAngle: pointerAngle(event),
    startSteps: state[stepsKey],
  };

  refs.svg.classList.add("is-dragging");

  if (typeof refs.svg.setPointerCapture === "function") {
    refs.svg.setPointerCapture(event.pointerId);
  }
}

function onPointerMove(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) {
    return;
  }

  const currentAngle = pointerAngle(event);
  const delta = normalizeAngleDelta(currentAngle - dragState.startAngle);
  const stepDelta = Math.round(delta / STEP_DEGREES);

  if (dragState.ring === "outer") {
    state.outerRotationSteps = mod(dragState.startSteps + stepDelta, 12);
  } else {
    state.innerRotationSteps = mod(dragState.startSteps + stepDelta, 12);
  }

  queueRender();
}

function onPointerUp(event) {
  if (!dragState || event.pointerId !== dragState.pointerId) {
    return;
  }

  dragState = null;
  refs.svg.classList.remove("is-dragging");
}

function rotateRing(ring, stepDelta) {
  if (ring === "outer") {
    state.outerRotationSteps = mod(state.outerRotationSteps + stepDelta, 12);
  } else {
    state.innerRotationSteps = mod(state.innerRotationSteps + stepDelta, 12);
  }
  queueRender();
}

function queueRender() {
  if (renderQueued) {
    return;
  }

  renderQueued = true;
  window.requestAnimationFrame(() => {
    renderQueued = false;
    render();
  });
}

function render() {
  const outerAngle = state.outerRotationSteps * STEP_DEGREES;
  const innerAngle = state.innerRotationSteps * STEP_DEGREES;

  refs.outerRing.setAttribute("transform", `rotate(${outerAngle} ${CENTER} ${CENTER})`);
  refs.innerRing.setAttribute("transform", `rotate(${innerAngle} ${CENTER} ${CENTER})`);

  applyLabelCounterRotation(refs.outerLabels, -outerAngle);
  applyLabelCounterRotation(refs.innerDegreeLabels.filter(Boolean), -innerAngle);
  applyLabelCounterRotation(refs.innerNoteLabels.filter(Boolean), -innerAngle);

  const derived = deriveKeyData(state.outerRotationSteps, state.innerRotationSteps);
  updateReadout(derived);
  updateInnerNoteLabels(derived.scaleNotes);
  updateSpellingControls(derived);
}

function updateReadout(derived) {
  refs.selectedKey.textContent = `${derived.tonicLabel} Major`;
  refs.selectedScale.textContent = `Scale: ${derived.scaleNotes
    .map((note, index) => `${index + 1} ${note}`)
    .join("  ·  ")}`;

  refs.selectedChords.textContent = "";
  derived.scaleChords.forEach((chord) => {
    const item = document.createElement("li");
    item.textContent = chord;
    refs.selectedChords.append(item);
  });
}

function updateSpellingControls(derived) {
  const isEnharmonicKey = derived.isEnharmonicKey;
  const selectedMode = derived.accidentalMode;

  refs.spellingSharp.disabled = !isEnharmonicKey;
  refs.spellingFlat.disabled = !isEnharmonicKey;

  refs.spellingSharp.classList.toggle("is-active", selectedMode === "sharp");
  refs.spellingFlat.classList.toggle("is-active", selectedMode === "flat");

  refs.spellingSharp.setAttribute("aria-pressed", String(selectedMode === "sharp"));
  refs.spellingFlat.setAttribute("aria-pressed", String(selectedMode === "flat"));

  refs.spellingHint.textContent = isEnharmonicKey
    ? `Enharmonic spelling: ${derived.tonicDualLabel}`
    : "Enharmonic spelling (available on sharp/flat keys)";
}

function updateInnerNoteLabels(scaleNotes) {
  for (let i = 0; i < MAJOR_INTERVALS.length; i += 1) {
    const interval = MAJOR_INTERVALS[i];
    const label = refs.innerNoteLabels[interval];
    if (label) {
      label.textContent = scaleNotes[i];
    }
  }
}

function deriveKeyData(outerSteps, innerSteps) {
  const tonicIndex = mod(innerSteps - outerSteps, 12);
  const tonicDualLabel = CHROMATIC_NOTES[tonicIndex];
  const isEnharmonicKey = tonicDualLabel.includes("/");
  const preferred = state.preferredAccidental;
  let accidentalMode = FLAT_KEY_TONICS.has(tonicIndex) ? "flat" : "sharp";

  if (isEnharmonicKey && (preferred === "sharp" || preferred === "flat")) {
    accidentalMode = preferred;
  }

  const tonicSpelling = ENHARMONIC_TONIC_BY_INDEX[tonicIndex][accidentalMode];
  const tonicPitchClass = wheelIndexToPitchClass(tonicIndex);
  const scaleNotes = spellMajorScale(tonicSpelling, tonicPitchClass);
  const scaleChords = scaleNotes.map(
    (note, index) => `${index + 1}: ${note}${DIATONIC_QUALITIES[index]}`
  );

  return {
    tonicIndex,
    tonicLabel: scaleNotes[0],
    tonicDualLabel,
    isEnharmonicKey,
    accidentalMode,
    scaleNotes,
    scaleChords,
  };
}

function formatDegreeLabel(degree) {
  const quality = DIATONIC_QUALITIES[degree - 1];
  if (quality === "m") {
    return `${degree}-`;
  }
  if (quality === "dim") {
    return `${degree}\u00B0`;
  }
  return String(degree);
}

function wheelIndexToPitchClass(index) {
  // Wheel index is A-based (A=0). Pitch class math here is C-based (C=0).
  return mod(index + 9, 12);
}

function spellMajorScale(tonicSpelling, tonicPitchClass) {
  const tonicLetter = tonicSpelling[0];
  const tonicLetterIndex = LETTER_SEQUENCE.indexOf(tonicLetter);

  return MAJOR_INTERVALS.map((interval, degreeIndex) => {
    const targetPitchClass = mod(tonicPitchClass + interval, 12);
    const letter = LETTER_SEQUENCE[mod(tonicLetterIndex + degreeIndex, 7)];
    const naturalPitchClass = NATURAL_PITCH_CLASS[letter];
    const accidentalDelta = pitchClassDelta(targetPitchClass, naturalPitchClass);
    return `${letter}${accidentalFromDelta(accidentalDelta)}`;
  });
}

function pitchClassDelta(targetPitchClass, naturalPitchClass) {
  const candidates = [
    targetPitchClass - naturalPitchClass,
    targetPitchClass - naturalPitchClass + 12,
    targetPitchClass - naturalPitchClass - 12,
  ];
  let best = candidates[0];
  for (let i = 1; i < candidates.length; i += 1) {
    const current = candidates[i];
    if (Math.abs(current) < Math.abs(best)) {
      best = current;
    }
  }
  return best;
}

function accidentalFromDelta(delta) {
  if (delta === 0) {
    return "";
  }
  if (delta === 1) {
    return "#";
  }
  if (delta === 2) {
    return "##";
  }
  if (delta === -1) {
    return "b";
  }
  if (delta === -2) {
    return "bb";
  }
  return "";
}

function applyLabelCounterRotation(labels, angle) {
  labels.forEach((label) => {
    const x = Number(label.dataset.x);
    const y = Number(label.dataset.y);
    label.setAttribute("transform", `rotate(${angle} ${x} ${y})`);
  });
}

function pickRingFromPointer(event) {
  const point = pointerToViewBoxPoint(event);
  const dx = point.x - CENTER;
  const dy = point.y - CENTER;
  const radius = Math.sqrt(dx * dx + dy * dy);

  if (radius >= RADII.outerInner && radius <= RADII.outerOuter) {
    return "outer";
  }

  if (radius >= RADII.innerInner && radius <= RADII.innerOuter) {
    return "inner";
  }

  return null;
}

function pointerAngle(event) {
  const point = pointerToViewBoxPoint(event);
  const dx = point.x - CENTER;
  const dy = point.y - CENTER;
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

function pointerToViewBoxPoint(event) {
  const rect = refs.svg.getBoundingClientRect();
  const scaleX = VIEWBOX_SIZE / rect.width;
  const scaleY = VIEWBOX_SIZE / rect.height;

  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

function ringSegmentPath(innerRadius, outerRadius, startAngle, endAngle) {
  const outerStart = polarPoint(outerRadius, startAngle);
  const outerEnd = polarPoint(outerRadius, endAngle);
  const innerEnd = polarPoint(innerRadius, endAngle);
  const innerStart = polarPoint(innerRadius, startAngle);
  const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${innerStart.x} ${innerStart.y}`,
    "Z",
  ].join(" ");
}

function polarPoint(radius, angleDeg) {
  const angleRad = (angleDeg * Math.PI) / 180;
  return {
    x: round3(CENTER + radius * Math.cos(angleRad)),
    y: round3(CENTER + radius * Math.sin(angleRad)),
  };
}

function createSvg(tag, attributes = {}) {
  const element = document.createElementNS(SVG_NS, tag);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  return element;
}

function normalizeAngleDelta(delta) {
  let normalized = delta;
  while (normalized > 180) {
    normalized -= 360;
  }
  while (normalized < -180) {
    normalized += 360;
  }
  return normalized;
}

function mod(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}

function round3(value) {
  return Math.round(value * 1000) / 1000;
}

function runSelfChecks() {
  const aMajor = deriveKeyData(0, 0);
  assert(
    aMajor.scaleNotes.join(" ") === "A B C# D E F# G#",
    "A major scale should be A B C# D E F# G#"
  );
  assert(
    aMajor.scaleChords.join(" ") === "1: A 2: Bm 3: C#m 4: D 5: E 6: F#m 7: G#dim",
    "A major triads should match Nashville diatonic chords"
  );

  const outerPlus = deriveKeyData(1, 0);
  assert(outerPlus.tonicIndex === 11, "Outer +1 should move tonic down one semitone");

  const innerPlus = deriveKeyData(0, 1);
  assert(innerPlus.tonicIndex === 1, "Inner +1 should move tonic up one semitone");
  assert(
    innerPlus.scaleNotes.join(" ") === "Bb C D Eb F G A",
    "Default semitone 1 key should spell as Bb major"
  );

  state.preferredAccidental = "sharp";
  const aSharp = deriveKeyData(0, 1);
  assert(
    aSharp.scaleNotes.join(" ") === "A# B# C## D# E# F## G##",
    "A# major should use correct rare enharmonic spelling"
  );
  state.preferredAccidental = null;

  for (let i = 0; i < 12; i += 1) {
    const data = deriveKeyData(0, i);
    assert(data.scaleNotes.length === 7, `Scale length should be 7 for tonic index ${i}`);
  }
}

function assert(condition, message) {
  if (!condition) {
    console.error(`[NNS Cipher self-check failed] ${message}`);
  }
}
