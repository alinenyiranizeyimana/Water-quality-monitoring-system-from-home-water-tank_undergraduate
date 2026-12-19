"use client";

import { useState, useEffect } from "react";
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Alert } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Icon from "react-native-vector-icons/MaterialCommunityIcons"; // Import MaterialCommunityIcons
import { collection, onSnapshot, deleteDoc, doc } from "firebase/firestore";
import { db } from "./firebaseconfig";
import { useRouter } from "expo-router";
import { useTheme } from "./theme/themecontext";

type User = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  isAdmin?: boolean;
};

export default function UserManagement() {
  const { colors, styles: themeStyles, darkMode } = useTheme();
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const router = useRouter();

  // Fetch users from Firebase
  useEffect(() => {
    const usersRef = collection(db, "users");
    const unsubscribe = onSnapshot(usersRef, (snapshot) => {
      const usersData: User[] = [];
      snapshot.forEach((doc) => {
        const userData = doc.data();
        usersData.push({
          id: doc.id,
          name: userData.name || userData.email.split("@")[0],
          email: userData.email,
          createdAt: new Date(userData.createdAt?.toDate()).toLocaleDateString(),
          isAdmin: userData.isAdmin || false,
        });
      });
      setUsers(usersData);
      setFilteredUsers(usersData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleSearch = (text: string) => {
    setSearchQuery(text);
    if (text.trim() === "") {
      setFilteredUsers(users);
    } else {
      const filtered = users.filter(
        (user) =>
          user.name.toLowerCase().includes(text.toLowerCase()) ||
          user.email.toLowerCase().includes(text.toLowerCase())
      );
      setFilteredUsers(filtered);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    Alert.alert("Delete User", "Are you sure you want to delete this user?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteDoc(doc(db, "users", userId));
          } catch (error) {
            Alert.alert("Error", "Failed to delete user");
            console.error("Delete error:", error);
          }
        },
      },
    ]);
  };

  const handleEditUser = (userId: string) => {
    router.push(`/useredit?id=${userId}`);
  };

  const renderUserItem = ({ item }: { item: User }) => (
    <View style={[styles.userCard, { backgroundColor: colors.card }]}>
      <View style={styles.userInfo}>
        <View
          style={[
            styles.userAvatar,
            item.isAdmin && styles.adminAvatar,
            { backgroundColor: item.isAdmin ? colors.primary : "#E6F2FF" },
          ]}
        >
          <Icon name="account" size={20} color={item.isAdmin ? "#fff" : colors.primary} />
        </View>
        <View style={styles.userDetails}>
          <View style={styles.nameRow}>
            <Text style={[styles.userName, { color: colors.text }]}>{item.name}</Text>
            {item.isAdmin && (
              <View style={[styles.adminBadge, { backgroundColor: colors.primary }]}>
                <Icon name="shield-check" size={12} color="#fff" />
              </View>
            )}
          </View>
          <View style={styles.userMeta}>
            <Icon name="email" size={12} color={colors.text} />
            <Text style={[styles.userMetaText, { color: colors.text }]}>{item.email}</Text>
          </View>
          <View style={styles.userMeta}>
            <Icon name="calendar" size={12} color={colors.text} />
            <Text style={[styles.userMetaText, { color: colors.text }]}>
              Joined: {item.createdAt}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.actionsContainer}>
        <TouchableOpacity style={styles.actionButton} onPress={() => handleEditUser(item.id)}>
          <Icon name="pencil" size={18} color={colors.text} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={() => handleDeleteUser(item.id)}>
          <Icon name="trash-can" size={18} color="#ef4444" />
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.text }}>Loading users...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.searchContainer, { backgroundColor: colors.card }]}>
        <View style={[styles.searchBar, { backgroundColor: darkMode ? colors.border : "#F0F3FA" }]}>
          <Icon name="magnify" size={20} color={colors.text} style={styles.searchIcon} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search users..."
            placeholderTextColor={colors.text}
            value={searchQuery}
            onChangeText={handleSearch}
          />
        </View>
      </View>

      <FlatList
        data={filteredUsers}
        renderItem={renderUserItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: colors.text }]}>
              {searchQuery ? "No matching users found" : "No users registered"}
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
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
  searchContainer: {
    padding: 15,
    borderBottomWidth: 1,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 8,
    paddingHorizontal: 10,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    height: 40,
    fontSize: 14,
  },
  listContainer: {
    padding: 15,
  },
  userCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  userInfo: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  adminAvatar: {},
  userDetails: {
    flex: 1,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  userName: {
    fontSize: 16,
    fontWeight: "bold",
    marginBottom: 4,
  },
  adminBadge: {
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 2,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  userMeta: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
  },
  userMetaText: {
    fontSize: 12,
    marginLeft: 5,
  },
  actionsContainer: {
    flexDirection: "row",
    gap: 8,
  },
  actionButton: {
    padding: 6,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 50,
  },
  emptyText: {
    fontSize: 16,
  },
})