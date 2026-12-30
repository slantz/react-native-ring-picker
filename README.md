# react-native-ring-picker

Drag the ring to scroll through a circular menu. Lift your finger to snap the nearest icon to twelve o’clock. Tap the center to choose that icon, or tap any visible icon directly.

![Sharp and Smooth spinning side by side in iOS Simulator](./assets/gif/ring-picker-sharp-smooth.gif)

Watch the star leave twelve o’clock. **Sharp** gives the center a magnetic feel, then sends the star quickly down the arc. **Smooth** eases it away. Both wheels follow the same turns with a 15° focus gap.

## Compare the modes in iOS Simulator

The [example app](./example/App.js) imports the picker directly from this checkout. On a Mac with Xcode, an iOS Simulator runtime, CocoaPods and Node.js 24, run these commands from the repository root.

```sh
npm ci
npm run pods
npm run ios
```

For later runs, use `npm run ios`. To choose a simulator, use `npm run ios -- --simulator "iPhone 17 Pro"`. If Metro needs a separate terminal, run `npm start` there and `npm run ios -- --no-packager` in the first terminal.

Drag either ring to compare **Sharp** and **Smooth** side by side. **Play comparison** starts both wheels on the star, pauses at the selected focus gap and again one degree beyond it, then finishes a single step. Try 15° first and watch the star as it leaves the center. Turn **Link wheels** off to drag each independently. **Reset** recenters both wheels and keeps your gap setting.

## Using this branch

This branch uses hooks and React Native’s built-in `PanResponder` and `Animated` APIs. The wheel and icons use angular springs written in JavaScript. The only other runtime peer is `react-native-svg`, which draws the ring and the default icons.

The development setup uses React 19.3.1, React Native 0.89.1 and react-native-svg 15.16.2. See [package.json](./package.json) for the peer ranges. The comparison above was recorded in iOS Simulator. The examples below show the original release.

To try the changes in a separate app before publication, run `npm pack` in this checkout. Install the resulting tarball in a React Native app with compatible React and React Native versions.

```sh
npm install /path/to/react-native-ring-picker-1.2.7.tgz react-native-svg@15
```

For iOS projects using CocoaPods, run `pod install` in the app’s `ios` directory and rebuild the app.

```jsx
import {ReactNativeRingPicker} from "react-native-ring-picker";

export function Menu({onChoose}) {
    return (
        <ReactNativeRingPicker
            icons={["home", "payments", "search", "profile", "settings"]}
            onPress={onChoose}
            styleIconText={{fontWeight: "bold"}}
        />
    );
}
```

The example starts on `"search"`. Dragging changes the focused icon. Only a press calls `onChoose`, with the icon ID.

![Original ring picker preview](./assets/gif/ring-picker-preview.gif)

## Motion

- **`mode="sharp"` (default)** preserves the original fast fall away from the focused icon. With the default gap, moving from 15° to 16° changes the icon’s target from 15° to about 29.93°. The spring animates the whole distance along the circle.
- **`mode="smooth"`** gradually introduces the extra spacing outside the gap. At 16° on the default arc, the target is about 16.48°.
- **`isExpDistCorrection={false}`** overrides either mode and keeps the original uncorrected, whole-degree spacing.

Both modes use the same snap points. Change `noExpDistCorrectionDegree` to adjust the half-width of the central zone. For example, `5` leaves 5° on each side of twelve o’clock uncorrected.

```jsx
<ReactNativeRingPicker mode="smooth" noExpDistCorrectionDegree={5} />
```

The wheel supports accessibility increment and decrement actions. When the system’s reduced motion setting is enabled, the picker moves directly to its targets and skips the wrap delay.

## Props

| Prop | Default | Description |
| --- | --- | --- |
| `icons` | `"action_1"` through `"action_5"` | Array of strings, objects or React elements. The middle item starts in focus. |
| `onPress` | No action | Receives the pressed icon’s ID or the focused ID for a center press. |
| `mode` | `"sharp"` | Choose `"sharp"` or `"smooth"` for the motion outside the focus zone. |
| `isExpDistCorrection` | `true` | Enables extra spacing outside the focus zone. |
| `noExpDistCorrectionDegree` | `15` | Half-width of the focus zone in degrees. |
| `girthAngle` | `120` | Total arc in degrees before icons wrap, up to 360°. |
| `iconHideOnTheBackDuration` | `250` | Milliseconds an icon stays hidden when wrapping to the other side. Use `0` for immediate wrapping. |
| `showArrowHint` | `true` | Show the arrow until the first drag or accessibility adjustment. |
| `defaultIconColor` | `"#5795D0"` | Fill color for the built-in circle icon. |
| `style` | — | Style for the outer view. |
| `styleIconText` | — | Style for the label under each icon. |

## Custom icons

Strings provide both the ID and the label. An object such as `{id: "pay", title: "Pay a bill"}` uses the built-in circle. Its title defaults to its ID, and a missing ID defaults to `"default"`.

React elements supply their own artwork. Their `id` and `title` each fall back to the lowercased component name when available. Give each item a stable, unique ID so the selection survives reordering and works with minified component names.

```jsx
<ReactNativeRingPicker
    icons={[
        {id: "home", title: "Home"},
        <PaymentCard id="payments" title="Payments" />,
        "profile",
        <Search id="search" title="Find" color="#F88DFF" />,
        "settings"
    ]}
    onPress={onChoose}
/>
```

![Custom icons](./assets/gif/ring-picker-custom-icons.gif)

### Three icons across a 90° arc

```jsx
<ReactNativeRingPicker
    icons={[
        <PaymentCard id="payments" title="Your payments" />,
        {id: "default", title: "Default action"},
        <Search id="search" title="Find" />
    ]}
    girthAngle={90}
    showArrowHint={false}
    onPress={onChoose}
/>
```

![Three custom icons](./assets/gif/ring-picker-3-custom-icons.gif)

### Spacing examples

| Default | `isExpDistCorrection={false}` | `noExpDistCorrectionDegree={5}` |
| --- | --- | --- |
| ![Default spacing](./assets/gif/ring-picker-basic-preview-black.gif) | ![Even spacing](./assets/gif/ring-picker-is-exp-dist-corr.gif) | ![Narrow focus zone](./assets/gif/ring-picker-exp-dist-corr-angle.gif) |

## Development

Use Node.js 24.3 or later in the 24.x line to match CI.

```sh
npm ci
npm test
npm run lint
```
