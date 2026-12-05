import { StatusBar } from 'expo-status-bar';
import { type ReactNode } from 'react';
import { View } from 'react-native';
import { type Edge, SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { CaramelBackground } from './Chocolate';

interface ScreenProps {
  children: ReactNode;
  /** Colour behind the status bar: the secondary band on screens that start with one. */
  topColor?: string;
  edges?: Edge[];
}

export function Screen({ children, topColor, edges = ['top', 'bottom', 'left', 'right'] }: ScreenProps) {
  const t = useTheme();
  const top = topColor ?? t.palette.dominant;
  const darkTop = top === t.palette.secondary || t.palette.statusBar === 'light';
  return (
    <View style={{ flex: 1, backgroundColor: t.palette.dominant }}>
      <CaramelBackground />
      <StatusBar style={darkTop ? 'light' : 'dark'} />
      <SafeAreaView edges={['top']} style={{ backgroundColor: top }} />
      <SafeAreaView edges={edges.filter((e) => e !== 'top')} style={{ flex: 1 }}>
        <View style={{ flex: 1, width: '100%', maxWidth: 720, alignSelf: 'center' }}>{children}</View>
      </SafeAreaView>
    </View>
  );
}
