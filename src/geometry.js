// All angles are in degrees, increasing clockwise from twelve o'clock.
export const RADIANS = Math.PI / 180;

export function turnDelta(from, to) {
    const cross = from.x * to.y - from.y * to.x;
    const dot = from.x * to.x + from.y * to.y;
    return Math.atan2(cross, dot) / RADIANS;
}

export function snap(angle, count, span) {
    if (count < 2) {
        return {angle: 0, index: count === 1 ? 0 : -1};
    }
    const step = span / count;
    const steps = Math.floor(angle / step + 0.5);
    const index = Math.floor(count / 2) - steps;
    return {angle: steps * step, index: ((index % count) + count) % count};
}

export function project(offset, {mode, girthAngle, noExpDistCorrectionDegree, isExpDistCorrection}) {
    // Match the released picker's rounding around the 270 degree axis.
    const rounded = Math.round(270 + offset) - 270;
    if (!isExpDistCorrection) {
        return rounded;
    }

    const gap = noExpDistCorrectionDegree;
    if (mode !== "smooth") {
        // This step is intentional. The icon springs out of the focus zone.
        if (Math.abs(rounded) <= gap) {
            return rounded;
        }
        const extra = Math.max(0, 15 - 0.004165 * rounded * rounded);
        return rounded + Math.sign(rounded) * extra;
    }

    const half = girthAngle / 2;
    const distance = Math.abs(offset);
    if (distance <= gap || gap >= half) {
        return offset;
    }
    // Ease in over the first fifth of the remaining arc. Anchor both ends.
    const t = Math.min(1, (distance - gap) / (0.2 * (half - gap)));
    const ramp = t * t * (3 - 2 * t);
    const extra = (half / 4) * (1 - (distance / half) ** 2);
    return offset + Math.sign(offset) * ramp * extra;
}

export function iconTarget(angle, index, count, options) {
    const span = options.girthAngle;
    const raw = angle + (index - Math.floor(count / 2)) * (span / count);
    // Keep the interval half-open, including for even counts and multiple turns.
    const cycle = Math.floor(raw / span + 0.5 + 1e-12);
    return {cycle, angle: project(raw - cycle * span, options)};
}
