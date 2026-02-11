import React, { useState } from "react";
import {
  StyleSheet, Text, View, FlatList, Pressable, Platform,
  Modal, ActivityIndicator, Alert, ScrollView,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useMutation } from "@tanstack/react-query";
import Colors from "@/constants/colors";
import { apiRequest, queryClient } from "@/lib/query-client";
import type { Order, OrderItem } from "@shared/schema";

const STATUS_COLORS: Record<string, string> = {
  pending: "#FF9800",
  confirmed: "#2196F3",
  preparing: "#9C27B0",
  out_for_delivery: "#00BCD4",
  delivered: "#4CAF50",
  cancelled: "#F44336",
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparing: "Preparing",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

function OrderDetailModal({ order, onClose }: { order: Order; onClose: () => void }) {
  const { data: items } = useQuery<OrderItem[]>({ queryKey: ["/api/orders", order.id.toString(), "items"] });
  const { data: agents } = useQuery<any[]>({ queryKey: ["/api/admin/agents"] });

  const assignMutation = useMutation({
    mutationFn: (agentId: number) => apiRequest("PATCH", `/api/admin/orders/${order.id}/assign`, { agentId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/orders"] });
      Alert.alert("Success", "Agent assigned successfully");
    },
  });

  const statusMutation = useMutation({
    mutationFn: (status: string) => apiRequest("PATCH", `/api/orders/${order.id}/status`, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/orders"] });
    },
  });

  return (
    <View style={styles.modalOverlay}>
      <View style={styles.modalContent}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>Order #{order.id}</Text>
          <Pressable onPress={onClose}>
            <Ionicons name="close" size={24} color={Colors.text} />
          </Pressable>
        </View>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Customer</Text>
            <Text style={styles.detailValue}>{order.customerName}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Mobile</Text>
            <Text style={styles.detailValue}>{order.customerMobile}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Status</Text>
            <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[order.status] + "20" }]}>
              <Text style={[styles.statusText, { color: STATUS_COLORS[order.status] }]}>{STATUS_LABELS[order.status]}</Text>
            </View>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Total</Text>
            <Text style={styles.detailValue}>{"\u20B9"}{order.totalAmount + order.deliveryFee}</Text>
          </View>

          <Text style={[styles.detailLabel, { marginTop: 16, marginBottom: 8 }]}>Items</Text>
          {(items || []).map((item) => (
            <View key={item.id} style={styles.orderItemRow}>
              <Text style={styles.orderItemName}>{item.productName}</Text>
              <Text style={styles.orderItemQty}>x{item.quantity}</Text>
              <Text style={styles.orderItemPrice}>{"\u20B9"}{item.productPrice * item.quantity}</Text>
            </View>
          ))}

          <Text style={[styles.detailLabel, { marginTop: 20, marginBottom: 8 }]}>Assign Agent</Text>
          {(agents || []).length === 0 ? (
            <Text style={styles.noAgentsText}>No agents available. Create agents first.</Text>
          ) : (
            <View style={styles.agentList}>
              {(agents || []).map((agent: any) => (
                <Pressable
                  key={agent.id}
                  style={[styles.agentChip, order.agentId === agent.id && styles.agentChipActive]}
                  onPress={() => assignMutation.mutate(agent.id)}
                >
                  <Ionicons name="person" size={14} color={order.agentId === agent.id ? "#fff" : Colors.primary} />
                  <Text style={[styles.agentChipText, order.agentId === agent.id && { color: "#fff" }]}>{agent.name}</Text>
                </Pressable>
              ))}
            </View>
          )}

          <Text style={[styles.detailLabel, { marginTop: 20, marginBottom: 8 }]}>Update Status</Text>
          <View style={styles.statusList}>
            {Object.entries(STATUS_LABELS).map(([key, label]) => (
              <Pressable
                key={key}
                style={[styles.statusChip, order.status === key && { backgroundColor: STATUS_COLORS[key] }]}
                onPress={() => statusMutation.mutate(key)}
              >
                <Text style={[styles.statusChipText, order.status === key && { color: "#fff" }]}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

export default function AdminOrders() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const { data: orders, isLoading } = useQuery<Order[]>({ queryKey: ["/api/admin/orders"] });

  return (
    <View style={styles.container}>
      <LinearGradient colors={["#1A1A2E", "#16213E"]} style={[styles.header, { paddingTop: topPadding + 8 }]}>
        <Text style={styles.headerTitle}>All Orders</Text>
      </LinearGradient>

      {isLoading ? (
        <View style={styles.centerContainer}><ActivityIndicator size="large" color={Colors.primary} /></View>
      ) : (orders || []).length === 0 ? (
        <View style={styles.centerContainer}>
          <Ionicons name="receipt-outline" size={48} color={Colors.textLight} />
          <Text style={styles.emptyText}>No orders yet</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.list, { paddingBottom: Platform.OS === "web" ? 84 + 34 : 100 }]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <Pressable style={styles.orderCard} onPress={() => setSelectedOrder(item)}>
              <View style={styles.orderTop}>
                <Text style={styles.orderId}>#{item.id}</Text>
                <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] + "20" }]}>
                  <Text style={[styles.statusText, { color: STATUS_COLORS[item.status] }]}>{STATUS_LABELS[item.status]}</Text>
                </View>
              </View>
              <Text style={styles.orderCustomer}>{item.customerName} - {item.customerMobile}</Text>
              <View style={styles.orderBottom}>
                <Text style={styles.orderTotal}>{"\u20B9"}{item.totalAmount + item.deliveryFee}</Text>
                <Text style={styles.orderDate}>{new Date(item.createdAt).toLocaleDateString()}</Text>
              </View>
              {item.agentId ? (
                <View style={styles.assignedBadge}>
                  <Ionicons name="person" size={12} color={Colors.primary} />
                  <Text style={styles.assignedText}>Agent assigned</Text>
                </View>
              ) : (
                <View style={[styles.assignedBadge, { backgroundColor: "#FFF3E0" }]}>
                  <Ionicons name="alert-circle" size={12} color="#FF9800" />
                  <Text style={[styles.assignedText, { color: "#FF9800" }]}>No agent assigned</Text>
                </View>
              )}
            </Pressable>
          )}
        />
      )}

      <Modal visible={!!selectedOrder} animationType="slide" transparent>
        {selectedOrder && <OrderDetailModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  headerTitle: { fontFamily: "Poppins_700Bold", fontSize: 22, color: "#fff" },
  centerContainer: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  emptyText: { fontFamily: "Poppins_400Regular", fontSize: 15, color: Colors.textSecondary },
  list: { paddingHorizontal: 16, paddingTop: 16 },
  orderCard: { backgroundColor: Colors.white, borderRadius: 14, padding: 16, marginBottom: 10, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 3 },
  orderTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  orderId: { fontFamily: "Poppins_700Bold", fontSize: 16, color: Colors.text },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontFamily: "Poppins_600SemiBold", fontSize: 11 },
  orderCustomer: { fontFamily: "Poppins_400Regular", fontSize: 13, color: Colors.textSecondary, marginBottom: 8 },
  orderBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderTotal: { fontFamily: "Poppins_700Bold", fontSize: 16, color: Colors.primary },
  orderDate: { fontFamily: "Poppins_400Regular", fontSize: 12, color: Colors.textLight },
  assignedBadge: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: Colors.card, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, marginTop: 8, alignSelf: "flex-start" },
  assignedText: { fontFamily: "Poppins_500Medium", fontSize: 11, color: Colors.primary },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: "85%" },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  modalTitle: { fontFamily: "Poppins_700Bold", fontSize: 20, color: Colors.text },
  detailRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border },
  detailLabel: { fontFamily: "Poppins_500Medium", fontSize: 13, color: Colors.textSecondary },
  detailValue: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: Colors.text },
  orderItemRow: { flexDirection: "row", alignItems: "center", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: Colors.border },
  orderItemName: { flex: 1, fontFamily: "Poppins_400Regular", fontSize: 13, color: Colors.text },
  orderItemQty: { fontFamily: "Poppins_500Medium", fontSize: 13, color: Colors.textSecondary, marginRight: 12 },
  orderItemPrice: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: Colors.primary },
  agentList: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  agentChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: Colors.primary, backgroundColor: Colors.white },
  agentChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  agentChipText: { fontFamily: "Poppins_500Medium", fontSize: 13, color: Colors.primary },
  noAgentsText: { fontFamily: "Poppins_400Regular", fontSize: 13, color: Colors.textLight },
  statusList: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
  statusChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: Colors.inputBg, borderWidth: 1, borderColor: Colors.border },
  statusChipText: { fontFamily: "Poppins_500Medium", fontSize: 12, color: Colors.text },
});
