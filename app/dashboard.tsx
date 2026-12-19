import React, { useEffect, useState } from "react";
import { View, Text,Image, StyleSheet, SafeAreaView, ScrollView, Dimensions, TouchableOpacity } from "react-native";
import { ref, onValue } from "firebase/database";
import { getAuth } from "firebase/auth";
import { database } from "./firebaseconfig";
import { MaterialIcons } from '@expo/vector-icons';
import { LineChart } from 'react-native-chart-kit';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { AntDesign } from '@expo/vector-icons'; // For Expo



import { useRouter } from "expo-router";

// Helper function to format Firebase timestamp (YYYYMMDDTHHMMSS)
const formatFirebaseTime = (timestamp: string) => {
  try {
    // Handle new format (YYYYMMDDTHHMMSS)
    if (/^\d{8}T\d{6}$/.test(timestamp)) {
      const year = timestamp.substring(0, 4);
      const month = timestamp.substring(4, 6);
      const day = timestamp.substring(6, 8);
      const hours = timestamp.substring(9, 11);
      const minutes = timestamp.substring(11, 13);
      const seconds = timestamp.substring(13, 15);
      return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
    }
    // Fallback for old format (HH:MM:SS)
    else if (/^\d{2}:\d{2}:\d{2}$/.test(timestamp)) {
      return timestamp;
    }
    return timestamp || "Unknown time";
  } catch (e) {
    console.warn("Error formatting timestamp:", timestamp, e);
    return "Invalid time format";
  }
};

const Dashboard: React.FC = () => {
  const [latestTurbidity, setLatestTurbidity] = useState<number | null>(null);
  const [turbidityTime, setTurbidityTime] = useState<string | null>(null);
  const [latestWaterLevel, setLatestWaterLevel] = useState<number | null>(null);
  const [waterLevelTime, setWaterLevelTime] = useState<string | null>(null);
  const [uid, setUid] = useState<string | null>(null);

  const router = useRouter();

  useEffect(() => {
    const auth = getAuth();
    const user = auth.currentUser;

    if (user) {
      setUid(user.uid);
    } else {
      console.log("User not authenticated");
    }
  }, []);

  useEffect(() => {
    if (uid) {
      // Turbidity data
      const turbidityRef = ref(database, `users/${uid}/waterParameter/turbidity`);
      onValue(turbidityRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const timestamps = Object.keys(data).sort();
          const latestTime = timestamps[timestamps.length - 1];
          const value = data[latestTime];
          setTurbidityTime(formatFirebaseTime(latestTime));
          setLatestTurbidity(value);
        }
      });

      // Water level data
      const waterLevelRef = ref(database, `users/${uid}/waterParameter/waterlevel`);
      onValue(waterLevelRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const timestamps = Object.keys(data).sort();
          const latestTime = timestamps[timestamps.length - 1];
          const value = data[latestTime];
          setWaterLevelTime(formatFirebaseTime(latestTime));
          setLatestWaterLevel(value);
        }
      });
    }
  }, [uid]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Water Quality Parameters</Text>
        
        <WaterLevelAlert level={latestWaterLevel} />
        
        <WaterQualityStatus turbidity={latestTurbidity} />
        
        <View style={styles.rowContainer}>
          <View style={[styles.card, styles.halfCard]}>
            <Text style={styles.label}>Turbidity:<MaterialCommunityIcons name="weather-fog" size={30} color="#f59e0b" />
</Text>
            <Text style={styles.value}>
              {latestTurbidity !== null ? `${latestTurbidity.toFixed(2)} NTU` : "Loading..."}
            </Text>
            <Text style={styles.timecard}>{turbidityTime || "Loading..."}</Text>
          </View>
          
          <View style={[styles.card, styles.halfCard]}>
            <Text style={styles.label}>Water Level: <Image
    source={require('../assets/images/water-tank.jpg')} // Or your correct path like `../../assets/yourImage.png`
    style={{ width:25, height: 25, marginTop:12 }}
    resizeMode="contain"
  />
</Text>
            <Text style={styles.value}>
              {latestWaterLevel !== null ? `${latestWaterLevel.toFixed(2)} cm` : "Loading..."}
            </Text>
            <Text style={styles.timecard}>{waterLevelTime || "Loading..."}</Text>
          </View>
        </View>
        
        <TurbidityGraph uid={uid} />
        <DailyAverages uid={uid} />
        <TouchableOpacity 
          style={styles.chatLink}
          onPress={() => router.push('/chatmessage')} 
        >
          <MaterialIcons name="message" size={24} color="#ffffff" />
          <Text style={styles.chatLinkText}>Need Help? Chat with Support</Text>
          <MaterialIcons name="chevron-right" size={24} color="#ffffff" />
        </TouchableOpacity>
        
      </ScrollView>
    </SafeAreaView>
  );
};

// Component 1: Water Quality Status Indicator (IMPROVED: status and turbidity on same line)
const WaterQualityStatus: React.FC<{ turbidity: number | null }> = ({ turbidity }) => {
  let status = "Unknown";
  let color = "#64748b";
  
  if (turbidity !== null) {
    const absTurbidity = Math.abs(turbidity); // Handle negative values
    if (absTurbidity <= 1) {
      status = "Excellent (Ideal)";
      color = "#10b981"; // Green
    } else if (absTurbidity <= 5) {
      status = "Good (Safe)";
      color = "#3b82f6"; // Blue
    } else if (absTurbidity <= 10) {
      status = "Fair (Acceptable)";
      color = "#f59e0b"; // Amber
    } else {
      status = "Poor (Unsafe)";
      color = "#ef4444"; // Red
    }
  }

  return (
    <View style={styles.card}>
      
      <View style={styles.statusRow}>
      
       
       <MaterialCommunityIcons name="water-circle" size={30} color="#3b82f6" />


        <Text style={[styles.statusText, { color }]}>{status}</Text>
        <Text style={styles.turbidityValue}>
          {turbidity !== null 
            ? `Turbidity: ${turbidity.toFixed(2)} NTU` 
            : "No data available"}
        </Text>
      </View>
      <Text style={styles.time}>
   Last updated: {new Date().toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })}
</Text>

    </View>
  );
};

// Component 2: Historical Data Graph with improved x-axis labels
const TurbidityGraph: React.FC<{ uid: string | null }> = ({ uid }) => {
  const [turbidityData, setTurbidityData] = useState<{time: string, value: number}[]>([]);

  useEffect(() => {
    if (uid) {
      const turbidityRef = ref(database, `users/${uid}/waterParameter/turbidity`);
      onValue(turbidityRef, (snapshot) => {
        const data = snapshot.val();
        if (data) {
          const formattedData = Object.entries(data)
            .map(([time, value]) => ({
              time: formatFirebaseTime(time).split(' ')[1], // Show just the time part
              value: value as number
            }))
            .slice(-8); // Last 8 readings
          setTurbidityData(formattedData);
        }
      });
    }
  }, [uid]);

  return (
    <View style={styles.card}>
      <Text style={styles.label}>Turbidity Trend (Last 8 Readings)</Text>
      {turbidityData.length > 0 ? (
        <View style={styles.chartContainer}>
         <LineChart
  data={{
    labels: turbidityData.map(item => item.time),
    datasets: [{ 
      data: turbidityData.map(item => item.value),
      color: (opacity = 1) => `rgba(16, 185, 129, ${opacity})`, // ✅ Green
      strokeWidth: 2
    }]
  }}
  width={Dimensions.get("window").width - 40}
  height={240}
  chartConfig={{
    backgroundColor: "#ffffff",
    backgroundGradientFrom: "#ffffff",
    backgroundGradientTo: "#ffffff",
    decimalPlaces: 2,
    color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(30, 41, 59, ${opacity})`,
    propsForLabels: {
      fontSize: 10,
      rotation: -45,
      dx: -0,
      dy: 10,
    },
    propsForDots: {
      r: "4",
      strokeWidth: "2",
      stroke: "#10b981" // ✅ Green stroke for dots
    },
    fillShadowGradient: "blue", // ✅ Green shaded area under line
    fillShadowGradientOpacity: 0.4 
  }}
  bezier
  style={{
    marginVertical: 8,
    borderRadius: 16,
    paddingRight: 30,
    paddingLeft: 2,
  }}
  fromZero={false}
  withHorizontalLabels={true}
  withVerticalLabels={true}
  withInnerLines={true}
  withOuterLines={true}
  formatXLabel={(value) => value.split(':').slice(0, 2).join(':')}
  xLabelsOffset={-10}
  yAxisInterval={1}
/>


        </View>
      ) : (
        <Text style={styles.time}>Loading data...</Text>
      )}
    </View>
  );
};

// Component 3: Water Level Alert System
const WaterLevelAlert: React.FC<{ level: number | null }> = ({ level }) => {
  if (level === null) return null;

  let alertMessage = "";
  let alertColor = "";
  
  const absLevel = Math.abs(level); // Handle negative values
  if (absLevel < 20) {
    alertMessage = "CRITICAL: Water level extremely low!";
    alertColor = "#ef4444";
  } else if (absLevel < 50) {
    alertMessage = "Warning: Water level low";
    alertColor = "#f59e0b";
  } else {
    return null;
  }

  return (
    <View style={[styles.alertCard, { backgroundColor: alertColor }]}>
      <Text style={styles.alertText}>{alertMessage}</Text>
      <Text style={styles.alertText}>Current level: {level?.toFixed(2)} cm</Text>
    </View>
  );
};

// Component 4: Daily Averages
const DailyAverages: React.FC<{ uid: string | null }> = ({ uid }) => {
  const [dailyAverages, setDailyAverages] = useState<{
    turbidity: number;
    waterLevel: number;
    date: string;
    count: number;
  } | null>(null);

  useEffect(() => {
    if (uid) {
      const today = new Date().toLocaleDateString();
      const turbidityRef = ref(database, `users/${uid}/waterParameter/turbidity`);
      const waterLevelRef = ref(database, `users/${uid}/waterParameter/waterlevel`);
      
      onValue(turbidityRef, (turbiditySnapshot) => {
        const turbidityData = turbiditySnapshot.val();
        onValue(waterLevelRef, (waterLevelSnapshot) => {
          const waterLevelData = waterLevelSnapshot.val();
          
          if (turbidityData && waterLevelData) {
            // Extract today's data based on timestamp prefix
            const todayPrefix = new Date().toISOString().slice(0, 10).replace(/-/g, '');
            
            const todayTurbidity = Object.entries(turbidityData)
              .filter(([time]) => time.startsWith(todayPrefix))
              .map(([_, value]) => value as number);
            
            const todayWaterLevel = Object.entries(waterLevelData)
              .filter(([time]) => time.startsWith(todayPrefix))
              .map(([_, value]) => value as number);
            
            if (todayTurbidity.length > 0 && todayWaterLevel.length > 0) {
              const avgTurbidity = todayTurbidity.reduce((a, b) => a + b, 0) / todayTurbidity.length;
              const avgWaterLevel = todayWaterLevel.reduce((a, b) => a + b, 0) / todayWaterLevel.length;
              
              setDailyAverages({
                turbidity: parseFloat(avgTurbidity.toFixed(2)),
                waterLevel: parseFloat(avgWaterLevel.toFixed(2)),
                date: new Date().toLocaleDateString(),
                count: Math.min(todayTurbidity.length, todayWaterLevel.length)
              });
            }
          }
        });
      });
    }
  }, [uid]);

  return (
    <View style={styles.card}>
      <Text style={styles.label}>Today's Averages ({dailyAverages?.date || new Date().toLocaleDateString()})</Text>
      {dailyAverages ? (
        <>
          <Text style={styles.time}>Avg Turbidity: {dailyAverages.turbidity.toFixed(2)} NTU</Text>
          <Text style={styles.time}>Avg Water Level: {dailyAverages.waterLevel.toFixed(2)} cm</Text>
          <Text style={styles.time}>Readings: {dailyAverages.count}</Text>
        </>
      ) : (
        <Text style={styles.time}>No data available for today</Text>
      )}
    </View>
  );
};


// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f2f7fa",
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  heading: {
    fontSize: 23,
    fontWeight: "bold",
    color: "#black",
    marginBottom: 20,
    textAlign: "center",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 15,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 5,
  },
  halfCard: {
    width: "48%",
  },
  rowContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  label: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1e293b",
  },
  value: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#3b82f6",
    marginTop: 8,
  },
  time: {
    marginTop: 6,
    color: "#64748b",
    left: 40,
    fontSize: 14,
  },
  timecard: {
    marginTop: 6,
    color: "#64748b",
    left: 0,
    fontSize: 14,
  },
  alertCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
  },
  alertText: {
    color: "white",
    fontWeight: "bold",
    fontSize: 16,
    textAlign: "center",
  },
  chartContainer: {
    marginLeft: -10,
    paddingRight: 20,
  },
  chatLink: {
    backgroundColor: '#3b82f6',
    borderRadius: 8,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  chatLinkText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginLeft: 12,
  },
  // New styles for the status row
  statusRow: {
    // flexDirection: 'row',
    // justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  statusText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  turbidityValue: {
    fontSize: 16,
    color: '#475569',
    fontWeight: '500',
  },
});

export default Dashboard; 