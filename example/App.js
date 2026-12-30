import {useState} from "react";
import {Pressable, StatusBar, StyleSheet, Switch, Text, View, useWindowDimensions} from "react-native";
import {initialWindowMetrics, SafeAreaProvider, useSafeAreaInsets} from "react-native-safe-area-context";
import Svg, {Path} from "react-native-svg";
import {Comparison} from "./Comparison";

function Demo() {
    const [linked, setLinked] = useState(true);
    const [gap, setGap] = useState(15);
    const [playing, setPlaying] = useState(false);
    const [round, setRound] = useState(0);
    const window = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const width = window.width - insets.left - insets.right;
    const height = window.height - insets.top - insets.bottom;
    const compact = height < 540;
    const size = Math.min(380, (width - (compact ? 242 : 24)) / 2, height - (compact ? 94 : 430));

    function restart(play = false) {
        setRound(value => value + 1);
        setPlaying(play);
    }

    return (
        <View style={[styles.page, {
            paddingTop: insets.top, paddingBottom: insets.bottom,
            paddingLeft: insets.left, paddingRight: insets.right
        }]}>
            <StatusBar barStyle="light-content"/>
            <View style={[styles.content, compact && styles.wide]}>
                <View style={styles.preview}>
                    <View style={[styles.header, compact && styles.smallHeader]}>
                        <Text style={[styles.heading, compact && styles.smallHeading]}>Ring picker</Text>
                        <Pressable onPress={() => restart()} accessibilityRole="button" hitSlop={10}>
                            <Text style={styles.reset}>Reset</Text>
                        </Pressable>
                    </View>
                    {!compact && <Text style={styles.subtitle}>
                        {linked ? "Drag either ring to move both." : "Drag each ring independently."}{"\n"}
                        Tap a symbol or the center to pick.
                    </Text>}
                    <View style={styles.wheels}>
                        <Comparison
                            key={round}
                            linked={linked}
                            gap={gap}
                            size={Math.max(120, Math.floor(size))}
                            playing={playing}
                            onFinish={setPlaying}
                        />
                    </View>
                </View>
                <View style={[styles.controls, compact && styles.side]}>
                    <View style={styles.panel}>
                        <View style={styles.line}>
                            <Text style={styles.label}>Link wheels</Text>
                            <Switch
                                accessibilityLabel="Link wheels"
                                value={linked}
                                disabled={playing}
                                trackColor={{true: "#347FC5"}}
                                onValueChange={value => {
                                    setLinked(value);
                                    if (value) {
                                        restart();
                                    }
                                }}
                            />
                        </View>
                        <View style={styles.divider}/>
                        <Text style={styles.label}>Focus gap</Text>
                        <View style={styles.segments}>
                            {[5, 10, 15, 20].map(value => (
                                <Pressable
                                    accessibilityRole="button"
                                    accessibilityState={{selected: value === gap}}
                                    key={value}
                                    disabled={playing}
                                    style={[styles.segment, value === gap && styles.active]}
                                    onPress={() => setGap(value)}>
                                    <Text style={styles.degree}>{value}°</Text>
                                </Pressable>
                            ))}
                        </View>
                    </View>
                    <Pressable
                        accessibilityRole="button"
                        onPress={() => restart(!playing)}
                        style={({pressed}) => [styles.play, pressed && styles.pressed]}>
                        <Svg width={16} height={16} viewBox="0 0 16 16">
                            <Path fill="#0B101C" d={playing ? "M2 2H14V14H2Z" : "M3 1L15 8L3 15Z"}/>
                        </Svg>
                        <Text style={styles.playLabel}>{playing ? "Stop" : "Play comparison"}</Text>
                    </Pressable>
                </View>
            </View>
        </View>
    );
}

export default function App() {
    return (
        <SafeAreaProvider initialMetrics={initialWindowMetrics}>
            <Demo/>
        </SafeAreaProvider>
    );
}

const styles = StyleSheet.create({
    page: {flex: 1, backgroundColor: "#0B101C"},
    content: {flex: 1, width: "100%", maxWidth: 960, alignSelf: "center"},
    wide: {flexDirection: "row", alignItems: "center"},
    preview: {flex: 1, alignSelf: "stretch"},
    header: {flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginHorizontal: 24, marginTop: 24},
    smallHeader: {marginTop: 6, marginHorizontal: 12},
    heading: {fontWeight: "700", fontSize: 34, letterSpacing: -1, color: "#F5F7FF"},
    smallHeading: {fontSize: 23},
    reset: {fontSize: 16, fontWeight: "500", color: "#90C9FF"},
    subtitle: {marginHorizontal: 24, marginTop: 10, fontSize: 16, lineHeight: 23, color: "#A4B1C9"},
    wheels: {flex: 1, justifyContent: "center"},
    controls: {marginHorizontal: 20, marginBottom: 16, gap: 16},
    side: {width: 214, marginHorizontal: 8, marginBottom: 0},
    panel: {backgroundColor: "#171F30", borderRadius: 20, padding: 18, gap: 14},
    line: {flexDirection: "row", justifyContent: "space-between", alignItems: "center"},
    label: {color: "#F5F7FF", fontSize: 16, fontWeight: "500"},
    divider: {backgroundColor: "#354059", height: StyleSheet.hairlineWidth},
    segments: {flexDirection: "row", backgroundColor: "#0C1220", borderRadius: 12, padding: 3},
    segment: {flex: 1, alignItems: "center", justifyContent: "center", height: 38, borderRadius: 9},
    active: {backgroundColor: "#375573"},
    degree: {color: "#F5F7FF", fontSize: 16, fontWeight: "600"},
    play: {height: 54, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, backgroundColor: "#99D1FF", borderRadius: 16},
    pressed: {opacity: 0.8},
    playLabel: {color: "#0B101C", fontSize: 17, fontWeight: "600"}
});
