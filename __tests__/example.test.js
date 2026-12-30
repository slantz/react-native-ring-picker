import {StyleSheet} from "react-native";
import {act, fireEvent, render, screen} from "@testing-library/react-native";
import App from "../example/App";

jest.mock("react-native-safe-area-context", () => ({
    SafeAreaProvider: ({children}) => children,
    useSafeAreaInsets: () => ({left: 0, right: 0, top: 62, bottom: 34})
}));

beforeEach(() => {
    jest.useFakeTimers();
});

afterEach(() => {
    jest.useRealTimers();
});

const button = name => screen.getByRole("button", {name});

function starAngles() {
    return screen.getAllByRole("button", {name: "Star"}).map(star => {
        const {transform} = StyleSheet.flatten(star.parent.props.style);
        return parseFloat(transform[0].rotate);
    });
}

test("playback holds either side of the same threshold before snapping both wheels", async () => {
    await render(<App/>);
    await fireEvent.press(button("Play comparison"));
    await act(() => { jest.advanceTimersByTime(1300); });
    expect(starAngles()).toEqual([15, 15]);
    await act(() => { jest.advanceTimersByTime(750); });
    const [sharp, smooth] = starAngles();
    expect(sharp).toBeCloseTo(29.93376, 5);
    expect(smooth).toBeCloseTo(16.47782, 5);
    await act(() => { jest.advanceTimersByTime(2500); });
    expect(screen.getAllByRole("button", {name: "Select Heart"})).toHaveLength(2);
    expect(button("Play comparison")).toBeTruthy();
});

test("unlinking separates inputs and reset cancels playback without changing the gap", async () => {
    await render(<App/>);
    const step = () => act(() => screen.getAllByRole("adjustable")[0].props.onAccessibilityAction({
        nativeEvent: {actionName: "increment"}
    }));
    await step();
    expect(screen.getAllByRole("button", {name: "Select Diamond"})).toHaveLength(2);
    await fireEvent(screen.getByRole("switch"), "valueChange", false);
    await step();
    await fireEvent.press(button("Select Bolt"));
    expect(screen.getByText("Picked Bolt")).toBeTruthy();
    expect(button("Select Diamond")).toBeTruthy();
    await fireEvent.press(button("5°"));
    await fireEvent.press(button("Play comparison"));
    await act(() => { jest.advanceTimersByTime(1500); });
    expect(starAngles()[0]).toBeCloseTo(20.85006, 5);
    await fireEvent.press(button("Reset"));
    await act(() => { jest.advanceTimersByTime(4500); });
    expect(starAngles()).toEqual([0, 0]);
    expect(button("5°")).toBeSelected();
});
