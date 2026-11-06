import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { useUiStore } from '@/stores/uiStore';
import { en } from './en';

/**
 * i18n init. English only for now; add languages by importing another locale
 * and adding it to `resources`. The active language is driven by the UI store
 * (persisted), so it survives reloads.
 */
export const defaultNS = 'translation';

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
  },
  lng: useUiStore.getState().language,
  fallbackLng: 'en',
  interpolation: { escapeValue: false }, // React already escapes
  returnNull: false,
});

// Keep i18next in sync when the store language changes.
useUiStore.subscribe((state) => {
  if (state.language !== i18n.language) {
    void i18n.changeLanguage(state.language);
  }
});

export default i18n;
