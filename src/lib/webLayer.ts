import { Platform, type ViewStyle } from 'react-native';

/**
 * W przeglądarce daje elementowi własną warstwę. Karta graficzna przesuwa wtedy gotowy obrazek,
 * zamiast malować go od nowa w każdej klatce. Na telefonie z aplikacją nie jest potrzebne.
 */
export const webLayer = (Platform.OS === 'web' ? { willChange: 'transform' } : {}) as ViewStyle;
