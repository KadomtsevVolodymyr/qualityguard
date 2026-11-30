import AsyncStorage from '@react-native-async-storage/async-storage';

export async function saveTheme(mode: string) {
  await AsyncStorage.setItem('theme', mode);
  await AsyncStorage.setItem('lastSeen', new Date().toISOString());
}
