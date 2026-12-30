import {AccessibilityInfo, StyleSheet, View} from "react-native";
import {act, fireEvent, render, screen, within} from "@testing-library/react-native";
import {ReactNativeRingPicker} from "../index";

beforeEach(() => {
    jest.useFakeTimers();
});

afterEach(() => {
    jest.useRealTimers();
});

// Drive RN's actual responder with a stationary local origin and a nonzero page offset.
function sampleAt(control, angle, time, distance = 0.8, fingers = 1) {
    const radius = StyleSheet.flatten(control.parent.props.style).width / 2;
    const a = angle * Math.PI / 180;
    const locationX = radius * (1 + distance * Math.sin(a));
    const locationY = radius * (1 - distance * Math.cos(a));
    const touches = Array.from({length: fingers}, () => ({
        touchActive: true, currentTimeStamp: time,
        currentPageX: 30 + locationX, currentPageY: 400 + locationY
    }));
    return {
        nativeEvent: {locationX, locationY, touches},
        touchHistory: {
            touchBank: touches, numberActiveTouches: fingers,
            indexOfSingleActiveTouch: 0, mostRecentTimeStamp: time
        }
    };
}

async function drag(control, degrees, from = 0, terminate = false) {
    const start = sampleAt(control, from, 1);
    const grant = sampleAt(control, from + degrees / 2, 2);
    const end = sampleAt(control, from + degrees, 3);
    await act(() => {
        const handlers = control.props;
        handlers.onStartShouldSetResponderCapture(start);
        handlers.onStartShouldSetResponder(start);
        expect(handlers.onMoveShouldSetResponder(grant)).toBe(true);
        handlers.onResponderGrant(grant);
        handlers.onResponderMove(end);
        if (terminate) {
            handlers.onResponderTerminate(end);
        } else {
            handlers.onResponderRelease(end);
        }
    });
}

test("the wheel ignores off-ring starts and rebases after crossing the hole or adding a finger", async () => {
    await render(<ReactNativeRingPicker/>);
    const control = screen.getByRole("adjustable");
    const handlers = control.props;
    await act(() => {
        handlers.onStartShouldSetResponder(sampleAt(control, 45, 1, 1.1));
        expect(handlers.onMoveShouldSetResponder(sampleAt(control, 70, 2))).toBe(false);
        handlers.onStartShouldSetResponder(sampleAt(control, 0, 3));
        handlers.onResponderGrant(sampleAt(control, 5, 4));
        handlers.onResponderMove(sampleAt(control, 60, 5, 0.1));
        handlers.onResponderMove(sampleAt(control, 80, 6));
        handlers.onResponderStart(sampleAt(control, 80, 7, 0.8, 2));
        handlers.onResponderMove(sampleAt(control, 105, 8, 0.8, 2));
        handlers.onResponderMove(sampleAt(control, 120, 9));
        handlers.onResponderMove(sampleAt(control, 135, 10));
        handlers.onResponderRelease(sampleAt(control, 135, 11));
    });
    await settle();
    // Only the first 5° and last 15° contribute to selection.
    expect(orbit("action_2").angle).toBeCloseTo(0);
});

async function settle() {
    await act(() => { jest.advanceTimersByTime(1500); });
}

function orbit(name) {
    const node = screen.getByRole("button", {name}).parent;
    const {transform} = StyleSheet.flatten(node.props.style);
    const [turn, translate, upright] = transform;
    const angle = parseFloat(turn.rotate);
    expect(parseFloat(upright.rotate)).toBeCloseTo(-angle, 6);
    return {angle, radius: -translate.translateY};
}

test.each([
    ["sharp", 29.93376],
    ["smooth", 16.47782]
])("the %s spring stays on the circle as the icon leaves the focus zone", async (mode, target) => {
    // Omit mode in the sharp case to exercise the public default.
    await render(<ReactNativeRingPicker mode={mode === "smooth" ? mode : undefined}/>);
    const {radius} = orbit("action_3");
    const control = screen.getByRole("adjustable");
    await drag(control, 16);
    const positions = [];
    for (let frame = 0; frame < 12; frame++) {
        await act(() => { jest.advanceTimersByTime(16); });
        const current = orbit("action_3");
        expect(current.radius).toBe(radius);
        positions.push(current.angle);
    }
    expect(positions[0]).toBeGreaterThan(0);
    expect(positions[0]).toBeLessThan(10);
    expect(positions[11]).toBeGreaterThan(target * 0.95);
    expect(positions[11]).toBeLessThanOrEqual(target);
    await settle();
    expect(orbit("action_2").angle).toBeCloseTo(0);
});

test("changing mode and gap retargets the current menu without losing the selection", async () => {
    await render(<ReactNativeRingPicker/>);
    await drag(screen.getByRole("adjustable"), 25);
    await settle();
    expect(orbit("action_3").angle).toBeCloseTo(36.60096, 5);
    await screen.rerender(<ReactNativeRingPicker mode="smooth" noExpDistCorrectionDegree={23}/>);
    await settle();
    const smooth = orbit("action_3").angle;
    expect(smooth).toBeGreaterThan(24);
    expect(smooth).toBeLessThan(25);
    await screen.rerender(<ReactNativeRingPicker mode="smooth" isExpDistCorrection={false}/>);
    await settle();
    expect(orbit("action_3").angle).toBeCloseTo(24);
    expect(orbit("action_2").angle).toBeCloseTo(0);
    expect(screen.getByRole("button", {name: "Select action_2"})).toBeTruthy();
});

test("the public export renders the default menu and distinguishes a tap from a center press", async () => {
    const onPress = jest.fn();
    await render(<ReactNativeRingPicker onPress={onPress}/>);
    expect(screen.getAllByRole("button")).toHaveLength(6);
    await fireEvent.press(screen.getByRole("button", {name: "action_1"}));
    await fireEvent.press(screen.getByRole("button", {name: "Select action_3"}));
    expect(onPress.mock.calls).toEqual([["action_1"], ["action_3"]]);
});

test("a clockwise drag selects the left neighbor only on the dragged picker", async () => {
    const onPress = jest.fn();
    await render(<View>
        <View testID="first"><ReactNativeRingPicker onPress={onPress}/></View>
        <View testID="second"><ReactNativeRingPicker onPress={onPress}/></View>
    </View>);
    const first = within(screen.getByTestId("first"));
    const second = within(screen.getByTestId("second"));
    await drag(first.getByRole("adjustable"), 20);
    expect(first.queryByText("action_5")).toBeNull();
    expect(second.getByText("action_5")).toBeTruthy();
    await settle();
    expect(first.getByText("action_5")).toBeTruthy();
    expect(onPress).not.toHaveBeenCalled();
    await fireEvent.press(first.getByRole("button", {name: "Select action_2"}));
    await fireEvent.press(second.getByRole("button", {name: "Select action_3"}));
    expect(onPress.mock.calls).toEqual([["action_2"], ["action_3"]]);
});

test("a terminated drag settles using the latest labels and press callback", async () => {
    const first = jest.fn();
    const second = jest.fn();
    await render(<ReactNativeRingPicker icons={["a", "b", "c"]} onPress={first}/>);
    await drag(screen.getByRole("adjustable"), -28, 90, true);
    await screen.rerender(<ReactNativeRingPicker
        icons={["a", "b", {id: "c", title: "Changed"}]}
        onPress={second}
    />);
    await settle();
    await fireEvent.press(screen.getByRole("button", {name: "Select Changed"}));
    expect(second).toHaveBeenCalledWith("c");
    expect(first).not.toHaveBeenCalled();
});

test("updates icons and callbacks while preserving the selected item's identity", async () => {
    const onPress = jest.fn();
    const replacement = jest.fn();
    function Search() {
        return <View testID="search"/>;
    }
    await render(<ReactNativeRingPicker icons={["left", <Search title="Find"/>, "right"]} onPress={onPress}/>);
    await fireEvent.press(screen.getByRole("button", {name: "Select Find"}));
    expect(onPress).toHaveBeenCalledWith("search");
    await screen.rerender(<ReactNativeRingPicker
        icons={[{id: "search", title: "Lookup"}, "new", "right", "last"]}
        girthAngle={90}
        onPress={replacement}
    />);
    expect(screen.queryByTestId("search")).toBeNull();
    await fireEvent.press(screen.getByRole("button", {name: "Select Lookup"}));
    expect(replacement).toHaveBeenCalledWith("search");
    expect(onPress).toHaveBeenCalledTimes(1);
});

test("empty and single-item menus do not rotate", async () => {
    const onPress = jest.fn();
    await render(<ReactNativeRingPicker icons={[]} onPress={onPress}/>);
    expect(screen.queryByRole("button")).toBeNull();
    await screen.rerender(<ReactNativeRingPicker icons={["one"]} onPress={onPress}/>);
    expect(screen.queryByRole("adjustable")).toBeNull();
    await fireEvent.press(screen.getByRole("button", {name: "Select one"}));
    expect(onPress).toHaveBeenCalledWith("one");
});

test("reduced motion settles immediately and accessibility actions wrap without pressing", async () => {
    AccessibilityInfo.isReduceMotionEnabled.mockResolvedValueOnce(true);
    const onPress = jest.fn();
    await render(<ReactNativeRingPicker icons={["a", "b", "c"]} girthAngle={90} mode="smooth" onPress={onPress}/>);
    await drag(screen.getByRole("adjustable"), -25, 180);
    expect(screen.getByRole("button", {name: "Select c"})).toBeTruthy();
    await act(() => screen.getByRole("adjustable").props.onAccessibilityAction({nativeEvent: {actionName: "increment"}}));
    expect(screen.getByRole("button", {name: "Select a"})).toBeTruthy();
    expect(onPress).not.toHaveBeenCalled();
});
