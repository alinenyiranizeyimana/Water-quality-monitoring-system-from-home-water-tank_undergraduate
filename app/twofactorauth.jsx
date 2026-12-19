// import React, { useState, useEffect, useRef } from 'react';
// import { 
//   View, 
//   Text, 
//   StyleSheet, 
//   TouchableOpacity, 
//   Switch, 
//   Alert, 
//   ScrollView, 
//   ActivityIndicator,
//   TextInput,
//   Platform
// } from 'react-native';
// import { useRouter } from 'expo-router';
// import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
// import { 
//   getAuth, 
//   PhoneAuthProvider, 
//   updatePhoneNumber,
//   signInWithCredential
// } from 'firebase/auth';
// import { 
//   getFirestore, 
//   doc, 
//   getDoc, 
//   setDoc,
//   collection,
//   addDoc
// } from 'firebase/firestore';
// import { useTheme } from './theme/themecontext';
// import { FirebaseRecaptchaVerifierModal } from 'expo-firebase-recaptcha';
// import firebaseConfig from './firebaseconfig';

// const TwoFactorAuthScreen = () => {
//   const { colors, styles: themeStyles, darkMode } = useTheme();
//   const [isEnabled, setIsEnabled] = useState(false);
//   const [loading, setLoading] = useState(true);
//   const [phoneNumber, setPhoneNumber] = useState('');
//   const [verificationCode, setVerificationCode] = useState('');
//   const [verificationId, setVerificationId] = useState('');
//   const [showPhoneInput, setShowPhoneInput] = useState(false);
//   const [showCodeInput, setShowCodeInput] = useState(false);
//   const [smsLoading, setSmsLoading] = useState(false);
//   const router = useRouter();
//   const recaptchaVerifier = useRef(null);

//   useEffect(() => {
//     const fetch2FAStatus = async () => {
//       try {
//         const auth = getAuth();
//         const user = auth.currentUser;
        
//         if (!user) {
//           Alert.alert('Error', 'User not authenticated');
//           return;
//         }

//         const db = getFirestore();
//         const userRef = doc(db, 'users', user.uid);
//         const docSnap = await getDoc(userRef);
        
//         if (docSnap.exists()) {
//           const data = docSnap.data();
//           setIsEnabled(data.twoFactorEnabled || false);
//           if (data.phoneNumber) {
//             setPhoneNumber(data.phoneNumber);
//           }
//         }
//       } catch (error) {
//         console.error('Error fetching 2FA status:', error);
//         Alert.alert('Error', 'Failed to load 2FA settings');
//       } finally {
//         setLoading(false);
//       }
//     };

//     fetch2FAStatus();
//   }, []);

//   const formatPhoneNumber = (phone) => {
//     if (!phone.startsWith('+')) {
//       return `+${phone.replace(/[^\d]/g, '')}`;
//     }
//     return phone.replace(/[^\d+]/g, '');
//   };

//   const sendVerificationCode = async () => {
//     try {
//       setSmsLoading(true);
//       const auth = getAuth();
//       const user = auth.currentUser;
      
//       if (!user) {
//         Alert.alert('Error', 'User not authenticated');
//         return;
//       }

//       const formattedPhone = formatPhoneNumber(phoneNumber);
//       const phoneProvider = new PhoneAuthProvider(auth);
      
//       // Platform-specific verification
//       if (Platform.OS === 'android') {
//         // Android - no recaptcha needed
//         const verificationId = await phoneProvider.verifyPhoneNumber(
//           formattedPhone,
//           60 // Timeout in seconds
//         );
//         setVerificationId(verificationId);
//       } else {
//         // iOS/web - use recaptcha
//         const verificationId = await phoneProvider.verifyPhoneNumber(
//           formattedPhone,
//           recaptchaVerifier.current
//         );
//         setVerificationId(verificationId);
//       }
      
//       setShowPhoneInput(false);
//       setShowCodeInput(true);
//       Alert.alert('Code Sent', 'Verification code has been sent to your phone');
//     } catch (error) {
//       console.error('Error sending verification code:', error);
      
//       let errorMessage = error.message;
//       if (error.code === 'auth/invalid-phone-number') {
//         errorMessage = 'Invalid phone number format. Please use format like +1234567890';
//       } else if (error.code === 'auth/quota-exceeded') {
//         errorMessage = 'SMS quota exceeded. Please try again later';
//       } else if (error.code === 'auth/too-many-requests') {
//         errorMessage = 'Too many attempts. Please try again later';
//       }
      
//       Alert.alert('Error', errorMessage);
//     } finally {
//       setSmsLoading(false);
//     }
//   };

//   const verifyCode = async () => {
//     try {
//       setSmsLoading(true);
//       const auth = getAuth();
//       const user = auth.currentUser;
      
//       if (!user) {
//         Alert.alert('Error', 'User not authenticated');
//         return;
//       }

//       const credential = PhoneAuthProvider.credential(verificationId, verificationCode);
      
//       // Link phone number to user
//       await updatePhoneNumber(user, credential);
      
//       // Save verification status to Firestore
//       const db = getFirestore();
//       const userRef = doc(db, 'users', user.uid);
      
//       await setDoc(userRef, { 
//         phoneNumber: formatPhoneNumber(phoneNumber),
//         phoneVerified: true,
//         twoFactorEnabled: true,
//         lastVerified: new Date()
//       }, { merge: true });
      
//       setIsEnabled(true);
//       setShowCodeInput(false);
//       Alert.alert('Success', 'Phone verification and 2FA enabled successfully');
//     } catch (error) {
//       console.error('Error verifying code:', error);
      
//       let errorMessage = 'Failed to verify code';
//       switch (error.code) {
//         case 'auth/invalid-verification-code':
//           errorMessage = 'Invalid verification code. Please try again';
//           break;
//         case 'auth/code-expired':
//           errorMessage = 'Verification code expired. Please request a new one';
//           break;
//       }
      
//       Alert.alert('Error', errorMessage);
//     } finally {
//       setSmsLoading(false);
//     }
//   };

//   const toggleSwitch = async () => {
//     if (!isEnabled) {
//       setShowPhoneInput(true);
//       return;
//     }
    
//     try {
//       const auth = getAuth();
//       const user = auth.currentUser;
      
//       if (!user) {
//         Alert.alert('Error', 'User not authenticated');
//         return;
//       }

//       const db = getFirestore();
//       const userRef = doc(db, 'users', user.uid);
      
//       await setDoc(userRef, { 
//         twoFactorEnabled: false,
//         phoneVerified: false
//       }, { merge: true });
      
//       setIsEnabled(false);
//       Alert.alert('2FA Disabled', 'Two-factor authentication has been disabled');
//     } catch (error) {
//       console.error('Error updating 2FA status:', error);
//       Alert.alert('Error', 'Failed to update 2FA settings');
//     }
//   };

//   const generateBackupCodes = async () => {
//     try {
//       const auth = getAuth();
//       const user = auth.currentUser;
      
//       if (!user) {
//         Alert.alert('Error', 'User not authenticated');
//         return;
//       }

//       const codes = Array.from({ length: 10 }, () => 
//         Math.floor(10000000 + Math.random() * 90000000).toString()
//       );

//       const db = getFirestore();
//       const codesRef = collection(db, 'users', user.uid, 'backupCodes');
      
//       await Promise.all(codes.map(code => 
//         addDoc(codesRef, { 
//           code: code,
//           used: false,
//           createdAt: new Date() 
//         })
//       ));

//       Alert.alert(
//         'Backup Codes',
//         `Save these codes in a secure place:\n\n${codes.join('\n')}`,
//         [{ text: 'OK' }]
//       );
//     } catch (error) {
//       console.error('Error generating backup codes:', error);
//       Alert.alert('Error', 'Failed to generate backup codes');
//     }
//   };

//   if (loading) {
//     return (
//       <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
//         <ActivityIndicator size="large" color={colors.primary} />
//         <Text style={{ color: colors.text, marginTop: 10 }}>Loading 2FA settings...</Text>
//       </View>
//     );
//   }

//   return (
//     <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
//       {/* Only show recaptcha modal for iOS/web */}
//       {Platform.OS !== 'android' && (
//         <FirebaseRecaptchaVerifierModal
//           ref={recaptchaVerifier}
//           firebaseConfig={firebaseConfig}
//           attemptInvisibleVerification={true}
//         />
//       )}
      
//       <View style={[styles.header, { backgroundColor: colors.card }]}>
//         <View style={{ width: 24 }} />
//       </View>

//       <View style={[styles.content, { backgroundColor: colors.background }]}>
//         <View style={[styles.card, { backgroundColor: colors.card }]}>
//           <View style={styles.settingItem}>
//             <View style={styles.settingInfo}>
//               <Icon name="shield-lock-outline" size={24} color={colors.primary} />
//               <View style={styles.textContainer}>
//                 <Text style={[styles.settingTitle, { color: colors.text }]}>
//                   Enable SMS Verification
//                 </Text>
//                 <Text style={[styles.settingDescription, { color: colors.text }]}>
//                   Add an extra layer of security to your account via text message
//                 </Text>
//               </View>
//             </View>
//             <Switch
//               trackColor={{ false: "#767577", true: colors.primary }}
//               thumbColor={isEnabled ? "#f4f3f4" : "#f4f3f4"}
//               ios_backgroundColor="#3e3e3e"
//               onValueChange={toggleSwitch}
//               value={isEnabled}
//             />
//           </View>

//           {isEnabled && (
//             <>
//               <View style={[styles.divider, { backgroundColor: colors.border }]} />
              
//               <View style={styles.settingItem}>
//                 <View style={styles.settingInfo}>
//                   <Icon name="cellphone" size={24} color={colors.primary} />
//                   <View style={styles.textContainer}>
//                     <Text style={[styles.settingTitle, { color: colors.text }]}>
//                       Phone Number Verification
//                     </Text>
//                     <Text style={[styles.settingDescription, { color: colors.text }]}>
//                       {phoneNumber ? `Verified: ${phoneNumber}` : 'No phone number linked'}
//                     </Text>
//                   </View>
//                 </View>
//                 <TouchableOpacity 
//                   onPress={() => {
//                     setShowPhoneInput(true);
//                     setShowCodeInput(false);
//                   }}
//                 >
//                   <Text style={[styles.setupButton, { color: colors.primary }]}>
//                     {phoneNumber ? 'Change' : 'Setup'}
//                   </Text>
//                 </TouchableOpacity>
//               </View>
//             </>
//           )}
//         </View>

//         <Text style={[styles.footerText, { color: colors.text }]}>
//           SMS verification adds an extra layer of security by requiring a code sent to your phone to log in.
//         </Text>

//         {isEnabled && (
//           <View style={[styles.backupCodesContainer, { backgroundColor: colors.card }]}>
//             <Text style={[styles.backupCodesTitle, { color: colors.text }]}>
//               Backup Codes
//             </Text>
//             <Text style={[styles.backupCodesDescription, { color: colors.text }]}>
//               Save these one-time use codes in a safe place in case you lose access to your phone.
//             </Text>
//             <TouchableOpacity 
//               style={[styles.showCodesButton, { backgroundColor: colors.primary }]}
//               onPress={generateBackupCodes}
//             >
//               <Text style={styles.showCodesButtonText}>Generate Backup Codes</Text>
//             </TouchableOpacity>
//           </View>
//         )}
//       </View>

//       {/* Phone Number Input Modal */}
//       {showPhoneInput && (
//         <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
//           <View style={[styles.modalContainer, { backgroundColor: colors.card }]}>
//             <Text style={[styles.modalTitle, { color: colors.text }]}>
//               Enter Phone Number
//             </Text>
//             <TextInput
//               style={[styles.modalInput, { 
//                 color: colors.text, 
//                 borderColor: colors.border 
//               }]}
//               placeholder="+1 234 567 8900"
//               placeholderTextColor={colors.textSecondary}
//               value={phoneNumber}
//               onChangeText={setPhoneNumber}
//               keyboardType="phone-pad"
//               autoFocus
//             />
//             <View style={styles.modalButtonContainer}>
//               <TouchableOpacity 
//                 style={[styles.modalButton, { backgroundColor: colors.background }]}
//                 onPress={() => setShowPhoneInput(false)}
//               >
//                 <Text style={[styles.modalButtonText, { color: colors.text }]}>
//                   Cancel
//                 </Text>
//               </TouchableOpacity>
//               <TouchableOpacity 
//                 style={[styles.modalButton, { backgroundColor: colors.primary }]}
//                 onPress={sendVerificationCode}
//                 disabled={smsLoading || !phoneNumber}
//               >
//                 {smsLoading ? (
//                   <ActivityIndicator color="#fff" />
//                 ) : (
//                   <Text style={styles.modalButtonText}>Send Code</Text>
//                 )}
//               </TouchableOpacity>
//             </View>
//           </View>
//         </View>
//       )}

//       {/* Verification Code Input Modal */}
//       {showCodeInput && (
//         <View style={[styles.modalOverlay, { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
//           <View style={[styles.modalContainer, { backgroundColor: colors.card }]}>
//             <Text style={[styles.modalTitle, { color: colors.text }]}>
//               Enter Verification Code
//             </Text>
//             <Text style={[styles.modalSubtitle, { color: colors.text }]}>
//               Sent to {phoneNumber}
//             </Text>
//             <TextInput
//               style={[styles.modalInput, { 
//                 color: colors.text, 
//                 borderColor: colors.border 
//               }]}
//               placeholder="6-digit code"
//               placeholderTextColor={colors.textSecondary}
//               value={verificationCode}
//               onChangeText={setVerificationCode}
//               keyboardType="number-pad"
//               maxLength={6}
//               autoFocus
//             />
//             <View style={styles.modalButtonContainer}>
//               <TouchableOpacity 
//                 style={[styles.modalButton, { backgroundColor: colors.background }]}
//                 onPress={() => {
//                   setShowCodeInput(false);
//                   setShowPhoneInput(true);
//                 }}
//               >
//                 <Text style={[styles.modalButtonText, { color: colors.text }]}>
//                   Back
//                 </Text>
//               </TouchableOpacity>
//               <TouchableOpacity 
//                 style={[styles.modalButton, { backgroundColor: colors.primary }]}
//                 onPress={verifyCode}
//                 disabled={smsLoading || verificationCode.length !== 6}
//               >
//                 {smsLoading ? (
//                   <ActivityIndicator color="#fff" />
//                 ) : (
//                   <Text style={styles.modalButtonText}>Verify</Text>
//                 )}
//               </TouchableOpacity>
//             </View>
//           </View>
//         </View>
//       )}
//     </ScrollView>
//   );
// };


// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },
//   loadingContainer: {
//     flex: 1,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   header: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     padding: 16,
//     elevation: 2,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 1 },
//     shadowOpacity: 0.1,
//     shadowRadius: 3,
//   },
//   headerTitle: {
//     fontSize: 18,
//     fontWeight: '600',
//   },
//   content: {
//     flex: 1,
//     padding: 16,
//   },
//   card: {
//     borderRadius: 12,
//     padding: 16,
//     marginBottom: 16,
//   },
//   settingItem: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     paddingVertical: 12,
//   },
//   settingInfo: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     flex: 1,
//   },
//   textContainer: {
//     marginLeft: 16,
//     flex: 1,
//   },
//   settingTitle: {
//     fontSize: 16,
//     fontWeight: '500',
//   },
//   settingDescription: {
//     fontSize: 14,
//     opacity: 0.7,
//     marginTop: 2,
//   },
//   divider: {
//     height: 1,
//     marginVertical: 4,
//   },
//   setupButton: {
//     fontWeight: '500',
//     fontSize: 16,
//   },
//   footerText: {
//     fontSize: 14,
//     opacity: 0.7,
//     textAlign: 'center',
//     paddingHorizontal: 24,
//     marginTop: 8,
//   },
//   backupCodesContainer: {
//     borderRadius: 12,
//     padding: 16,
//     marginTop: 16,
//   },
//   backupCodesTitle: {
//     fontSize: 16,
//     fontWeight: '600',
//     marginBottom: 8,
//   },
//   backupCodesDescription: {
//     fontSize: 14,
//     opacity: 0.8,
//     marginBottom: 16,
//   },
//   showCodesButton: {
//     paddingVertical: 12,
//     borderRadius: 8,
//     alignItems: 'center',
//   },
//   showCodesButtonText: {
//     color: 'white',
//     fontWeight: '500',
//   },
//   modalOverlay: {
//     position: 'absolute',
//     top: 0,
//     bottom: 0,
//     left: 0,
//     right: 0,
//     justifyContent: 'center',
//     alignItems: 'center',
//     padding: 20,
//   },
//   modalContainer: {
//     width: '100%',
//     borderRadius: 12,
//     padding: 16,
//   },
//   modalTitle: {
//     fontSize: 18,
//     fontWeight: '600',
//     marginBottom: 8,
//   },
//   modalSubtitle: {
//     fontSize: 14,
//     opacity: 0.8,
//     marginBottom: 16,
//   },
//   modalInput: {
//     height: 50,
//     borderWidth: 1,
//     borderRadius: 8,
//     paddingHorizontal: 15,
//     marginBottom: 20,
//     fontSize: 16,
//   },
//   modalButtonContainer: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//   },
//   modalButton: {
//     flex: 1,
//     padding: 12,
//     borderRadius: 8,
//     alignItems: 'center',
//     marginHorizontal: 4,
//   },
//   modalButtonText: {
//     fontWeight: '500',
//     fontSize: 16,
//     color: 'white',
//   },
// });

// export default TwoFactorAuthScreen;