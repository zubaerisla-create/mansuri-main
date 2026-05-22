import { CartProvider } from "@/src/context/CartContext";
import { LanguageProvider } from "@/src/context/LanguageContext";
import { loadStoredAuth } from "@/src/features/auth/authSlice";
import { useAppDispatch, useAppSelector } from "@/src/hooks/useRedux";
import { store } from "@/src/store";
import { StripeProvider } from "@stripe/stripe-react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { Image, View } from "react-native";
import { Provider } from "react-redux";
import "../global.css";

SplashScreen.preventAutoHideAsync();

function InitialLayout() {
  const { isAuthenticated, isHydrated } = useAppSelector((state) => state.auth);
  const segments = useSegments();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    // Restore authentication state
    const prepare = async () => {
      try {
        await dispatch(loadStoredAuth() as any);
        // Wait for a bit to show splash
        await new Promise(resolve => setTimeout(resolve, 2000));
      } catch (e) {
        console.warn(e);
      } finally {
        setAppReady(true);
        await SplashScreen.hideAsync();
      }
    };

    prepare();
  }, []);

  useEffect(() => {
    if (!appReady || !isHydrated) return;

    const inAuthGroup = segments[0] === '(auth)' || segments[0] === undefined;

    if (isAuthenticated && inAuthGroup) {
      // If logged in and in auth screens (or index), go home
      router.replace('/(tabs)/home');
    } else if (!isAuthenticated && !inAuthGroup) {
      // If not logged in and in protected screens, go to login
      router.replace('/(auth)/phone-number');
    }
  }, [isAuthenticated, isHydrated, segments, appReady]);

  if (!appReady || !isHydrated) {
    return (
      <View className="flex-1 justify-center items-center bg-[#FF5101]">
        <Image
          source={require('@/assets/images/splash-screen.png')}
          style={{ width: '100%', height: '100%' }}
          resizeMode="cover"
        />
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  const stripeKey = "pk_test_51SKt7eIzTYoXma53SGBAyxwQuu3rWCWKF1b73aSuCmAdePLZTJHybIrnNNLqaeLNkqDyuURchGShP1Nd3iwIt0TH008bzQlKpY";
  console.log('💳 Initializing Stripe with key:', stripeKey.substring(0, 15) + '...');

  return (
    <Provider store={store}>
      <StripeProvider
        publishableKey={stripeKey}
        merchantIdentifier="merchant.com.mansouri"
      >
        <LanguageProvider>
          <CartProvider>
            <InitialLayout />
          </CartProvider>
        </LanguageProvider>
      </StripeProvider>
    </Provider>
  );
}
