import {createRingMotion} from "../src/ring-motion";

const config = {
    girthAngle: 120,
    radius: 218,
    mode: "sharp",
    isExpDistCorrection: true,
    noExpDistCorrectionDegree: 15,
    iconHideOnTheBackDuration: 250,
    reduceMotion: false
};

beforeEach(() => {
    jest.useFakeTimers();
});

afterEach(() => {
    jest.useRealTimers();
});

test.each([-1, 1])("the sharp fall travels through intermediate angles in direction %i", direction => {
    const motion = createRingMotion(5, 2, config, jest.fn(), jest.fn());
    let angle;
    motion.angles[2].addListener(({value}) => { angle = direction * value; });
    motion.turn(direction * 15);
    jest.advanceTimersByTime(600);
    expect(angle).toBe(15);
    motion.turn(direction);
    expect(angle).toBe(15);
    jest.advanceTimersByTime(96);
    expect(angle).toBeGreaterThan(24);
    expect(angle).toBeLessThan(29);
    jest.advanceTimersByTime(500);
    expect(angle).toBeCloseTo(29.93376, 6);
    motion.turn(-direction);
    jest.advanceTimersByTime(600);
    expect(angle).toBe(15);
    motion.dispose();
});

test("re-grabbing cancels pending selection and continues from the visible wheel during a snap", () => {
    const select = jest.fn();
    const motion = createRingMotion(5, 2, config, select, jest.fn());
    let wheel;
    motion.wheel.addListener(({value}) => { wheel = value; });
    motion.turn(16);
    motion.release();
    jest.advanceTimersByTime(60);
    motion.turn(-32);
    jest.advanceTimersByTime(600);
    expect(select).not.toHaveBeenCalled();
    motion.release();
    expect(select.mock.calls).toEqual([[3]]);
    jest.advanceTimersByTime(80);
    const duringSnap = wheel;
    expect(duringSnap).toBeLessThan(-16);
    expect(duringSnap).toBeGreaterThan(-24);
    motion.turn(20);
    expect(wheel).toBeCloseTo(duringSnap + 20);
    motion.release();
    jest.advanceTimersByTime(1500);
    expect(select.mock.calls).toEqual([[3], [2]]);
    expect(wheel).toBe(0);
    motion.dispose();
});

test("reversing at the edge restarts the hide delay and disposal cancels all pending work", () => {
    const hidden = jest.fn();
    const select = jest.fn();
    const motion = createRingMotion(5, 2, config, select, hidden);
    motion.turn(16);
    jest.advanceTimersByTime(100);
    motion.turn(-16);
    jest.advanceTimersByTime(150);
    expect(hidden.mock.calls).toEqual([[4, true], [4, true]]);
    jest.advanceTimersByTime(100);
    expect(hidden).toHaveBeenLastCalledWith(4, false);
    motion.turn(-16);
    motion.release();
    expect(hidden).toHaveBeenLastCalledWith(0, true);
    motion.dispose();
    expect(jest.getTimerCount()).toBe(0);
    jest.advanceTimersByTime(1500);
    expect(hidden).toHaveBeenCalledTimes(4);
    expect(select).not.toHaveBeenCalled();
});

test("enabling reduced motion finishes a pending snap and restores wrapped icons", () => {
    const hidden = jest.fn();
    const select = jest.fn();
    const motion = createRingMotion(5, 2, config, select, hidden);
    motion.turn(18);
    motion.release();
    motion.configure({...config, reduceMotion: true});
    expect(select.mock.calls).toEqual([[1]]);
    expect(hidden.mock.calls).toEqual([[4, true], [4, false]]);
    expect(jest.getTimerCount()).toBe(0);
    motion.dispose();
});
