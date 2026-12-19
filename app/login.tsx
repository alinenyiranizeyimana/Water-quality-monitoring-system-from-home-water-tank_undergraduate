import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Modal,
  Pressable
} from "react-native";
import { signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "./firebaseconfig";
import { useRouter } from "expo-router";
import { getDoc, doc, getFirestore } from "firebase/firestore";
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { EMAILJS_USER_ID, EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PRIVATE_KEY } from '@env';

const Icon = MaterialCommunityIcons;

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [generatedCode, setGeneratedCode] = useState("");
  const [tempUser, setTempUser] = useState<any>(null);
  const router = useRouter();

  const generateVerificationCode = () => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedCode(code);
    return code;
  };

  const sendVerificationEmail = async (email: string, code: string) => {
    if (!email) {
      Alert.alert('Error', 'No email address found for this user.');
      return false;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      Alert.alert('Error', 'Invalid email address format.');
      return false;
    }

    setLoading(true);

    try {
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

      return true;
    } catch (error: any) {
      console.error('Failed to send email:', error);
      Alert.alert('Error', 'Failed to send verification email. Please try again later.');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please fill in both fields");
      return;
    }

    setLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Fetch user data from Firestore
      const userDoc = await getDoc(doc(getFirestore(), "users", user.uid));
      
      if (!userDoc.exists()) {
        Alert.alert("Error", "User data not found.");
        await auth.signOut(); 
        return;
      }

      const userData = userDoc.data();
      
      // Check if 2FA is enabled
      if (userData.is2FAEnabled) {
        setTempUser(user);
        const code = generateVerificationCode();
        const emailSent = await sendVerificationEmail(user.email || email, code);
        
        if (emailSent) {
          setShow2FAModal(true);
        } else {
          await auth.signOut();
        }
        return;
      }

      // If 2FA is not enabled, proceed with normal login
     if (userData.role === "Admin" || userData.isAdmin === true) {
        router.replace("/admindashboard");
      } else {
        router.replace("/dashboard");
      }
      
    } catch (error) {
      const errMessage = error instanceof Error ? error.message : "Unexpected error.";
      Alert.alert("Error", errMessage);
    } finally {
      setLoading(false);
    }
  };

  const verify2FACode = async () => {
    if (verificationCode.length !== 6) {
      Alert.alert('Invalid Code', 'Please enter a 6-digit code.');
      return;
    }

    if (verificationCode === generatedCode) {
      try {
        const userDoc = await getDoc(doc(getFirestore(), "users", tempUser.uid));
        
        if (!userDoc.exists()) {
          throw new Error("User data not found");
        }

        const userData = userDoc.data();
        
        if (userData.role === "Admin") {
          router.replace("/admindashboard");
        } else {
          router.replace("/dashboard");
        }
        
        setShow2FAModal(false);
      } catch (error) {
        Alert.alert("Error", "Failed to verify code. Please try again.");
      }
    } else {
      Alert.alert('Invalid Code', 'The verification code you entered is incorrect.');
    }
  };

  const resendVerificationCode = async () => {
    if (!tempUser) return;
    
    const code = generateVerificationCode();
    const emailSent = await sendVerificationEmail(tempUser.email || email, code);
    
    if (emailSent) {
      Alert.alert('Code Resent', 'A new verification code has been sent to your email.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Welcome Back</Text>

      <TextInput
        style={styles.input}
        placeholder="Email Address"
        placeholderTextColor="#ddd"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#ddd"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      <TouchableOpacity
        style={[styles.button, loading && styles.buttonDisabled]}
        onPress={handleLogin}
        disabled={loading}
      >
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign In</Text>}
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push("/resetpassword")}>
        <Text style={styles.forgotText}>Forgot Password?</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push("/register")}>
        <Text style={styles.linkText}>Don't have an account? Register</Text>
      </TouchableOpacity>

      {/* 2FA Verification Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={show2FAModal}
        onRequestClose={() => setShow2FAModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Icon name="shield-lock" size={48} color="#0891b2" style={styles.modalIcon} />
            <Text style={styles.modalTitle}>Two-Factor Authentication</Text>
            <Text style={styles.modalText}>
              We've sent a 6-digit verification code to {email}. Please enter it below.
            </Text>
            
            <TextInput
              style={styles.codeInput}
              placeholder="Enter 6-digit code"
              placeholderTextColor="#999"
              keyboardType="number-pad"
              maxLength={6}
              value={verificationCode}
              onChangeText={setVerificationCode}
              autoFocus={true}
            />
            
            <Pressable
              style={[styles.modalButton, { backgroundColor: '#0891b2' }]}
              onPress={verify2FACode}
            >
              <Text style={styles.buttonText}>Verify</Text>
            </Pressable>
            
            <Pressable
              style={styles.resendButton}
              onPress={resendVerificationCode}
              disabled={loading}
            >
              <Text style={styles.resendText}>
                {loading ? 'Sending...' : 'Resend Code'}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    backgroundColor: "rgb(38, 47, 41)",
  },
  header: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 25,
    textAlign: "center",
  },
  input: {
    height: 50,
    borderColor: "rgba(255, 255, 255, 0.5)",
    borderWidth: 1,
    borderRadius: 10,
    marginBottom: 15,
    paddingHorizontal: 12,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    color: "#fff",
  },
  button: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  buttonDisabled: {
    backgroundColor: "#6B5FAE",
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  linkText: {
    marginTop: 20,
    textAlign: "center",
    color: "#F4EAE6",
    fontSize: 16,
  },
  forgotText: {
    color: "#F4EAE6",
    textAlign: "right",
    marginBottom: 15,
    marginTop: 30,
    marginRight: 70, 
    fontSize: 16,
  },
  // Modal styles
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
    backgroundColor: 'rgb(38, 47, 41)',
  },
  modalIcon: {
    marginBottom: 15,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  modalText: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
    color: '#ddd',
  },
  codeInput: {
    width: '100%',
    height: 50,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
    borderRadius: 8,
    paddingHorizontal: 15,
    marginBottom: 20,
    fontSize: 18,
    textAlign: 'center',
    color: '#fff',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalButton: {
    width: '100%',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 10,
  },
  resendButton: {
    padding: 10,
  },
  resendText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0891b2',
  },
});