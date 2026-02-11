import React, { useState, useRef, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  Pressable,
  Dimensions,
  Platform,
  ActivityIndicator,
  Alert,
  FlatList,
} from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import Colors from "@/constants/colors";
import { useAuth } from "@/lib/auth-context";
import { apiRequest } from "@/lib/query-client";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const galleryItems = [
  {
    id: "1",
    title: "Daily Specials",
    subtitle: "Fresh picks at best prices",
    color: "#E8F5E9",
    icon: "flash" as const,
  },
  {
    id: "2",
    title: "Meal Prep Kits",
    subtitle: "Ready-to-cook combos",
    color: "#FFF3E0",
    icon: "restaurant" as const,
  },
  {
    id: "3",
    title: "Farm to Table",
    subtitle: "Sourced from local farms",
    color: "#E3F2FD",
    icon: "leaf" as const,
  },
  {
    id: "4",
    title: "Organic Range",
    subtitle: "100% chemical free",
    color: "#F3E5F5",
    icon: "heart" as const,
  },
];

export default function LandingScreen() {
  const insets = useSafeAreaInsets();
  const { user, login } = useAuth();
  const [mobile, setMobile] = useState("");
  const [pin, setPin] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const galleryRef = useRef<FlatList>(null);
  const [activeGalleryIndex, setActiveGalleryIndex] = useState(0);

  useEffect(() => {
    if (user) {
      if (user.role === "admin") router.replace("/(admin)");
      else if (user.role === "agent") router.replace("/(agent)");
      else router.replace("/(tabs)");
    }
  }, [user]);

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveGalleryIndex((prev) => {
        const next = (prev + 1) % galleryItems.length;
        galleryRef.current?.scrollToIndex({ index: next, animated: true });
        return next;
      });
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleLogin = async () => {
    if (mobile.length < 10) {
      setError("Please enter a valid mobile number");
      return;
    }
    if (pin.length !== 4) {
      setError("Please enter a 4-digit PIN");
      return;
    }
    setError("");
    setIsLoading(true);
    try {
      const res = await apiRequest("POST", "/api/auth/login", { mobile, pin });
      const userData = await res.json();
      await login(userData);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (userData.role === "admin") router.replace("/(admin)");
      else if (userData.role === "agent") router.replace("/(agent)");
      else router.replace("/(tabs)");
    } catch (err: any) {
      const msg = err.message || "Login failed";
      setError(msg.includes("401") ? "Invalid mobile number or PIN" : msg);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoading(false);
    }
  };

  const topPadding = Platform.OS === "web" ? 67 : insets.top;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 }}
      showsVerticalScrollIndicator={false}
    >
      <LinearGradient
        colors={["#2D8B4E", "#1E6B3A", "#145A2C"]}
        style={[styles.heroSection, { paddingTop: topPadding + 20 }]}
      >
        <Animated.View entering={FadeInDown.delay(100).duration(600)} style={styles.logoRow}>
          <View style={styles.logoIcon}>
            <MaterialCommunityIcons name="knife" size={28} color="#fff" />
          </View>
          <View>
            <Text style={styles.logoText}>Quick & Chop</Text>
            <Text style={styles.tagline}>Freshly Cut, Ready to Cook</Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(200).duration(600)} style={styles.heroImageContainer}>
          <Image
            source={{ uri: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800" }}
            style={styles.heroImage}
            contentFit="cover"
            transition={300}
          />
          <LinearGradient
            colors={["transparent", "rgba(30, 107, 58, 0.8)"]}
            style={styles.heroOverlay}
          />
          <View style={styles.heroBadge}>
            <Ionicons name="time-outline" size={14} color="#fff" />
            <Text style={styles.heroBadgeText}>30 min delivery</Text>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(300).duration(600)} style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>500+</Text>
            <Text style={styles.statLabel}>Products</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>10K+</Text>
            <Text style={styles.statLabel}>Happy Users</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>30 min</Text>
            <Text style={styles.statLabel}>Delivery</Text>
          </View>
        </Animated.View>
      </LinearGradient>

      <View style={styles.contentSection}>
        <Animated.View entering={FadeInUp.delay(400).duration(600)} style={styles.loginCard}>
          <View style={styles.loginHeader}>
            <Ionicons name="person-circle-outline" size={32} color={Colors.primary} />
            <Text style={styles.loginTitle}>Welcome Back</Text>
          </View>

          {!!error && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color={Colors.error} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.inputGroup}>
            <View style={styles.inputWrapper}>
              <Ionicons name="call-outline" size={20} color={Colors.textLight} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Mobile Number"
                placeholderTextColor={Colors.textLight}
                keyboardType="phone-pad"
                value={mobile}
                onChangeText={setMobile}
                maxLength={15}
              />
            </View>
            <View style={styles.inputWrapper}>
              <Ionicons name="lock-closed-outline" size={20} color={Colors.textLight} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="4-Digit PIN"
                placeholderTextColor={Colors.textLight}
                keyboardType="number-pad"
                secureTextEntry
                value={pin}
                onChangeText={setPin}
                maxLength={4}
              />
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [styles.loginButton, pressed && styles.loginButtonPressed]}
            onPress={handleLogin}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Text style={styles.loginButtonText}>Login</Text>
                <Ionicons name="arrow-forward" size={20} color="#fff" />
              </>
            )}
          </Pressable>

          <Pressable
            style={styles.registerLink}
            onPress={() => router.push("/register")}
          >
            <Text style={styles.registerLinkText}>
              Don't have an account?{" "}
              <Text style={styles.registerLinkBold}>Create Account</Text>
            </Text>
          </Pressable>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(500).duration(600)} style={styles.videoSection}>
          <View style={styles.sectionHeader}>
            <Feather name="play-circle" size={22} color={Colors.primary} />
            <Text style={styles.sectionTitle}>See How It Works</Text>
          </View>
          <View style={styles.videoContainer}>
            <Image
              source={{ uri: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=800" }}
              style={styles.videoPlaceholder}
              contentFit="cover"
              transition={300}
            />
            <View style={styles.videoPlayOverlay}>
              <View style={styles.playButton}>
                <Ionicons name="play" size={36} color="#fff" />
              </View>
              <Text style={styles.videoLabel}>Watch our chefs prepare fresh vegetables</Text>
            </View>
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(600).duration(600)} style={styles.gallerySection}>
          <View style={styles.sectionHeader}>
            <Ionicons name="images-outline" size={22} color={Colors.primary} />
            <Text style={styles.sectionTitle}>Explore</Text>
          </View>

          <FlatList
            ref={galleryRef}
            data={galleryItems}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(item) => item.id}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / (SCREEN_WIDTH - 48));
              setActiveGalleryIndex(idx);
            }}
            renderItem={({ item }) => (
              <View style={[styles.galleryCard, { backgroundColor: item.color }]}>
                <View style={styles.galleryCardIcon}>
                  <Ionicons name={item.icon} size={32} color={Colors.primary} />
                </View>
                <Text style={styles.galleryCardTitle}>{item.title}</Text>
                <Text style={styles.galleryCardSubtitle}>{item.subtitle}</Text>
              </View>
            )}
          />

          <View style={styles.galleryDots}>
            {galleryItems.map((_, idx) => (
              <View
                key={idx}
                style={[
                  styles.dot,
                  idx === activeGalleryIndex && styles.dotActive,
                ]}
              />
            ))}
          </View>
        </Animated.View>

        <View style={styles.footer}>
          <MaterialCommunityIcons name="knife" size={20} color={Colors.textLight} />
          <Text style={styles.footerText}>Quick & Chop - Fresh Vegetables Delivered</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  heroSection: {
    paddingHorizontal: 24,
    paddingBottom: 28,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  logoIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 24,
    color: "#fff",
  },
  tagline: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: "rgba(255,255,255,0.8)",
    marginTop: -2,
  },
  heroImageContainer: {
    borderRadius: 16,
    overflow: "hidden",
    height: 180,
    marginBottom: 16,
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  heroOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
  },
  heroBadge: {
    position: "absolute",
    bottom: 12,
    left: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  heroBadgeText: {
    fontFamily: "Poppins_500Medium",
    fontSize: 12,
    color: "#fff",
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statNumber: {
    fontFamily: "Poppins_700Bold",
    fontSize: 18,
    color: "#fff",
  },
  statLabel: {
    fontFamily: "Poppins_400Regular",
    fontSize: 11,
    color: "rgba(255,255,255,0.7)",
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: "rgba(255,255,255,0.25)",
  },
  contentSection: {
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  loginCard: {
    backgroundColor: Colors.white,
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 6,
  },
  loginHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 20,
  },
  loginTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 20,
    color: Colors.text,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFEBEE",
    padding: 12,
    borderRadius: 10,
    marginBottom: 14,
  },
  errorText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: Colors.error,
    flex: 1,
  },
  inputGroup: {
    gap: 12,
    marginBottom: 18,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.inputBg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  inputIcon: {
    paddingLeft: 14,
  },
  input: {
    flex: 1,
    fontFamily: "Poppins_400Regular",
    fontSize: 15,
    color: Colors.text,
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  loginButton: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  loginButtonPressed: {
    backgroundColor: Colors.primaryDark,
    transform: [{ scale: 0.98 }],
  },
  loginButtonText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 16,
    color: "#fff",
  },
  registerLink: {
    alignItems: "center",
    marginTop: 16,
  },
  registerLinkText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 14,
    color: Colors.textSecondary,
  },
  registerLinkBold: {
    fontFamily: "Poppins_600SemiBold",
    color: Colors.primary,
  },
  videoSection: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 14,
  },
  sectionTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 18,
    color: Colors.text,
  },
  videoContainer: {
    borderRadius: 16,
    overflow: "hidden",
    height: 200,
  },
  videoPlaceholder: {
    width: "100%",
    height: "100%",
  },
  videoPlayOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  playButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(45, 139, 78, 0.9)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  videoLabel: {
    fontFamily: "Poppins_500Medium",
    fontSize: 13,
    color: "#fff",
    textAlign: "center",
  },
  gallerySection: {
    marginBottom: 24,
  },
  galleryCard: {
    width: SCREEN_WIDTH - 48,
    borderRadius: 16,
    padding: 28,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 140,
  },
  galleryCardIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(45, 139, 78, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  galleryCardTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 18,
    color: Colors.text,
    marginBottom: 4,
  },
  galleryCardSubtitle: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
  },
  galleryDots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    marginTop: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  dotActive: {
    backgroundColor: Colors.primary,
    width: 20,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 20,
  },
  footerText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: Colors.textLight,
  },
});
