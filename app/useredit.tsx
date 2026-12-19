"use client"

import { useState, useEffect } from "react"
import { View, Text, StyleSheet, TouchableOpacity, TextInput, Alert, ActivityIndicator } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
// import { ChevronLeft } from "lucide-react-native"
import { doc, getDoc, updateDoc } from "firebase/firestore"
import { db } from "./firebaseconfig"
import { useRouter, useLocalSearchParams } from "expo-router"
import { useTheme } from "./theme/themecontext"

export default function EditUser() {
  const { colors, darkMode } = useTheme()
  const { id } = useLocalSearchParams()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [contact, setContact] = useState("")
  const [address, setAddress] = useState("")
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [updating, setUpdating] = useState(false)

  const router= useRouter()
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const userDoc = await getDoc(doc(db, "users", id as string))
        if (userDoc.exists()) {
          const userData = userDoc.data()
          setName(userData.name)
          setEmail(userData.email)
          setContact(userData.contact || "")
          setAddress(userData.address || "")
          setIsAdmin(userData.isAdmin || false)
        }
      } catch (error) {
        Alert.alert("Error", "Failed to fetch user data")
      } finally {
        setLoading(false)
      }
    }

    fetchUserData()
  }, [id])

  const handleUpdate = async () => {
    if (!name || !email) {
      Alert.alert("Error", "Name and email are required")
      return
    }

    setUpdating(true)
    
    try {
      await Promise.all([
        updateDoc(doc(db, "users", id as string), {
          name,
          email,
          contact,
          address,
          isAdmin,
          updatedAt: new Date()
        }),
        new Promise(resolve => setTimeout(resolve, 50))
      ]);
      
      Alert.alert("Success", "User updated successfully")
      router.replace('/usermanagement')
    } catch (error) {
      Alert.alert("Error", "Failed to update user")
      console.error("Update error:", error)
    } finally {
      setUpdating(false)
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.loadingText, { color: colors.text }]}>Loading user data...</Text>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>

  
      <View style={styles.formContainer}>
        <View style={styles.inputContainer}>
          <Text style={[styles.label, { color: colors.text }]}>Full Name</Text>
          <TextInput
            style={[styles.input, { 
              backgroundColor: colors.card,
              borderColor: colors.border,
              color: colors.text
            }]}
            value={name}
            onChangeText={setName}
            placeholder="Enter full name"
            placeholderTextColor={darkMode ? "#94a3b8" : "#64748b"}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={[styles.label, { color: colors.text }]}>Email</Text>
          <TextInput
            style={[styles.input, { 
              backgroundColor: colors.card,
              borderColor: colors.border,
              color: darkMode ? "#94a3b8" : colors.text
            }]}
            value={email}
            onChangeText={setEmail}
            placeholder="Enter email"
            keyboardType="email-address"
            editable={false}
            placeholderTextColor={darkMode ? "#94a3b8" : "#64748b"}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={[styles.label, { color: colors.text }]}>Contact Number</Text>
          <TextInput
            style={[styles.input, { 
              backgroundColor: colors.card,
              borderColor: colors.border,
              color: colors.text
            }]}
            value={contact}
            onChangeText={setContact}
            placeholder="Enter contact number"
            keyboardType="phone-pad"
            placeholderTextColor={darkMode ? "#94a3b8" : "#64748b"}
          />
        </View>

        <View style={styles.inputContainer}>
          <Text style={[styles.label, { color: colors.text }]}>Address</Text>
          <TextInput
            style={[styles.input, { 
              backgroundColor: colors.card,
              borderColor: colors.border,
              color: colors.text,
              minHeight: 80,
              textAlignVertical: 'top'
            }]}
            value={address}
            onChangeText={setAddress}
            placeholder="Enter address"
            multiline
            placeholderTextColor={darkMode ? "#94a3b8" : "#64748b"}
          />
        </View>

        <View style={styles.checkboxContainer}>
          <TouchableOpacity
            style={[
              styles.checkbox, 
              { borderColor: colors.primary },
              isAdmin && { backgroundColor: colors.primary }
            ]}
            onPress={() => setIsAdmin(!isAdmin)}
          >
            {isAdmin && <Text style={styles.checkboxText}>✓</Text>}
          </TouchableOpacity>
          <Text style={[styles.checkboxLabel, { color: colors.text }]}>Admin User</Text>
        </View>

        <TouchableOpacity 
          style={[
            styles.updateButton, 
            { backgroundColor: colors.primary },
            updating && styles.updateButtonDisabled
          ]} 
          onPress={handleUpdate}
          disabled={updating}
        >
          {updating ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.updateButtonText}>Update User</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 10,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
  },
  formContainer: {
    padding: 20,
  },
  inputContainer: {
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: "500",
    marginBottom: 5,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  checkboxContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderWidth: 1,
    borderRadius: 4,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  checkboxText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  checkboxLabel: {
    fontSize: 16,
  },
  updateButton: {
    padding: 15,
    borderRadius: 8,
    alignItems: "center",
  },
  updateButtonDisabled: {
    opacity: 0.7,
  },
  updateButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
})