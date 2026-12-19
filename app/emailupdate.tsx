// components/UpdateEmailScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, Pressable, Alert, ActivityIndicator
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from './theme/themecontext';
import { 
  getAuth, 
  updateEmail, 
  EmailAuthProvider, 
  reauthenticateWithCredential, 
  sendEmailVerification,
  applyActionCode,
  checkActionCode,
  verifyBeforeUpdateEmail
} from 'firebase/auth';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from './firebaseconfig';

const Icon = MaterialCommunityIcons;

const UpdateEmailScreen = () => {
  const router = useRouter();
  const { darkMode, styles: themeStyles, colors } = useTheme();
  const auth = getAuth();
  const user = auth.currentUser;

  // State
  const [currentEmail, setCurrentEmail] = useState(user?.email || '');
  const [newEmail, setNewEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [verificationCompleted, setVerificationCompleted] = useState(false);

  const handleUpdateEmail = async () => {
    if (!user || !user.email) {
      Alert.alert('Error', 'No user logged in');
      return;
    }

    if (!newEmail || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }

    if (newEmail === currentEmail) {
      Alert.alert('Error', 'New email cannot be the same as current email');
      return;
    }

    setIsLoading(true);

    try {
      // First reauthenticate the user
      const credential = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, credential);

      // Use verifyBeforeUpdateEmail which sends verification to new email
      await verifyBeforeUpdateEmail(user, newEmail);

      setVerificationSent(true);
      Alert.alert(
        'Verification Sent',
        `A verification email has been sent to ${newEmail}. Please verify your new email address to complete the update.`,
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          }
        ]
      );
    } catch (error: any) {
      console.error('Error updating email:', error);
      
      let errorMessage = 'Failed to update email. Please try again.';
      if (error.code === 'auth/wrong-password') {
        errorMessage = 'Incorrect password. Please try again.';
      } else if (error.code === 'auth/email-already-in-use') {
        errorMessage = 'This email is already in use by another account.';
      } else if (error.code === 'auth/requires-recent-login') {
        errorMessage = 'This operation requires recent authentication. Please log out and log back in.';
      } else if (error.code === 'auth/operation-not-allowed') {
        errorMessage = 'Email verification is required before changing email.';
      }

      Alert.alert('Error', errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Check if user has verified their email (you would typically handle this via email link)
  // This is just a placeholder - in a real app you'd handle the verification link
  const checkEmailVerification = async () => {
    if (!user) return;
    
    await user.reload();
    if (user.emailVerified) {
      setVerificationCompleted(true);
      // Now safe to update the email in Firestore
      const userDocRef = doc(db, 'users', user.uid);
      await updateDoc(userDocRef, { email: newEmail });
      Alert.alert('Success', 'Your email has been successfully updated!');
      router.back();
    }
  };

  return (
    <SafeAreaView style={themeStyles.container}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color={colors.text} />
          </Pressable>
          <Text style={[styles.title, { color: colors.text }]}>Update Email</Text>
        </View>

        {verificationSent ? (
          <View style={styles.verificationContainer}>
            <Icon name="email-check" size={48} color={colors.primary} style={styles.verificationIcon} />
            <Text style={[styles.verificationTitle, { color: colors.text }]}>
              Verification Email Sent
            </Text>
            <Text style={[styles.verificationText, { color: colors.text }]}>
              We've sent a verification email to {newEmail}. Please check your inbox and click the verification link to complete the update.
            </Text>
            <Pressable
              style={[styles.doneButton, { backgroundColor: colors.primary }]}
              onPress={() => router.back()}
            >
              <Text style={styles.buttonText}>Done</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.formContainer}>
              <View style={styles.inputContainer}>
                <Text style={[styles.label, { color: colors.text }]}>Current Email</Text>
                <TextInput
                  style={[styles.input, { 
                    color: colors.text, 
                    borderColor: colors.border,
                    backgroundColor: colors.inputBackground 
                  }]}
                  value={currentEmail}
                  editable={false}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={[styles.label, { color: colors.text }]}>New Email</Text>
                <TextInput
                  style={[styles.input, { 
                    color: colors.text, 
                    borderColor: colors.border,
                    backgroundColor: colors.inputBackground 
                  }]}
                  placeholder="Enter new email"
                  placeholderTextColor={colors.textSecondary}
                  value={newEmail}
                  onChangeText={setNewEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>

              <View style={styles.inputContainer}>
                <Text style={[styles.label, { color: colors.text }]}>Current Password</Text>
                <View style={[styles.passwordInputContainer, { 
                  borderColor: colors.border,
                  backgroundColor: colors.inputBackground 
                }]}>
                  <TextInput
                    style={[styles.passwordInput, { color: colors.text }]}
                    placeholder="Enter your password"
                    placeholderTextColor={colors.textSecondary}
                    secureTextEntry={!showPassword}
                    value={password}
                    onChangeText={setPassword}
                  />
                  <Pressable 
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeIcon}
                  >
                    <Icon 
                      name={showPassword ? 'eye-off' : 'eye'} 
                      size={20} 
                      color={colors.textSecondary} 
                    />
                  </Pressable>
                </View>
              </View>

              <Pressable
                style={[styles.updateButton, { backgroundColor: colors.primary }]}
                onPress={handleUpdateEmail}
                disabled={isLoading}
              >
                {isLoading ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text style={styles.buttonText}>Update Email</Text>
                )}
              </Pressable>
            </View>

            <Text style={[styles.note, { color: colors.textSecondary }]}>
              Note: You'll receive a verification email to confirm your new email address before it's updated.
            </Text>
          </>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
  },
  backButton: {
    marginRight: 15,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  formContainer: {
    marginBottom: 20,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  passwordInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
  },
  eyeIcon: {
    padding: 8,
  },
  updateButton: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  note: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 20,
    lineHeight: 20,
  },
  verificationContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  verificationIcon: {
    marginBottom: 20,
  },
  verificationTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  verificationText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  doneButton: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    width: '100%',
  },
});

export default UpdateEmailScreen;