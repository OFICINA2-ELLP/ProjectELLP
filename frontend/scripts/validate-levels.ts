import assert from "node:assert/strict";
import { answerQuestion, createState, step } from "../src/game/engine";
import { LEVEL_2_MAP } from "../src/game/level2";
import { LEVELS } from "../src/game/levels";
import { createQuestionPicker } from "../src/game/questions";
import type { Input, Question } from "../src/game/types";

const FRAMES_PER_SECOND = 60;
const INPUTS: Record<string, Input> = {
  _: { dx: 0, dy: 0 },
  R: { dx: 1, dy: 0 },
  U: { dx: 0, dy: -1 },
  D: { dx: 0, dy: 1 },
  E: { dx: 1, dy: -1 },
  C: { dx: 1, dy: 1 },
  Z: { dx: -1, dy: 1 },
  Q: { dx: -1, dy: -1 },
};

// Cada instrução indica uma direção e o número de quadros para mantê-la.
const SOLUTIONS: Record<string, string> = {
  "level-1": "R91 _181 R128",
  "level-2":
    "E36 U4 E12 R2 _181 D20 C4 D4 C4 D4 C4 D4 C4 D4 C3 R24 C4 R4 C4 R1 " +
    "E44 R4 E4 R4 E4 R4 E3 R41 D16 C8 Z4 D4 C8 D4 C4 D3 _181 R29",
  "level-3":
    "E44 U3 _181 D4 Z12 D4 C16 D4 C4 D4 C4 D4 C4 D4 C4 D4 R29 U4 Q4 U12 D4 E12 U3 _181 " +
    "E24 U4 E4 U4 R24 E4 R1 D16 C32 D4 C4 D4 C4 D4 C2 R26 U32 E4 U4 E4 U4 E4 U4 E4 U3 _181 R12 E12 R4",
  "level-4":
    "E40 U3 _181 C20 D40 Z8 R4 C4 D4 Z4 R20 C4 R3 U4 E4 U4 E4 U3 _181 " +
    "E8 U52 E8 R33 _181 D36 R8 D44 R39 _181 U28 E8 U24 E4 U4 E4 U4 E4 U4 R27 C4 R12 C4 R4",
};

assert.equal(new Set(LEVELS.map(({ id }) => id)).size, LEVELS.length);
assert.ok(LEVEL_2_MAP.every((row) => row.length === LEVEL_2_MAP[0].length));
assert.equal(LEVEL_2_MAP.join("").match(/S/g)?.length, 1);
assert.equal(LEVEL_2_MAP.join("").match(/o/g)?.length, 2);

for (const level of LEVELS) {
  const solution = SOLUTIONS[level.id];
  assert.ok(solution, `Solução ausente para ${level.id}`);

  const state = createState(level);
  for (const instruction of solution.split(" ")) {
    const input = INPUTS[instruction[0]];
    const frames = Number(instruction.slice(1));
    assert.ok(input && Number.isInteger(frames) && frames > 0, instruction);

    for (let frame = 0; frame < frames; frame++) {
      step(level, state, input, 1 / FRAMES_PER_SECOND);
      if (state.status === "question") answerQuestion(level, state, true);
      assert.equal(state.deaths, 0, `${level.name}: colisão em ${instruction}`);
    }
  }

  assert.equal(state.status, "won", `${level.name}: a solução deve chegar à zona final`);
  assert.ok(state.collected.every(Boolean), `${level.name}: colete todas as moedas`);
  console.log(`${level.name} (${level.id}): venceu a 60 Hz, com ${level.coins.length} moeda(s) e 0 mortes.`);
}

const allPrompts = new Set<string>();
for (const level of LEVELS) {
  const pickQuestion = createQuestionPicker(level.id);
  let previous: Question | undefined;

  for (let cycle = 0; cycle < 10; cycle++) {
    const cyclePrompts = new Set<string>();
    for (let draw = 0; draw < 4; draw++) {
      const question = pickQuestion();
      assert.notEqual(question.prompt, previous?.prompt, level.id);
      assert.ok(!cyclePrompts.has(question.prompt), level.id);
      assert.equal(new Set(question.options).size, 4);
      assert.ok(question.options[question.correctIndex]);
      if (cycle === 0) {
        assert.ok(!allPrompts.has(question.prompt), level.id);
        allPrompts.add(question.prompt);
      }
      cyclePrompts.add(question.prompt);
      previous = question;
    }
  }
}
console.log(`Perguntas: ${allPrompts.size} enunciados exclusivos, sem repetição no ciclo ou entre sorteios consecutivos.`);
