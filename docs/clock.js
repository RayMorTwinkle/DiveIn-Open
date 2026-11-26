// The host and browser execute the same transitions. All durations are milliseconds.
(function () {
  "use strict";
  const durations = Object.freeze({ focus: 25 * 60000, short: 5 * 60000, long: 15 * 60000 });
  function initial(mode = "focus") {
    return { mode, left: durations[mode], until: null, revision: 0 };
  }
  function remaining(clock, now) {
    return Math.max(0, clock.until === null ? clock.left : clock.until - now);
  }
  function transition(clock, action, now) {
    const left = remaining(clock, now);
    let next;
    if (action === "start" && (clock.until === null || left === 0)) {
      const duration = left || durations[clock.mode];
      next = { ...clock, left: duration, until: now + duration };
    } else if (action === "pause" && clock.until !== null && left > 0) {
      next = { ...clock, left, until: null };
    } else if (action === "reset" || Object.hasOwn(durations, action)) {
      next = initial(action === "reset" ? clock.mode : action);
    } else {
      return clock;
    }
    return { ...next, revision: clock.revision + 1 };
  }
  const clock = Object.freeze({ durations, initial, remaining, transition });
  if (typeof module === "object" && module.exports) module.exports = clock;
  else window.DiveClock = clock;
})();
