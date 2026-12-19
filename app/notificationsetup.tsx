import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { doc, setDoc, getDoc } from "firebase/firestore";
import { db, auth } from "./firebaseconfig";

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    // shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList:true
  }),
});

export async function registerForPushNotificationsAsync() {
  if (!Device.isDevice) {
    console.log("❌ Must use physical device for Push Notifications");
    return null;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.log("❌ Permission not granted for notifications");
    return null;
  }

  const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
  if (!projectId) {
    console.log("❌ Project ID not found");
    return null;
  }

  const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
  const token = tokenData.data;
  console.log("✅ Expo Push Token:", token);

  if (auth.currentUser) {
    const userRef = doc(db, "users", auth.currentUser.uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      const existingToken = userSnap.data().pushToken;
      if (existingToken !== token) {
        await setDoc(userRef, { pushToken: token }, { merge: true });
        console.log("✅ Push token updated in Firestore.");
      }
    } else {
      await setDoc(userRef, { pushToken: token }, { merge: true });
      console.log("✅ New user entry created with push token.");
    }
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("critical_alerts", {
      name: "Critical Alerts",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#FF231F7C",
      sound: "default",
      enableLights: true,
      enableVibrate: true,
      showBadge: true,
    });
  }

  return token;
}

export async function handleLogin() {
  const user = auth.currentUser;
  if (!user) {
    console.log("❌ No authenticated user found.");
    return;
  }

  const userRef = doc(db, "users", user.uid);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    const existingToken = userSnap.data().pushToken;
    if (!existingToken) {
      const newToken = await registerForPushNotificationsAsync();
      if (newToken) {
        await setDoc(userRef, { pushToken: newToken }, { merge: true });
      }
    }
  } else {
    const newToken = await registerForPushNotificationsAsync();
    if (newToken) {
      await setDoc(userRef, { pushToken: newToken }, { merge: true });
    }
  }
}

export async function sendPushNotification(token: string, title: string, body: string, data: any = {}) {
  const message = {
    to: token,
    sound: "default",
    title,
    body,
    data,
    priority: "high",
    channelId: "critical_alerts",
  };

  const response = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(message),
  });

  return await response.json();
}