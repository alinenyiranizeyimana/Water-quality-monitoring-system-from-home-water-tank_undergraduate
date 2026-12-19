import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, Switch, TouchableOpacity,
  ScrollView, Alert, Modal, Pressable, TextInput
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { EMAILJS_USER_ID, EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PRIVATE_KEY } from '@env';
import { useTheme } from './theme/themecontext';
import { getAuth } from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebaseconfig'; // Import your Firebase configuration

// Alias Icon for easier use
const Icon = MaterialCommunityIcons;

const Settings = () => {
  const router = useRouter();
  const { darkMode, toggleDarkMode, styles: themeStyles, colors } = useTheme();
  
  // State
  const [is2FAEnabled, setIs2FAEnabled] = useState(false);
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);

  // Initialize Firebase Auth and get current user
  useEffect(() => {
    const auth = getAuth();
    const user = auth.currentUser;
    
    if (user) {
      setCurrentUser(user);
      setUserEmail(user.email || '');
      loadUserData(user.uid);
    } else {
      // Handle case where user is not logged in
      router.push('/login');
    }
  }, []);

  // Load user data from Firestore
  const loadUserData = async (userId: string) => {
    try {
      const userDocRef = doc(db, 'users', userId);
      const userDoc = await getDoc(userDocRef);
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        setIs2FAEnabled(userData?.is2FAEnabled || false);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
      Alert.alert('Error', 'Failed to load user data');
    }
  };

  // Generate a random 6-digit code
  const generateVerificationCode = () => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedCode(code);
    return code;
  };

  // Send verification email using EmailJS
const sendVerificationEmail = async (email: string, code: string) => {
  if (!email) {
    Alert.alert('Error', 'No email address found for this user.');
    return false;
  }

  // Validate email format
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    Alert.alert('Error', 'Invalid email address format.');
    return false;
  }

  setIsLoading(true);

  try {
    // Calculate expiration time (15 minutes from now)
    const now = new Date();
    const expirationTime = new Date(now.getTime() + 15 * 60000);
    const formattedTime = expirationTime.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit'
    });

    const templateParams = {
      email: email,  
      passcode: code,
      time: formattedTime,
      company_name: 'WaterQTS'
    };

    console.log('Sending email to:', email); // Debug log
    console.log('Template params:', templateParams); // Debug log

    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE_ID,
        template_id: EMAILJS_TEMPLATE_ID,
        user_id: EMAILJS_USER_ID,
        accessToken: EMAILJS_PRIVATE_KEY,
        template_params: templateParams
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`EmailJS error ${response.status}: ${errorText}`);
    }

    console.log('Email sent successfully');
    return true;
  } catch (error: any) {
    console.error('Failed to send email:', error);
    Alert.alert('Error', 'Failed to send verification email. Please try again later.');
    return false;
  } finally {
    setIsLoading(false);
  }
};




  // Handle 2FA toggle
 
const handle2FAToggle = async () => {
  if (!currentUser) {
    Alert.alert('Error', 'No user logged in');
    return;
  }

  // Make sure we have the email
  const email = currentUser.email;
  if (!email) {
    Alert.alert('Error', 'No email address associated with this account');
    return;
  }

  if (!is2FAEnabled) {
    console.log('Enabling 2FA for user:', email);
    const code = generateVerificationCode();
    const emailSent = await sendVerificationEmail(email, code);
    
    if (emailSent) {
      setShowVerificationModal(true);
    }

    } else {
      Alert.alert(
        'Disable Two-Factor Authentication',
        'Are you sure you want to disable 2FA? This makes your account less secure.',
        [
          {
            text: 'Cancel',
            style: 'cancel',
          },
          {
            text: 'Disable',
            style: 'destructive',
            onPress: async () => {
              try {
                // Update Firestore
                const userDocRef = doc(db, 'users', currentUser.uid);
                await updateDoc(userDocRef, { is2FAEnabled: false });
                
                setIs2FAEnabled(false);
                Alert.alert('Success', 'Two-factor authentication has been disabled for your account.');
              } catch (error) {
                console.error('Error disabling 2FA:', error);
                Alert.alert('Error', 'Failed to disable 2FA');
              }
            },
          },
        ]
      );
    }
  };

  // Verify the entered code
  const verifyCode = async () => {
    if (!currentUser) return;

    if (verificationCode.length !== 6) {
      Alert.alert('Invalid Code', 'Please enter a 6-digit code.');
      return;
    }

    if (verificationCode === generatedCode) {
      try {
        // Update Firestore
        const userDocRef = doc(db, 'users', currentUser.uid);
        await updateDoc(userDocRef, { is2FAEnabled: true });
        
        setIs2FAEnabled(true);
        setShowVerificationModal(false);
        setVerificationCode('');
        Alert.alert('Success', 'Two-factor authentication has been enabled for your account.');
      } catch (error) {
        console.error('Error enabling 2FA:', error);
        Alert.alert('Error', 'Failed to enable 2FA');
      }
    } else {
      Alert.alert('Invalid Code', 'The verification code you entered is incorrect.');
    }
  };

  // Resend verification code
  const resendVerificationCode = async () => {
    const code = generateVerificationCode();
    const emailSent = await sendVerificationEmail(userEmail, code);
    
    if (emailSent) {
      Alert.alert('Code Resent', 'A new verification code has been sent to your email.');
    }
  };

  // Settings categories with added 2FA option
  const settingsCategories = [
    {
      title: "Account",
      icon: <Icon name="account" size={20} color={colors.text} />,
      items: [
        { label: "Profile Information", action: () => router.push('/adminprofile') },
        { label: "Update Email", action: () => router.push('/emailupdate') },
        { label: "Change Password", action: () => router.push('/resetpassword') },
      ]
    },
    {
      title: "Security",
      icon: <Icon name="shield-account" size={20} color={colors.text} />,
      items: [
        {
          label: "Two-Factor Authentication",
          description: "Add an extra layer of security to your account",
          component: (
            <Switch
              value={is2FAEnabled}
              onValueChange={handle2FAToggle}
              trackColor={{ false: "#e5e7eb", true: "#0891b2" }}
              thumbColor={darkMode ? "#f8fafc" : "#f8fafc"}
              disabled={isLoading}
            />
          )
        }
      ]
    },
    {
      title: "System Settings",
      icon: <Icon name="cog-outline" size={20} color={colors.text} />,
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
        }
      ]
    },
    {
      title: "Information",
      icon: <Icon name="information-outline" size={20} color={colors.text} />,
      items: [
        { label: "Privacy Policy", action: () => router.push('/privacy') },
        { label: "About Us", action: () => router.push('/aboutus') },
      ]
    }
  ];

  return (
    <SafeAreaView style={themeStyles.container}>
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
                <View key={itemIndex}>
                  <TouchableOpacity
                    style={[
                      styles.itemContainer,
                      { borderBottomColor: colors.border },
                      itemIndex === category.items.length - 1 ? styles.lastItem : null
                    ]}
                    onPress={'action' in item ? item.action : undefined}
                    disabled={!('action' in item) || isLoading}
                  >
                    <View style={styles.itemTextContainer}>
                      <Text style={[styles.itemLabel, { color: colors.text }]}>
                        {item.label}
                      </Text>
                      {'description' in item && (
                        <Text style={[styles.itemDescription, { color: colors.textSecondary }]}>
                          {item.description}
                        </Text>
                      )}
                    </View>

                    {'component' in item ? item.component : (
                      <Icon name="chevron-right" size={20} color={colors.text} />
                    )}
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </View>
        ))}

        {/* Verification Modal */}
        <Modal
          animationType="slide"
          transparent={true}
          visible={showVerificationModal}
          onRequestClose={() => setShowVerificationModal(false)}
        >
          <View style={[styles.modalOverlay, { backgroundColor: colors.modalOverlay }]}>
            <View style={[styles.modalContainer, { backgroundColor: colors.card }]}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Verify Your Identity
              </Text>
              
              <Text style={[styles.modalText, { color: colors.text }]}>
                We've sent a 6-digit verification code to {userEmail}.
              </Text>
              
              <TextInput
                style={[styles.codeInput, { 
                  color: colors.text, 
                  borderColor: colors.border,
                  backgroundColor: colors.inputBackground 
                }]}
                placeholder="Enter 6-digit code"
                placeholderTextColor={colors.textSecondary}
                keyboardType="number-pad"
                maxLength={6}
                value={verificationCode}
                onChangeText={setVerificationCode}
                autoFocus={true}
              />
              
              <Pressable
                style={[styles.verifyButton, { backgroundColor: colors.primary }]}
                onPress={verifyCode}
              >
                <Text style={styles.buttonText}>Verify</Text>
              </Pressable>
              
              <Pressable
                style={styles.resendButton}
                onPress={resendVerificationCode}
                disabled={isLoading}
              >
                <Text style={[styles.resendText, { color: colors.primary }]}>
                  {isLoading ? 'Sending...' : 'Resend Code'}
                </Text>
              </Pressable>
              
              <Pressable
                style={styles.cancelButton}
                onPress={() => {
                  setShowVerificationModal(false);
                  setVerificationCode('');
                }}
              >
                <Text style={[styles.cancelText, { color: colors.textSecondary }]}>
                  Cancel
                </Text>
              </Pressable>
            </View>
          </View>
        </Modal>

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
  itemTextContainer: {
    flex: 1,
  },
  itemLabel: { 
    fontSize: 15,
    marginBottom: 2,
  },
  itemDescription: {
    fontSize: 12,
    opacity: 0.7,
  },
  lastItem: { borderBottomWidth: 0 },
  footer: { alignItems: 'center', marginTop: 32, marginBottom: 24 },
  versionText: { fontSize: 14, marginBottom: 4 },
  copyrightText: { fontSize: 12 },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContainer: {
    width: '85%',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  modalText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  codeInput: {
    width: '100%',
    height: 50,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 15,
    marginBottom: 20,
    fontSize: 18,
    textAlign: 'center',
  },
  verifyButton: {
    width: '100%',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  resendButton: {
    padding: 10,
    marginBottom: 15,
  },
  resendText: {
    fontSize: 14,
    fontWeight: '500',
  },
  cancelButton: {
    padding: 10,
  },
  cancelText: {
    fontSize: 14,
  },
});

export default Settings;