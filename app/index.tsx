import React, { useEffect, useState } from "react";
import { Alert, View, Text, TouchableOpacity, StyleSheet, Image, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "./firebaseconfig";
import { getFirestore, doc, getDoc, setDoc } from "firebase/firestore";
import { getDatabase, ref, onValue } from "firebase/database";
import * as Notifications from "expo-notifications";
import { registerForPushNotificationsAsync, sendPushNotification } from "./notificationsetup";

const firestoreDB = getFirestore();
const realtimeDB = getDatabase();

export default function Home() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [pushToken, setPushToken] = useState<string | null>(null);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (loading) {
        Alert.alert("Network Issue", "Could not connect to server. Please check your internet connection.");
        setLoading(false);
      }
    }, 10000);

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const userRef = doc(firestoreDB, "users", user.uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
          const userData = userSnap.data();
          if (userData.role === "Admin") {
            router.replace("/admindashboard");
          } else {
            router.replace("/dashboard");
          }

          if (userData.pushToken) {
            setPushToken(userData.pushToken);
          } else {
            const token = await registerForPushNotificationsAsync();
            if (token) {
              setPushToken(token);
              await setDoc(userRef, { pushToken: token }, { merge: true });
            }
          }
        } else {
          router.replace("/");
        }
      } else {
        setLoading(false);
      }
    });

    setupNotificationListeners();
    listenToTurbidityChanges();
    
    return () => {
      unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  const setupNotificationListeners = () => {
    const receivedSubscription = Notifications.addNotificationReceivedListener(notification => {
      console.log("Notification received:", notification);
    });

    const responseSubscription = Notifications.addNotificationResponseReceivedListener(response => {
      console.log("User interacted with notification:", response);
    });

    return () => {
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  };

  const listenToTurbidityChanges = () => {
    const turbidityRef = ref(realtimeDB, "users/w2HGKYt0IwTrtYnD63HSCymYXfp2/waterParameter/turbidity");

    onValue(turbidityRef, (snapshot) => {
      if (!snapshot.exists()) return;

      const data = snapshot.val();
      const latestEntry = Math.abs(Object.values(data).pop() as number);
      console.log("Latest turbidity:", latestEntry);

      if (latestEntry > 10) {
        sendCriticalAlert(latestEntry);
      }
    });
  };

  async function sendCriticalAlert(turbidityValue: number) {
    try {
      // Send local notification
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "🚨 Critical Turbidity Alert",
          body: `Turbidity level: ${turbidityValue} NTU (Unsafe)`,
          data: { turbidity: turbidityValue },
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: null,
      });

      // Send push notification if token exists
      if (pushToken) {
        const response = await sendPushNotification(
          pushToken,
          "🚨 Water Quality Alert",
          `Turbidity level: ${turbidityValue} NTU (Critical)`,
          { alertType: "critical", turbidity: turbidityValue }
        );
        console.log("Push notification response:", response);
      }
    } catch (error) {
      console.error("Error sending alert:", error);
    }
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Image source={require("../assets/images/logo.png")} style={styles.logo} />
      <Text style={styles.header}>Welcome to Water QTS</Text>
      <Text style={styles.subheader}>Your Water Quality Assistant</Text>
      <Text style={styles.features}>
        Get real-time updates on your water tank's quality parameters.
      </Text>
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.loginButton} onPress={() => router.push("/login")}>
          <Text style={styles.buttonText}>Log In</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.signupButton} onPress={() => router.push("/register")}>
          <Text style={styles.signupText}>Sign Up</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 200,
    backgroundColor: "rgb(38, 47, 41)",
  },
  logo: {
    width: 250,
    height: 250,
    borderRadius: 40,
    top: 40,
    left: 0,
    opacity: 0.9,
  },
  header: {
    fontSize: 30,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 15,
    textAlign: "center",
  },
  subheader: {
    fontSize: 20,
    color: "#fff",
    textAlign: "center",
    marginBottom: 20,
  },
  features: {
    color: "#F4EAE6",
    fontSize: 16,
    marginBottom: 20,
    textAlign: "center",
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
  },
  loginButton: {
    backgroundColor: "#4CAF50",
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 10,
    alignItems: "center",
    marginRight: 10,
  },
  signupButton: {
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 10,
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  signupText: {
    color: "#4CAF50",
    fontSize: 18,
    fontWeight: "bold",
  },
});