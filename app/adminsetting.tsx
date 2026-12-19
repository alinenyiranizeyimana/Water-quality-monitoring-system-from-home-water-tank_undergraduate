import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Switch, TouchableOpacity,
  Alert, TextInput
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme } from './theme/themecontext';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';
import { app } from './firebaseconfig';

const AdminSetting = () => {
  const { darkMode, toggleDarkMode, styles: themeStyles, colors } = useTheme();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [biometricAuth, setBiometricAuth] = useState(false);
  const [autoSync, setAutoSync] = useState(true);
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [apiConfig, setApiConfig] = useState('');

  const router = useRouter();

  const getCurrentConfig = async () => {
    try {
      const auth = getAuth();
      const user = auth.currentUser;
      if (!user) return;

      const db = getFirestore();
      const configRef = doc(db, 'apiConfig', 'firebase');
      const docSnap = await getDoc(configRef);

      if (docSnap.exists()) {
        setApiConfig(JSON.stringify(docSnap.data(), null, 2));
      } else {
        setApiConfig(JSON.stringify(app.options, null, 2));
      }
    } catch (error) {
      console.error("Error fetching config:", error);
    }
  };

  const saveApiConfig = async () => {
    try {
      const config = JSON.parse(apiConfig);
      const auth = getAuth();
      const user = auth.currentUser;
      if (!user) return;

      const db = getFirestore();
      await setDoc(doc(db, 'apiConfig', 'firebase'), config);

      Alert.alert("Success", "API Configuration updated");
      setShowApiConfig(false);
    } catch (error) {
      Alert.alert("Error", "Invalid JSON configuration");
    }
  };

  const settingsCategories = [
    {
      title: "Account",
      icon: <Icon name="account" size={20} color={colors.text} />,
      items: [
        { label: "Profile Information", action: () => router.push('/adminprofile') },
        { label: "Change Password", action: () => router.push('/resetpassword') },
      ]
    },
    {
      title: "System Settings",
      icon: <Icon name="database" size={20} color={colors.text} />,
      items: [
        {
          label: "Dark Mode",
          component: (
            <Switch
              value={darkMode}
              onValueChange={toggleDarkMode}
              trackColor={{ false: "#e5e7eb", true: "#0891b2" }}
              thumbColor={darkMode ? "#f8fafc" : "#f8fafc"}
            />
          )
        },
        {
          label: "API Configuration",
          action: () => {
            getCurrentConfig();
            setShowApiConfig(true);
          }
        },
      ]
    },
    {
      title: "Administration",
      icon: <Icon name="credit-card" size={20} color={colors.text} />,
      items: [
        { label: "User Permissions", action: () => router.push('/userpermission') },
        { label: "Billing & Subscription", action: () => router.push('/subscriptionmgt') },
        // { label: "System Diagnostics", action: () => router.push('/admindashboard') },
      ]
    },
  ];

  return (
    <SafeAreaView style={themeStyles.container}>
      <StatusBar style={darkMode ? 'light' : 'dark'} />

      {showApiConfig && (
        <View style={[modalStyles.modalOverlay, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
          <View style={[modalStyles.modalContent, { backgroundColor: colors.card }]}>
            <Text style={[modalStyles.modalTitle, { color: colors.text }]}>
              Firebase API Configuration
            </Text>

            <ScrollView style={modalStyles.scrollContainer}>
              <TextInput
                style={[modalStyles.configInput, {
                  color: colors.text,
                  backgroundColor: colors.inputBackground || colors.background,
                  borderColor: colors.border
                }]}
                multiline
                value={apiConfig}
                onChangeText={setApiConfig}
                placeholderTextColor={colors.textSecondary || colors.text}
                editable={false}
              />
            </ScrollView>

            <View style={modalStyles.modalButtons}>
              <TouchableOpacity
                style={[modalStyles.modalButton, { backgroundColor: colors.danger || '#dc3545' }]}
                onPress={() => setShowApiConfig(false)}
              >
                <Text style={modalStyles.modalButtonText}>Close</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[modalStyles.modalButton, { backgroundColor: colors.primary }]}
                onPress={saveApiConfig}
              >
                <Text style={modalStyles.modalButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      <ScrollView style={styles.scrollView}>
        {settingsCategories.map((category, index) => (
          <View key={index} style={styles.section}>
            <View style={styles.sectionHeader}>
              {category.icon}
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {category.title}
              </Text>
            </View>

            <View style={[styles.sectionItems, { backgroundColor: colors.card }]}>
              {category.items.map((item, itemIndex) => (
                <TouchableOpacity
                  key={itemIndex}
                  style={[
                    styles.itemContainer,
                    { borderBottomColor: colors.border },
                    itemIndex === category.items.length - 1 ? styles.lastItem : null
                  ]}
                  onPress={item.action}
                  disabled={!item.action}
                >
                  <Text style={[styles.itemLabel, { color: colors.text }]}>
                    {item.label}
                  </Text>

                  {item.component || (
                    <View style={{ transform: [{ rotate: '180deg' }] }}>
                      <Icon name="arrow-left" size={20} color={colors.text} />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <View style={styles.footer}>
          <Text style={[styles.versionText, { color: colors.text }]}>
            Version 1.0.0
          </Text>
          <Text style={[styles.copyrightText, { color: colors.text }]}>
            © 2023 WaterQualityApp
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  scrollView: { flex: 1, paddingHorizontal: 16 },
  section: { marginTop: 24, marginBottom: 8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 16, fontWeight: '600', marginLeft: 8 },
  sectionItems: {
    borderRadius: 12,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  itemContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  lastItem: { borderBottomWidth: 0 },
  itemLabel: { fontSize: 15 },
  footer: { alignItems: 'center', marginTop: 32, marginBottom: 24 },
  versionText: { fontSize: 14, marginBottom: 4 },
  copyrightText: { fontSize: 12 },
});

const modalStyles = StyleSheet.create({
  modalOverlay: {
    position: 'absolute', 
    top: 0, 
    left: 0, 
    right: 0, 
    bottom: 0,
    justifyContent: 'center', 
    alignItems: 'center', 
    zIndex: 100,
  },
  modalContent: {
    width: '90%', 
    maxHeight: '80%',
    padding: 20, 
    borderRadius: 10,
  },
  modalTitle: {
    fontSize: 18, 
    fontWeight: 'bold', 
    marginBottom: 15,
  },
  scrollContainer: {
    maxHeight: 300,
    marginBottom: 15,
  },
  configInput: {
    minHeight: 200,
    borderWidth: 1, 
    borderRadius: 5,
    padding: 10, 
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row', 
    justifyContent: 'space-between',
  },
  modalButton: {
    padding: 10, 
    borderRadius: 5, 
    width: '48%', 
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#fff', 
    fontWeight: 'bold',
  },
});

export default AdminSetting;