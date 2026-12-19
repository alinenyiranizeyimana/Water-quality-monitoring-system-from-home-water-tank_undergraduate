import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Dimensions, Alert as RNAlert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { auth, db, database } from './firebaseconfig';
import { 
  collection, 
  query, 
  getDocs, 
  onSnapshot,
  doc,
  getDoc
} from 'firebase/firestore';
import { getAuth, signOut } from 'firebase/auth';
import { useRouter } from 'expo-router';
import { ref, get } from 'firebase/database';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { Svg, Circle, Polygon, Text as SvgText, G, Line } from 'react-native-svg';
import { useTheme } from './theme/themecontext';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as XLSX from 'xlsx';
import * as RNFS from 'react-native-fs';
import { zip } from 'react-native-zip-archive';

const screenWidth = Dimensions.get("window").width;

type User = {
  id: string;
  email: string;
  lastLogin?: string;
  isAdmin?: boolean;
  waterLevel?: number;
};

// Changed from Alert to SystemAlert to avoid naming conflict
type SystemAlert = {
  id: string;
  message: string;
  severity: 'critical' | 'high' | 'medium' | 'normal';
  timestamp: string;
  resolved: boolean;
  type: 'water_quality' | 'water_level';
};

type AverageMetrics = {
  ph: number;
  tds: number;
  turbidity: number;
  level: number;
};

const AdminDashboard = () => {
  const { styles: themeStyles, colors, darkMode } = useTheme();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [exportLoading, setExportLoading] = useState(false);
  const [alerts, setAlerts] = useState<SystemAlert[]>([]); // Updated to use SystemAlert
  const [waterData, setWaterData] = useState<Record<string, any>>({});
  const [totalPayments, setTotalPayments] = useState<number>(0);
  const router = useRouter();

  useEffect(() => {
    fetchUsers();
    setupRealTimeListeners();
    fetchTotalPayments();
  }, []);

  const fetchUsers = async () => {
    try {
      const usersCollection = collection(db, 'users');
      const q = query(usersCollection);
      const querySnapshot = await getDocs(q);
      
      const usersList: User[] = [];
      querySnapshot.forEach((doc) => {
        const userData = doc.data();
        usersList.push({ 
          id: doc.id, 
          email: userData.email || 'No email',
          lastLogin: userData.lastLogin,
          isAdmin: userData.isAdmin || false,
          waterLevel: userData.waterLevel || 50
        });
      });
      
      setUsers(usersList);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching users:', error);
      setLoading(false);
    }
  };

  const fetchTotalPayments = async () => {
    try {
      const paymentsCollection = collection(db, 'payments');
      const q = query(paymentsCollection);
      const querySnapshot = await getDocs(q);
      
      let total = 0;
      querySnapshot.forEach((doc) => {
        const paymentData = doc.data();
        if (paymentData.status === 'COMPLETED') {
          total += paymentData.amount || 0;
        }
      });
      
      setTotalPayments(total);
    } catch (error) {
      console.error('Error fetching payments:', error);
    }
  };

  const setupRealTimeListeners = () => {
    const waterDataRef = collection(db, 'water_data');
    const unsubscribe = onSnapshot(waterDataRef, (snapshot) => {
      const newData: Record<string, any> = {};
      snapshot.forEach((doc) => {
        newData[doc.id] = doc.data();
      });
      setWaterData(newData);
    });
    return unsubscribe;
  };

  const getAverageMetrics = (): AverageMetrics => {
    const userIDs = Object.keys(waterData);
    if (userIDs.length === 0) {
      return {
        ph: 7.0,
        tds: 125,
        turbidity: 0.5,
        level: 50
      };
    }

    const sums = userIDs.reduce((acc, userId) => {
      const userData = waterData[userId];
      return {
        ph: acc.ph + (userData?.ph?.[6] || 7.0),
        tds: acc.tds + (userData?.tds?.[6] || 125),
        turbidity: acc.turbidity + (userData?.turbidity?.[6] || 0.5),
        level: acc.level + (userData?.levels?.[6] || 50)
      };
    }, { ph: 0, tds: 0, turbidity: 0, level: 0 });

    return {
      ph: parseFloat((sums.ph / userIDs.length).toFixed(2)),
      tds: parseFloat((sums.tds / userIDs.length).toFixed(0)),
      turbidity: parseFloat((sums.turbidity / userIDs.length).toFixed(2)),
      level: parseFloat((sums.level / userIDs.length).toFixed(0))
    };
  };



const exportAllData = async () => {
  try {
    setExportLoading(true);
    
    const folderUri = FileSystem.documentDirectory + 'water_data_exports/';
    await FileSystem.makeDirectoryAsync(folderUri, { intermediates: true });
    
    // Create separate workbooks
    const wbTurbidity = XLSX.utils.book_new();
    const wbWaterLevel = XLSX.utils.book_new();
    
    for (const user of users) {
      try {
        const userRef = ref(database, `users/${user.id}/waterParameter`);
        const snapshot = await get(userRef);
        const userWaterData = snapshot.val();
        
        if (!userWaterData) continue;
        
        // Process turbidity data
        const turbidityData = Object.entries(userWaterData.turbidity || {})
          .map(([timestamp, value]) => ({
            Timestamp: timestamp,
            Turbidity: value
          }));
        
        // Process water level data
        const waterLevelData = Object.entries(userWaterData.waterlevel || {})
          .map(([timestamp, value]) => ({
            Timestamp: timestamp,
            'Water Level': value
          }));

        // Add to respective workbooks
        XLSX.utils.book_append_sheet(
          wbTurbidity, 
          XLSX.utils.json_to_sheet(turbidityData), 
          `${user.email.substring(0, 10)}`
        );
        
        XLSX.utils.book_append_sheet(
          wbWaterLevel, 
          XLSX.utils.json_to_sheet(waterLevelData), 
          `${user.email.substring(0, 10)}`
        );
        
      } catch (error) {
        console.error(`Error exporting data for user ${user.email}:`, error);
      }
    }

    // Generate both Excel files
    const wboutTurbidity = XLSX.write(wbTurbidity, { type: 'base64', bookType: 'xlsx' });
    const wboutWaterLevel = XLSX.write(wbWaterLevel, { type: 'base64', bookType: 'xlsx' });
    
    const fileUriTurbidity = folderUri + 'turbidity_data.xlsx';
    const fileUriWaterLevel = folderUri + 'water_level_data.xlsx';
    
    await Promise.all([
      FileSystem.writeAsStringAsync(fileUriTurbidity, wboutTurbidity, {
        encoding: FileSystem.EncodingType.Base64
      }),
      FileSystem.writeAsStringAsync(fileUriWaterLevel, wboutWaterLevel, {
        encoding: FileSystem.EncodingType.Base64
      })
    ]);

    // Create a zip file containing both Excel files
    const zipFilePath = folderUri + 'water_data_export.zip';
    await zip(
      [fileUriTurbidity, fileUriWaterLevel],
      zipFilePath
    );

    const isAvailable = await Sharing.isAvailableAsync();
    if (!isAvailable) {
      RNAlert.alert('Error', 'Sharing is not available on this device');
      return;
    }

    // Share the zip file
    await Sharing.shareAsync(zipFilePath, {
      mimeType: 'application/zip',
      dialogTitle: 'Export Water Data',
      UTI: 'public.zip-archive'
    });
    
    setExportLoading(false);
    RNAlert.alert('Success', 'Water data has been exported and zipped successfully!');
  } catch (error) {
    console.error('Error exporting data:', error);
    setExportLoading(false);
    RNAlert.alert('Error', 'Failed to export water data');
  }
};

  const RadarChart = ({ data }: { data: AverageMetrics }) => {
    const size = screenWidth - 60;
    const center = size / 2;
    const axes = ['pH', 'TDS (ppm)', 'Turbidity', 'Water Level'];
    const maxValues = [14, 500, 5, 100];
    
    const normalizedData = [
      data.ph / maxValues[0],
      data.tds / maxValues[1],
      data.turbidity / maxValues[2],
      data.level / maxValues[3]
    ];

    const points = axes.map((_, i) => {
      const angle = (Math.PI * 2 * i) / axes.length;
      const radius = normalizedData[i] * (center - 30);
      return {
        x: center + radius * Math.sin(angle),
        y: center - radius * Math.cos(angle)
      };
    });

    const gridCircles = [0.25, 0.5, 0.75, 1].map((scale, i) => (
      <Circle
        key={`circle-${i}`}
        cx={center}
        cy={center}
        r={(center - 30) * scale}
        stroke={colors.border}
        strokeWidth={1}
        fill="transparent"
      />
    ));

    const axesLines = axes.map((_, i) => {
      const angle = (Math.PI * 2 * i) / axes.length;
      const x = center + (center - 30) * Math.sin(angle);
      const y = center - (center - 30) * Math.cos(angle);
      return (
        <G key={`axis-${i}`}>
          <Line
            x1={center}
            y1={center}
            x2={x}
            y2={y}
            stroke={colors.border}
            strokeWidth={1}
          />
          <SvgText
            x={center + (center - 30) * Math.sin(angle)}
            y={center - (center - 20) * Math.cos(angle)}
            textAnchor="middle"
            fontSize={12}
            fill={colors.text}
          >
            {axes[i]}
          </SvgText>
        </G>
      );
    });

    return (
      <View style={{ alignItems: 'center', marginVertical: 20 }}>
        <Svg width={size} height={size}>
          {gridCircles}
          {axesLines}
          <Polygon
            points={points.map(p => `${p.x},${p.y}`).join(' ')}
            fill="rgba(8, 145, 178, 0.2)"
            stroke="#0891b2"
            strokeWidth={2}
          />
          {points.map((point, i) => (
            <Circle
              key={`point-${i}`}
              cx={point.x}
              cy={point.y}
              r={4}
              fill="#0891b2"
            />
          ))}
          {points.map((point, i) => (
            <SvgText
              key={`value-${i}`}
              x={point.x}
              y={point.y - 10}
              textAnchor="middle"
              fontSize={10}
              fill="#0891b2"
              fontWeight="bold"
            >
              {i === 0 ? data.ph.toFixed(1) : 
               i === 1 ? data.tds : 
               i === 2 ? data.turbidity.toFixed(2) : 
               data.level}
            </SvgText>
          ))}
        </Svg>
        <Text style={[styles.radarTitle, { color: colors.text }]}>
          Day Average System Metrics for all users
        </Text>
      </View>
    );
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.replace('/login');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const averageMetrics = getAverageMetrics();

  return (
    <SafeAreaView style={[themeStyles.container, { backgroundColor: colors.background }]}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.headerContainer}>
          <View style={[styles.dateRow, { 
            backgroundColor: colors.card, 
            borderColor: colors.border 
          }]}>
            <Text style={[styles.dateText, { color: colors.text }]}>
              {new Date().toLocaleDateString('en-US', { 
                weekday: 'short', 
                month: 'short', 
                day: 'numeric',
                year: 'numeric'
              })}
            </Text>
          </View>
          <View style={styles.titleRow}>
            <Text style={[styles.headerTitle, { color: colors.text }]}>
              Water Quality Testing System
            </Text>
          </View>
          <View style={[styles.headerDivider, { backgroundColor: colors.primary }]} />
        </View>

        <View style={styles.statsContainer}>
          <TouchableOpacity onPress={() => router.push('/usermanagement')}>
            <View style={[styles.statCard, { backgroundColor: colors.card }]}>
              <Icon name="account-group" size={24} color={colors.primary} />
              <Text style={[styles.statValue, { color: colors.primary }]}>
                {users.length}
              </Text>
              <Text style={[styles.statLabel, { color: colors.text }]}>
                Total Users
              </Text>
            </View>
          </TouchableOpacity>

          <View style={[styles.statCard, { backgroundColor: colors.card }]}>
            <Icon name="alert-circle" size={24} color="#f59e0b" />
            <Text style={[styles.statValue, { color: colors.primary }]}>
              {alerts.filter(a => !a.resolved).length}
            </Text>
            <Text style={[styles.statLabel, { color: colors.text }]}>
              Active Alerts
            </Text>
          </View>
          
          <TouchableOpacity onPress={() => router.push('/paymentmanagement')}>
            <View style={[styles.statCard, { backgroundColor: colors.card }]}>
              <Icon name="credit-card" size={24} color="#10b981" />
              <Text style={[styles.statValue, { color: colors.primary }]}>
                RWF {totalPayments.toLocaleString()}
              </Text>
              <Text style={[styles.statLabel, { color: colors.text }]}>
                Completed Payments
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={[styles.chartContainer, { backgroundColor: colors.card }]}>
          <RadarChart data={averageMetrics} />
        </View>

        <View style={[styles.section, { backgroundColor: colors.card }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            Recent Alerts
          </Text>
          {alerts.slice(0, 3).map(alert => (
            <View key={alert.id} style={[styles.alertItem, { 
              borderBottomColor: colors.border 
            }]}>
              <View style={[
                styles.alertDot,
                alert.severity === 'critical' && styles.criticalAlert,
                alert.severity === 'high' && styles.highAlert,
                alert.severity === 'medium' && styles.mediumAlert
              ]} />
              <View style={styles.alertContent}>
                <Text style={[styles.alertTitle, { color: colors.text }]}>
                  {alert.message}
                </Text>
                <Text style={[styles.alertSubtitle, { color: colors.text }]}>
                  {new Date(alert.timestamp).toLocaleString()} • {alert.resolved ? 'Resolved' : 'Active'}
                </Text>
              </View>
            </View>
          ))}
          <TouchableOpacity style={styles.viewAllButton}>
            <Text style={[styles.viewAllText, { color: colors.primary }]}>
              View All Alerts (heatmap)
            </Text>
          </TouchableOpacity>

          <View style={styles.quickActions}>
            <TouchableOpacity 
              style={[styles.actionButton, { 
                backgroundColor: colors.primary,
                opacity: exportLoading ? 0.7 : 1
              }]}
              onPress={exportAllData}
              disabled={exportLoading}
            >
              {exportLoading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <Icon name="download" size={20} color="#fff" />
                  <Text style={styles.actionText}>Export All Data</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
    padding: 15,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    padding: 8,
    marginHorizontal: 5,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginVertical: 5,
  },
  statLabel: {
    fontSize: 14,
  },
  chartContainer: {
    borderRadius: 12,
    padding: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  radarTitle: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 10,
  },
  section: {
    borderRadius: 12,
    padding: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  alertItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  alertDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  criticalAlert: {
    backgroundColor: '#ef4444',
  },
  highAlert: {
    backgroundColor: '#f59e0b',
  },
  mediumAlert: {
    backgroundColor: '#3b82f6',
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  alertSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  viewAllButton: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  viewAllText: {
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
    marginTop: 10,
  },
  actionButton: {
    padding: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 5
  },
  actionText: {
    color: 'white',
    marginLeft: 8
  },
  headerContainer: {
    flex: 1,
    marginBottom: 10,
  },
  dateRow: {
    marginLeft: 247,
    paddingVertical: 8,
    paddingHorizontal: 14,  
    borderRadius: 12,
    borderWidth: 1,
  },
  dateText: {
    fontWeight: '600',
    fontSize: 13,
    textAlign: 'right',
  },
  titleRow: {
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    lineHeight: 32,
    marginLeft: 20,
    marginTop: 15,
  },
  headerDivider: {
    height: 2,  
    marginTop: 12,
    marginBottom: 12,  
    borderRadius: 2,  
    opacity: 0.3,  
    width: 315,
    marginLeft: 20,
  },
});

export default AdminDashboard;