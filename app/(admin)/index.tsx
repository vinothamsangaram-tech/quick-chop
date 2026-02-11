import React from "react";
import { StyleSheet, Text, View, Pressable, Platform, ScrollView } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import Colors from "@/constants/colors";
import { useAuth } from "@/lib/auth-context";
import type { Order, Product } from "@shared/schema";

export default function AdminDashboard() {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  const { data: orders } = useQuery<Order[]>({ queryKey: ["/api/admin/orders"] });
  const { data: products } = useQuery<Product[]>({ queryKey: ["/api/products"] });
  const { data: agents } = useQuery<any[]>({ queryKey: ["/api/admin/agents"] });

  const pendingOrders = (orders || []).filter(o => o.status === "pending").length;
  const activeOrders = (orders || []).filter(o => !["delivered", "cancelled"].includes(o.status)).length;
  const deliveredOrders = (orders || []).filter(o => o.status === "delivered").length;
  const totalRevenue = (orders || []).filter(o => o.status === "delivered").reduce((sum, o) => sum + o.totalAmount + o.deliveryFee, 0);

  const handleLogout = async () => {
    await logout();
    router.replace("/");
  };

  const StatCard = ({ icon, label, value, color }: { icon: any; label: string; value: string | number; color: string }) => (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <Ionicons name={icon} size={24} color={color} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 84 + 34 : 100 }}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={["#1A1A2E", "#16213E"]}
        style={[styles.header, { paddingTop: topPadding + 8 }]}
      >
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View style={styles.logoSmall}>
              <MaterialCommunityIcons name="shield-crown" size={20} color="#FFD700" />
            </View>
            <View>
              <Text style={styles.greeting}>Admin Panel</Text>
              <Text style={styles.subGreeting}>Welcome, {user?.name}</Text>
            </View>
          </View>
          <Pressable style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={22} color="#fff" />
          </Pressable>
        </View>
      </LinearGradient>

      <View style={styles.content}>
        <Text style={styles.sectionTitle}>Overview</Text>
        <View style={styles.statsGrid}>
          <StatCard icon="bag-handle" label="Pending" value={pendingOrders} color="#FF6B35" />
          <StatCard icon="bicycle" label="Active" value={activeOrders} color="#2196F3" />
          <StatCard icon="checkmark-circle" label="Delivered" value={deliveredOrders} color="#4CAF50" />
          <StatCard icon="cash" label="Revenue" value={`\u20B9${totalRevenue}`} color="#9C27B0" />
        </View>

        <Text style={styles.sectionTitle}>Quick Info</Text>
        <View style={styles.infoRow}>
          <View style={styles.infoCard}>
            <Ionicons name="leaf" size={28} color={Colors.primary} />
            <Text style={styles.infoValue}>{(products || []).length}</Text>
            <Text style={styles.infoLabel}>Products</Text>
          </View>
          <View style={styles.infoCard}>
            <Ionicons name="people" size={28} color="#2196F3" />
            <Text style={styles.infoValue}>{(agents || []).length}</Text>
            <Text style={styles.infoLabel}>Agents</Text>
          </View>
          <View style={styles.infoCard}>
            <Ionicons name="receipt" size={28} color="#FF6B35" />
            <Text style={styles.infoValue}>{(orders || []).length}</Text>
            <Text style={styles.infoLabel}>Total Orders</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  logoSmall: { width: 40, height: 40, borderRadius: 12, backgroundColor: "rgba(255,215,0,0.15)", alignItems: "center", justifyContent: "center" },
  greeting: { fontFamily: "Poppins_700Bold", fontSize: 20, color: "#fff" },
  subGreeting: { fontFamily: "Poppins_400Regular", fontSize: 13, color: "rgba(255,255,255,0.7)" },
  logoutButton: { width: 40, height: 40, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.1)", alignItems: "center", justifyContent: "center" },
  content: { paddingHorizontal: 20, paddingTop: 20 },
  sectionTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 18, color: Colors.text, marginBottom: 14 },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 24 },
  statCard: { width: "47%" as any, backgroundColor: Colors.white, borderRadius: 14, padding: 16, borderLeftWidth: 4, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 3 },
  statValue: { fontFamily: "Poppins_700Bold", fontSize: 22, color: Colors.text, marginTop: 8 },
  statLabel: { fontFamily: "Poppins_400Regular", fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  infoRow: { flexDirection: "row", gap: 12 },
  infoCard: { flex: 1, backgroundColor: Colors.white, borderRadius: 14, padding: 16, alignItems: "center", shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 3 },
  infoValue: { fontFamily: "Poppins_700Bold", fontSize: 24, color: Colors.text, marginTop: 8 },
  infoLabel: { fontFamily: "Poppins_400Regular", fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
});
