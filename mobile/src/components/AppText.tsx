import { Text, type TextProps } from 'react-native';
import { type TextVariant, useTheme } from '@/theme/ThemeProvider';

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: string;
  weight?: 'regular' | 'bold' | 'heavy';
  muted?: boolean;
}

const defaultWeight: Record<TextVariant, 'regular' | 'bold' | 'heavy'> = {
  display: 'heavy',
  title: 'heavy',
  heading: 'bold',
  body: 'regular',
  label: 'bold',
  caption: 'regular',
};

export function AppText({ variant = 'body', color, weight, muted, style, ...rest }: AppTextProps) {
  const theme = useTheme();
  const size = theme.font[variant];
  return (
    <Text
      maxFontSizeMultiplier={1.8}
      style={[
        {
          color: color ?? (muted ? theme.palette.textMuted : theme.palette.text),
          fontSize: size,
          lineHeight: Math.round(size * (variant === 'display' ? 1.1 : 1.35)),
          fontWeight: theme.weight[weight ?? defaultWeight[variant]],
          letterSpacing: variant === 'display' ? -1 : variant === 'title' ? -0.4 : 0,
        },
        style,
      ]}
      {...rest}
    />
  );
}
