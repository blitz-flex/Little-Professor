import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null } });
const { state, resetGameState, recordAnswer, weaknessScore, weakestOperationLabel } = await import('../js/state.js');
const { buildProblem, getDifficultyParams, pickWeightedOp } = await import('../js/math.js');

const startRound = () => resetGameState({ rank: 3, questions: 35, time: 180 });
beforeEach(startRound);

test('four numbers require both the difficulty threshold and a solved three-number problem', t => {
    t.mock.method(Math, 'random', () => 0);
    assert.equal(getDifficultyParams(7.5).compound, false);
    state.difficulty = 8;
    const three = buildProblem();
    assert.equal(three.opsUsed.length, 2);
    recordAnswer(false, three.opsUsed);
    recordAnswer(true, ['+']);
    assert.equal(getDifficultyParams(15).triple, false);
    recordAnswer(true, three.opsUsed);
    assert.equal(getDifficultyParams(9.5).triple, false);
    state.difficulty = 10;
    assert.equal(buildProblem().opsUsed.length, 3);
    startRound();
    assert.equal(getDifficultyParams(15).triple, false);
});

test('weakness accounts for opportunities and discounts sparse evidence', () => {
    for (let i = 0; i < 20; i++) recordAnswer(i >= 3, ['+']);
    recordAnswer(false, ['-']);
    for (const correct of [true, false, false]) recordAnswer(correct, ['/']);
    assert.equal(weakestOperationLabel(), '/');
    assert.ok(weaknessScore('/') > weaknessScore('-'));
    assert.equal(state.answeredQuestions, 24);
    assert.equal(state.score, 18);
});

test('recent misses have more weight, and subsequent successes reduce extra practice', t => {
    recordAnswer(false, ['+']);
    recordAnswer(true, ['+']);
    recordAnswer(true, ['-']);
    recordAnswer(false, ['-']);
    assert.equal(weakestOperationLabel(), '-');
    t.mock.method(Math, 'random', () => 0.45);
    assert.equal(pickWeightedOp(['*', '-']), '-');
    for (let i = 0; i < 10; i++) recordAnswer(true, ['-']);
    assert.equal(pickWeightedOp(['*', '-']), '*');
    assert.equal(weakestOperationLabel(), '+');
});

test('mixed answers stay separate, repeated operators count once and ties are visible', () => {
    assert.equal(weakestOperationLabel(), 'None');
    recordAnswer(false, ['*', '*', '-']);
    assert.equal(weakestOperationLabel(), 'Mixed');
    assert.equal(weaknessScore('*'), 0);
    assert.equal(weaknessScore('-'), 0);
    recordAnswer(false, ['+', '+']);
    assert.equal(weakestOperationLabel(), 'Mixed, +');
    assert.equal(state.answeredQuestions, 2);
    startRound();
    recordAnswer(true, ['+']);
    assert.equal(weakestOperationLabel(), 'None');
});
