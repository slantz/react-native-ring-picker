import {Animated} from "react-native";
import {iconTarget, RADIANS, snap} from "./geometry";

// Unit-mass springs matching the original speed/bounciness pairs (30/0 and 12/8).
const ICON = {stiffness: 724.43647, damping: 51.99814};
const WHEEL = {stiffness: 342.10059, damping: 24.68402};

function spring(angle) {
    return {value: new Animated.Value(angle), angle, target: angle, velocity: 0};
}

function jump(motion, angle) {
    motion.angle = motion.target = angle;
    motion.velocity = 0;
    motion.value.setValue(angle);
}

// Exact underdamped solution for a fixed target over dt seconds. Retargeting
// changes only the goal, so a moving icon keeps its position and velocity.
function advance(motion, dt, {stiffness, damping}, distanceLimit, speedLimit) {
    if (motion.angle === motion.target && motion.velocity === 0) {
        return false;
    }
    const b = damping / 2;
    const w = Math.sqrt(stiffness - b * b);
    const decay = Math.exp(-b * dt);
    const cos = Math.cos(w * dt);
    const sin = Math.sin(w * dt) / w;
    const offset = motion.angle - motion.target;
    const velocity = motion.velocity;
    motion.angle = motion.target + decay * (offset * cos + (velocity + b * offset) * sin);
    motion.velocity = decay * (velocity * cos - (b * velocity + stiffness * offset) * sin);

    if (Math.abs(motion.angle - motion.target) <= distanceLimit && Math.abs(motion.velocity) <= speedLimit) {
        jump(motion, motion.target);
        return false;
    }
    motion.value.setValue(motion.angle);
    return true;
}

// One instance per picker. Only selection and wrap visibility enter React state.
export function createRingMotion(count, initialIndex, options, onSelect, setHidden) {
    const {girthAngle} = options;
    const step = count ? girthAngle / count : 0;
    const wheel = spring(count ? (Math.floor(count / 2) - initialIndex) * step : 0);
    const icons = Array.from({length: count}, (_, index) => {
        const {angle, cycle} = iconTarget(wheel.angle, index, count, options);
        return {...spring(angle), cycle, timer: null};
    });
    let config = options;
    let frame = null;
    let previousTime;
    let pendingSnap = false;

    function hideOnWrap(icon, index) {
        clearTimeout(icon.timer);
        const duration = config.iconHideOnTheBackDuration;
        if (duration > 0 && !config.reduceMotion) {
            setHidden(index, true);
            icon.timer = setTimeout(() => {
                icon.timer = null;
                setHidden(index, false);
            }, duration);
        } else {
            icon.timer = null;
            setHidden(index, false);
        }
    }

    function aim(angle) {
        icons.forEach((icon, index) => {
            const target = iconTarget(angle, index, count, config);
            if (icon.cycle !== target.cycle) {
                // Rebase at the other edge, never animate through the menu.
                icon.cycle = target.cycle;
                hideOnWrap(icon, index);
                jump(icon, target.angle);
            } else if (config.reduceMotion) {
                jump(icon, target.angle);
            } else {
                icon.target = target.angle;
            }
        });
    }

    function schedule() {
        if (frame === null && !config.reduceMotion) {
            previousTime = performance.now();
            frame = requestAnimationFrame(tick);
        }
    }

    function settle(target) {
        pendingSnap = false;
        onSelect(target.index);
        wheel.target = target.angle;
        if (config.reduceMotion) {
            jump(wheel, target.angle);
        }
        aim(target.angle);
        schedule();
    }

    function tick() {
        const now = performance.now();
        const dt = Math.max(0, Math.min(64, now - previousTime)) / 1000;
        previousTime = now;
        frame = null;
        const unit = config.radius * RADIANS;
        let moving = false;
        for (const icon of icons) {
            if (advance(icon, dt, ICON, 1 / unit, 10 / unit)) {
                moving = true;
            }
        }
        if (pendingSnap && !moving) {
            settle(snap(wheel.angle, count, girthAngle));
            return;
        }
        if (advance(wheel, dt, WHEEL, 0.005, 0.05) || moving) {
            frame = requestAnimationFrame(tick);
        }
    }

    function turn(delta) {
        pendingSnap = false;
        jump(wheel, wheel.angle + delta);
        aim(wheel.angle);
        schedule();
    }

    return {
        wheel: wheel.value,
        angles: icons.map(icon => icon.value),
        turn,
        release() {
            if (count < 2) {
                return;
            }
            // Let the last outward fall finish before selecting the nearest slot.
            if (config.reduceMotion || frame === null) {
                settle(snap(wheel.angle, count, girthAngle));
            } else {
                pendingSnap = true;
            }
        },
        stepBy(direction) {
            if (count > 1) {
                settle(snap(wheel.target - direction * step, count, girthAngle));
            }
        },
        configure(next) {
            const changed = config.mode !== next.mode ||
                config.isExpDistCorrection !== next.isExpDistCorrection ||
                config.noExpDistCorrectionDegree !== next.noExpDistCorrectionDegree;
            config = next;
            if (next.reduceMotion) {
                if (frame !== null) {
                    cancelAnimationFrame(frame);
                    frame = null;
                }
                icons.forEach((icon, index) => {
                    if (icon.timer !== null) {
                        clearTimeout(icon.timer);
                        icon.timer = null;
                        setHidden(index, false);
                    }
                });
                if (pendingSnap) {
                    settle(snap(wheel.angle, count, girthAngle));
                } else {
                    jump(wheel, wheel.target);
                    aim(wheel.target);
                }
            } else if (changed) {
                aim(wheel.target);
                schedule();
            }
        },
        dispose() {
            if (frame !== null) {
                cancelAnimationFrame(frame);
                frame = null;
            }
            icons.forEach(icon => clearTimeout(icon.timer));
        }
    };
}
