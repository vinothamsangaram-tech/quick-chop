import React, { useState } from "react";
import {
  StyleSheet, Text, View, FlatList, Pressable, Platform, TextInput,
  Modal, ActivityIndicator, KeyboardAvoidingView, ScrollView,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useMutation } from "@tanstack/react-query";
import Colors from "@/constants/colors";
import { apiRequest, queryClient } from "@/lib/query-client";

function CreateAgentForm({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [pin, setPin] = useState("");

  const mutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/admin/agents", { name, mobile, pin }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/agents"] });
      onClose();
    },
  });

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalOverlay}>
      <View style={styles.modalContent}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Create Agent</Text>
          <Pressable onPress={onClose}>
            <Ionicons name="close" size={24} color={Colors.text} />
          </Pressable>
        </View>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={styles.fieldLabel}>Full Name</Text>
          <TextInput style={styles.fieldInput} value={name} onChangeText={setName} placeholder="Agent name" placeholderTextColor={Colors.textLight} />

          <Text style={styles.fieldLabel}>Mobile Number</Text>
          <TextInput style={styles.fieldInput} value={mobile} onChangeText={setMobile} placeholder="Mobile number" keyboardType="phone-pad" maxLength={15} placeholderTextColor={Colors.textLight} />

          <Text style={styles.fieldLabel}>4-Digit PIN</Text>
          <TextInput style={styles.fieldInput} value={pin} onChangeText={setPin} placeholder="Login PIN" keyboardType="number-pad" maxLength={4} secureTextEntry placeholderTextColor={Colors.textLight} />

          {mutation.isError && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color={Colors.error} />
              <Text style={styles.errorText}>{(mutation.error as any)?.message || "Failed to create agent"}</Text>
            </View>
          )}

          <Pressable style={({ pressed }) => [styles.saveButton, pressed && { opacity: 0.8 }]} onPress={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Create Agent</Text>}
          </Pressable>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

export default function AdminAgents() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [showForm, setShowForm] = useState(false);

  const { data: agents, isLoading } = useQuery<any[]>({ queryKey: ["/api/admin/agents"] });

  return (
    <View style={styles.container}>
      <LinearGradient colors={["#1A1A2E", "#16213E"]} style={[styles.header, { paddingTop: topPadding + 8 }]}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Delivery Agents</Text>
          <Pressable style={styles.addButton} onPress={() => setShowForm(true)}>
            <Ionicons name="person-add" size={20} color="#fff" />
          </Pressable>
        </View>
      </LinearGradient>

      {isLoading ? (
        <View style={styles.centerContainer}><ActivityIndicator size="large" color={Colors.primary} /></View>
      ) : (agents || []).length === 0 ? (
        <View style={styles.centerContainer}>
          <Ionicons name="people-outline" size={48} color={Colors.textLight} />
          <Text style={styles.emptyTitle}>No agents yet</Text>
          <Text style={styles.emptyText}>Tap + to create delivery agents</Text>
        </View>
      ) : (
        <FlatList
          data={agents}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.list, { paddingBottom: Platform.OS === "web" ? 84 + 34 : 100 }]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={styles.agentCard}>
              <View style={styles.avatar}>
                <Ionicons name="person" size={24} color={Colors.primary} />
              </View>
              <View style={styles.agentInfo}>
                <Text style={styles.agentName}>{item.name}</Text>
                <Text style={styles.agentMobile}>{item.mobile}</Text>
              </View>
              <View style={styles.roleBadge}>
                <Ionicons name="bicycle" size={14} color="#2196F3" />
                <Text style={styles.roleText}>Agent</Text>
              </View>
            </View>
          )}
        />
      )}

      <Modal visible={showForm} animationType="slide" transparent>
        <CreateAgentForm onClose={() => setShowForm(false)} />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerTitle: { fontFamily: "Poppins_700Bold", fontSize: 22, color: "#fff" },
  addButton: { width: 40, height: 40, borderRadius: 12, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  centerContainer: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  emptyTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 18, color: Colors.text },
  emptyText: { fontFamily: "Poppins_400Regular", fontSize: 14, color: Colors.textSecondary },
  list: { paddingHorizontal: 16, paddingTop: 16 },
  agentCard: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.white, borderRadius: 14, padding: 16, marginBottom: 10, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 3 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: Colors.card, alignItems: "center", justifyContent: "center" },
  agentInfo: { flex: 1, marginLeft: 12 },
  agentName: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: Colors.text },
  agentMobile: { fontFamily: "Poppins_400Regular", fontSize: 13, color: Colors.textSecondary },
  roleBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#E3F2FD", paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  roleText: { fontFamily: "Poppins_500Medium", fontSize: 11, color: "#2196F3" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: "70%" },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  modalTitle: { fontFamily: "Poppins_700Bold", fontSize: 20, color: Colors.text },
  fieldLabel: { fontFamily: "Poppins_500Medium", fontSize: 13, color: Colors.textSecondary, marginBottom: 6, marginTop: 12 },
  fieldInput: { fontFamily: "Poppins_400Regular", fontSize: 15, color: Colors.text, backgroundColor: Colors.inputBg, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 14, paddingVertical: 12 },
  errorBox: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#FFEBEE", padding: 12, borderRadius: 10, marginTop: 12 },
  errorText: { fontFamily: "Poppins_400Regular", fontSize: 13, color: Colors.error, flex: 1 },
  saveButton: { backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 15, alignItems: "center", marginTop: 20, marginBottom: 20 },
  saveButtonText: { fontFamily: "Poppins_600SemiBold", fontSize: 16, color: "#fff" },
});
