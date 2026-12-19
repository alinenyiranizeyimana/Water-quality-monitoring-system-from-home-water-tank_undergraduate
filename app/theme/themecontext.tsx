// context/ThemeContext.tsx
"use client"

import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet } from 'react-native';

type Colors = {
  background: string;
  text: string;
  card: string;
  border: string;
  primary: string;
  inputBackground: string;
  textSecondary: string;
  danger: string;
  modalOverlay: string;
};

type ThemeContextType = {
  darkMode: boolean;
  toggleDarkMode: () => void;
  styles: any;
  colors: Colors;
};

const ThemeContext = createContext<ThemeContextType>({
  darkMode: false,
  toggleDarkMode: () => {},
  styles: {},
  colors: {
    background: '#f8fafc',
    text: '#0f172a',
    card: '#ffffff',
    border: '#e2e8f0',
    primary: '#0891b2',
    inputBackground: '#f1f5f9',
    textSecondary: '#64748b',
    danger: '#dc2626',
    modalOverlay: 'rgba(0,0,0,0.5)',
  },
});

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [darkMode, setDarkMode] = useState(false);

  const colors = useMemo<Colors>(() => ({
    background: darkMode ? '#1e293b' : '#f8fafc',
    text: darkMode ? '#f8fafc' : '#0f172a',
    card: darkMode ? '#334155' : '#ffffff',
    border: darkMode ? '#475569' : '#e2e8f0',
    primary: '#0891b2', // Keep primary color consistent
    inputBackground: darkMode ? '#1e293b' : '#f1f5f9',
    textSecondary: darkMode ? '#94a3b8' : '#64748b',
    danger: '#dc2626', // Consistent danger color
    modalOverlay: darkMode ? 'rgba(0,0,0,0.7)' : 'rgba(0,0,0,0.5)',
  }), [darkMode]);

  const styles = useMemo(() => StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    card: {
      backgroundColor: colors.card,
      borderRadius: 12,
      padding: 15,
      marginBottom: 20,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 4,
      elevation: 3,
    },
    text: {
      color: colors.text,
    },
    header: {
      backgroundColor: colors.background,
      borderBottomColor: colors.border,
    },
    headerTitle: {
      color: colors.text,
    },
    // Add other common styles here
  }), [colors]);

  useEffect(() => {
    const loadDarkMode = async () => {
      try {
        const savedMode = await AsyncStorage.getItem('darkMode');
        if (savedMode !== null) {
          setDarkMode(savedMode === 'true');
        }
      } catch (e) {
        console.error('Failed to load dark mode preference');
      }
    };
    loadDarkMode();
  }, []);

  const toggleDarkMode = async () => {
    const newMode = !darkMode;
    setDarkMode(newMode);
    try {
      await AsyncStorage.setItem('darkMode', newMode.toString());
    } catch (e) {
      console.error('Failed to save dark mode preference');
    }
  };

  return (
    <ThemeContext.Provider value={{ darkMode, toggleDarkMode, styles, colors }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);