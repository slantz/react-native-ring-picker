import {useEffect, useState} from "react";
import {StyleSheet, Text, View} from "react-native";
import Svg, {Path} from "react-native-svg";
import {ReactNativeRingPicker} from "../index";
import {RingInputGroup} from "../src/use-ring-gesture";

// Share gestures only. The actual picker handles projection, springs and snaps.
function createGroup() {
    const wheels = new Set();
    return {
        register(wheel) {
            wheels.add(wheel);
            return () => wheels.delete(wheel);
        },
        turn: delta => wheels.forEach(wheel => wheel.turn(delta)),
        release: () => wheels.forEach(wheel => wheel.release()),
        stepBy: direction => wheels.forEach(wheel => wheel.stepBy(direction))
    };
}

function SymbolIcon({color, path}) {
    return <Svg width="100%" height="100%" viewBox="0 0 24 24">
        <Path d={path} fill={color}/>
    </Svg>;
}

const icons = [
    <SymbolIcon key="moon" id="Moon" title="Moon" color="#C4ACFF" path="M21 15A10 10 0 0 1 9 2a10 10 0 1 0 12 13Z"/>,
    <SymbolIcon key="heart" id="Heart" title="Heart" color="#FF889E" path="M12 22 3 13C-4 5 6-2 12 6 18-2 28 5 21 13Z"/>,
    <SymbolIcon key="star" id="Star" title="Star" color="#FFCD63" path="M12 0 16 8 24 9 18 15 19 23 12 19 5 23 6 15 0 9 8 8Z"/>,
    <SymbolIcon key="diamond" id="Diamond" title="Diamond" color="#63E4CC" path="M12 0 23 12 12 24 1 12Z"/>,
    <SymbolIcon key="bolt" id="Bolt" title="Bolt" color="#9BCBFF" path="M14 0 2 14H10L8 24 22 9H14Z"/>
];

function Wheel({mode, gap, size}) {
    const [picked, setPicked] = useState(null);
    const sharp = mode === "sharp";
    return (
        <View style={styles.column}>
            <View style={styles.title}>
                <View style={[styles.dot, {backgroundColor: sharp ? "#FFB977" : "#63E4CC"}]}/>
                <Text style={styles.name}>{sharp ? "Sharp" : "Smooth"}</Text>
            </View>
            <ReactNativeRingPicker
                style={{width: size}}
                styleIconText={styles.noLabel}
                mode={mode}
                icons={icons}
                showArrowHint={false}
                noExpDistCorrectionDegree={gap}
                onPress={setPicked}
            />
            {picked && <Text style={styles.selection}>Picked {picked}</Text>}
        </View>
    );
}

export function Comparison({linked, playing, gap, size, onFinish}) {
    const [group] = useState(createGroup);
    useEffect(() => {
        if (!playing) {
            return;
        }

        // Pause on each side of the threshold, then complete one 24° slot.
        let angle = 0;
        function advance() {
            if (angle === 24) {
                group.release();
                onFinish(false);
                return;
            }
            group.turn(1);
            angle++;
            const delay = angle === gap ? 500 : angle === gap + 1 ? 1100 : 55;
            timer = setTimeout(advance, delay);
        }
        let timer = setTimeout(advance, 150);
        return () => clearTimeout(timer);
    }, [playing, gap, group, onFinish]);

    return (
        <RingInputGroup.Provider value={linked || playing ? group : null}>
            <View style={styles.row} pointerEvents={playing ? "none" : "auto"}>
                <Wheel mode="sharp" gap={gap} size={size}/>
                <Wheel mode="smooth" gap={gap} size={size}/>
            </View>
        </RingInputGroup.Provider>
    );
}

const styles = StyleSheet.create({
    row: {flexDirection: "row", justifyContent: "space-evenly"},
    column: {alignItems: "center", paddingBottom: 26},
    title: {flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 5},
    dot: {width: 8, height: 8, borderRadius: 4},
    name: {fontSize: 19, fontWeight: "600", color: "#F5F7FF"},
    noLabel: {display: "none"},
    selection: {position: "absolute", bottom: 0, fontSize: 13, color: "#C1CEE4"}
});
