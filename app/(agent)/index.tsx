import React, { useState } from "react";
import {
  StyleSheet, Text, View, FlatList, Pressable, Platform,
  Modal, ActivityIndicator, ScrollView, RefreshControl, Alert,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useMutation } from "@tanstack/react-query";
import { router } from "expo-router";
import Colors from "@/constants/colors";
import { useAuth } from "@/lib/auth-context";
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

const AGENT_STATUSES = ["confirmed", "preparing", "out_for_delivery", "delivered"] as const;

function OrderDetailModal({ order, onClose }: { order: Order; onClose: () => void }) {
  const { data: items } = useQuery<OrderItem[]>({ queryKey: ["/api/orders", order.id.toString(), "items"] });

  const statusMutation = useMutation({
    mutationFn: (status: string) => apiRequest("PATCH", `/api/orders/${order.id}/status`, { status }),
    onSuccess: (_, status) => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders/agent"] });
      Alert.alert("Updated", `Order status changed to ${STATUS_LABELS[status]}`);
      onClose();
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
              <Text style={[styles.statusBadgeText, { color: STATUS_COLORS[order.status] }]}>{STATUS_LABELS[order.status]}</Text>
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

          <Text style={[styles.detailLabel, { marginTop: 20, marginBottom: 10 }]}>Update Status</Text>
          <View style={styles.statusActions}>
            {AGENT_STATUSES.map((status) => (
              <Pressable
                key={status}
                style={[
                  styles.statusActionBtn,
                  order.status === status && { backgroundColor: STATUS_COLORS[status], borderColor: STATUS_COLORS[status] },
                ]}
                onPress={() => statusMutation.mutate(status)}
                disabled={statusMutation.isPending}
              >
                <Text style={[styles.statusActionText, order.status === status && { color: "#fff" }]}>
                  {STATUS_LABELS[status]}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

export default function AgentDashboard() {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const { data: orders, isLoading, refetch, isRefetching } = useQuery<Order[]>({
    queryKey: ["/api/orders/agent", user?.id?.toString() || "0"],
  });

  const activeOrders = (orders || []).filter(o => !["delivered", "cancelled"].includes(o.status));
  const completedOrders = (orders || []).filter(o => o.status === "delivered");

  const handleLogout = async () => {
    await logout();
    router.replace("/");
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={["#0D47A1", "#1565C0"]} style={[styles.header, { paddingTop: topPadding + 8 }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View style={styles.logoSmall}>
              <MaterialCommunityIcons name="bike-fast" size={22} color="#fff" />
            </View>
            <View>
              <Text style={styles.greeting}>Hi, {user?.name}!</Text>
              <Text style={styles.subGreeting}>Your delivery assignments</Text>
            </View>
          </View>
          <Pressable style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={22} color="#fff" />
          </Pressable>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{activeOrders.length}</Text>
            <Text style={styles.statLabel}>Active</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{completedOrders.length}</Text>
            <Text style={styles.statLabel}>Delivered</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{(orders || []).length}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
        </View>
      </LinearGradient>

      {isLoading ? (
        <View style={styles.centerContainer}><ActivityIndicator size="large" color="#1565C0" /></View>
      ) : (orders || []).length === 0 ? (
        <View style={styles.centerContainer}>
          <View style={styles.emptyIcon}>
            <Ionicons name="bicycle-outline" size={56} color={Colors.textLight} />
          </View>
          <Text style={styles.emptyTitle}>No assignments yet</Text>
          <Text style={styles.emptyText}>Orders assigned to you will appear here</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.list, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor="#1565C0" />}
          renderItem={({ item }) => (
            <Pressable style={styles.orderCard} onPress={() => setSelectedOrder(item)}>
              <View style={styles.orderTop}>
                <Text style={styles.orderId}>Order #{item.id}</Text>
                <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] + "20" }]}>
                  <Text style={[styles.statusBadgeText, { color: STATUS_COLORS[item.status] }]}>{STATUS_LABELS[item.status]}</Text>
                </View>
              </View>
              <View style={styles.customerRow}>
                <Ionicons name="person-outline" size={14} color={Colors.textSecondary} />
                <Text style={styles.customerText}>{item.customerName}</Text>
              </View>
              <View style={styles.customerRow}>
                <Ionicons name="call-outline" size={14} color={Colors.textSecondary} />
                <Text style={styles.customerText}>{item.customerMobile}</Text>
              </View>
              <View style={styles.orderBottom}>
                <Text style={styles.orderTotal}>{"\u20B9"}{item.totalAmount + item.deliveryFee}</Text>
                <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
              </View>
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
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  logoSmall: { width: 42, height: 42, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  greeting: { fontFamily: "Poppins_600SemiBold", fontSize: 18, color: "#fff" },
  subGreeting: { fontFamily: "Poppins_400Regular", fontSize: 12, color: "rgba(255,255,255,0.75)" },
  logoutButton: { width: 40, height: 40, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" },
  statsRow: { flexDirection: "row", alignItems: "center", backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 14, paddingVertical: 14, paddingHorizontal: 16 },
  statItem: { flex: 1, alignItems: "center" },
  statNumber: { fontFamily: "Poppins_700Bold", fontSize: 20, color: "#fff" },
  statLabel: { fontFamily: "Poppins_400Regular", fontSize: 11, color: "rgba(255,255,255,0.7)" },
  statDivider: { width: 1, height: 28, backgroundColor: "rgba(255,255,255,0.2)" },
  centerContainer: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  emptyIcon: { width: 100, height: 100, borderRadius: 50, backgroundColor: Colors.card, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  emptyTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 18, color: Colors.text },
  emptyText: { fontFamily: "Poppins_400Regular", fontSize: 14, color: Colors.textSecondary, textAlign: "center" },
  list: { paddingHorizontal: 16, paddingTop: 16 },
  orderCard: { backgroundColor: Colors.white, borderRadius: 14, padding: 16, marginBottom: 10, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 3 },
  orderTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  orderId: { fontFamily: "Poppins_700Bold", fontSize: 16, color: Colors.text },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusBadgeText: { fontFamily: "Poppins_600SemiBold", fontSize: 11 },
  customerRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  customerText: { fontFamily: "Poppins_400Regular", fontSize: 13, color: Colors.textSecondary },
  orderBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: Colors.border },
  orderTotal: { fontFamily: "Poppins_700Bold", fontSize: 17, color: "#1565C0" },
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
  orderItemPrice: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: "#1565C0" },
  statusActions: { gap: 8, marginBottom: 20 },
  statusActionBtn: { paddingVertical: 14, paddingHorizontal: 20, borderRadius: 12, borderWidth: 1.5, borderColor: Colors.border, alignItems: "center" },
  statusActionText: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: Colors.text },
});
