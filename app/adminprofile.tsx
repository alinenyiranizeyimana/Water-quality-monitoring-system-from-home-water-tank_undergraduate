import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Alert, ScrollView, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import * as FileSystem from 'expo-file-system';
import { getAuth } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc } from 'firebase/firestore';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import * as ImagePicker from 'expo-image-picker';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { useTheme } from './theme/themecontext';
import { LinearGradient } from 'expo-linear-gradient';

interface UserData {
  name: string;
  email: string;
  phone: string;
  joinDate: string;
  isAdmin: boolean;
  profileImage: string | null;
  twoFactorEnabled: boolean;
}

const Profile = () => {
  const { colors, darkMode } = useTheme();
  const [userData, setUserData] = useState<UserData>({
    name: '',
    email: '',
    phone: '',
    joinDate: '',
    isAdmin: false,
    profileImage: null,
    twoFactorEnabled: false,
  });
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const router = useRouter();
 const theme = {
    primary: colors.primary,
    secondary: darkMode ? '#2874A6' : '#5DADE2',
    accent: darkMode ? '#117A65' : '#1ABC9C',
    background: colors.background,
    card: colors.card,
    text: colors.text,
    border: colors.border,
  };


  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const auth = getAuth();
        const user = auth.currentUser;

        if (user) {
          const db = getFirestore();
          const userRef = doc(db, 'users', user.uid);
          const docSnap = await getDoc(userRef);

          if (docSnap.exists()) {
            const data = docSnap.data();
            setUserData({
              name: data.name || user.displayName || 'No Name',
              email: user.email || 'No Email',
              phone: data.contact || 'Not provided',
              joinDate: new Date(data.createdAt?.toDate() || user.metadata.creationTime || Date.now()).toLocaleDateString(),
              isAdmin: data.isAdmin || false,
              profileImage: data.profileImage || null,
              twoFactorEnabled: data.twoFactorEnabled || false,
            });
          }
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, []);

  const handleImageUpload = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (permissionResult.granted === false) {
        Alert.alert('Permission required', 'Permission to access camera roll is required!');
        return;
      }

      const pickerResult = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
      });

      if (!pickerResult.canceled && pickerResult.assets && pickerResult.assets[0].uri) {
        setUploading(true);
        const uri = pickerResult.assets[0].uri;
        
        const base64 = await FileSystem.readAsStringAsync(uri, {
          encoding: FileSystem.EncodingType.Base64,
        });
        
        const base64Image = `data:image/jpeg;base64,${base64}`;

        const auth = getAuth();
        const user = auth.currentUser;
        if (!user) return;

        const db = getFirestore();
        await setDoc(
          doc(db, 'users', user.uid),
          { profileImage: base64Image },
          { merge: true }
        );

        setUserData(prev => ({ ...prev, profileImage: base64Image }));
      }
    } catch (error) {
      console.error('Error uploading image:', error);
      Alert.alert('Error', 'Failed to upload image. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      const auth = getAuth();
      await auth.signOut();
      router.replace('/login');
    } catch (error) {
      console.error('Error signing out:', error);
      Alert.alert('Error', 'Failed to sign out. Please try again.');
    }
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={{ color: theme.text, marginTop: 10 }}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.background }]}
      contentContainerStyle={styles.contentContainer}
    >
      <LinearGradient
        colors={darkMode ? 
          ['#0B2C40', '#154360', '#1A5276'] : 
          ['#AED6F1', '#5DADE2', '#2E86C1']}
        style={styles.headerGradient}
      >
        <View style={styles.profileSection}>
          <TouchableOpacity
            style={styles.profileImageContainer}
            onPress={handleImageUpload}
            disabled={uploading}
          >
            {userData.profileImage ? (
              <Image source={{ uri: userData.profileImage }} style={styles.profileImage} />
            ) : (
              <View style={[styles.profileImagePlaceholder, { backgroundColor: theme.secondary }]}>
                <Icon name="account" size={48} color="#fff" />
              </View>
            )}
            {uploading && (
              <View style={styles.uploadOverlay}>
                <ActivityIndicator color="#FFFFFF" />
              </View>
            )}
            <View style={styles.editIconContainer}>
              <Icon name="pencil" size={16} color="#fff" />
            </View>
          </TouchableOpacity>

          <Text style={[styles.userName, { color: '#FFFFFF' }]}>{userData.name}</Text>
          {userData.isAdmin && (
            <View style={[styles.adminBadge, { backgroundColor: darkMode ? '#117A65' : '#1ABC9C' }]}>
              <Icon name="shield-account" size={12} color="#fff" style={{ marginRight: 4 }} />
              <Text style={styles.adminBadgeText}>ADMIN</Text>
            </View>
          )}
        </View>
      </LinearGradient>

      <View style={[styles.infoSectionContainer]}>
        <View style={[styles.infoSection, { backgroundColor: theme.card }]}>
          <View style={styles.infoItem}>
            <Icon name="email-outline" size={22} color={theme.accent} />
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoLabel, { color: theme.text, opacity: 0.7 }]}>Email Address</Text>
              <Text style={[styles.infoValue, { color: theme.text }]}>{userData.email}</Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          <View style={styles.infoItem}>
            <Icon name="phone-outline" size={22} color={theme.accent} />
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoLabel, { color: theme.text, opacity: 0.7 }]}>Phone Number</Text>
              <Text style={[styles.infoValue, { color: theme.text }]}>{userData.phone}</Text>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          <View style={styles.infoItem}>
            <Icon name="calendar-outline" size={22} color={theme.accent} />
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoLabel, { color: theme.text, opacity: 0.7 }]}>Member Since</Text>
              <Text style={[styles.infoValue, { color: theme.text }]}>{userData.joinDate}</Text>
            </View>
          </View>
        </View>

        <View style={[styles.infoSection, { backgroundColor: theme.card, marginTop: 16 }]}>
          <View style={styles.sectionHeader}>
            <Icon name="security" size={18} color={theme.accent} />
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Security Settings</Text>
          </View>

          <View style={[styles.divider, { backgroundColor: theme.border }]} />

          <TouchableOpacity 
            style={styles.infoItem} 
            onPress={() => router.push('/resetpassword')}
            activeOpacity={0.7}
          >
            <Icon name="lock-outline" size={22} color={theme.accent} />
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoLabel, { color: theme.text, opacity: 0.7 }]}>Password</Text>
              <Text style={[styles.infoValue, { color: theme.text }]}>Change Password</Text>
            </View>
            <Icon name="chevron-right" size={22} color={theme.secondary} />
          </TouchableOpacity>
          
          <View style={[styles.divider, { backgroundColor: theme.border }]} />
          
          <TouchableOpacity 
            style={styles.infoItem}
            onPress={() => router.push('/twofactorauth')}
            activeOpacity={0.7}
          >
            <Icon name="two-factor-authentication" size={22} color={theme.accent} />
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoLabel, { color: theme.text, opacity: 0.7 }]}>Two-Factor Authentication</Text>
              <Text style={[styles.infoValue, { color: theme.text }]}>
                {userData.twoFactorEnabled ? 'Enabled' : 'Not Enabled'}
              </Text>
            </View>
            <Icon name="chevron-right" size={22} color={theme.secondary} />
          </TouchableOpacity>
        </View>
      </View>
      
      <TouchableOpacity 
        style={[styles.logoutButton, { backgroundColor: darkMode ? '#154360' : '#D4E6F1', borderColor: theme.border }]}
        onPress={handleSignOut}
        activeOpacity={0.7}
      >
        <Icon name="logout-variant" size={20} color={theme.text} />
        <Text style={[styles.logoutText, { color: theme.text }]}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerGradient: {
    paddingTop: 20,
    paddingBottom: 30,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  profileSection: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  profileImageContainer: {
    marginBottom: 16,
    position: 'relative',
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.8)',
  },
  profileImagePlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.8)',
  },
  uploadOverlay: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editIconContainer: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#1ABC9C',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: 'white',
  },
  userName: {
    fontSize: 24,
    fontWeight: '600',
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  adminBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  adminBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  infoSectionContainer: {
    marginTop: -20,
    paddingHorizontal: 16,
    zIndex: 10,
  },
  infoSection: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  infoTextContainer: {
    flex: 1,
    marginLeft: 16,
  },
  infoLabel: {
    fontSize: 13,
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '500',
  },
  divider: {
    height: 1,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 16,
    marginTop: 24,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  logoutText: {
    fontWeight: '500',
    marginLeft: 8,
  },
});

export default  Profile;