import {iconTarget, project, RADIANS, snap, turnDelta} from "../src/geometry";

const defaults = {
    girthAngle: 120, mode: "sharp", isExpDistCorrection: true, noExpDistCorrectionDegree: 15
};

function vector(degrees, radius = 150) {
    return {x: radius * Math.sin(degrees * RADIANS), y: -radius * Math.cos(degrees * RADIANS)};
}

test("true angular movement across all quadrants, the seam and radial drags", () => {
    for (const a of [-180, -90, 0, 90, 180]) {
        expect(turnDelta(vector(a), vector(a + 45, 80))).toBeCloseTo(45);
        expect(turnDelta(vector(a), vector(a - 45, 250))).toBeCloseTo(-45);
        expect(turnDelta(vector(a), vector(a, 50))).toBeCloseTo(0);
    }
    expect(turnDelta(vector(179), vector(-179))).toBeCloseTo(2);
    expect(turnDelta(vector(-179), vector(179))).toBeCloseTo(-2);
});

test("sharp keeps the exact release targets and the gap controls the fall", () => {
    for (const sign of [-1, 1]) {
        for (const [a, target] of [[15, 15], [16, 29.93376], [24, 36.60096], [48, 53.40384]]) {
            expect(project(sign * a, defaults)).toBeCloseTo(sign * target, 6);
        }
    }
    expect(project(6, {...defaults, noExpDistCorrectionDegree: 5})).toBeCloseTo(20.85006, 6);
    expect(project(16, {...defaults, mode: "smooth"})).toBeCloseTo(16.47782, 5);
    for (const mode of ["sharp", "smooth"]) {
        expect(project(16, {...defaults, mode, isExpDistCorrection: false})).toBe(16);
    }
});

test("smooth preserves order and the endpoints over different spans", () => {
    for (const girthAngle of [30, 90, 120, 180, 360]) {
        const options = {...defaults, girthAngle, mode: "smooth"};
        const half = girthAngle / 2;
        expect(project(-half, options)).toBe(-half);
        expect(project(half, options)).toBe(half);
        let last = -Infinity;
        for (let i = -half; i <= half; i += 0.5) {
            const next = project(i, options);
            if (next <= last) {
                throw new Error(`Reversed icon order at ${i} in a ${girthAngle}° arc`);
            }
            last = next;
        }
    }
});

test("selection uses the logical angle before rounding or projection", () => {
    expect(snap(12.1, 5, 120)).toEqual({angle: 24, index: 1});
    expect(snap(-11.9, 5, 120)).toEqual({angle: 0, index: 2});
    expect(snap(-12.1, 5, 120)).toEqual({angle: -24, index: 3});
    expect(snap(12, 5, 120)).toEqual({angle: 24, index: 1});
    expect(snap(0, 4, 120)).toEqual({angle: 0, index: 2});
    expect(snap(40, 0, 120).index).toBe(-1);
    expect(snap(40, 1, 120).index).toBe(0);
});

test("snaps through multiple rotations also center the correct icon with fractional slot widths", () => {
    for (const count of [2, 3, 4, 5, 7]) {
        for (const girthAngle of [90, 120, 180, 360]) {
            for (const a of [-990.8, -60, 0, 129.5, 780.2]) {
                const {angle, index} = snap(a, count, girthAngle);
                expect(Math.abs(a - angle)).toBeLessThanOrEqual(girthAngle / count / 2 + 1e-8);
                expect(iconTarget(angle, index, count, {...defaults, girthAngle}).angle).toBeCloseTo(0);
            }
        }
    }
});
