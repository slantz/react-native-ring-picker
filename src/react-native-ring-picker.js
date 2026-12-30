import {isValidElement, useEffect, useLayoutEffect, useMemo, useState} from "react";
import {AccessibilityInfo, Animated, Pressable, StyleSheet, useWindowDimensions, View} from "react-native";
import {Icon, rotation} from "./components/Icon";
import {CircleBlueGradient} from "./components/CircleBlueGradient";
import {SwipeArrowHint} from "./icons/SwipeArrowHint";
import {createRingMotion} from "./ring-motion";
import {RADIANS} from "./geometry";
import {useRingGesture, useRingInput} from "./use-ring-gesture";

const DEFAULT_ICONS = ["action_1", "action_2", "action_3", "action_4", "action_5"];
const noop = () => {};

function normalizeIcons(icons) {
    const occurrences = new Map();
    return icons.map(icon => {
        const element = isValidElement(icon) ? icon : null;
        const props = element ? element.props : typeof icon === "string" ? {id: icon} : icon;
        const type = element?.type;
        const name = typeof type === "string" ? type : type?.displayName || type?.name || type?.render?.name;
        const fallback = name?.toLowerCase();
        const id = props.id ?? fallback ?? "default";
        const title = props.title ?? fallback ?? id;
        const occurrence = occurrences.get(id) || 0;
        occurrences.set(id, occurrence + 1);
        return {id, title, element, key: JSON.stringify([id, occurrence])};
    });
}

function useReduceMotion() {
    const [reduced, setReduced] = useState(false);
    useEffect(() => {
        let ignoreInitialValue = false;
        const subscription = AccessibilityInfo.addEventListener("reduceMotionChanged", value => {
            ignoreInitialValue = true;
            setReduced(value);
        });
        AccessibilityInfo.isReduceMotionEnabled().then(value => {
            if (!ignoreInitialValue) {
                setReduced(value);
            }
        });
        return () => {
            ignoreInitialValue = true;
            subscription.remove();
        };
    }, []);
    return reduced;
}

function getLayout(size, longSide, span) {
    const wheelRadius = size * 0.4;
    const iconSize = size * 0.09;
    const halfSpan = span / 2 * RADIANS;
    // Leave room inside the parent for both the orbit and the touch targets.
    const inset = Math.max(44, iconSize) * 0.6;
    const maxRadius = (size / 2 - inset / 2) / Math.sin(Math.min(halfSpan, Math.PI / 2));
    const radius = Math.max(wheelRadius, Math.min(maxRadius, wheelRadius + iconSize / 2 + longSide * 0.05));
    const center = radius + inset;
    const height = center + Math.max(wheelRadius, inset - radius * Math.cos(halfSpan));
    return {size, height, center, wheelRadius, radius, iconSize};
}

export default function ReactNativeRingPicker({
    icons = DEFAULT_ICONS,
    onPress = noop,
    girthAngle = 120,
    iconHideOnTheBackDuration = 250,
    showArrowHint = true,
    defaultIconColor,
    style,
    styleIconText,
    mode = "sharp",
    isExpDistCorrection = true,
    noExpDistCorrectionDegree = 15
}) {
    const {width, height} = useWindowDimensions();
    const [availableWidth, setAvailableWidth] = useState(null);
    const [hintDismissed, setHintDismissed] = useState(false);
    const reduceMotion = useReduceMotion();
    const items = useMemo(() => normalizeIcons(icons), [icons]);
    const [selection, setSelection] = useState(() => items[Math.floor(items.length / 2)]?.key);
    const selected = items.findIndex(item => item.key === selection);
    const index = selected < 0 ? Math.floor(items.length / 2) : selected;
    if (selection !== items[index]?.key) {
        setSelection(items[index]?.key);
    }
    const span = Number.isFinite(girthAngle) && girthAngle > 0 ? Math.min(girthAngle, 360) : 120;
    const size = Math.min(width, height, availableWidth || Infinity);
    const layout = getLayout(size, Math.max(width, height), span);
    const config = useMemo(() => ({
        girthAngle: span,
        radius: layout.radius,
        noExpDistCorrectionDegree: Number.isFinite(noExpDistCorrectionDegree)
            ? Math.max(0, noExpDistCorrectionDegree) : 15,
        isExpDistCorrection,
        mode,
        reduceMotion,
        iconHideOnTheBackDuration: Number.isFinite(iconHideOnTheBackDuration)
            ? Math.max(0, iconHideOnTheBackDuration) : 250
    }), [span, layout.radius, noExpDistCorrectionDegree, isExpDistCorrection, mode, reduceMotion, iconHideOnTheBackDuration]);

    // Rebase the angles on a changed slot order, preserving the selected ID.
    // Recreating an identical icons array does not interrupt an active gesture.
    return (
        <View style={style} onLayout={event => setAvailableWidth(event.nativeEvent.layout.width)}>
            {size > 0 && <Wheel
                key={JSON.stringify([span, items.map(item => item.key)])}
                items={items}
                config={config}
                layout={layout}
                index={index}
                setSelection={setSelection}
                showHint={showArrowHint && !hintDismissed}
                dismissHint={setHintDismissed}
                color={defaultIconColor}
                styleIconText={styleIconText}
                onPress={onPress}
            />}
        </View>
    );
}

function Wheel({items, config, layout, index, setSelection, showHint, dismissHint, color, styleIconText, onPress}) {
    const {size, center, height, wheelRadius} = layout;
    const [hidden, setHidden] = useState(() => new Set());
    const [motion] = useState(() => createRingMotion(
        items.length, index, config,
        slot => setSelection(items[slot].key),
        (slot, hide) => setHidden(previous => {
            if (previous.has(slot) === hide) {
                return previous;
            }
            const next = new Set(previous);
            if (hide) {
                next.add(slot);
            } else {
                next.delete(slot);
            }
            return next;
        })
    ));
    useLayoutEffect(() => motion.configure(config), [motion, config]);
    useLayoutEffect(() => () => motion.dispose(), [motion]);
    const input = useRingInput(motion);
    const handlers = useRingGesture(input, wheelRadius, items.length > 1, dismissHint);
    const rotate = useMemo(() => rotation(motion.wheel), [motion]);
    const current = items[index];

    function adjust({nativeEvent: {actionName}}) {
        if (actionName === "increment" || actionName === "decrement") {
            dismissHint(true);
            input.stepBy(actionName === "increment" ? 1 : -1);
        }
    }

    return (
        <View style={[styles.stage, {width: size, height}]}>
            <View style={[styles.wheel, {
                width: wheelRadius * 2,
                height: wheelRadius * 2,
                top: center - wheelRadius
            }]}>
                <View
                    {...handlers}
                    style={StyleSheet.absoluteFill}
                    pointerEvents="box-only"
                    accessible={items.length > 1}
                    accessibilityRole="adjustable"
                    accessibilityLabel="Ring picker"
                    accessibilityValue={{text: String(current?.title ?? "")}}
                    accessibilityActions={[{name: "increment"}, {name: "decrement"}]}
                    onAccessibilityAction={adjust}>
                    <Animated.View style={[StyleSheet.absoluteFill, {transform: [{rotate}]}]}>
                        <CircleBlueGradient/>
                    </Animated.View>
                </View>
                {showHint && items.length > 1 && <View pointerEvents="none" style={styles.hint}>
                    <SwipeArrowHint/>
                </View>}
                {current && <Pressable
                    style={styles.center}
                    accessibilityRole="button"
                    accessibilityLabel={`Select ${current.title}`}
                    onPress={() => onPress(current.id)}
                />}
            </View>
            {items.map((item, slot) => <Icon
                key={item.key}
                item={item}
                angle={motion.angles[slot]}
                girthAngle={config.girthAngle}
                layout={layout}
                hidden={hidden.has(slot)}
                color={color}
                styleIconText={styleIconText}
                onPress={onPress}
            />)}
        </View>
    );
}

const styles = StyleSheet.create({
    stage: {alignSelf: "center", alignItems: "center"},
    wheel: {position: "absolute"},
    hint: {position: "absolute", top: "10%", left: "26.25%", width: "47.5%", height: "37.5%"},
    center: {position: "absolute", top: "25%", left: "25%", width: "50%", height: "50%"}
});
