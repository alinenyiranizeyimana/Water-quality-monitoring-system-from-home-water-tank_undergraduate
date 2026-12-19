import React from "react";
import { View, Text, StyleSheet, ScrollView, Platform } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

export default function Privacy() {
  return (
    <LinearGradient
      colors={["#FFFFFF", "#F5F5F5", "#E0E0E0"]}
      style={styles.background}
    >
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerContainer}>
          <Ionicons name="lock-closed" size={36} color="#0277BD" style={styles.icon} />
          <Text style={styles.header}>Privacy Policy</Text>
        </View>
        
        <View style={styles.contentCard}>
          <Text style={styles.text}>
            At WaterQTS, we are committed to protecting your privacy like clear water. This Privacy Policy explains how we collect, use, and safeguard your personal information while you monitor your water quality.
          </Text>
          
          <View style={styles.divider} />
          
          <Text style={styles.subHeader}>Information We Collect</Text>
          <Text style={styles.text}>
            We collect information you provide directly (email, water quality data) and automatically (device info, usage patterns). This helps us maintain the purity of your experience as we maintain water purity.
          </Text>
          
          <View style={styles.divider} />
          
          <Text style={styles.subHeader}>How We Use Your Information</Text>
          <Text style={styles.text}>
            Your data flows only to improve your app experience. We never sell your personal data to third parties - keeping your information as contained as water in a sealed vessel.
          </Text>
          
          <View style={styles.divider} />
          
          <Text style={styles.subHeader}>Data Security</Text>
          <Text style={styles.text}>
            We protect your data with encryption and secure storage, like multiple filtration stages. While no system is 100% secure, we implement industry-standard measures to keep your information safe.
          </Text>
          
          <View style={styles.divider} />
          
          <Text style={styles.text}>
            By using WaterQTS, you consent to our privacy practices as outlined in this policy. We may update this policy periodically - we'll notify you of significant changes.
          </Text>
          
          <View style={styles.contact}>
            <Text style={styles.contactText}>
              <Ionicons name="mail" size={16} color="#0288D1" /> privacy@waterqts.com
            </Text>
          </View>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 25,
    paddingVertical: 40,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 25,
  },
  icon: {
    marginBottom: 12,
  },
  header: {
    fontSize: 32,
    fontWeight: "800",
    color: "#01579B",
    textAlign: "center",
    fontFamily: Platform.select({
      ios: 'Georgia',
      android: 'serif'
    }),
    letterSpacing: 0.5,
  },
  contentCard: {
    backgroundColor: "rgba(255, 255, 255, 0.85)",
    borderRadius: 20,
    padding: 25,
    shadowColor: "#0088CC",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 10,
    borderWidth: 1,
    borderColor: 'rgba(179, 229, 252, 0.7)',
  },
  subHeader: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0288D1",
    marginBottom: 15,
    letterSpacing: 0.3,
  },
  text: {
    fontSize: 16,
    color: "black",
    lineHeight: 24,
    textAlign: "left",
    marginBottom: 20,
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(2, 136, 209, 0.3)",
    marginVertical: 20,
  },
  contact: {
    marginTop: 25,
    alignItems: 'center',
  },
  contactText: {
    fontSize: 16,
    color: "#0288D1",
    fontWeight: '600',
  },
});