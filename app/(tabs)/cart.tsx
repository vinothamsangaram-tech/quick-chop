import React from "react";
import {
  StyleSheet, Text, View, FlatList, Pressable, Platform, Alert,
} from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { useMutation } from "@tanstack/react-query";
import Animated, { FadeInDown } from "react-native-reanimated";
import Colors from "@/constants/colors";
import { useCart } from "@/lib/cart-context";
import { useAuth } from "@/lib/auth-context";
import { apiRequest, queryClient } from "@/lib/query-client";

function CartItemRow({ item, index }: { item: { product: any; quantity: number }; index: number }) {
  const { updateQuantity, removeFromCart } = useCart();

  const handleIncrease = () => {
    updateQuantity(item.product.id, item.quantity + 1);
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleDecrease = () => {
    if (item.quantity === 1) {
      removeFromCart(item.product.id);
    } else {
      updateQuantity(item.product.id, item.quantity - 1);
    }
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <Animated.View entering={FadeInDown.delay(index * 60).duration(400)}>
      <View style={styles.cartItem}>
        <Image source={{ uri: item.product.imageUrl }} style={styles.cartImage} contentFit="cover" transition={200} />
        <View style={styles.cartItemInfo}>
          <Text style={styles.cartItemName} numberOfLines={2}>{item.product.name}</Text>
          <Text style={styles.cartItemWeight}>{item.product.weight}</Text>
          <Text style={styles.cartItemPrice}>{"\u20B9"}{item.product.price * item.quantity}</Text>
        </View>
        <View style={styles.quantityControls}>
          <Pressable style={styles.qtyButton} onPress={handleDecrease}>
            <Ionicons name={item.quantity === 1 ? "trash-outline" : "remove"} size={16} color={item.quantity === 1 ? Colors.error : Colors.primary} />
          </Pressable>
          <Text style={styles.qtyText}>{item.quantity}</Text>
          <Pressable style={styles.qtyButton} onPress={handleIncrease}>
            <Ionicons name="add" size={16} color={Colors.primary} />
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const { items, totalPrice, totalItems, clearCart } = useCart();
  const { user } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const deliveryFee = totalPrice > 0 ? 30 : 0;

  const orderMutation = useMutation({
    mutationFn: () =>
      apiRequest("POST", "/api/orders", {
        userId: user?.id,
        items: items.map((i) => ({
          productId: i.product.id,
          productName: i.product.name,
          productPrice: i.product.price,
          productWeight: i.product.weight,
          quantity: i.quantity,
        })),
        totalAmount: totalPrice,
        deliveryFee,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders/customer"] });
      clearCart();
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert(
        "Order Placed!",
        `Your order of ${totalItems} items will be delivered in 30 minutes.`
      );
    },
    onError: () => {
      Alert.alert("Error", "Failed to place order. Please try again.");
    },
  });

  const handleClearCart = () => {
    Alert.alert("Clear Cart", "Are you sure you want to remove all items?", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: () => { clearCart(); if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } },
    ]);
  };

  const handleCheckout = () => {
    Alert.alert("Confirm Order", `Place order for ${totalItems} items (${"\u20B9"}${totalPrice + deliveryFee})?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Place Order", onPress: () => orderMutation.mutate() },
    ]);
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={["#2D8B4E", "#1E6B3A"]} style={[styles.header, { paddingTop: topPadding + 8 }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Ionicons name="cart" size={24} color="#fff" />
            <Text style={styles.headerTitle}>Your Cart</Text>
          </View>
          {items.length > 0 && (
            <Pressable style={styles.clearButton} onPress={handleClearCart}>
              <Ionicons name="trash-outline" size={18} color="#fff" />
            </Pressable>
          )}
        </View>
      </LinearGradient>

      {items.length === 0 ? (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIcon}>
            <Ionicons name="cart-outline" size={56} color={Colors.textLight} />
          </View>
          <Text style={styles.emptyTitle}>Your cart is empty</Text>
          <Text style={styles.emptyText}>Add some fresh vegetables to get started</Text>
        </View>
      ) : (
        <>
          <FlatList
            data={items}
            keyExtractor={(item) => item.product.id.toString()}
            contentContainerStyle={styles.cartList}
            showsVerticalScrollIndicator={false}
            renderItem={({ item, index }) => <CartItemRow item={item} index={index} />}
          />
          <View style={[styles.checkoutSection, { paddingBottom: Platform.OS === "web" ? 84 + 34 : 100 }]}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal ({totalItems} items)</Text>
              <Text style={styles.summaryValue}>{"\u20B9"}{totalPrice}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Delivery Fee</Text>
              <Text style={styles.summaryValue}>{"\u20B9"}{deliveryFee}</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.summaryRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>{"\u20B9"}{totalPrice + deliveryFee}</Text>
            </View>
            <Pressable
              style={({ pressed }) => [styles.checkoutButton, pressed && styles.checkoutButtonPressed]}
              onPress={handleCheckout}
              disabled={orderMutation.isPending}
            >
              <Text style={styles.checkoutButtonText}>{orderMutation.isPending ? "Placing Order..." : "Place Order"}</Text>
              {!orderMutation.isPending && <Ionicons name="arrow-forward" size={20} color="#fff" />}
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingBottom: 16 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  headerTitle: { fontFamily: "Poppins_700Bold", fontSize: 22, color: "#fff" },
  clearButton: { width: 38, height: 38, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" },
  emptyContainer: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 40 },
  emptyIcon: { width: 100, height: 100, borderRadius: 50, backgroundColor: Colors.card, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  emptyTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 18, color: Colors.text },
  emptyText: { fontFamily: "Poppins_400Regular", fontSize: 14, color: Colors.textSecondary, textAlign: "center" },
  cartList: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  cartItem: { flexDirection: "row", backgroundColor: Colors.white, borderRadius: 14, padding: 12, marginBottom: 10, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 6, elevation: 2, alignItems: "center" },
  cartImage: { width: 70, height: 70, borderRadius: 10, backgroundColor: Colors.card },
  cartItemInfo: { flex: 1, marginLeft: 12 },
  cartItemName: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: Colors.text, marginBottom: 2 },
  cartItemWeight: { fontFamily: "Poppins_400Regular", fontSize: 11, color: Colors.textLight, marginBottom: 4 },
  cartItemPrice: { fontFamily: "Poppins_700Bold", fontSize: 15, color: Colors.primary },
  quantityControls: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: Colors.inputBg, borderRadius: 10, paddingHorizontal: 4, paddingVertical: 4 },
  qtyButton: { width: 30, height: 30, borderRadius: 8, backgroundColor: Colors.white, alignItems: "center", justifyContent: "center" },
  qtyText: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: Colors.text, minWidth: 20, textAlign: "center" },
  checkoutSection: { backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 24, paddingTop: 20, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: -4 }, shadowOpacity: 1, shadowRadius: 12, elevation: 8 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  summaryLabel: { fontFamily: "Poppins_400Regular", fontSize: 14, color: Colors.textSecondary },
  summaryValue: { fontFamily: "Poppins_500Medium", fontSize: 14, color: Colors.text },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 10 },
  totalLabel: { fontFamily: "Poppins_600SemiBold", fontSize: 17, color: Colors.text },
  totalValue: { fontFamily: "Poppins_700Bold", fontSize: 20, color: Colors.primary },
  checkoutButton: { backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 14 },
  checkoutButtonPressed: { backgroundColor: Colors.primaryDark, transform: [{ scale: 0.98 }] },
  checkoutButtonText: { fontFamily: "Poppins_600SemiBold", fontSize: 16, color: "#fff" },
});
