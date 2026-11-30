import React, { createContext, useContext, useState } from 'react';
import { Colors } from '../constants/theme';
import { colors as tokenColors } from '../constants/tokens';

const ThemeContext = createContext(null);

const DARK_COLORS = {
  ...tokenColors,
  background: '#0F172A',
  surface: '#1E293B',
  border: '#334155',
  white: '#1E293B',
  gray: {
    50: '#1E293B',
    100: '#334155',
    200: '#475569',
    300: '#64748B',
    400: '#94A3B8',
    500: '#CBD5E1',
    600: '#E2E8F0',
    700: '#F1F5F9',
    800: '#F8FAFC',
    900: '#FFFFFF',
  },
};

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState('light');

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const activeColors = theme === 'dark' ? DARK_COLORS : Colors;

  return (
    <ThemeContext.Provider value={{ theme, colors: activeColors, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

export default ThemeContext;