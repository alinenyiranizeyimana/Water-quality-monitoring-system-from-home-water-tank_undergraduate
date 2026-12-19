import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from './firebaseconfig';
import { collection, query, getDocs, doc, updateDoc } from 'firebase/firestore';
import { useRouter } from 'expo-router';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme } from './theme/themecontext';

type Payment = {
  id: string;
  amount: number;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
  timestamp: string;
  phoneNumber: string;
  referenceId: string;
  externalId: string;
};

const PaymentManagement = () => {
  const { styles: themeStyles, colors } = useTheme();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetchPayments();
  }, []);

  const fetchPayments = async () => {
    try {
      setRefreshing(true);
      const paymentsCollection = collection(db, 'payments');
      const q = query(paymentsCollection);
      const querySnapshot = await getDocs(q);
      
      const paymentsList: Payment[] = [];
      querySnapshot.forEach((doc) => {
        const paymentData = doc.data();
        paymentsList.push({ 
          id: doc.id,
          amount: paymentData.amount,
          status: paymentData.status || 'PENDING',
          timestamp: paymentData.timestamp,
          phoneNumber: paymentData.phoneNumber,
          referenceId: paymentData.referenceId,
          externalId: paymentData.externalId
        });
      });
      
      // Sort by timestamp (newest first)
      paymentsList.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setPayments(paymentsList);
    } catch (error) {
      console.error('Error fetching payments:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const updatePaymentStatus = async (paymentId: string, newStatus: Payment['status']) => {
    try {
      const paymentRef = doc(db, 'payments', paymentId);
      await updateDoc(paymentRef, { status: newStatus });
      fetchPayments(); // Refresh the list
    } catch (error) {
      console.error('Error updating payment:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return '#10b981';
      case 'FAILED': return '#ef4444';
      default: return '#f59e0b';
    }
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleString(); // You can customize the date format as needed
  };

  const renderPaymentItem = ({ item }: { item: Payment }) => (
    <View style={[styles.paymentItem, { backgroundColor: colors.card }]}>
      <View style={styles.paymentInfo}>
        <Text style={[styles.paymentAmount, { color: colors.text }]}>
          RWF {item.amount.toLocaleString()}
        </Text>
        <Text style={[styles.paymentDetail, { color: colors.text }]}>
          Phone: {item.phoneNumber}
        </Text>
        <Text style={[styles.paymentDetail, { color: colors.text }]}>
          Ref: {item.referenceId}
        </Text>
        <Text style={[styles.paymentDetail, { color: colors.text }]}>
          External ID: {item.externalId}
        </Text>
        <Text style={[styles.paymentDate, { color: colors.text }]}>
          {formatDate(item.timestamp)}
        </Text>
      </View>
      <View style={styles.paymentActions}>
        <TouchableOpacity 
          style={[
            styles.statusButton, 
            { backgroundColor: getStatusColor(item.status) }
          ]}
          onPress={() => {}}
        >
          <Text style={styles.statusText}>{item.status}</Text>
        </TouchableOpacity>
        {item.status === 'PENDING' && (
          <>
            <TouchableOpacity 
              style={[styles.actionButton, { backgroundColor: '#10b981' }]}
              onPress={() => updatePaymentStatus(item.id, 'COMPLETED')}
            >
              <Icon name="check" size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.actionButton, { backgroundColor: '#ef4444' }]}
              onPress={() => updatePaymentStatus(item.id, 'FAILED')}
            >
              <Icon name="close" size={20} color="#fff" />
            </TouchableOpacity>
          </>
        )}
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={[themeStyles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.text }]}> MONEY STATUS</Text>
        <View style={{ width: 24 }} />
      </View>

      <FlatList
        data={payments}
        renderItem={renderPaymentItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        refreshing={refreshing}
        onRefresh={fetchPayments}
        ListEmptyComponent={
          <Text style={[styles.emptyText, { color: colors.text }]}>
            No payments found
          </Text>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  headerTitle: {
    fontSize: 20,
    marginLeft: 8,
    fontWeight: 'bold',
  },
  listContainer: {
    padding: 16,
  },
  paymentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  paymentDetail: {
    fontSize: 14,
    marginBottom: 4,
  },
  paymentDate: {
    fontSize: 12,
    opacity: 0.7,
    marginTop: 4,
  },
  paymentActions: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  statusButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginBottom: 8,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 16,
  },
});

export default PaymentManagement;