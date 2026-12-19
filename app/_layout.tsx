import { useRouter} from "expo-router";
import { Stack } from "expo-router"
import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Modal, Pressable } from "react-native";
import { getAuth, signOut, onAuthStateChanged } from "firebase/auth";
import { getFirestore, doc, getDoc } from "firebase/firestore";
import Icon from "react-native-vector-icons/Feather";


// Import Screens

import Home from "./index";
import Login from "./login";

import Register from "./register";
import Dashboard from "./dashboard";
import Feedback from "./feedbackScreen";
import ResetPassword from "./resetpassword";
import Settings from "./setting";
import AboutUs from "./aboutus";
import Privacy from "./privacy";
import ChatMessage from "./chatmessage";
import AdminChat from "./admin";
import AdminDashboard from "./admindashboard";
import EditUser from "./useredit";
import UserManagement from "./usermanagement";
import AdminSetting from "./adminsetting";
import Profile from "./adminprofile";
import Payment from "./payment";
import PaymentManagement from "./paymentmanagement";
import { ThemeProvider } from './theme/themecontext';
import UpdateEmailScreen from './emailupdate';
import UserPermissions from './userpermission';
import BillingManagement from './subscriptionmgt'; 

export default function RootLayout() {


 const router = useRouter();

 const handleLogout = async () => {
    const auth = getAuth();
    try {
      await signOut(auth);
      router.push("/login"); // Redirect to login page on logout
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
   <ThemeProvider>
      
    <Stack>
      <Stack.Screen name="index" options={{ title: "Home" }} />
      <Stack.Screen name="register" options={{ title: "Register" }} />
      <Stack.Screen name="login" options={{ title: "Login" }} />
      <Stack.Screen
        name="dashboard"
        options={{
          title: "Dashboard",
          headerTitle: () => <DashboardHeader handleLogout={handleLogout} />,
        }}
      />
      <Stack.Screen name="feedbackScreen" options={{ title: "Feedback" }} />
      <Stack.Screen name="resetpassword" options={{ title: "ResetPassword" }} />
      <Stack.Screen name="setting" options={{ title: "Settings" }} />
      <Stack.Screen name="aboutus" options={{ title: "AboutUs" }} />
      <Stack.Screen name="privacy" options={{ title: "Privacy" }} />
      <Stack.Screen name="chatmessage" options={{ title: "ChatMessage" }} />
      <Stack.Screen name="admin" options={{ title: "AdminChat" }} />

      <Stack.Screen name="admindashboard"  options={{
          title: "Dashboard",
          headerTitle: () => <AdminDashboardHeader handleLogout={handleLogout} />,
        }} />
      

       <Stack.Screen name="useredit" options={{ title: "EditUser" }} />
        <Stack.Screen name="usermanagement" options={{ title: "UserManagement" }} />
        <Stack.Screen name="adminsetting" options={{ title: "AdminSetting" }} />
        <Stack.Screen name="adminprofile" options={{ title: "Profile" }} />
        
        <Stack.Screen name="payment" options={{ title: "Payment" }} />
         <Stack.Screen name="paymentmanagement" options={{ title: "PaymentManagement" }} />
        <Stack.Screen name="emailupdate" options={{ title: "Update Email" }} />
        <Stack.Screen name="userpermission" options={{ title: "User Permission" }} />
        <Stack.Screen name="subscriptionmgt" options={{ title: "Subscription Management" }} />
     </Stack>
      
    </ThemeProvider>
  );
}

// Header Component for Dashboard
function DashboardHeader({ handleLogout }: { handleLogout: () => void }) {
  const router = useRouter();
  const [modalVisible, setModalVisible] = useState(false);

  const openMenu = () => setModalVisible(true);
  const closeMenu = () => setModalVisible(false);

  return (
    <View style={styles.titleContainer}>
      <Text style={styles.titleText}>Dashboard</Text>
      <TouchableOpacity onPress={openMenu}>
        <Icon name="more-vertical" size={24} color="black" style={styles.icon} />
      </TouchableOpacity>

      {/* Dropdown Menu */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeMenu}
      >
        <Pressable style={styles.modalOverlay} onPress={closeMenu}>
          <Pressable style={styles.menuContainer} onPress={(e) => e.stopPropagation()}>
            <TouchableOpacity style={styles.menuItem} onPress={() => router.push("/setting")}>
              <Text style={styles.menuItemText}>Settings</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={() => router.push("/feedbackScreen")}>
              <Text style={styles.menuItemText}>Feedback</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.menuItem} onPress={() => router.push("/payment")}>
              <Text style={styles.menuItemText}>Payment</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
              <Text style={styles.menuItemText}>Logout</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}


function AdminDashboardHeader({ handleLogout }: { handleLogout: () => void }) {
  const router = useRouter();
  const [modalVisible, setModalVisible] = useState(false);

  const openMenu = () => setModalVisible(true);
  const closeMenu = () => setModalVisible(false);

  return (
    <View style={styles.titleContainer}>
      <Text style={styles.titleText}>Admin Dashboard</Text>
      <TouchableOpacity onPress={openMenu}>
        <Icon name="more-vertical" size={24} color="black" style={styles.icon} />
      </TouchableOpacity>

      {/* Dropdown Menu */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeMenu}
      >
        <Pressable style={styles.modalOverlay} onPress={closeMenu}>
          <Pressable style={styles.menuContainer} onPress={(e) => e.stopPropagation()}>
            <TouchableOpacity style={styles.menuItem} onPress={() => router.push("/adminsetting")}>
              <Text style={styles.menuItemText}>Settings</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={() => router.push("./admin")}>
              <Text style={styles.menuItemText}>AdminChat</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
              <Text style={styles.menuItemText}>Logout</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

// Styles
const styles = StyleSheet.create({
    titleContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between", 
    width: "100%", 
  },
  titleText: {
    fontSize: 18,
    fontWeight: "bold",
    
  },
  icon: {
    width: 24,
    height: 24,
    marginLeft:4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.3)",
    justifyContent: "flex-start",
    alignItems: "flex-end",
    paddingTop: 60,
    paddingRight: 20,
  },
  menuContainer: {
    width: 200,
    backgroundColor: "#222",
    borderRadius: 6,
    paddingVertical: 8,
    elevation: 5,
  },
  menuItem: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  menuItemText: {
    fontSize: 14,
    color: "#fff",
  },
});