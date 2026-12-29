export function createRoundTimer(seconds, onTick, onEnd) {
    let remainingMs = seconds * 1000;
    let questionStartMs = remainingMs;
    let deadline = null;
    let timeoutId = null;

    function stop() {
        clearTimeout(timeoutId);
        deadline = null;
    }

    function updateRemaining() {
        const previousSeconds = Math.ceil(remainingMs / 1000);
        remainingMs = Math.max(0, deadline - performance.now());

        const secondsLeft = Math.ceil(remainingMs / 1000);
        if (secondsLeft !== previousSeconds) onTick(secondsLeft);
        if (remainingMs === 0) {
            stop();
            onEnd();
        }
    }

    function pause() {
        if (deadline === null) return;
        updateRemaining();
        stop();
    }

    function tick() {
        updateRemaining();
        if (remainingMs > 0) scheduleTick();
    }

    function scheduleTick() {
        // Carry fractional seconds across answers and focus changes.
        timeoutId = setTimeout(tick, Math.ceil(remainingMs % 1000 || 1000));
    }

    function resume() {
        if (deadline !== null || remainingMs === 0) return;
        deadline = performance.now() + remainingMs;
        scheduleTick();
    }

    function beginQuestion() {
        questionStartMs = remainingMs;
    }

    function finishQuestion() {
        pause();
        return questionStartMs - remainingMs;
    }

    return { beginQuestion, finishQuestion, pause, resume, stop };
}
