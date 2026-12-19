import React, { useState, useEffect } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, KeyboardAvoidingView, Platform } from "react-native";
import { db } from "./firebaseconfig";
import { collection, addDoc, onSnapshot, serverTimestamp, query, orderBy } from "firebase/firestore";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { Ionicons } from "@expo/vector-icons";

type Message = {
  id: string;
  text: string;
  sender: string;
  timestamp: any;
};

const ChatMessage = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState<string>("");
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    const auth = getAuth();
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUserEmail(user.email);
      } else {
        setUserEmail(null);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const q = query(collection(db, "messages"), orderBy("timestamp", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Message)));
    });

    return () => unsubscribe();
  }, []);

  const sendMessage = async () => {
    if (!newMessage.trim() || !userEmail) return;

    await addDoc(collection(db, "messages"), {
      text: newMessage,
      sender: userEmail,
      receiver: "Admin",
      timestamp: serverTimestamp(),
    });

    setNewMessage("");
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
      keyboardVerticalOffset={90}
    >
      <View style={styles.headerContainer}>
        <Text style={styles.header}>Support Chat</Text>
        <View style={styles.statusContainer}>
          <View style={styles.statusIndicator} />
          <Text style={styles.statusText}>Online</Text>
        </View>
      </View>

      <ScrollView 
        style={styles.messageContainer}
        contentContainerStyle={{ paddingBottom: 20 }}
        ref={(ref) => {
          if (ref) {
            setTimeout(() => ref.scrollToEnd({ animated: true }), 100);
          }
        }}
      >
        {messages.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="chatbubbles-outline" size={48} color="#90caf9" />
            <Text style={styles.emptyStateText}>Start your conversation</Text>
            <Text style={styles.emptyStateSubtext}>Our team is ready to help you</Text>
          </View>
        ) : (
          messages.map((msg) => (
            <View
              key={msg.id}
              style={[
                styles.messageBubble,
                msg.sender === userEmail ? styles.userBubble : styles.adminBubble
              ]}
            >
              {msg.sender !== userEmail && (
                <Text style={styles.senderName}>
                  {msg.sender.replace(/@.*$/, "")}
                </Text>
              )}
              <Text style={msg.sender === userEmail ? styles.userText : styles.adminText}>
                {msg.text}
              </Text>
              <Text style={styles.timestamp}>
                {msg.timestamp?.toDate()?.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={newMessage}
          onChangeText={setNewMessage}
          placeholder="Type your message..."
          placeholderTextColor="#90a4ae"
          multiline
        />
        <TouchableOpacity 
          style={[styles.sendButton, !newMessage.trim() && styles.disabledButton]} 
          onPress={sendMessage} 
          disabled={!newMessage.trim() || !userEmail}
        >
          <Ionicons name="send" size={20} color="white" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5fcff",
  },
  headerContainer: {
    backgroundColor: "#1976d2",
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  header: {
    fontSize: 20,
    fontWeight: "600",
    color: "white",
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#4caf50",
    marginRight: 6,
  },
  statusText: {
    color: "white",
    fontSize: 14,
  },
  messageContainer: {
    flex: 1,
    paddingHorizontal: 15,
    backgroundColor: "#f5fcff",
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 100,
  },
  emptyStateText: {
    fontSize: 18,
    color: "#1976d2",
    marginTop: 15,
    fontWeight: "500",
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: "#90a4ae",
    marginTop: 5,
  },
  messageBubble: {
    maxWidth: "80%",
    padding: 12,
    borderRadius: 12,
    marginVertical: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  userBubble: {
    alignSelf: "flex-end",
    backgroundColor: "#1976d2",
    borderBottomRightRadius: 0,
  },
  adminBubble: {
    alignSelf: "flex-start",
    backgroundColor: "#e3f2fd",
    borderBottomLeftRadius: 0,
  },
  senderName: {
    fontSize: 12,
    fontWeight: "600",
    color: "#1976d2",
    marginBottom: 4,
  },
  userText: {
    color: "white",
    fontSize: 16,
    lineHeight: 22,
  },
  adminText: {
    color: "#424242",
    fontSize: 16,
    lineHeight: 22,
  },
  timestamp: {
    fontSize: 10,
    color: "rgba(255,255,255,0.7)",
    marginTop: 4,
    alignSelf: "flex-end",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: "white",
    borderTopWidth: 1,
    borderTopColor: "#e0e0e0",
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    backgroundColor: "#f5f5f5",
    fontSize: 16,
    color: "#424242",
    marginRight: 10,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#1976d2",
    justifyContent: "center",
    alignItems: "center",
  },
  disabledButton: {
    backgroundColor: "#90caf9",
  },
});

export default ChatMessage;