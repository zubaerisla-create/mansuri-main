import { useCart } from "@/src/hooks/useCart";
import api from "@/src/services/api";
import { Feather } from "@expo/vector-icons";
import * as Linking from "expo-linking";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  ScrollView,
  Share,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { Category, MenuItem, MenuResponse } from "@/src/types";

type FilterType = "All" | "Offer";
type ViewMode = "list" | "grid";

interface ExtendedMenuItem extends MenuItem {
  hasOffer?: boolean;
}

type CategoryHeader = Category & {
  isHeader: true;
  id: string;
};

type RestaurantListItem = Category | CategoryHeader | MenuItem;

export default function RestaurantDetail() {
  const { top, bottom } = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { getTotalItems, toggleFavorite, isFavorite } = useCart();
  const cartCount = getTotalItems();

  const [categories, setCategories] = useState<Category[]>([]);
  const [restaurantName, setRestaurantName] = useState("");
  const [branchImage, setBranchImage] = useState("");
  const [restaurantMeta, setRestaurantMeta] = useState<MenuResponse['meta'] | null>(null);

  const [displayedCategories, setDisplayedCategories] = useState<Category[]>([]);
  const [filteredCategories, setFilteredCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("grid"); // Default: grid/column view
  const [activeFilter, setActiveFilter] = useState<FilterType>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [shareModalVisible, setShareModalVisible] = useState(false);
  const [isRestaurantFavorite, setIsRestaurantFavorite] = useState(false);

  // Fetch menu data function
  const fetchMenuData = async () => {
    try {
      setLoading(true);
      setError(null);
      const res: MenuResponse = await api.getRestaurantMenu(id as string);
      if (res.success) {
        setCategories(res.data);
        setFilteredCategories(res.data);
        setDisplayedCategories(res.data);
        setRestaurantName(res.meta.branch_name);
        setBranchImage(res.meta.cover_photo || "");
        setRestaurantMeta(res.meta);
        setIsRestaurantFavorite(isFavorite(id as string));
      }
    } catch (err: any) {
      const errorMessage = err?.message || 'An unexpected error occurred while loading the menu.';
      setError(errorMessage);
      console.error("Error fetching menu:", err);
    } finally {
      setLoading(false);
    }
  };

  // Load menu data on mount
  useEffect(() => {
    fetchMenuData();
  }, [id, isFavorite]);

  // Apply filters & search
  useEffect(() => {
    let filtered = categories.map(cat => ({
      ...cat,
      items: cat.items.filter(item => {
        const matchesSearch = !searchQuery.trim() ||
          item.name.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
          item.description.toLowerCase().includes(searchQuery.toLowerCase().trim());

        const matchesFilter = activeFilter === "All" || (activeFilter === "Offer" && (item as ExtendedMenuItem).hasOffer);

        return matchesSearch && matchesFilter;
      })
    })).filter(cat => cat.items.length > 0);

    setFilteredCategories(filtered);
    setDisplayedCategories(filtered);
  }, [activeFilter, searchQuery, categories]);

  // Clear search function
  const handleClearSearch = () => {
    setSearchQuery("");
  };

  const handleToggleFavorite = () => {
    toggleFavorite({
      id: id as string,
      name: restaurantName,
      image: branchImage,
      cuisine: "",
      rating: 0,
      deliveryTime: "",
    });
    setIsRestaurantFavorite(!isRestaurantFavorite);

    Alert.alert(
      isRestaurantFavorite ? "Removed from favorites" : "Added to favorites",
      isRestaurantFavorite
        ? `${restaurantName} has been removed from your favorites`
        : `${restaurantName} has been added to your favorites`,
    );
  };

  const handleShare = async (platform?: string) => {
    const shareUrl = Linking.createURL(`/restaurant/${id}`);
    const message = `Check out ${restaurantName} on FoodApp!\n${shareUrl}`;

    if (platform === "more") {
      try {
        await Share.share({
          message: message,
          title: `Share ${restaurantName}`,
        });
      } catch (error) {
        console.error("Error sharing:", error);
      }
    } else {
      Alert.alert(
        "Coming Soon",
        `Sharing to ${platform} will be available soon!`,
      );
    }

    setShareModalVisible(false);
  };

  // ─── LIST (Row) view: flat list with category headers ───────────────────────
  const renderListItem = ({ item }: { item: MenuItem | CategoryHeader }) => {
    if ('isHeader' in item) {
      return (
        <View style={{ backgroundColor: '#f9fafb', paddingHorizontal: 16, paddingVertical: 12, marginTop: 4 }}>
          <Text style={{ fontSize: 18, fontWeight: '700', color: '#111827' }}>{item.category_name}</Text>
        </View>
      );
    }

    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={() => {
          router.push(`/restaurant/item/${item.id}?id=${id}`);
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: '#f3f4f6', paddingHorizontal: 16 }}>
          <Image
            source={{ uri: item.image || branchImage || "https://placehold.co/150x150/png" }}
            style={{ width: 96, height: 96, borderRadius: 12, marginRight: 16 }}
            resizeMode="cover"
          />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 }}>
              <Text style={{ fontSize: 15, fontWeight: '600', color: '#000', flex: 1 }}>
                {item.name}
              </Text>
              <Text style={{ fontSize: 13, fontWeight: '500', color: '#6b7280', marginLeft: 8 }}>
                {item.category_name}
              </Text>
            </View>
            <Text style={{ fontSize: 13, color: '#6b7280', marginTop: 4 }} numberOfLines={2}>
              {item.description}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, marginTop: 8 }}>
              <Text style={{ fontSize: 12, color: '#f97316' }}>
                🔥 {item.calories} Calories
              </Text>
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#f97316' }}>
                {parseFloat(item.price).toFixed(2)} SAR
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  // ─── GRID (Column) view: category header + 2-column cards ───────────────────
  const renderCategoryGrid = ({ item: category }: { item: Category }) => (
    <View>
      {/* Category Header */}
      <View style={{ backgroundColor: '#f9fafb', paddingHorizontal: 16, paddingVertical: 12, marginTop: 12 }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: '#111827' }}>{category.category_name}</Text>
      </View>
      {/* 2-Column Items Grid */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 8, paddingTop: 8 }}>
        {category.items.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={{ width: '50%', padding: 6 }}
            activeOpacity={0.75}
            onPress={() => router.push(`/restaurant/item/${item.id}?id=${id}`)}
          >
            <View style={{
              backgroundColor: 'white',
              borderRadius: 14,
              borderWidth: 1,
              borderColor: '#f3f4f6',
              overflow: 'hidden',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.08,
              shadowRadius: 4,
              elevation: 3,
            }}>
              <Image
                source={{ uri: item.image || branchImage || 'https://placehold.co/150x150/png' }}
                style={{ width: '100%', height: 120 }}
                resizeMode="cover"
              />
              <View style={{ padding: 10 }}>
                <Text style={{ fontSize: 13, fontWeight: '600', color: '#111827' }} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={{ fontSize: 11, color: '#6b7280', marginTop: 3 }} numberOfLines={2}>
                  {item.description}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                  <Text style={{ fontSize: 12, color: '#f97316' }}>🔥 {item.calories} cal</Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: '#f97316' }}>
                    {parseFloat(item.price).toFixed(2)} SAR
                  </Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  // ─── Flattened data for list mode (headers + items) ─────────────────────────
  const flattenedData: Array<MenuItem | CategoryHeader> = displayedCategories.flatMap(cat => [
    { ...cat, isHeader: true, id: `header-${cat.category_id}` } as CategoryHeader,
    ...cat.items
  ]);
  const listData: RestaurantListItem[] = viewMode === 'grid' ? displayedCategories : flattenedData;

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'white' }}>
        <ActivityIndicator size="large" color="#f97316" />
        <Text style={{ fontSize: 18, color: '#6b7280', marginTop: 8 }}>
          Loading menu...
        </Text>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: 'white' }}>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 }}>
          <View style={{ backgroundColor: '#fef2f2', borderRadius: 16, padding: 24, borderWidth: 1, borderColor: '#fecaca', alignItems: 'center' }}>
            <Feather name="alert-circle" size={48} color="#dc2626" />
            <Text style={{ fontSize: 20, fontWeight: '700', color: '#111827', marginTop: 16, textAlign: 'center' }}>
              Unable to Load Menu
            </Text>
            <Text style={{ fontSize: 15, color: '#6b7280', marginTop: 12, textAlign: 'center', lineHeight: 22 }}>
              {error}
            </Text>
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 24, width: '100%' }}>
              <TouchableOpacity
                onPress={() => {
                  setError(null);
                  setLoading(true);
                  fetchMenuData();
                }}
                style={{ flex: 1, backgroundColor: '#ea580c', borderRadius: 8, paddingVertical: 12 }}
              >
                <Text style={{ color: 'white', fontWeight: '600', textAlign: 'center' }}>
                  Try Again
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => router.back()}
                style={{ flex: 1, backgroundColor: '#d1d5db', borderRadius: 8, paddingVertical: 12 }}
              >
                <Text style={{ color: '#1f2937', fontWeight: '600', textAlign: 'center' }}>
                  Go Back
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: 'white' }}>
      {/* Header Image */}
      <Image
        source={{ uri: branchImage || "https://placehold.co/400x300/png" }}
        style={{ width: '100%', height: 256 }}
        resizeMode="cover"
      />

      {/* Main Content — data & renderItem switch based on viewMode */}
      <FlatList<RestaurantListItem>
        data={listData}
        keyExtractor={(item) =>
          viewMode === 'grid'
            ? `cat-${(item as Category).category_id}`
            : (item as any).id
        }
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: bottom + 120 }}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: 16, marginTop: 80, paddingBottom: 16 }}>
            {/* Restaurant Info Card */}
            <View style={{
              backgroundColor: 'white',
              borderRadius: 16,
              padding: 20,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 5,
              marginTop: -40,
              marginBottom: 24,
              borderWidth: 1,
              borderColor: '#f3f4f6',
            }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 22, fontWeight: '700', color: '#000' }} numberOfLines={2}>
                    {restaurantName}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                    <View style={{ backgroundColor: '#ffedd5', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4 }}>
                      <Text style={{ color: '#ea580c', fontSize: 11, fontWeight: '700' }}>
                        {restaurantMeta?.category_name?.toUpperCase() || "RESTAURANT"}
                      </Text>
                    </View>
                    <Text style={{ color: '#d1d5db' }}>•</Text>
                    <Text style={{ fontSize: 13, color: '#9ca3af' }}>
                      ID: {id?.toString().substring(0, 8)}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={{ height: 1, backgroundColor: '#f3f4f6', marginVertical: 16 }} />

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ backgroundColor: '#eff6ff', padding: 8, borderRadius: 999 }}>
                    <Feather name="map-pin" size={14} color="#3b82f6" />
                  </View>
                  <View>
                    <Text style={{ fontSize: 10, color: '#9ca3af', fontWeight: '700' }}>DISTANCE</Text>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: '#111827' }}>
                      {restaurantMeta?.distance_km ? `${restaurantMeta.distance_km} km` : "N/A"}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ backgroundColor: '#f0fdf4', padding: 8, borderRadius: 999 }}>
                    <Feather name="shopping-bag" size={14} color="#22c55e" />
                  </View>
                  <View>
                    <Text style={{ fontSize: 10, color: '#9ca3af', fontWeight: '700' }}>MIN ORDER</Text>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: '#111827' }}>
                      {restaurantMeta?.min_order ? `${parseFloat(restaurantMeta.min_order).toFixed(2)}` : "0.00"}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ backgroundColor: '#fff7ed', padding: 8, borderRadius: 999 }}>
                    <Feather name="clock" size={14} color="#f97316" />
                  </View>
                  <View>
                    <Text style={{ fontSize: 10, color: '#9ca3af', fontWeight: '700' }}>PICKUP</Text>
                    <Text style={{ fontSize: 13, fontWeight: '600', color: '#111827' }}>25 min</Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Search Bar */}
            <View style={{ position: 'relative', marginBottom: 16 }}>
              <Feather
                name="search"
                size={20}
                color="#999"
                style={{ position: "absolute", left: 16, top: 14, zIndex: 10 }}
              />
              <TextInput
                style={{
                  backgroundColor: '#f3f4f6',
                  borderRadius: 12,
                  paddingVertical: 12,
                  paddingLeft: 48,
                  paddingRight: 48,
                  fontSize: 15,
                }}
                placeholder="Search menu items..."
                placeholderTextColor="#999"
                value={searchQuery}
                onChangeText={setSearchQuery}
                returnKeyType="search"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={handleClearSearch}
                  style={{ position: "absolute", right: 16, top: 14, zIndex: 10 }}
                >
                  <Feather name="x" size={20} color="#999" />
                </TouchableOpacity>
              )}
            </View>

            {/* Items Header + View Toggle */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, padding: 4 }}>
              <Text style={{ fontSize: 18, fontWeight: '600', color: '#111827' }}>Items</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {/* Row / List icon */}
                <TouchableOpacity
                  onPress={() => setViewMode("list")}
                  style={{
                    padding: 8,
                    borderRadius: 8,
                    backgroundColor: viewMode === "list" ? '#ea580c' : '#e5e7eb',
                  }}
                >
                  <Feather
                    name="list"
                    size={20}
                    color={viewMode === "list" ? "white" : "#666"}
                  />
                </TouchableOpacity>
                {/* Column / Grid icon */}
                <TouchableOpacity
                  onPress={() => setViewMode("grid")}
                  style={{
                    padding: 8,
                    borderRadius: 8,
                    backgroundColor: viewMode === "grid" ? '#ea580c' : '#e5e7eb',
                  }}
                >
                  <Feather
                    name="grid"
                    size={20}
                    color={viewMode === "grid" ? "white" : "#666"}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {/* Filter Tabs */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 16 }}
            >
              <View style={{ flexDirection: 'row', gap: 12 }}>
                {(["All", "Offer"] as FilterType[]).map((filter) => (
                  <TouchableOpacity
                    key={filter}
                    onPress={() => setActiveFilter(filter)}
                    style={{
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 999,
                      backgroundColor: activeFilter === filter ? '#ea580c' : '#e5e7eb',
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 14,
                        fontWeight: '500',
                        color: activeFilter === filter ? 'white' : '#374151',
                      }}
                    >
                      {filter}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => {
          if (viewMode === 'grid') {
            // Grid/Column mode: render full category with 2-column card layout
            return renderCategoryGrid({ item: item as Category });
          } else {
            // List/Row mode: render flat item rows with category headers
            return renderListItem({ item: item as any });
          }
        }}
        ListEmptyComponent={() => (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <Feather name="search" size={48} color="#ccc" />
            <Text style={{ color: '#9ca3af', fontSize: 15, marginTop: 8 }}>No items found</Text>
          </View>
        )}
      />

      {/* Floating Cart Button */}
      <TouchableOpacity
        onPress={() => {
          router.push("/order-process/cart/cart");
        }}
        style={{
          position: 'absolute',
          bottom: 96,
          right: 24,
          backgroundColor: '#ea580c',
          width: 64,
          height: 64,
          borderRadius: 32,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.3,
          shadowRadius: 8,
          elevation: 8,
          borderWidth: 2,
          borderColor: 'white',
        }}
      >
        <Feather name="shopping-cart" size={28} color="white" />
        {cartCount > 0 && (
          <View style={{
            position: 'absolute',
            top: -8,
            right: -8,
            backgroundColor: '#ef4444',
            minWidth: 24,
            height: 24,
            borderRadius: 12,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 2,
            borderColor: 'white',
          }}>
            <Text style={{ color: 'white', fontSize: 11, fontWeight: '700', paddingHorizontal: 4 }}>
              {cartCount > 99 ? "99+" : cartCount}
            </Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Top Right Actions */}
      <View style={{ position: 'absolute', top: top + 8, right: 16, flexDirection: 'row', gap: 12 }}>
        <TouchableOpacity
          style={{ backgroundColor: 'white', padding: 12, borderRadius: 999, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 5 }}
          onPress={handleToggleFavorite}
        >
          <Feather
            name="heart"
            size={24}
            color={isRestaurantFavorite ? "#FF4D4F" : "#666"}
          />
        </TouchableOpacity>
        <TouchableOpacity
          style={{ backgroundColor: 'white', padding: 12, borderRadius: 999, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4, elevation: 5 }}
          onPress={() => setShareModalVisible(true)}
        >
          <Feather name="share-2" size={24} color="#000" />
        </TouchableOpacity>
      </View>

      {/* Back Button */}
      <TouchableOpacity
        onPress={() => router.back()}
        style={{
          position: 'absolute',
          top: top + 8,
          left: 16,
          backgroundColor: 'white',
          padding: 12,
          borderRadius: 9999,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.2,
          shadowRadius: 4,
          elevation: 5,
        }}
      >
        <Feather name="arrow-left" size={24} color="#000" />
      </TouchableOpacity>

      {/* Share Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={shareModalVisible}
        onRequestClose={() => setShareModalVisible(false)}
      >
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <View style={{ backgroundColor: 'white', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: '#111827' }}>
                Share Restaurant
              </Text>
              <TouchableOpacity onPress={() => setShareModalVisible(false)}>
                <Feather name="x" size={24} color="#666" />
              </TouchableOpacity>
            </View>

            <Text style={{ color: '#6b7280', marginBottom: 24 }}>
              Share {restaurantName} with your friends
            </Text>

            <View style={{ flexDirection: 'row', justifyContent: 'space-around', marginBottom: 32 }}>
              <TouchableOpacity style={{ alignItems: 'center' }} onPress={() => handleShare("WhatsApp")}>
                <View style={{ width: 64, height: 64, backgroundColor: '#dcfce7', borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
                  <Feather name="message-circle" size={28} color="#25D366" />
                </View>
                <Text style={{ fontSize: 13, color: '#374151' }}>WhatsApp</Text>
              </TouchableOpacity>

              <TouchableOpacity style={{ alignItems: 'center' }} onPress={() => handleShare("Facebook")}>
                <View style={{ width: 64, height: 64, backgroundColor: '#dbeafe', borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
                  <Feather name="facebook" size={28} color="#1877F2" />
                </View>
                <Text style={{ fontSize: 13, color: '#374151' }}>Facebook</Text>
              </TouchableOpacity>

              <TouchableOpacity style={{ alignItems: 'center' }} onPress={() => handleShare("Twitter")}>
                <View style={{ width: 64, height: 64, backgroundColor: '#eff6ff', borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
                  <Feather name="twitter" size={28} color="#1DA1F2" />
                </View>
                <Text style={{ fontSize: 13, color: '#374151' }}>Twitter</Text>
              </TouchableOpacity>

              <TouchableOpacity style={{ alignItems: 'center' }} onPress={() => handleShare("Instagram")}>
                <View style={{ width: 64, height: 64, backgroundColor: '#fce7f3', borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
                  <Feather name="instagram" size={28} color="#E4405F" />
                </View>
                <Text style={{ fontSize: 13, color: '#374151' }}>Instagram</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, borderTopWidth: 1, borderTopColor: '#e5e7eb' }}
              onPress={() => handleShare("more")}
            >
              <Feather name="more-horizontal" size={20} color="#666" />
              <Text style={{ marginLeft: 8, color: '#374151', fontWeight: '500' }}>
                More Options
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
