import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { LEGAL_PATHS } from '@folks/shared';
import { SITE_URL } from './env';

/** Abre Termos, Privacidade ou Excluir conta (páginas públicas da web). No PWA, em outra aba. */
export function openLegal(page: keyof typeof LEGAL_PATHS) {
  const url = `${SITE_URL.replace(/\/$/, '')}${LEGAL_PATHS[page]}`;
  if (Platform.OS === 'web') {
    window.open(url, '_blank', 'noopener');
    return;
  }
  void WebBrowser.openBrowserAsync(url);
}
