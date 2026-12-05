import { create } from 'qrcode';
import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const QUIET_ZONE = 4; // modules of white around the code, as the QR spec requires

interface QrCodeProps {
  value: string;
  size?: number;
  accessibilityLabel: string;
}

/**
 * A QR code drawn as one SVG path. Always dark on white, whatever the theme: scanners
 * expect that contrast and polarity.
 */
export function QrCode({ value, size = 196, accessibilityLabel }: QrCodeProps) {
  const { path, count } = useMemo(() => {
    const { modules } = create(value, { errorCorrectionLevel: 'M' });
    let d = '';
    for (let y = 0; y < modules.size; y++) {
      for (let x = 0; x < modules.size; x++) {
        if (modules.get(y, x)) d += `M${x} ${y}h1v1h-1z`;
      }
    }
    return { path: d, count: modules.size };
  }, [value]);
  const total = count + QUIET_ZONE * 2;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={{ alignSelf: 'center', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 4 }}
    >
      <Svg width={size} height={size} viewBox={`${-QUIET_ZONE} ${-QUIET_ZONE} ${total} ${total}`}>
        <Path d={path} fill="#1E120A" />
      </Svg>
    </View>
  );
}
