import {createContext, useContext, useLayoutEffect, useMemo} from "react";
import {PanResponder} from "react-native";
import {turnDelta} from "./geometry";

// A comparison can share input while each wheel integrates its own springs.
export const RingInputGroup = createContext(null);

export function useRingInput(motion) {
    const group = useContext(RingInputGroup);
    useLayoutEffect(() => group?.register(motion), [group, motion]);
    return group ?? motion;
}

export function useRingGesture(motion, radius, enabled, dismissHint) {
    return useMemo(() => {
        let start = null;
        let previous = null;

        // Only the stationary wheel surface receives these events. Its local
        // origin stays correct when a parent scrolls or the gradient rotates.
        function vector({nativeEvent: {locationX, locationY, touches}}) {
            if (touches?.length > 1) {
                return null;
            }
            const x = locationX - radius;
            const y = locationY - radius;
            return Math.hypot(x, y) >= radius * 0.5 ? {x, y} : null;
        }

        function move(event) {
            const current = vector(event);
            if (previous && current) {
                const delta = turnDelta(previous, current);
                // Reject ambiguous jumps across the hole between samples.
                if (Math.abs(delta) <= 90) {
                    motion.turn(delta);
                }
            }
            previous = current;
        }

        function finish() {
            previous = start = null;
            motion.release();
        }

        return PanResponder.create({
            onStartShouldSetPanResponder(event) {
                start = vector(event);
                if (start && Math.hypot(start.x, start.y) > radius) {
                    start = null;
                }
                return false;
            },
            onMoveShouldSetPanResponder(event) {
                const current = vector(event);
                return Boolean(enabled && start && current && Math.abs(turnDelta(start, current)) > 1);
            },
            onPanResponderGrant(event) {
                dismissHint(true);
                previous = start;
                move(event);
            },
            onPanResponderMove: move,
            onPanResponderStart(event) {
                if (event.nativeEvent.touches?.length > 1) {
                    previous = null;
                }
            },
            onPanResponderRelease: finish,
            onPanResponderTerminate: finish
        }).panHandlers;
    }, [motion, radius, enabled, dismissHint]);
}
