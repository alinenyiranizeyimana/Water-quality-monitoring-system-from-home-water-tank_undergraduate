import { requestToPay } from './services/momopay';
import React, { useState } from 'react';
import { View, Text, TextInput, Button, Alert, StyleSheet, TouchableOpacity } from 'react-native';
import { db, auth } from './firebaseconfig';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { Buffer } from 'buffer';
import { onAuthStateChanged, User } from 'firebase/auth';
global.Buffer = Buffer;

const Payment = () => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [selectedPlan, setSelectedPlan] = useState<'weekly' | 'monthly' | null>(null);
  const [referenceId, setReferenceId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
    return unsubscribe;
  }, []);

  const handlePayment = async () => {
    if (!currentUser) {
      Alert.alert('Error', 'You must be logged in to make a payment.');
      return;
    }

    if (!phoneNumber || !selectedPlan) {
      Alert.alert('Error', 'Please enter phone number and select a subscription plan.');
      return;
    }

    // Format phone number to include country code if not present
    const formattedPhoneNumber = phoneNumber.startsWith('250') ? phoneNumber : `250${phoneNumber}`;
    const amount = selectedPlan === 'weekly' ? 500 : 1000;
    const externalId = `waterSub-${Date.now()}`;
    const subscriptionType = selectedPlan;
    const subscriptionDuration = selectedPlan === 'weekly' ? 7 : 30; // days

    setIsProcessing(true);

    try {
      // Initiate payment
      const response = await requestToPay(amount, formattedPhoneNumber, externalId);
      setReferenceId(response.referenceId ?? null);

      // Calculate subscription dates
      const now = new Date();
      const endDate = new Date();
      endDate.setDate(now.getDate() + subscriptionDuration);

      // Save payment to the payments collection
      const paymentRef = await addDoc(collection(db, 'payments'), {
        userId: currentUser.uid,
        userEmail: currentUser.email,
        amount,
        phoneNumber: formattedPhoneNumber, // Using the formatted phone number
        externalId,
        referenceId: response.referenceId,
        status: response.status ?? 'pending',
        timestamp: serverTimestamp(),
        type: 'subscription',
        subscriptionType,
      });

      // Save subscription to the subscriptions collection with phone number
      await addDoc(collection(db, 'subscriptions'), {
        userId: currentUser.uid,
        userEmail: currentUser.email,
        phoneNumber: formattedPhoneNumber, // Added phone number here
        paymentId: paymentRef.id,
        plan: subscriptionType,
        amount,
        startDate: serverTimestamp(),
        endDate,
        status: 'active',
        createdAt: serverTimestamp(),
      });

      Alert.alert('Success', `Your ${subscriptionType} subscription was successful!`);
    } catch (error) {
      console.error('Payment Error:', error);
      Alert.alert('Error', 'Failed to process subscription payment.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Water Subscription</Text>
      
      <Text style={styles.label}>Phone Number (Rwanda):</Text>
      <TextInput
        style={styles.input}
        placeholder="7XXXXXXXX"
        keyboardType="phone-pad"
        value={phoneNumber}
        onChangeText={setPhoneNumber}
      />

      <Text style={styles.label}>Select Subscription Plan:</Text>
      
      <View style={styles.planContainer}>
        <TouchableOpacity
          style={[styles.planButton, selectedPlan === 'weekly' && styles.selectedPlan]}
          onPress={() => setSelectedPlan('weekly')}
        >
          <Text style={styles.planText}>Weekly</Text>
          <Text style={styles.planPrice}>500 RWF</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.planButton, selectedPlan === 'monthly' && styles.selectedPlan]}
          onPress={() => setSelectedPlan('monthly')}
        >
          <Text style={styles.planText}>Monthly</Text>
          <Text style={styles.planPrice}>1000 RWF</Text>
        </TouchableOpacity>
      </View>

      <Button 
        title={isProcessing ? "Processing..." : "Subscribe Now"} 
        onPress={handlePayment} 
        disabled={isProcessing || !currentUser}
      />

      {!currentUser && (
        <Text style={styles.authWarning}>Please log in to make a payment</Text>
      )}

      {referenceId && (
        <Text style={styles.ref}>Reference ID: {referenceId}</Text>
      )}
    </View>
  );
};

export default Payment;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  label: {
    marginVertical: 8,
    fontSize: 16,
    fontWeight: '500',
  },
  input: {
    borderWidth: 1,
    borderColor: '#888',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    fontSize: 16,
  },
  ref: {
    marginTop: 20,
    fontSize: 14,
    fontStyle: 'italic',
    color: '#555',
    textAlign: 'center',
  },
  planContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  planButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 15,
    marginHorizontal: 5,
    alignItems: 'center',
  },
  selectedPlan: {
    borderColor: '#4CAF50',
    backgroundColor: '#E8F5E9',
  },
  planText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  planPrice: {
    fontSize: 14,
    color: '#4CAF50',
    marginTop: 5,
  },
  authWarning: {
    marginTop: 10,
    color: 'red',
    textAlign: 'center',
  },
});