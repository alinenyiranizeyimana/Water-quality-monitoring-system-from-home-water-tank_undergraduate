import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Animated,
} from "react-native";
import { useRouter } from "expo-router";
import { db } from "./firebaseconfig";
import { collection, addDoc } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

export default function Feedback() {
  const [feedback, setFeedback] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const router = useRouter();
  const fadeAnim = useState(new Animated.Value(0))[0];

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();

    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setEmail(user.email || "");
      }
    });
    return () => unsubscribe();
  }, []);

  const handleSubmit = async () => {
    if (!feedback.trim() || !name.trim() || !email.trim()) {
      Alert.alert("Error", "Please fill in all fields.");
      return;
    }

    setLoading(true);

    try {
      await addDoc(collection(db, "feedback"), {
        name,
        email,
        feedback,
        rating,
        timestamp: new Date(),
      });

      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.delay(300),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start();

      Alert.alert("Thank You!", "Your feedback has been submitted.");
      setFeedback("");
      setName("");
      setRating(0);
      setLoading(false);
      router.push("/dashboard");
    } catch (error) {
      Alert.alert("Error", "Failed to submit feedback.");
      console.error("Firestore Error:", error);
      setLoading(false);
    }
  };

  const renderStars = () => {
    return [1, 2, 3, 4, 5].map((star) => (
      <TouchableOpacity
        key={star}
        activeOpacity={0.7}
        onPress={() => setRating(star)}
        onPressIn={() => setHoverRating(star)}
        onPressOut={() => setHoverRating(0)}
      >
        <Ionicons
          name={star <= (hoverRating || rating) ? "star" : "star-outline"}
          size={32}
          color={star <= (hoverRating || rating) ? "#FFD700" : "#B3E5FC"}
          style={styles.star}
        />
      </TouchableOpacity>
    ));
  };

  return (
    <LinearGradient
      colors={["#FFFFFF", "#F5F5F5", "#E0E0E0"]}
      style={styles.background}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <Animated.View style={{ opacity: fadeAnim }}>
            <View style={styles.card}>
              <Text style={styles.header}>Share Your Thoughts</Text>
              <Text style={styles.subheader}>
                We'd love to hear about your experience
              </Text>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Your Name</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your name"
                  placeholderTextColor="#90A4AE"
                  value={name}
                  onChangeText={setName}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Your Email</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter your email"
                  placeholderTextColor="#90A4AE"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>How would you rate your experience?</Text>
                <View style={styles.starContainer}>{renderStars()}</View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.label}>Your Feedback</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="What did you like? What can we improve?"
                  placeholderTextColor="#90A4AE"
                  value={feedback}
                  onChangeText={setFeedback}
                  multiline
                />
              </View>

              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={handleSubmit}
                disabled={loading}
              >
                <LinearGradient
                  colors={["#4FC3F7", "#29B6F6", "#039BE5"]}
                  style={styles.buttonGradient}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <View style={styles.buttonContent}>
                      <Text style={styles.buttonText}>SUBMIT FEEDBACK</Text>
                      <Ionicons name="send" size={18} color="#fff" />
                    </View>
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.backButton}
                onPress={() => router.push("/dashboard")}
              >
                <Ionicons name="arrow-back" size={18} color="#0288D1" />
                <Text style={styles.backButtonText}>Back to Dashboard</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: 20,
    padding: 25,
    shadowColor: "#0088CC",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#B3E5FC',
  },
  header: {
    fontSize: 28,
    fontWeight: "800",
    color: "#0277BD",
    marginBottom: 8,
    textAlign: "center",
    letterSpacing: 0.5,
  },
  subheader: {
    fontSize: 16,
    color: "#0288D1",
    marginBottom: 30,
    textAlign: "center",
    fontWeight: "500",
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    color: "#01579B",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
    marginLeft: 5,
    letterSpacing: 0.3,
  },
  input: {
    height: 50,
    borderColor: "#81D4FA",
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 15,
    backgroundColor: "rgba(179, 229, 252, 0.2)",
    color: "#006064",
    fontSize: 15,
    fontWeight: "500",
  },
  textArea: {
    height: 150,
    textAlignVertical: "top",
    paddingTop: 15,
  },
  starContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginVertical: 10,
  },
  star: {
    marginHorizontal: 5,
  },
  button: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 20,
    marginBottom: 10,
  },
  buttonGradient: {
    paddingVertical: 16,
    alignItems: "center",
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  backButton: {
    marginTop: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  backButtonText: {
    color: "#0288D1",
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
});