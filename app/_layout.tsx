import { useColorScheme } from 'react-native';
import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { MD3DarkTheme, MD3LightTheme, PaperProvider } from 'react-native-paper';
import { migrateDatabase } from '../src/infrastructure/database/migrate';

export default function RootLayout() {
  const dark = useColorScheme() === 'dark';
  const theme = dark
    ? { ...MD3DarkTheme, colors: { ...MD3DarkTheme.colors, primary: '#A8C7FA', primaryContainer: '#0842A0', secondaryContainer: '#30343B' } }
    : { ...MD3LightTheme, colors: { ...MD3LightTheme.colors, primary: '#1A73E8', primaryContainer: '#D3E3FD', secondaryContainer: '#E8EAED', background: '#FFFFFF', surface: '#FFFFFF', surfaceVariant: '#F1F3F4' } };
  return (
    <SQLiteProvider databaseName="daily-planner.db" onInit={migrateDatabase}>
      <PaperProvider theme={theme}>
        <Stack screenOptions={{ headerShown: false }} />
      </PaperProvider>
    </SQLiteProvider>
  );
}
