import { Link, router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  useWindowDimensions,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import api from '@/src/services/api';
import { useAppSelector } from '@/src/hooks/useRedux';

const OrderConfirmationScreen = () => {
  const params = useLocalSearchParams<{ orderId: string; orderNumber?: string }>();
  const orderId = params.orderId;
  const { token } = useAppSelector((state) => state.auth);

  const { width } = useWindowDimensions();
  const isSmallScreen = width < 375;
  const isLargeScreen = width > 768;
  const qrSize = isSmallScreen ? 200 : isLargeScreen ? 280 : 240;

  const [orderStatus, setOrderStatus] = useState<string>('');
  const [confirming, setConfirming] = useState(false);
  const [qrToken, setQrToken] = useState<string | null>(null);
  const [loadingQr, setLoadingQr] = useState(false);

  // Poll order status and fetch QR token
  useEffect(() => {
    if (!orderId) return;

    const fetchStatus = async () => {
      try {
        const response = await api.getOrderDetails(orderId);
        const data = response.data || response;
        setOrderStatus(data.status?.toLowerCase() || '');
      } catch (e) {
        console.error('Failed to fetch order status', e);
      }
    };

    const fetchQrToken = async () => {
      try {
        setLoadingQr(true);
        const response = await api.getOrderQrToken(orderId);
        if (response.success && response.data?.qr_token) {
          setQrToken(response.data.qr_token);
        }
      } catch (e) {
        console.error('Failed to fetch QR token', e);
      } finally {
        setLoadingQr(false);
      }
    };

    fetchStatus();
    fetchQrToken();

  }, [orderId]);

  const isReady = orderStatus === 'ready';

  const handleConfirm = async () => {
    if (!isReady) {
      Alert.alert(
        'Not Ready Yet',
        'Your order is not ready for delivery confirmation yet. Please wait until the restaurant marks it as ready.',
      );
      return;
    }

    try {
      setConfirming(true);
      const res = await api.confirmOrder(orderId);
      console.log('Confirm delivery response:', res);
      router.push('/order-process/feedback/feedback');
    } catch (error: any) {
      const message =
        error?.data?.message ||
        error?.message ||
        'Failed to confirm order. Please try again.';
      Alert.alert('Error', message);
    } finally {
      setConfirming(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <View className="flex-1 px-6 items-center">
        {/* Icon */}
        <View className="mt-20 mb-6 bg-yellow-100 p-4 rounded-full">
          <Image
            source={{ uri: 'https://i.ibb.co.com/M5ghD7FB/Icon.png' }}
            className="w-12 h-12"
            resizeMode="contain"
          />
        </View>

        {/* Title */}
        <Text className="text-3xl font-bold text-black mb-2 text-center">
          Show this to staff
        </Text>
        <Text className="text-base text-gray-600 mb-8 text-center">
          Staff can scan code or you can confirm receipt manually
        </Text>

        {/* QR Code */}
        <View className="items-center mb-8">
          <View
            className="p-4 bg-white rounded-3xl border-4 border-orange-500"
            style={{
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.15,
              shadowRadius: 6,
              elevation: 4,
            }}
          >
            {loadingQr ? (
              <View style={{ width: qrSize, height: qrSize, alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator size="large" color="#FF8C00" />
                <Text className="mt-2 text-gray-500 text-xs">Generating code...</Text>
              </View>
            ) : qrToken ? (
              <QRCode
                value={qrToken}
                size={qrSize}
                color="black"
                backgroundColor="white"
              />
            ) : orderId ? (
              <QRCode
                value={orderId}
                size={qrSize}
                color="black"
                backgroundColor="white"
              />
            ) : (
              <View style={{ width: qrSize, height: qrSize, alignItems: 'center', justifyContent: 'center' }}>
                <Text className="text-gray-400">No order ID</Text>
              </View>
            )}
          </View>
        </View>

        {/* Order Number */}
        <View className="items-center mb-7">
          <Text className="text-sm text-gray-500 mb-1">Order Number</Text>
          <Text className="text-xl font-bold text-black tracking-tight">
            {params.orderNumber || orderId}
          </Text>
        </View>

        {/* Status badge */}
        <View className={`px-4 py-1 rounded-full mb-6 ${isReady ? 'bg-green-100' : 'bg-orange-100'}`}>
          <Text className={`text-sm font-semibold ${isReady ? 'text-green-700' : 'text-orange-700'}`}>
            {isReady ? '✓ Order is ready — you can confirm' : '⏳ Waiting for order to be ready...'}
          </Text>
        </View>

        <Text className="text-base text-gray-700 mb-8 text-center leading-6 px-3">
          When staff arrives at your car, show this code or tap "I Received the Order"
          after getting your food
        </Text>

        {/* Confirm button — disabled until status is ready */}
        <TouchableOpacity
          className={`w-full h-14 rounded-2xl justify-center items-center mb-6 ${isReady ? 'bg-green-500' : 'bg-gray-200'
            }`}
          activeOpacity={isReady ? 0.85 : 1}
          style={isReady ? {
            shadowColor: '#00c853',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.35,
            shadowRadius: 8,
            elevation: 6,
          } : {}}
          onPress={handleConfirm}
          disabled={confirming}
        >
          {confirming ? (
            <ActivityIndicator color={isReady ? '#fff' : '#999'} />
          ) : (
            <Text className={`text-lg font-bold ${isReady ? 'text-white' : 'text-gray-400'}`}>
              {isReady ? '✓ I Received the Order' : 'Waiting for order to be ready...'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.back()} className="p-3">
          <Text className="text-blue-600 text-base font-medium">Back</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default OrderConfirmationScreen;