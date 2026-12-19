import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTheme } from './theme/themecontext';
import { getAuth } from 'firebase/auth';
import { getFirestore, collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';

type User = {
  id: string;
  email: string;
  role?: string;
  isAdmin?: boolean;
  isEditor?: boolean;
  isViewer?: boolean;
};

const UserPermissions = () => {
  const { darkMode, styles: themeStyles, colors } = useTheme();
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const auth = getAuth();
      const db = getFirestore();

      const q = query(collection(db, "users"));
      const querySnapshot = await getDocs(q);
      
      const usersList: User[] = [];
      querySnapshot.forEach((doc) => {
        usersList.push({ 
          id: doc.id, 
          email: doc.data().email || '',
          role: doc.data().role,
          isAdmin: doc.data().isAdmin || false,
          isEditor: doc.data().isEditor || false,
          isViewer: doc.data().isViewer || false
        });
      });
      
      setUsers(usersList);
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  };

  const togglePermission = async (userId: string, permission: keyof User) => {
    try {
      const db = getFirestore();
      const userRef = doc(db, "users", userId);

      const userToUpdate = users.find(u => u.id === userId);
      if (!userToUpdate) return;
      
      await updateDoc(userRef, {
        [permission]: !userToUpdate[permission]
      });
      
      fetchUsers(); // Refresh the list
    } catch (error) {
      console.error("Error updating permission:", error);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[themeStyles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ color: colors.text }}>Loading users...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={themeStyles.container}>
      <StatusBar style={darkMode ? 'light' : 'dark'} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Icon name="arrow-left" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>User Permissions</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.scrollView}>
        {users.length > 0 ? (
          users.map((user) => (
            <View key={user.id} style={[styles.userCard, { backgroundColor: colors.card }]}>
              <View style={styles.userInfo}>
                <Text style={[styles.userName, { color: colors.text }]}>{user.email}</Text>
                <Text style={[styles.userRole, { color: colors.textSecondary }]}>
                  {user.role || 'User'}
                </Text>
              </View>

              <View style={styles.permissions}>
                <View style={styles.permissionItem}>
                  <Text style={[styles.permissionLabel, { color: colors.text }]}>Admin</Text>
                  <Switch
                    value={user.isAdmin || false}
                    onValueChange={() => togglePermission(user.id, 'isAdmin')}
                    trackColor={{ false: "#e5e7eb", true: "#0891b2" }}
                    thumbColor={darkMode ? "#f8fafc" : "#f8fafc"}
                  />
                </View>

                <View style={styles.permissionItem}>
                  <Text style={[styles.permissionLabel, { color: colors.text }]}>Editor</Text>
                  <Switch
                    value={user.isEditor || false}
                    onValueChange={() => togglePermission(user.id, 'isEditor')}
                    trackColor={{ false: "#e5e7eb", true: "#0891b2" }}
                    thumbColor={darkMode ? "#f8fafc" : "#f8fafc"}
                  />
                </View>

                <View style={styles.permissionItem}>
                  <Text style={[styles.permissionLabel, { color: colors.text }]}>Viewer</Text>
                  <Switch
                    value={user.isViewer || false}
                    onValueChange={() => togglePermission(user.id, 'isViewer')}
                    trackColor={{ false: "#e5e7eb", true: "#0891b2" }}
                    thumbColor={darkMode ? "#f8fafc" : "#f8fafc"}
                  />
                </View>
              </View>
            </View>
          ))
        ) : (
          <Text style={{ color: colors.text, textAlign: 'center', marginTop: 20 }}>
            No users found
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  userCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  userInfo: {
    marginBottom: 16,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  userRole: {
    fontSize: 14,
  },
  permissions: {
    marginTop: 8,
  },
  permissionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  permissionLabel: {
    fontSize: 15,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default UserPermissions;