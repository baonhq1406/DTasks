import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { format, set } from 'date-fns';
import { Button, HelperText, Text } from 'react-native-paper';

type Props = { label: string; value: Date; onChange: (value: Date) => void; error?: string };

export function DateTimeField({ label, value, onChange, error }: Props) {
  const [mode, setMode] = useState<'date' | 'time' | null>(null);
  const update = (_event: unknown, selected: Date) => {
    if (Platform.OS !== 'ios') setMode(null);
    onChange(mode === 'date'
      ? set(value, { year: selected.getFullYear(), month: selected.getMonth(), date: selected.getDate() })
      : set(value, { hours: selected.getHours(), minutes: selected.getMinutes(), seconds: 0, milliseconds: 0 }));
  };
  return <View style={styles.container}>
    <Text variant="labelLarge">{label}</Text>
    <View style={styles.buttons}>
      <Button icon="calendar" mode="outlined" onPress={() => setMode('date')}>{format(value, 'dd/MM/yyyy')}</Button>
      <Button icon="clock-outline" mode="outlined" onPress={() => setMode('time')}>{format(value, 'HH:mm')}</Button>
    </View>
    {mode && <DateTimePicker value={value} mode={mode} onValueChange={update} onDismiss={() => setMode(null)} />}
    <HelperText type="error" visible={Boolean(error)}>{error}</HelperText>
  </View>;
}

const styles = StyleSheet.create({ container: { gap: 6 }, buttons: { flexDirection: 'row', gap: 8 } });
