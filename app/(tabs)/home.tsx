import { AppText as Text } from "@/src/components/AppText";
import Header from "@/src/components/Home/HomePageHeader/Header";
import { useTranslation } from "@/src/hooks/useTranslation";
import api from "@/src/services/api";
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    Image,
    ScrollView,
    TouchableOpacity,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const categories = [
  { id: "1", name: "All", icon: "🍽️" },
  { id: "2", name: "Burgers", icon: "🍔" },
  { id: "3", name: "Pizza", icon: "🍕" },
  { id: "4", name: "Shawarma", icon: "🥙" },
  { id: "5", name: "Asian", icon: "🍜" },
];

export default function HomeScreen() {
  const [searchText, setSearchText] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [restaurants, setRestaurants] = useState<any[]>([]);
  const [meta, setMeta] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const router = useRouter();
  const { t } = useTranslation();

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchText);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchText]);

  // Fetch from API
  useEffect(() => {
    fetchRestaurants(debouncedSearch);
  }, [debouncedSearch]);

  const fetchRestaurants = async (query: string) => {
    try {
      setLoading(true);
      setError("");
      const res = await api.searchRestaurants(query);
      // response logged in api service; normalize payload below

      // Normalize response shapes from the API. Some endpoints may return
      // the list directly, or wrapped under `data`, or double-wrapped.
      let restaurantsData: any[] = [];
      if (Array.isArray(res)) {
        restaurantsData = res;
      } else if (Array.isArray(res?.data)) {
        restaurantsData = res.data;
      } else if (Array.isArray(res?.data?.data)) {
        restaurantsData = res.data.data;
      }

      setRestaurants(restaurantsData);
      setMeta(res?.meta || res?.data?.meta || null);
    } catch (err: any) {
      setError(err?.message || "Failed to fetch restaurants");
      setRestaurants([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (text: string) => {
    setSearchText(text);
  };

  const handleCategory = (category: string) => {
    if (category === "All") {
      setSelectedCategory("");
      return;
    }
    const newCategory = selectedCategory === category ? "" : category;
    setSelectedCategory(newCategory);
  };

  const getFilteredRestaurants = () => {
    if (!selectedCategory || selectedCategory === "All") return restaurants;
    const cat = selectedCategory.toLowerCase();
    return restaurants.filter((item) =>
      item?.category_name?.toLowerCase().includes(cat) ||
      item?.cuisine?.toLowerCase().includes(cat) ||
      (item?.brand_name || item?.name)?.toLowerCase().includes(cat)
    );
  };

  const filteredRestaurants = getFilteredRestaurants();

  return (
    <SafeAreaView className="flex-1 bg-white">
      <Header onSearch={handleSearch} />

      

      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        
        {/* Categories Section */}
        <View className="px-4 mt-6">
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={categories}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingRight: 20 }}
            renderItem={({ item }) => {
              const isSelected = (item.name === "All" && selectedCategory === "") || selectedCategory === item.name;
              return (
                <TouchableOpacity
                  onPress={() => handleCategory(item.name)}
                  className={`flex-row items-center px-4 py-2.5 rounded-full mr-3 border ${
                    isSelected
                      ? "bg-[#FF5101] border-[#FF5101] shadow-md shadow-orange-200"
                      : "bg-white border-gray-100 shadow-sm"
                  }`}
                >
                  <Text className="mr-2 text-lg">{item.icon}</Text>
                  <Text
                    className={`text-sm font-bold ${
                      isSelected ? "text-white" : "text-gray-600"
                    }`}
                  >
                    {item.name}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        </View>

        <View className="px-4 mt-6 pb-6">
          <View className="flex-row justify-between items-center p-2">
            <Text className="text-xl font-bold text-black mb-3">
              {t('nearbyRestaurants')}
            </Text>
            <TouchableOpacity 
              onPress={() => router.push('/explore/map')}
              activeOpacity={0.7}
            >
              <Feather name="map-pin" size={20} color="#4169E1" />
            </TouchableOpacity>
          </View>

          {meta?.total !== undefined && (
            <Text className="text-sm text-gray-500 mb-2">
              {meta.total} {t('results found')} {meta.page && meta.total_pages ? `(Page ${meta.page} of ${meta.total_pages})` : ''}
            </Text>
          )}

          {loading ? (
            <View className="py-8">
              <ActivityIndicator size="large" color="#FF5101" />
            </View>
          ) : error ? (
            <Text className="text-center text-red-500 mt-8 text-base">
              {error}
            </Text>
          ) : filteredRestaurants.length === 0 ? (
            <Text className="text-center text-gray-500 mt-8 text-base">
              {t('noResult')}
            </Text>
          ) : (
            <FlatList
              data={filteredRestaurants}
              keyExtractor={(item) => item.id?.toString() || item.uuid || Math.random().toString()}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View className="h-4" />}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => {
                    router.push({
                      pathname: "/restaurant/[id]",
                      params: { id: item.id || item.uuid },
                    });
                  }}
                  activeOpacity={0.9}
                  className="bg-white rounded-2xl overflow-hidden shadow-lg shadow-black/10 mb-2"
                >
                  <View className="flex-row items-center gap-6 ps-4">
                    {/* Image on the left side */}
                    <View className="w-28 rounded-full">
                      <Image
                        source={{ uri: item.logo || "https://placehold.co/150x150/png" }}
                        className="w-full h-28 rounded-xl"
                        resizeMode="cover"
                      />
                    </View>

                    {/* Details on the right side */}
                    <View className="flex-1 ">
                      <Text className="text-lg font-bold text-black" numberOfLines={1}>
                        {item.restaurant_name || item.brand_name || item.name}
                      </Text>
                      <Text className="text-sm text-gray-600 mt-1" numberOfLines={2}>
                        {item.short_description || item.category_name}
                      </Text>

                      {item.discount ? (
                        <View className="mt-3 self-start bg-[#22C55E1A] px-3 py-1 rounded-full">
                          <Text className="text-green-500 text-xs font-medium">
                            {item.discount}
                          </Text>
                        </View>
                      ) : null}

                      <View className="flex-row gap-4 items-center mt-3" >
                        <View className="flex-row items-center">
                          <View className="flex-row items-center">
                            <Feather name="star" size={16} color="#FFD700" />
                            <Text className="ms-1 text-sm text-gray-800">
                              {item.rating || "4.0"}
                            </Text>
                          </View>
                        </View>

                        <View className="flex-row items-center gap-4" >
                          <View className="flex-row items-center ">
                            <Text className="ms-1 text-xs text-gray-500" numberOfLines={1} style={{ maxWidth: 100 }}>
                              Min Order: {item.min_order ? `${item.min_order}` : (item.min_order || "N/A")}
                            </Text>
                          </View>

                          <View className="flex-row items-center gap-4" >
                            <Text className="ms-1 text-xs text-gray-500" numberOfLines={1} style={{ maxWidth: 100 }}>
                              {item.min_order ? `${item.distance_km}km` : (item.distance || "N/A")}
                            </Text>
                          </View>
                        </View>
                      </View>
                    </View>
                  </View>

                  <Text className="border-t-2 border-gray-100 h-1 mt-4" ></Text>
                </TouchableOpacity>
              )}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}