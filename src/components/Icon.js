import {useMemo} from "react";
import {Animated, Pressable, StyleSheet, Text, View} from "react-native";
import {Circle} from "../icons/Circle";

export function rotation(angle, direction = 1) {
    return angle.interpolate({
        inputRange: [0, 360],
        outputRange: ["0deg", `${360 * direction}deg`]
    });
}

export function Icon({item, angle, layout, girthAngle, hidden, color, styleIconText, onPress}) {
    const {size, center, radius, iconSize} = layout;
    const touchSize = Math.max(44, iconSize);
    const orbit = useMemo(() => {
        const inputRange = [-girthAngle / 2, 0, girthAngle / 2];
        const emphasize = (edge, peak) => angle.interpolate({
            inputRange,
            outputRange: [edge, peak, edge],
            extrapolate: "clamp"
        });
        return {
            opacity: emphasize(0.35, 1),
            // R(a) · T(0, -r) · R(-a) keeps the center on the arc and the art upright.
            transform: [
                {rotate: rotation(angle)},
                {translateY: -radius},
                {rotate: rotation(angle, -1)},
                {scale: emphasize(0.48, 1.2)}
            ]
        };
    }, [angle, radius, girthAngle]);

    if (hidden) {
        return null;
    }

    return (
        <Animated.View style={[styles.position, {
            width: touchSize,
            height: touchSize,
            top: center - touchSize / 2,
            left: (size - touchSize) / 2
        }, orbit]}>
            <Pressable
                accessibilityRole="button"
                accessibilityLabel={String(item.title)}
                onPress={() => onPress(item.id)}
                style={styles.button}>
                <View pointerEvents="none" style={{width: iconSize, height: iconSize}}>
                    {item.element ?? <Circle color={color}/>}
                </View>
                <Text style={[styles.label, {
                    top: (touchSize + iconSize) / 2,
                    width: size * 0.4,
                    left: touchSize / 2 - size * 0.2
                }, styleIconText]}>{item.title}</Text>
            </Pressable>
        </Animated.View>
    );
}

const styles = StyleSheet.create({
    position: {position: "absolute"},
    button: {flex: 1, alignItems: "center", justifyContent: "center"},
    label: {
        position: "absolute",
        color: "#fff",
        fontSize: 20,
        textAlign: "center",
        textTransform: "capitalize"
    }
});
