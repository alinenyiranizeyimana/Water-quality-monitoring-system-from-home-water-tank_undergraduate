import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, TextInput, FlatList, ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme } from './theme/themecontext';
import { getFirestore, collection, query, where, getDocs, DocumentData } from 'firebase/firestore';
import { app } from './firebaseconfig';

interface Subscription {
  id: string;
  userId: string;
  userEmail: string;
  phoneNumber: string;
  paymentId: string;
  plan: 'weekly' | 'monthly';
  amount: number;
  startDate?: Date;
  endDate?: Date;
  createdAt?: Date;
  status: 'active' | 'expired';
}

const BillingManagement = () => {
  const { darkMode, styles: themeStyles, colors } = useTheme();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filter, setFilter] = useState<'all' | 'active' | 'expired'>('all');

  const router = useRouter();
  const db = getFirestore(app);

  useEffect(() => {
    fetchSubscriptions();
  }, [filter, searchQuery]);

 const fetchSubscriptions = async () => {
  try {
    setLoading(true);
    const subscriptionsRef = collection(db, 'subscriptions');
    let q = query(subscriptionsRef);

    // Apply filters
    if (filter === 'active') {
      q = query(subscriptionsRef, where('status', '==', 'active'));
    } else if (filter === 'expired') {
      q = query(subscriptionsRef, where('status', '==', 'expired'));
    }

    const querySnapshot = await getDocs(q);
    const subsData: Subscription[] = [];

    querySnapshot.forEach((doc) => {
      const data = doc.data() as DocumentData;
      // Convert string dates to Date objects
      const startDate = data.startDate ? new Date(data.startDate) : undefined;
      const endDate = data.endDate ? new Date(data.endDate) : undefined;
      const createdAt = data.createdAt ? new Date(data.createdAt) : undefined;
      
      subsData.push({
        id: doc.id,
        userId: data.userId,
        userEmail: data.userEmail,
        phoneNumber: data.phoneNumber,
        paymentId: data.paymentId,
        plan: data.plan,
        amount: data.amount,
        startDate,
        endDate,
        createdAt,
        status: data.status
      });
    });

    // Apply search filter
    const filteredSubs = subsData.filter((sub: Subscription) => {
      const searchLower = searchQuery.toLowerCase();
      return (
        sub.userEmail?.toLowerCase().includes(searchLower) ||
        sub.phoneNumber?.includes(searchQuery) ||
        sub.plan?.toLowerCase().includes(searchLower)
      );
    });

    setSubscriptions(filteredSubs);
  } catch (error) {
    console.error("Error fetching subscriptions:", error);
    Alert.alert("Error", "Failed to load subscriptions");
  } finally {
    setLoading(false);
  }
};

  const formatDate = (date: Date | undefined): string => {
    if (!date) return 'N/A';
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderSubscriptionItem = ({ item }: { item: Subscription }) => (
    <View style={[styles.subscriptionItem, { backgroundColor: colors.card }]}>
      <View style={styles.subscriptionHeader}>
        <Text style={[styles.subscriptionEmail, { color: colors.text }]}>
          {item.userEmail}
        </Text>
        <View style={[
          styles.statusBadge,
          { backgroundColor: item.status === 'active' ? '#4CAF50' : '#F44336' }
        ]}>
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>

      <View style={styles.subscriptionDetails}>
        <View style={styles.detailRow}>
          <Icon name="phone" size={16} color={colors.text} />
          <Text style={[styles.detailText, { color: colors.text }]}>
            {item.phoneNumber}
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Icon name="calendar" size={16} color={colors.text} />
          <Text style={[styles.detailText, { color: colors.text }]}>
            {item.plan} plan ({item.amount} RWF)
          </Text>
        </View>

        <View style={styles.detailRow}>
          <Icon name="clock-outline" size={16} color={colors.text} />
          <Text style={[styles.detailText, { color: colors.text }]}>
            {formatDate(item.startDate)} - {formatDate(item.endDate)}
          </Text>
        </View>
      </View>

      {/* <TouchableOpacity
        style={[styles.viewButton, { backgroundColor: colors.primary }]}
        onPress={() => router.push({ pathname: '/subscription-details', params: { id: item.id } })}
      >
        <Text style={styles.viewButtonText}>View Details</Text>
      </TouchableOpacity> */}
    </View>
  );

  return (
    <SafeAreaView style={themeStyles.container}>
      <StatusBar style={darkMode ? 'light' : 'dark'} />

      <View >
        {/* <TouchableOpacity onPress={() => router.back()}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity> */}
        {/* <Text style={[styles.headerTitle, { color: colors.text }]}>
          Billing & Subscriptions
        </Text> */}
        {/* <View style={{ width: 24 }} /> For alignment */}

      </View>

      <View style={styles.searchContainer}>
        <TextInput
          style={[styles.searchInput, {
            backgroundColor: colors.inputBackground,
            color: colors.text,
            borderColor: colors.border
          }]}
          placeholder="Search by email, phone or plan"
          placeholderTextColor={colors.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        <Icon name="magnify" size={20} color={colors.text} style={styles.searchIcon} />
      </View>

      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[
            styles.filterButton,
            filter === 'all' && styles.activeFilter,
            { backgroundColor: filter === 'all' ? colors.primary : colors.card }
          ]}
          onPress={() => setFilter('all')}
        >
          <Text style={[
            styles.filterText,
            { color: filter === 'all' ? '#fff' : colors.text }
          ]}>
            All
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            filter === 'active' && styles.activeFilter,
            { backgroundColor: filter === 'active' ? colors.primary : colors.card }
          ]}
          onPress={() => setFilter('active')}
        >
          <Text style={[
            styles.filterText,
            { color: filter === 'active' ? '#fff' : colors.text }
          ]}>
            Active
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.filterButton,
            filter === 'expired' && styles.activeFilter,
            { backgroundColor: filter === 'expired' ? colors.primary : colors.card }
          ]}
          onPress={() => setFilter('expired')}
        >
          <Text style={[
            styles.filterText,
            { color: filter === 'expired' ? '#fff' : colors.text }
          ]}>
            Expired
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : subscriptions.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Icon name="information-outline" size={40} color={colors.textSecondary} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            No subscriptions found
          </Text>
        </View>
      ) : (
        <FlatList
          data={subscriptions}
          renderItem={renderSubscriptionItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  searchContainer: {
    position: 'relative',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
  },
  searchInput: {
    paddingHorizontal: 40,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 14,
  },
  searchIcon: {
    position: 'absolute',
    left: 12,
    top: 12,
  },
  filterContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginHorizontal: 16,
    marginBottom: 12,
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  activeFilter: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  filterText: {
    fontSize: 14,
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  subscriptionItem: {
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  subscriptionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  subscriptionEmail: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  subscriptionDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  detailText: {
    marginLeft: 8,
    fontSize: 14,
  },
  viewButton: {
    padding: 10,
    borderRadius: 6,
    alignItems: 'center',
  },
  viewButtonText: {
    color: '#fff',
    fontWeight: '500',
  },
});

export default BillingManagement;