import React, { useState } from "react";
import {
  StyleSheet, Text, View, FlatList, Platform,
  Pressable, Modal, ScrollView, ActivityIndicator, RefreshControl,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
import Animated, { FadeInDown } from "react-native-reanimated";
import Colors from "@/constants/colors";
import { useAuth } from "@/lib/auth-context";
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

const STATUS_ICONS: Record<string, string> = {
  pending: "time-outline",
  confirmed: "checkmark-circle-outline",
  preparing: "restaurant-outline",
  out_for_delivery: "bicycle-outline",
  delivered: "checkmark-done-circle-outline",
  cancelled: "close-circle-outline",
};

function OrderDetailModal({ order, onClose }: { order: Order; onClose: () => void }) {
  const { data: items } = useQuery<OrderItem[]>({ queryKey: ["/api/orders", order.id.toString(), "items"] });

  const steps = ["pending", "confirmed", "preparing", "out_for_delivery", "delivered"];
  const currentStep = steps.indexOf(order.status);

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
          <View style={[styles.currentStatusBanner, { backgroundColor: STATUS_COLORS[order.status] + "15" }]}>
            <Ionicons name={STATUS_ICONS[order.status] as any} size={28} color={STATUS_COLORS[order.status]} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.currentStatusText, { color: STATUS_COLORS[order.status] }]}>{STATUS_LABELS[order.status]}</Text>
              <Text style={styles.statusSubtext}>
                {order.status === "pending" && "We received your order"}
                {order.status === "confirmed" && "Your order is confirmed"}
                {order.status === "preparing" && "Your vegetables are being prepared"}
                {order.status === "out_for_delivery" && "Your order is on the way!"}
                {order.status === "delivered" && "Your order has been delivered"}
                {order.status === "cancelled" && "This order was cancelled"}
              </Text>
            </View>
          </View>

          {order.status !== "cancelled" && (
            <View style={styles.progressBar}>
              {steps.map((step, idx) => (
                <View key={step} style={styles.progressStep}>
                  <View style={[styles.progressDot, idx <= currentStep && { backgroundColor: STATUS_COLORS[order.status] }]} />
                  {idx < steps.length - 1 && (
                    <View style={[styles.progressLine, idx < currentStep && { backgroundColor: STATUS_COLORS[order.status] }]} />
                  )}
                </View>
              ))}
            </View>
          )}

          <Text style={[styles.sectionLabel, { marginTop: 16 }]}>Items</Text>
          {(items || []).map((item) => (
            <View key={item.id} style={styles.orderItemRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.orderItemName}>{item.productName}</Text>
                <Text style={styles.orderItemWeight}>{item.productWeight}</Text>
              </View>
              <Text style={styles.orderItemQty}>x{item.quantity}</Text>
              <Text style={styles.orderItemPrice}>{"\u20B9"}{item.productPrice * item.quantity}</Text>
            </View>
          ))}

          <View style={styles.summarySection}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal</Text>
              <Text style={styles.summaryValue}>{"\u20B9"}{order.totalAmount}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Delivery Fee</Text>
              <Text style={styles.summaryValue}>{"\u20B9"}{order.deliveryFee}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.summaryRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>{"\u20B9"}{order.totalAmount + order.deliveryFee}</Text>
            </View>
          </View>

          <Text style={styles.orderDate}>
            Ordered on {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
          </Text>
        </ScrollView>
      </View>
    </View>
  );
}

export default function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const { data: orders, isLoading, refetch, isRefetching } = useQuery<Order[]>({
    queryKey: ["/api/orders/customer", user?.id?.toString() || "0"],
  });

  return (
    <View style={styles.container}>
      <LinearGradient colors={["#2D8B4E", "#1E6B3A"]} style={[styles.header, { paddingTop: topPadding + 8 }]}>
        <View style={styles.headerLeft}>
          <Ionicons name="receipt" size={24} color="#fff" />
          <Text style={styles.headerTitle}>My Orders</Text>
        </View>
      </LinearGradient>

      {isLoading ? (
        <View style={styles.centerContainer}><ActivityIndicator size="large" color={Colors.primary} /></View>
      ) : (orders || []).length === 0 ? (
        <View style={styles.centerContainer}>
          <View style={styles.emptyIcon}>
            <Ionicons name="receipt-outline" size={56} color={Colors.textLight} />
          </View>
          <Text style={styles.emptyTitle}>No orders yet</Text>
          <Text style={styles.emptyText}>Your order history will appear here</Text>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.list, { paddingBottom: Platform.OS === "web" ? 84 + 34 : 100 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={Colors.primary} />}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 60).duration(400)}>
              <Pressable style={styles.orderCard} onPress={() => setSelectedOrder(item)}>
                <View style={styles.orderTop}>
                  <Text style={styles.orderId}>Order #{item.id}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] + "20" }]}>
                    <Ionicons name={STATUS_ICONS[item.status] as any} size={12} color={STATUS_COLORS[item.status]} />
                    <Text style={[styles.statusText, { color: STATUS_COLORS[item.status] }]}>{STATUS_LABELS[item.status]}</Text>
                  </View>
                </View>
                <View style={styles.orderBottom}>
                  <Text style={styles.orderTotal}>{"\u20B9"}{item.totalAmount + item.deliveryFee}</Text>
                  <Text style={styles.orderDate2}>{new Date(item.createdAt).toLocaleDateString()}</Text>
                </View>
              </Pressable>
            </Animated.View>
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
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerTitle: { fontFamily: "Poppins_700Bold", fontSize: 22, color: "#fff" },
  centerContainer: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  emptyIcon: { width: 100, height: 100, borderRadius: 50, backgroundColor: Colors.card, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  emptyTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 18, color: Colors.text },
  emptyText: { fontFamily: "Poppins_400Regular", fontSize: 14, color: Colors.textSecondary, textAlign: "center" },
  list: { paddingHorizontal: 16, paddingTop: 16 },
  orderCard: { backgroundColor: Colors.white, borderRadius: 14, padding: 16, marginBottom: 10, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 3 },
  orderTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  orderId: { fontFamily: "Poppins_700Bold", fontSize: 16, color: Colors.text },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusText: { fontFamily: "Poppins_600SemiBold", fontSize: 11 },
  orderBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  orderTotal: { fontFamily: "Poppins_700Bold", fontSize: 17, color: Colors.primary },
  orderDate2: { fontFamily: "Poppins_400Regular", fontSize: 12, color: Colors.textLight },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: "85%" },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  modalTitle: { fontFamily: "Poppins_700Bold", fontSize: 20, color: Colors.text },
  currentStatusBanner: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 14, marginBottom: 16 },
  currentStatusText: { fontFamily: "Poppins_700Bold", fontSize: 16 },
  statusSubtext: { fontFamily: "Poppins_400Regular", fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  progressBar: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, marginBottom: 8 },
  progressStep: { flexDirection: "row", alignItems: "center", flex: 1 },
  progressDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.border },
  progressLine: { flex: 1, height: 3, backgroundColor: Colors.border, marginHorizontal: 2 },
  sectionLabel: { fontFamily: "Poppins_600SemiBold", fontSize: 15, color: Colors.text, marginBottom: 10 },
  orderItemRow: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border },
  orderItemName: { fontFamily: "Poppins_500Medium", fontSize: 13, color: Colors.text },
  orderItemWeight: { fontFamily: "Poppins_400Regular", fontSize: 11, color: Colors.textLight },
  orderItemQty: { fontFamily: "Poppins_500Medium", fontSize: 13, color: Colors.textSecondary, marginRight: 12 },
  orderItemPrice: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: Colors.primary },
  summarySection: { marginTop: 16, paddingTop: 12 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  summaryLabel: { fontFamily: "Poppins_400Regular", fontSize: 14, color: Colors.textSecondary },
  summaryValue: { fontFamily: "Poppins_500Medium", fontSize: 14, color: Colors.text },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 8 },
  totalLabel: { fontFamily: "Poppins_600SemiBold", fontSize: 16, color: Colors.text },
  totalValue: { fontFamily: "Poppins_700Bold", fontSize: 18, color: Colors.primary },
  orderDate: { fontFamily: "Poppins_400Regular", fontSize: 12, color: Colors.textLight, textAlign: "center", marginTop: 16, marginBottom: 16 },
});
