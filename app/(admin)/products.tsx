import React, { useState } from "react";
import {
  StyleSheet, Text, View, FlatList, Pressable, Platform, TextInput,
  Modal, ActivityIndicator, Alert, KeyboardAvoidingView, ScrollView,
} from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useMutation } from "@tanstack/react-query";
import Colors from "@/constants/colors";
import { apiRequest, queryClient } from "@/lib/query-client";
import type { Product } from "@shared/schema";

function ProductForm({ product, onClose, isEditing }: { product?: Product; onClose: () => void; isEditing: boolean }) {
  const [name, setName] = useState(product?.name || "");
  const [price, setPrice] = useState(product?.price?.toString() || "");
  const [weight, setWeight] = useState(product?.weight || "");
  const [imageUrl, setImageUrl] = useState(product?.imageUrl || "");
  const [category, setCategory] = useState(product?.category || "vegetables");

  const mutation = useMutation({
    mutationFn: async () => {
      const data = { name, price: parseInt(price), weight, imageUrl, category };
      if (isEditing && product) {
        return apiRequest("PUT", `/api/admin/products/${product.id}`, data);
      }
      return apiRequest("POST", "/api/admin/products", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      onClose();
    },
  });

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalOverlay}>
      <View style={styles.modalContent}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{isEditing ? "Edit Product" : "Add Product"}</Text>
          <Pressable onPress={onClose}>
            <Ionicons name="close" size={24} color={Colors.text} />
          </Pressable>
        </View>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={styles.fieldLabel}>Name</Text>
          <TextInput style={styles.fieldInput} value={name} onChangeText={setName} placeholder="Product name" placeholderTextColor={Colors.textLight} />

          <Text style={styles.fieldLabel}>Price (INR)</Text>
          <TextInput style={styles.fieldInput} value={price} onChangeText={setPrice} placeholder="Price" keyboardType="number-pad" placeholderTextColor={Colors.textLight} />

          <Text style={styles.fieldLabel}>Weight</Text>
          <TextInput style={styles.fieldInput} value={weight} onChangeText={setWeight} placeholder="e.g. 500g" placeholderTextColor={Colors.textLight} />

          <Text style={styles.fieldLabel}>Image URL</Text>
          <TextInput style={styles.fieldInput} value={imageUrl} onChangeText={setImageUrl} placeholder="Image URL" placeholderTextColor={Colors.textLight} />

          <Text style={styles.fieldLabel}>Category</Text>
          <TextInput style={styles.fieldInput} value={category} onChangeText={setCategory} placeholder="Category" placeholderTextColor={Colors.textLight} />

          <Pressable style={({ pressed }) => [styles.saveButton, pressed && { opacity: 0.8 }]} onPress={() => mutation.mutate()} disabled={mutation.isPending}>
            {mutation.isPending ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>{isEditing ? "Update" : "Add Product"}</Text>}
          </Pressable>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

export default function AdminProducts() {
  const insets = useSafeAreaInsets();
  const topPadding = Platform.OS === "web" ? 67 : insets.top;
  const [showForm, setShowForm] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | undefined>();

  const { data: products, isLoading } = useQuery<Product[]>({ queryKey: ["/api/products"] });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/admin/products/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/products"] }),
  });

  const handleDelete = (product: Product) => {
    Alert.alert("Delete Product", `Remove "${product.name}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteMutation.mutate(product.id) },
    ]);
  };

  const handleEdit = (product: Product) => {
    setEditProduct(product);
    setShowForm(true);
  };

  const handleClose = () => {
    setShowForm(false);
    setEditProduct(undefined);
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={["#1A1A2E", "#16213E"]} style={[styles.header, { paddingTop: topPadding + 8 }]}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>Manage Products</Text>
          <Pressable style={styles.addButton} onPress={() => setShowForm(true)}>
            <Ionicons name="add" size={22} color="#fff" />
          </Pressable>
        </View>
      </LinearGradient>

      {isLoading ? (
        <View style={styles.centerContainer}><ActivityIndicator size="large" color={Colors.primary} /></View>
      ) : (
        <FlatList
          data={products || []}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={[styles.list, { paddingBottom: Platform.OS === "web" ? 84 + 34 : 100 }]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={styles.productRow}>
              <Image source={{ uri: item.imageUrl }} style={styles.productImage} contentFit="cover" transition={200} />
              <View style={styles.productInfo}>
                <Text style={styles.productName} numberOfLines={1}>{item.name}</Text>
                <Text style={styles.productMeta}>{item.weight} - {"\u20B9"}{item.price}</Text>
              </View>
              <View style={styles.actions}>
                <Pressable style={styles.editBtn} onPress={() => handleEdit(item)}>
                  <Ionicons name="create-outline" size={18} color="#2196F3" />
                </Pressable>
                <Pressable style={styles.deleteBtn} onPress={() => handleDelete(item)}>
                  <Ionicons name="trash-outline" size={18} color={Colors.error} />
                </Pressable>
              </View>
            </View>
          )}
        />
      )}

      <Modal visible={showForm} animationType="slide" transparent>
        <ProductForm product={editProduct} onClose={handleClose} isEditing={!!editProduct} />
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
  centerContainer: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { paddingHorizontal: 16, paddingTop: 16 },
  productRow: { flexDirection: "row", alignItems: "center", backgroundColor: Colors.white, borderRadius: 14, padding: 12, marginBottom: 10, shadowColor: Colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 1, shadowRadius: 8, elevation: 3 },
  productImage: { width: 56, height: 56, borderRadius: 10, backgroundColor: Colors.card },
  productInfo: { flex: 1, marginLeft: 12 },
  productName: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: Colors.text },
  productMeta: { fontFamily: "Poppins_400Regular", fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  actions: { flexDirection: "row", gap: 8 },
  editBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#E3F2FD", alignItems: "center", justifyContent: "center" },
  deleteBtn: { width: 36, height: 36, borderRadius: 10, backgroundColor: "#FFEBEE", alignItems: "center", justifyContent: "center" },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalContent: { backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: "80%" },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 20 },
  modalTitle: { fontFamily: "Poppins_700Bold", fontSize: 20, color: Colors.text },
  fieldLabel: { fontFamily: "Poppins_500Medium", fontSize: 13, color: Colors.textSecondary, marginBottom: 6, marginTop: 12 },
  fieldInput: { fontFamily: "Poppins_400Regular", fontSize: 15, color: Colors.text, backgroundColor: Colors.inputBg, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 14, paddingVertical: 12 },
  saveButton: { backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 15, alignItems: "center", marginTop: 20, marginBottom: 20 },
  saveButtonText: { fontFamily: "Poppins_600SemiBold", fontSize: 16, color: "#fff" },
});
