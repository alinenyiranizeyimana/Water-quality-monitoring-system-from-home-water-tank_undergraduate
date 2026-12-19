import React, { useEffect, useState } from "react";
import { View, Text, TextInput, Button, FlatList, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform } from "react-native";
import { db } from "./firebaseconfig"; 
import { collection, query, orderBy, onSnapshot, addDoc, serverTimestamp } from "firebase/firestore";

const AdminChat: React.FC = () => {
    const [messages, setMessages] = useState<any[]>([]);
    const [selectedUser, setSelectedUser] = useState<string | null>(null);
    const [selectedUserMessages, setSelectedUserMessages] = useState<any[]>([]);
    const [replyMessage, setReplyMessage] = useState("");

    // Fetch all messages
    useEffect(() => {
        const q = query(collection(db, "messages"), orderBy("timestamp", "asc"));

        const unsubscribe = onSnapshot(q, (snapshot) => {
            const messagesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setMessages(messagesData);
        });

        return () => unsubscribe();
    }, []);

    // Extract unique users who have sent messages
  const uniqueUsers = Array.from(
  new Set(messages
    .filter(msg => msg.sender !== "admin") // Exclude admin
    .map(msg => msg.sender))
);

    // Filter messages for the selected user
   useEffect(() => {
    if (selectedUser) {
        setSelectedUserMessages(
            messages.filter(
                (msg) =>
                     msg.sender === selectedUser || // User messages
                    (msg.sender === "admin" && msg.receiver === selectedUser) // Admin replies
            )
        );
    }
}, [messages, selectedUser]);



    // Handle reply message sending
    const sendReply = async () => {
        if (!replyMessage.trim() || !selectedUser) return;

        await addDoc(collection(db, "messages"), {
            text: replyMessage,
            sender: "admin",
            receiver: selectedUser,
            timestamp: serverTimestamp()
        });

        setReplyMessage("");
    };

    return (
        <View style={styles.container}>
            {/* Sidebar - List of Users */}
            <View style={styles.sidebar}>
                <Text style={styles.header}>Users</Text>
                <FlatList
                    data={uniqueUsers}
                    keyExtractor={(item) => item}
                    renderItem={({ item }) => (
                        <TouchableOpacity
                            style={[styles.userItem, selectedUser === item && styles.selectedUser]}
                            onPress={() => setSelectedUser(item)}
                        >
                            <Text style={styles.userText}>{item}</Text>
                        </TouchableOpacity>
                    )}
                    ListEmptyComponent={<Text style={styles.noMessages}>No messages yet</Text>}
                />
            </View>

            {/* Chat Window */}
            <View style={styles.chatWindow}>
                <View style={styles.chatHeader}>
                    <Text style={styles.chatTitle}>
                        {selectedUser ? `Chat with ${selectedUser}` : "Select a user to view messages"}
                    </Text>
                </View>

                <FlatList
                    data={selectedUserMessages}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <View style={[styles.messageBubble, item.sender === "admin" ? styles.adminMessage : styles.userMessage]}>
                            <Text style={styles.messageText}>{item.text}</Text>
                        </View>
                    )}
                    ListEmptyComponent={<Text style={styles.noMessages}>No messages for this user</Text>}
                    contentContainerStyle={styles.messagesContainer}
                />

                {/* Reply Input */}
                {selectedUser && (
                    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.inputContainer}>
                        <TextInput
                            style={styles.input}
                            placeholder="Type your reply..."
                            value={replyMessage}
                            onChangeText={setReplyMessage}
                        />
                        <Button title="Send" onPress={sendReply} color="green" />
                    </KeyboardAvoidingView>
                )}
            </View>
        </View>
    );
};

export default AdminChat;

const styles = StyleSheet.create({
    container: { flex: 1, flexDirection: "row", backgroundColor: "#f0f0f0" },
    sidebar: { width: "30%", backgroundColor: "rgb(38, 47, 41)", padding: 10 },
    header: { color: "white", fontSize: 18, fontWeight: "bold", marginBottom: 10 },
    userItem: { padding: 10, backgroundColor: "#444", marginBottom: 5, borderRadius: 5 },
    selectedUser: { backgroundColor: "#555" },
    userText: { color: "white" },
    noMessages: { color: "gray", textAlign: "center", marginTop: 20 },
    chatWindow: { flex: 1, backgroundColor: "white" },
    chatHeader: { padding: 15, backgroundColor: "#555" },
    chatTitle: { fontSize: 16, fontWeight: "bold", color: "white" },
    messagesContainer: { padding: 10 },
    messageBubble: { padding: 10, borderRadius: 8, marginVertical: 5 },
    adminMessage: { backgroundColor: "green", alignSelf: "flex-end", color: "white" },
    userMessage: { backgroundColor: "#555", alignSelf: "flex-start" },
    messageText: { fontSize: 14, color: "white" },
    inputContainer: { flexDirection: "row", alignItems: "center", padding: 10,bottom: 20, borderTopWidth: 1, borderColor: "#ccc" },
    input: { flex: 1, padding: 10, borderWidth: 1, borderColor: "#ccc", borderRadius: 5, marginRight: 10 }
});
