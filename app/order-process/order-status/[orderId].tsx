import api from '@/src/services/api';
import { useCart } from '@/src/context/CartContext';
import { Feather } from '@expo/vector-icons';
import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

type OrderStatus = string;

interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  restaurantName: string;
  restaurantCuisine: string;
  restaurantDistance: string;
  restaurantImage: string;
  countdownSeconds?: number;
  carModel: string;
  carColor: string;
  plateNumber: string;
  customerName?: string;
  customerPhone?: string;
  itemsCount: number;
  total?: string;
  subtotal?: string;
  serviceFee?: string;
  vat?: string;
  items?: Array<{ name: string; quantity: number; price: number }>;
  note?: string;
  pickupTime?: string;
  userArrived?: boolean;
}

export default function OrderTrackingScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ orderId: string; orderNumber?: string; fromFeedback?: string; status?: string }>();
  const orderId = params.orderId || 'ORD-20260119-7842';
  const orderNumber = params.orderNumber || orderId;
  const fromFeedback = params.fromFeedback === 'true';
  const { clearCart } = useCart();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [arriving, setArriving] = useState(false);

  // Responsive calculations
  const responsiveWidth = (percentage: number) => (width * percentage) / 100;
  const responsiveHeight = (percentage: number) => (height * percentage) / 100;
  const responsiveFontSize = (baseSize: number) => {
    const scale = width / 375;
    return baseSize * Math.min(scale, 1.2);
  };

  // Fetch order data from API
  const fetchOrderDetails = async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      const response = await api.getOrderDetails(orderId);
      const data = response.data || response;

      if (data) {
        console.log('API Status:', data.status); // Log for debugging
        let finalStatus: OrderStatus = 'pending';
        const apiStatus = data.status?.toLowerCase();

        if (apiStatus === 'order_sent' || apiStatus === 'sent') finalStatus = 'order_sent';
        else if (apiStatus === 'preparing' || apiStatus === 'processing') finalStatus = 'preparing';
        else if (apiStatus === 'ready' || apiStatus === 'ready_for_pickup') finalStatus = 'ready';
        else if (apiStatus === 'delivered' || apiStatus === 'completed') finalStatus = 'delivered';
        else if (apiStatus === 'cancelled') finalStatus = 'cancelled';
        else finalStatus = 'order_sent';

        const mappedOrder: Order = {
          id: data.id,
          orderNumber: data.order_number || data.id,
          status: finalStatus,
          restaurantName: data.restaurant_name || 'Burger House',
          restaurantCuisine: data.branch_name || 'Burgers',
          restaurantDistance: '1.2 km away',
          restaurantImage: 'https://i.ibb.co.com/8m5q1N8/burger.png',
          carModel: data.car?.car_model || 'Bugatti',
          carColor: data.car?.color || 'Black',
          plateNumber: data.car?.plate_number || 'ABC1235',
          itemsCount: data.items?.reduce((sum: number, item: any) => sum + item.quantity, 0) || 0,
          total: data.total,
          items: data.items?.map((item: any) => ({
            name: item.name,
            quantity: item.quantity,
            price: parseFloat(item.price)
          })),
          note: data.note,
          pickupTime: data.pickup_time,
          userArrived: data.user_arrived
        };

        setOrder(mappedOrder);
      }
    } catch (error) {
      console.error('Error fetching order details:', error);
    } finally {
      if (showLoading) setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrderDetails(true);

    // Poll for updates every 10 seconds

    fetchOrderDetails(false);


  }, [orderId]);

  const getProgressIndex = (): number => {
    if (!order) return 0;
    const states: OrderStatus[] = ['order_sent', 'preparing', 'ready', 'delivered'];
    const idx = states.indexOf(order.status);
    return idx === -1 ? 0 : idx;
  };

  const handleCancelOrder = () => {
    Alert.alert('Cancel Order', 'Are you sure?', [
      { text: 'No', style: 'cancel' },
      { text: 'Yes', onPress: () => router.replace('/(tabs)/home') },
    ]);
  };

  const handleTakeMeThere = () => {
    Alert.alert('Navigation', 'Opening maps...');
  };

  const handleArrived = async () => {
    try {
      setArriving(true);
      await api.markOrderArrived(orderId);
      Alert.alert('Arrived', 'The restaurant has been notified that you are here.');
      fetchOrderDetails(false);
    } catch (error: any) {
      const message = error?.response?.data?.message || error?.message || 'Failed to notify arrival';
      Alert.alert('Error', message);
    } finally {
      setArriving(false);
    }
  };

  if (loading || !order) {
    return (
      <SafeAreaView className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#FF5C00" />
      </SafeAreaView>
    );
  }




  const progressIndex = getProgressIndex();
  const isSent = order.status === 'order_sent';
  const isPreparing = order.status === 'preparing';
  const isReady = order.status === 'ready';
  const isDelivered = order.status === 'delivered';
  const isCancelled = order.status === 'cancelled';
  //     class Status(models.TextChoices):
  //         ORDER_SENT = "order_sent", "Order Sent"
  //         PREPARING = "preparing", "Preparing"
  //         READY = "ready", "Ready"
  //         DELIVERED = "delivered", "Delivered"
  //         CANCELLED = "cancelled", "Cancelled"

  // 7ecbe0b3-cf42-44b5-bf54-8f3c45a1239f

  const steps = [
    { label: 'Order Sent', status: 'order_sent' },
    { label: 'Preparing', status: 'preparing' },
    { label: 'Ready', status: 'ready' },
    { label: 'Delivered', status: 'delivered' },
    // { label: 'Cancelled', status: 'cancelled' }
  ];


  return (
    <SafeAreaView className="flex-1 bg-white">
      <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
        {/* Header Status */}
        <View className="items-center mt-6 mb-4">
          <View className="w-20 h-20 bg-[#E8F5E9] rounded-full items-center justify-center mb-4">
            <View className="w-16 h-16 bg-[#E8F5E9] rounded-full border-2 border-[#2E7D32] items-center justify-center">
              <Feather name="check" size={32} color="#2E7D32" />
            </View>
          </View>

          <Text style={{ fontSize: responsiveFontSize(24) }} className="font-bold text-gray-900">
            {isSent && 'Order Sent!'}
            {isPreparing && 'Order Confirmed!'}
            {isReady && 'Ready!'}
            {isDelivered && 'Order Delivered!'}
            {isCancelled && 'Order Cancelled'}
          </Text>

          <Text style={{ fontSize: responsiveFontSize(14) }} className="text-gray-500 mt-1">
            {isSent && 'We have received your order'}
            {isPreparing && 'Your order is being prepared'}
            {isReady && 'Your order is Ready'}
            {isDelivered && 'Your order is Received by You'}
            {isCancelled && 'This order has been cancelled'}
          </Text>
        </View>

        {/* Progress Bar */}
        <View className="px-8 mb-8 mt-4">
          <View className="flex-row justify-between items-center relative h-12">
            {/* Background Line */}
            <View className="absolute top-1/2 left-0 right-0 h-[2px] bg-gray-200 -translate-y-1/2" />

            {/* Active Line Progress */}
            <View
              className="absolute top-1/2 left-0 h-[2px] bg-[#FF5C00] -translate-y-1/2"
              style={{ width: `${(progressIndex / (steps.length - 1)) * 100}%` }}
            />

            {steps.map((step, i) => {
              const isCompleted = i < progressIndex;
              const isActive = i === progressIndex;
              const isFuture = i > progressIndex;

              return (
                <View key={step.label} className="items-center flex-1" style={{ zIndex: 2 }}>

                  {/* Completed */}
                  {isCompleted && (
                    <View style={{
                      width: 36, height: 36, borderRadius: 18,
                      backgroundColor: '#FF5C00',
                      alignItems: 'center', justifyContent: 'center',
                      shadowColor: '#FF5C00', shadowOpacity: 0.3,
                      shadowRadius: 8, shadowOffset: { width: 0, height: 2 },
                      elevation: 4,
                    }}>
                      <Feather name="check" size={16} color="#fff" />
                    </View>
                  )}

                  {/* Active */}
                  {isActive && (
                    <View style={{
                      width: 36, height: 36, borderRadius: 18,
                      backgroundColor: '#FF5C00',
                      alignItems: 'center', justifyContent: 'center',
                      shadowColor: '#FF5C00', shadowOpacity: 0.35,
                      shadowRadius: 10, shadowOffset: { width: 0, height: 2 },
                      elevation: 5,
                    }}>
                      <View style={{
                        width: 10, height: 10, borderRadius: 5,
                        backgroundColor: '#fff',
                      }} />
                    </View>
                  )}

                  {/* Future */}
                  {isFuture && (
                    <View style={{
                      width: 36, height: 36, borderRadius: 18,
                      backgroundColor: '#F8FAFC',
                      borderWidth: 2, borderColor: '#E2E8F0',
                      alignItems: 'center', justifyContent: 'center',
                    }}>
                      <View style={{
                        width: 8, height: 8, borderRadius: 4,
                        backgroundColor: '#CBD5E1',
                      }} />
                    </View>
                  )}

                  <Text style={{
                    fontSize: responsiveFontSize(9.5),
                    marginTop: 6,
                    textAlign: 'center',
                    fontWeight: isActive ? '700' : isCompleted ? '600' : '500',
                    color: isCompleted ? '#FF5C00' : isActive ? '#FF5C00' : '#CBD5E1',
                  }}>
                    {step.label}
                  </Text>

                </View>
              );
            })}
          </View>
        </View>

        {/* Take me there */}
        {(isPreparing || isReady) && (
          <TouchableOpacity
            onPress={handleTakeMeThere}
            className="mx-12 bg-[#FF5C00] rounded-2xl flex-row items-center justify-center py-4 mb-6"
          >
            <Feather name="map-pin" size={18} color="white" className="mr-2" />
            <Text className="text-white font-bold ml-2" style={{ fontSize: responsiveFontSize(16) }}>
              Take me there
            </Text>
          </TouchableOpacity>
        )}

        {/* Restaurant Card */}
        <View className="mx-5 bg-[#F8F9FA] rounded-3xl p-4 mb-4 border border-gray-50">
          <View className="flex-row items-center">
            <Image
              source={{ uri: order.restaurantImage }}
              className="w-16 h-16 rounded-2xl"
            />
            <View className="flex-1 ml-3">
              <View className="flex-row justify-between items-start">
                <View>
                  <Text className="font-bold text-gray-900" style={{ fontSize: responsiveFontSize(16) }}>
                    {order.restaurantName}
                  </Text>
                  <Text className="text-gray-500" style={{ fontSize: responsiveFontSize(13) }}>
                    {order.restaurantCuisine}
                  </Text>
                </View>
                <View className={`px-3 py-1 rounded-full ${isDelivered ? 'bg-[#E8F5E9]' : isReady ? 'bg-[#E8F5E9]' : 'bg-[#E3F2FD]'
                  }`}>
                  <Text className={`text-[10px] font-bold ${isDelivered ? 'text-[#2E7D32]' : isReady ? 'text-[#2E7D32]' : 'text-[#1976D2]'
                    }`}>
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </Text>
                </View>
              </View>
              <View className="flex-row items-center mt-2">
                <Feather name="map-pin" size={12} color="#94A3B8" />
                <Text className="text-[#94A3B8] ml-1" style={{ fontSize: responsiveFontSize(12) }}>
                  {order.restaurantDistance}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Your Car Card */}
        <View className="mx-5 bg-[#F8F9FA] rounded-3xl p-5 mb-4">
          <Text className="font-bold text-gray-900 mb-4" style={{ fontSize: responsiveFontSize(16) }}>
            Your Car
          </Text>
          <View className="space-y-4">
            <View className="flex-row justify-between">
              <Text className="text-[#64748B]" style={{ fontSize: responsiveFontSize(14) }}>Car Model</Text>
              <Text className="text-gray-900 font-bold" style={{ fontSize: responsiveFontSize(14) }}>{order.carModel}</Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-[#64748B]" style={{ fontSize: responsiveFontSize(14) }}>Car Color</Text>
              <Text className="text-gray-900 font-bold" style={{ fontSize: responsiveFontSize(14) }}>{order.carColor}</Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-[#64748B]" style={{ fontSize: responsiveFontSize(14) }}>Plate Number</Text>
              <Text className="text-gray-900 font-bold" style={{ fontSize: responsiveFontSize(14) }}>{order.plateNumber}</Text>
            </View>
          </View>
        </View>

        {/* I've Arrived Section */}
        {!isDelivered && (
          <View className="mx-5 bg-[#F1F5F9] rounded-3xl p-6 items-center mb-10">
            <Text className="font-bold text-gray-900" style={{ fontSize: responsiveFontSize(18) }}>
              I've Arrived!
            </Text>
            <Text className="text-[#64748B] mt-2 text-center" style={{ fontSize: responsiveFontSize(13) }}>
              Tap to notify the restaurant
            </Text>
            <Text className="text-[#64748B] text-center mt-1" style={{ fontSize: responsiveFontSize(12) }}>
              The restaurant will be notified and will bring your order to your car
            </Text>

            <TouchableOpacity
              className="bg-[#FFE415] rounded-2xl w-56 flex-row items-center justify-center py-4 mt-6 shadow-sm"
              onPress={handleArrived}
              disabled={arriving}
            >
              {arriving ? (
                <ActivityIndicator color="#000" />
              ) : (
                <>
                  <Text className="font-bold text-gray-900 mr-3" style={{ fontSize: responsiveFontSize(24) }}>
                    Pepeep
                  </Text>
                  <Image
                    source={{ uri: 'https://i.ibb.co.com/XxL2hrrv/picon-horn.png' }}
                    style={{ width: 32, height: 32 }}
                  />
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Action Buttons */}
        <View className="px-5 pb-10">
          {(isPreparing || isReady) && (
            <Link href={{ pathname: "/order-process/showQrCode/showQrCode", params: { orderId: orderId, orderNumber: orderNumber } }} asChild>
              <TouchableOpacity

                className="bg-[#FF5C00] rounded-2xl py-5 items-center shadow-sm">
                <Text className="text-white font-bold" style={{ fontSize: responsiveFontSize(16) }}>
                  Display QR-Code to Confirm Delivery
                </Text>
              </TouchableOpacity>
            </Link>
          )}

          {isDelivered && (
            <TouchableOpacity
              onPress={() => router.replace('/(tabs)/home')}
              className="bg-[#FF5C00] rounded-2xl py-5 items-center"
            >
              <Text className="text-white font-bold" style={{ fontSize: responsiveFontSize(16) }}>
                Back to Home
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
