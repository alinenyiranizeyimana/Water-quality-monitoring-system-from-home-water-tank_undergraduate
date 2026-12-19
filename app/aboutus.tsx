import React from "react";
import { View, Text, StyleSheet, ScrollView, ImageBackground, Platform } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

export default function AboutUs() {
  return (
    <ImageBackground 
      source={require('../assets/images/water-texture.jpg')} // Add your water texture image
      style={styles.background}
      blurRadius={2}
    >
      <LinearGradient
        colors={['rgba(230, 247, 255, 0.9)', 'rgba(240, 243, 245, 0.95)']}
        style={styles.overlay}
      >
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.headerContainer}>
            <Ionicons name="water" size={36} color="#0277BD" style={styles.icon} />
            <Text style={styles.header}>About WaterQTS</Text>
          </View>
          
          <View style={styles.contentCard}>
            <Text style={styles.subheader}>Our Mission</Text>
            <Text style={styles.text}>
              Welcome to WaterQTS, your premier water quality monitoring solution. We're dedicated to providing real-time insights into your water's health through advanced sensor technology that measures pH, turbidity, TDS, and other critical parameters.
            </Text>
            
            <View style={styles.divider} />
            
            <Text style={styles.subheader}>Why Water Quality Matters</Text>
            <Text style={styles.text}>
              Clean water is the foundation of health and wellness. Our team of hydro-engineers and data scientists have created an intuitive platform that transforms complex water data into actionable information for homes, businesses, and communities.
            </Text>
            
            <View style={styles.divider} />
            
            <Text style={styles.subheader}>Our Technology</Text>
            <Text style={styles.text}>
              Using IoT-enabled sensors and cloud analytics, we deliver precise water quality metrics to your mobile device. Our algorithms detect anomalies and provide recommendations to maintain optimal water conditions.
            </Text>
            
            <View style={styles.divider} />
            
            <Text style={styles.thankYou}>
              <Ionicons name="heart" size={16} color="#D32F2F" /> Thank you for trusting WaterQTS with your water quality needs <Ionicons name="heart" size={16} color="#D32F2F" />
            </Text>
          </View>
        </ScrollView>
      </LinearGradient>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    resizeMode: 'cover',
  },
  overlay: {
    flex: 1,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: 25,
    paddingVertical: 40,
  },
  headerContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  icon: {
    marginBottom: 10,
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
  subheader: {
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
    marginBottom: 25,
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(2, 136, 209, 0.3)",
    marginVertical: 20,
  },
  thankYou: {
    fontSize: 16,
    color: "#D32F2F",
    textAlign: "center",
    marginTop: 15,
    fontStyle: "italic",
  },
});