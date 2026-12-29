import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRoundTimer } from '../js/timer.js';

function setup(t) {
    let now = 0;
    const ticks = [];
    const end = t.mock.fn();
    t.mock.timers.enable({ apis: ['setTimeout'] });
    t.mock.method(performance, 'now', () => now);
    const timer = createRoundTimer(3, seconds => ticks.push(seconds), end);
    timer.beginQuestion();
    timer.resume();
    function advance(ms) {
        now += ms;
        t.mock.timers.tick(ms);
    }
    return { timer, ticks, end, advance };
}

test('feedback does not consume time and partial seconds carry over to the next question', t => {
    const { timer, ticks, advance } = setup(t);
    for (const feedback of [800, 1200]) {
        advance(750);
        assert.equal(timer.finishQuestion(), 750);
        const before = [...ticks];
        advance(feedback);
        assert.deepEqual(ticks, before);
        timer.beginQuestion();
        timer.resume();
    }
    assert.deepEqual(ticks, [2]);
    advance(500);
    assert.deepEqual(ticks, [2, 1]);
    assert.equal(timer.finishQuestion(), 500);
});

test('a focus pause excludes inactive time from both clocks and expiry fires once', t => {
    const { timer, ticks, end, advance } = setup(t);
    advance(400);
    timer.pause();
    advance(9000);
    timer.resume();
    timer.resume();
    advance(600);
    assert.equal(timer.finishQuestion(), 1000);
    timer.beginQuestion();
    timer.resume();
    advance(1000);
    advance(1000);
    timer.resume();
    advance(3000);
    assert.deepEqual(ticks, [2, 1, 0]);
    assert.equal(end.mock.callCount(), 1);
});

test('a delayed tick catches up to the deadline and stop cancels pending ticks', t => {
    const { timer, ticks, advance, end } = setup(t);
    advance(2500);
    assert.deepEqual(ticks, [1]);
    timer.stop();
    advance(3000);
    assert.equal(end.mock.callCount(), 0);
    assert.deepEqual(ticks, [1]);
});

test('a submission at the deadline expires the round before the queued tick', t => {
    const { timer, ticks, end, advance } = setup(t);
    performance.now.mock.mockImplementation(() => 3000);
    timer.finishQuestion();
    assert.equal(end.mock.callCount(), 1);
    advance(3000);
    assert.deepEqual(ticks, [0]);
    assert.equal(end.mock.callCount(), 1);
});
