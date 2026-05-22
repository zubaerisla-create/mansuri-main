import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import ApiService from '../../services/api';
import { AuthState, EmployeeLoginRequest, OTPLoginRequest, SendOTPRequest, UpdateProfileRequest, User } from '../../types';

const initialState: AuthState = {
  token: null,
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isHydrated: false,
  error: null,
};

const clearStoredAuth = async () => {
  await AsyncStorage.multiRemove(['token', 'user']);
  ApiService.setToken(null);
};

const isAccessTokenExpired = (token: string) => {
  try {
    const payload = token.split('.')[1];
    if (!payload) {
      return false;
    }

    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const paddedBase64 = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    if (!globalThis.atob) {
      return false;
    }

    const decodedPayload = JSON.parse(globalThis.atob(paddedBase64));
    if (!decodedPayload.exp) {
      return false;
    }

    return Date.now() >= decodedPayload.exp * 1000;
  } catch {
    return false;
  }
};

// Async Thunks
export const sendOTP = createAsyncThunk(
  'auth/sendOTP',
  async ({ phone, purpose }: SendOTPRequest, { rejectWithValue }) => {
    try {
      const response = await ApiService.sendOTP(phone, purpose);
      return response;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to send OTP');
    }
  }
);

export const otpLogin = createAsyncThunk(
  'auth/otpLogin',
  async ({ phone, otp_code }: OTPLoginRequest, { rejectWithValue }) => {
    try {
      const apiResult = await ApiService.otpLogin(phone, otp_code);
      const innerData = apiResult.data;
      const token = innerData.tokens.access;
      await AsyncStorage.setItem('token', token);
      await AsyncStorage.setItem('user', JSON.stringify(innerData.user));
      ApiService.setToken(token);
      return innerData;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Login failed');
    }
  }
);


export const employeeLogin = createAsyncThunk(
  'auth/employeeLogin',
  async ({ username, password }: EmployeeLoginRequest, { rejectWithValue }) => {
    try {
      const apiResult = await ApiService.employeeLogin({ username, password });
      const innerData = apiResult.data;
      const token = innerData.tokens.access;

      console.log('✅ Employee Login API Success! Token Received:', token.substring(0, 20) + '...');

      const employeeUser = {
        ...innerData.user,
        role: 'employee',
        branch: innerData.branch,
        permissions: innerData.permissions,
      };

      await AsyncStorage.setItem('token', token);
      await AsyncStorage.setItem('user', JSON.stringify(employeeUser));
      ApiService.setToken(token);

      console.log('✅ Access Token successfully set in Async Storage & API Service!');
      return { ...innerData, user: employeeUser };
    } catch (error: any) {
      console.log('❌ Employee Login API Failed:', error.response?.data || error.message);
      return rejectWithValue(error.response?.data?.message || 'Employee Login failed');
    }
  }
);

export const getProfile = createAsyncThunk(
  'auth/getProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await ApiService.getProfile();
      return response;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to get profile');
    }
  }
);

export const updateProfile = createAsyncThunk(
  'auth/updateProfile',
  async (data: UpdateProfileRequest, { rejectWithValue }) => {
    try {
      const response = await ApiService.updateProfile(data);
      if (response?.data) {
        const storedUser = await AsyncStorage.getItem('user');
        const parsedUser = storedUser ? JSON.parse(storedUser) : {};
        await AsyncStorage.setItem('user', JSON.stringify({ ...parsedUser, ...response.data }));
      }
      return response;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || 'Failed to update profile');
    }
  }
);

export const logoutUser = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await ApiService.logout();
      await clearStoredAuth();
      return null;
    } catch (error: any) {
      await clearStoredAuth();
      return rejectWithValue(error.response?.data?.message || 'Logout failed');
    }
  }
);

export const loadStoredAuth = createAsyncThunk(
  'auth/loadStoredAuth',
  async (_, { rejectWithValue }) => {
    try {
      const token = await AsyncStorage.getItem('token');
      const userStr = await AsyncStorage.getItem('user');

      if (!token || isAccessTokenExpired(token)) {
        await clearStoredAuth();
        return null;
      }

      ApiService.setToken(token);

      const storedUser = userStr ? JSON.parse(userStr) : null;

      if (storedUser?.role === 'employee') {
        return { token, user: storedUser };
      }

      try {
        const profileResponse = await ApiService.getProfile({ showErrorAlert: false });
        const user = profileResponse.data || storedUser;

        if (!user) {
          await clearStoredAuth();
          return null;
        }

        await AsyncStorage.setItem('user', JSON.stringify(user));
        return { token, user };
      } catch (error: any) {
        if (error.response?.status === 401 || error.response?.status === 403) {
          await clearStoredAuth();
          return null;
        }

        if (storedUser) {
          return { token, user: storedUser };
        }

        throw error;
      }
    } catch (error: any) {
      console.error('Failed to load auth from storage', error);
      await clearStoredAuth();
      return rejectWithValue(error.response?.data?.message || 'Failed to restore session');
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setAuthenticated: (state, action: PayloadAction<{ token: string; user: User }>) => {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.isAuthenticated = true;
      state.isLoading = false;
      state.isHydrated = true;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Send OTP
      .addCase(sendOTP.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(sendOTP.fulfilled, (state) => {
        state.isLoading = false;
        state.error = null;
      })
      .addCase(sendOTP.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // OTP Login
      .addCase(otpLogin.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(otpLogin.fulfilled, (state, action) => {
        state.isLoading = false;
        state.token = action.payload.tokens.access;
        state.user = action.payload.user;
        state.isAuthenticated = true;
        state.isHydrated = true;
        state.error = null;
      })
      .addCase(otpLogin.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Employee Login
      .addCase(employeeLogin.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(employeeLogin.fulfilled, (state, action) => {
        state.isLoading = false;
        state.token = action.payload.tokens.access;
        state.user = action.payload.user;
        state.isAuthenticated = true;
        state.isHydrated = true;
        state.error = null;
      })
      .addCase(employeeLogin.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Get Profile
      .addCase(getProfile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(getProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = action.payload.data;
        state.isAuthenticated = true;
        state.isHydrated = true;
        state.error = null;
      })
      .addCase(getProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Update Profile
      .addCase(updateProfile.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.isLoading = false;
        state.user = { ...state.user, ...action.payload.data };
        state.error = null;
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.payload as string;
      })
      // Load Stored Auth
      .addCase(loadStoredAuth.pending, (state) => {
        state.isLoading = true;
        state.isHydrated = false;
        state.error = null;
      })
      .addCase(loadStoredAuth.fulfilled, (state, action) => {
        state.isLoading = false;
        state.isHydrated = true;
        state.error = null;

        if (action.payload) {
          state.token = action.payload.token;
          state.user = action.payload.user;
          state.isAuthenticated = true;
        } else {
          state.token = null;
          state.user = null;
          state.isAuthenticated = false;
        }
      })
      .addCase(loadStoredAuth.rejected, (state, action) => {
        state.isLoading = false;
        state.isHydrated = true;
        state.token = null;
        state.user = null;
        state.isAuthenticated = false;
        state.error = action.payload as string;
      })
      // Logout
      .addCase(logoutUser.fulfilled, (state) => {
        state.token = null;
        state.user = null;
        state.isAuthenticated = false;
        state.isLoading = false;
        state.isHydrated = true;
        state.error = null;
      })
      .addCase(logoutUser.rejected, (state) => {
        state.token = null;
        state.user = null;
        state.isAuthenticated = false;
        state.isLoading = false;
        state.isHydrated = true;
        state.error = null;
      });
  },
});

export const { clearError, setAuthenticated } = authSlice.actions;
export default authSlice.reducer;
