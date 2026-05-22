import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { AppText as Text } from "@/src/components/AppText";
import { useTranslation } from "@/src/hooks/useTranslation";
import { useAuth } from "@/src/hooks/useAuth";
import api from "@/src/services/api";

const HelpSupport = () => {
  const { t, isRTL } = useTranslation();
  const { user } = useAuth();
  const [selectedOrder, setSelectedOrder] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [description, setDescription] = useState('');
  const [orders, setOrders] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);

  useEffect(() => {
    if (user?.full_name) {
      setFullName(user.full_name);
    }
    if (user?.email) {
      setEmail(user.email);
    }
  }, [user]);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setIsLoadingOrders(true);
        const response = await api.getOrders({ showErrorAlert: false });
        const orderNumbers = Array.isArray(response?.data)
          ? response.data
              .map((order: any) => order?.order_number)
              .filter((orderNumber: any): orderNumber is string => Boolean(orderNumber))
          : [];

        setOrders(orderNumbers);
        if (orderNumbers.length > 0) {
          setSelectedOrder(orderNumbers[0]);
        }
      } catch (error) {
        console.log('Failed to load support ticket orders:', error);
      } finally {
        setIsLoadingOrders(false);
      }
    };

    fetchOrders();
  }, []);

  const isSubmitDisabled = useMemo(
    () => isSubmitting || !fullName.trim() || !email.trim() || !description.trim(),
    [description, email, fullName, isSubmitting]
  );

  const handleSubmit = async () => {
    if (!fullName.trim() || !email.trim() || !description.trim()) {
      Alert.alert(t('error'), t('supportRequiredFields'));
      return;
    }

    try {
      setIsSubmitting(true);
      const response = await api.submitSupportTicket({
        full_name: fullName.trim(),
        email: email.trim(),
        description: description.trim(),
        order: selectedOrder || null,
      });

      if (!response?.success) {
        throw new Error(response?.message || t('supportTicketFailed'));
      }

      Alert.alert(t('success'), response.message || t('supportTicketSubmitted'));
      setDescription('');
    } catch (error: any) {
      Alert.alert(
        t('error'),
        error?.response?.data?.message || error?.message || t('supportTicketFailed')
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <ScrollView 
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View className="flex-row pt-12 items-center px-4 py-3 bg-white border-b border-gray-200">
          <TouchableOpacity 
            onPress={() => router.back()} 
            className="p-2"
            activeOpacity={0.7}
          >
            <Ionicons name={isRTL ? "arrow-forward" : "arrow-back"} size={24} color="#000" />
          </TouchableOpacity>
          <Text bold className={`text-xl font-semibold text-gray-900 flex-1 ${isRTL ? 'mr-4 text-right' : 'ml-4 text-left'}`}>
            {t('helpSupportTitle')}
          </Text>
        </View>

        {/* Main Content */}
        <View className="flex-1 px-4 pt-6">
          {/* Title */}
          <Text bold className={`text-2xl font-bold text-gray-900 mb-6 ${isRTL ? 'text-right' : 'text-left'}`}>
            {t('submitTicket')}
          </Text>

          {/* Form Container */}
          <View className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 md:p-6">
            {/* Order Picker */}
            <View className="mb-5">
              <Text bold className={`text-sm font-semibold text-gray-700 mb-2 ${isRTL ? 'text-right' : 'text-left'}`}>
                {t('selectRelatedOrder')}
              </Text>
              <View className="border border-gray-300 rounded-lg overflow-hidden">
                {isLoadingOrders ? (
                  <View className="h-12 items-center justify-center">
                    <ActivityIndicator color="#FF5101" />
                  </View>
                ) : (
                  <Picker
                    selectedValue={selectedOrder}
                    onValueChange={(itemValue) => setSelectedOrder(itemValue)}
                    className="w-full text-gray-900"
                    style={{ height: 48 }}
                    dropdownIconColor="#666"
                  >
                    <Picker.Item
                      label={t('noRelatedOrder')}
                      value=""
                      color="#000"
                    />
                    {orders.map((order) => (
                      <Picker.Item
                        key={order}
                        label={order}
                        value={order}
                        color="#000"
                      />
                    ))}
                  </Picker>
                )}
              </View>
            </View>

            {/* Full Name */}
            <View className="mb-5">
              <Text bold className={`text-sm font-semibold text-gray-700 mb-2 ${isRTL ? 'text-right' : 'text-left'}`}>
                {t('fullName')}
              </Text>
              <TextInput
                className={`border border-gray-300 rounded-lg px-4 py-3 text-base text-gray-900 bg-white ${isRTL ? 'text-right' : 'text-left'}`}
                placeholder={t('fullNamePlaceholder')}
                placeholderTextColor="#999"
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
              />
            </View>

            {/* Email */}
            <View className="mb-5">
              <Text bold className={`text-sm font-semibold text-gray-700 mb-2 ${isRTL ? 'text-right' : 'text-left'}`}>
                {t('email')}
              </Text>
              <TextInput
                className={`border border-gray-300 rounded-lg px-4 py-3 text-base text-gray-900 bg-white ${isRTL ? 'text-right' : 'text-left'}`}
                placeholder={t('emailPlaceholder')}
                placeholderTextColor="#999"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            {/* Description */}
            <View className="mb-6">
              <Text bold className={`text-sm font-semibold text-gray-700 mb-2 ${isRTL ? 'text-right' : 'text-left'}`}>
                {t('descriptionTitle')}
              </Text>
              <TextInput
                className={`border border-gray-300 rounded-lg px-4 py-3 text-base text-gray-900 bg-white min-h-[140px] ${isRTL ? 'text-right' : 'text-left'}`}
                placeholder={t('describeIssuePlaceholder')}
                placeholderTextColor="#999"
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={6}
                textAlignVertical="top"
              />
            </View>

            {/* Send Button */}
            <TouchableOpacity
              className={`rounded-xl py-4 items-center ${isSubmitDisabled ? 'bg-orange-300' : 'bg-orange-500 active:bg-orange-600'}`}
              onPress={handleSubmit}
              disabled={isSubmitDisabled}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text bold className="text-white text-lg font-semibold">
                  {t('sendTicket')}
                </Text>
              )}
            </TouchableOpacity>
          </View>

        

  
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default HelpSupport;
