import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AppRoute,
  DiaryEntry,
  FoodAnalysisResult,
  MealCategory,
  UserProfile,
  WaterLog,
  WeightEntry,
} from '../types';
import {
  getTodayDateString,
  storageService,
} from '../services/storageService';

interface AppContextType {
  currentRoute: AppRoute;
  setCurrentRoute: (route: AppRoute) => void;
  userProfile: UserProfile;
  updateUserProfile: (updates: Partial<UserProfile>) => void;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  diaryEntries: DiaryEntry[];
  addDiaryEntry: (entry: Omit<DiaryEntry, 'id' | 'logged_at'>) => DiaryEntry;
  updateDiaryEntry: (id: string, updates: Partial<DiaryEntry>) => void;
  deleteDiaryEntry: (id: string) => void;
  currentAnalysis: FoodAnalysisResult | null;
  setCurrentAnalysis: (analysis: FoodAnalysisResult | null) => void;
  waterLogs: WaterLog[];
  addWaterLog: (amount_ml: number) => void;
  deleteWaterLog: (id: string) => void;
  weightEntries: WeightEntry[];
  addWeightEntry: (weight_kg: number, notes?: string, date?: string) => void;
  deleteWeightEntry: (id: string) => void;
  // Computed stats for selectedDate
  selectedDateStats: {
    caloriesConsumed: number;
    caloriesGoal: number;
    caloriesLeft: number;
    proteinConsumed: number;
    proteinGoal: number;
    proteinLeft: number;
    carbsConsumed: number;
    carbsGoal: number;
    carbsLeft: number;
    fatConsumed: number;
    fatGoal: number;
    fatLeft: number;
    waterConsumed: number;
    waterGoal: number;
    waterLeft: number;
  };
  toastMessage: string | null;
  showToast: (msg: string) => void;
  streakDays: number;
  logout: () => void;
  loginAsDemo: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentRoute, setCurrentRoute] = useState<AppRoute>('landing');
  const [userProfile, setUserProfile] = useState<UserProfile>(() => storageService.loadProfile());
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayDateString());
  const [diaryEntries, setDiaryEntries] = useState<DiaryEntry[]>(() => storageService.loadDiary());
  const [waterLogs, setWaterLogs] = useState<WaterLog[]>(() => storageService.loadWater());
  const [weightEntries, setWeightEntries] = useState<WeightEntry[]>(() => storageService.loadWeight());
  const [currentAnalysis, setCurrentAnalysis] = useState<FoodAnalysisResult | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [streakDays] = useState<number>(5);

  // Sync state to local storage
  useEffect(() => {
    storageService.saveProfile(userProfile);
  }, [userProfile]);

  useEffect(() => {
    storageService.saveDiary(diaryEntries);
  }, [diaryEntries]);

  useEffect(() => {
    storageService.saveWater(waterLogs);
  }, [waterLogs]);

  useEffect(() => {
    storageService.saveWeight(weightEntries);
  }, [weightEntries]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  const updateUserProfile = (updates: Partial<UserProfile>) => {
    setUserProfile((prev) => ({ ...prev, ...updates }));
    showToast('Profile updated successfully');
  };

  const addDiaryEntry = (entryData: Omit<DiaryEntry, 'id' | 'logged_at'>): DiaryEntry => {
    const newEntry: DiaryEntry = {
      ...entryData,
      id: `diary_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      logged_at: new Date().toISOString(),
    };
    setDiaryEntries((prev) => [newEntry, ...prev]);
    showToast(`Added ${newEntry.food_name} to diary`);
    return newEntry;
  };

  const updateDiaryEntry = (id: string, updates: Partial<DiaryEntry>) => {
    setDiaryEntries((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
    showToast('Meal updated');
  };

  const deleteDiaryEntry = (id: string) => {
    setDiaryEntries((prev) => prev.filter((item) => item.id !== id));
    showToast('Meal removed from diary');
  };

  const addWaterLog = (amount_ml: number) => {
    const newLog: WaterLog = {
      id: `water_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      date: selectedDate,
      amount_ml,
      logged_at: new Date().toISOString(),
    };
    setWaterLogs((prev) => [newLog, ...prev]);
    showToast(`Added +${amount_ml} ml water`);
  };

  const deleteWaterLog = (id: string) => {
    setWaterLogs((prev) => prev.filter((item) => item.id !== id));
    showToast('Water entry removed');
  };

  const addWeightEntry = (weight_kg: number, notes?: string, date?: string) => {
    const entryDate = date || getTodayDateString();
    const newEntry: WeightEntry = {
      id: `wt_${Date.now()}`,
      date: entryDate,
      weight_kg,
      notes,
    };
    setWeightEntries((prev) =>
      [...prev.filter((e) => e.date !== entryDate), newEntry].sort((a, b) =>
        a.date.localeCompare(b.date)
      )
    );
    setUserProfile((prev) => ({ ...prev, current_weight_kg: weight_kg }));
    showToast('Weight logged');
  };

  const deleteWeightEntry = (id: string) => {
    setWeightEntries((prev) => prev.filter((item) => item.id !== id));
    showToast('Weight entry removed');
  };

  const logout = () => {
    setUserProfile((prev) => ({ ...prev, is_authenticated: false }));
    setCurrentRoute('landing');
    showToast('Signed out');
  };

  const loginAsDemo = () => {
    setUserProfile((prev) => ({ ...prev, is_authenticated: true, is_demo_mode: true }));
    setCurrentRoute('dashboard');
    showToast('Logged in (Demo Mode)');
  };

  // Compute selected date statistics
  const dayMeals = diaryEntries.filter((e) => e.date === selectedDate);
  const dayWater = waterLogs.filter((w) => w.date === selectedDate);

  const caloriesConsumed = dayMeals.reduce((acc, m) => acc + (m.calories || 0), 0);
  const proteinConsumed = dayMeals.reduce((acc, m) => acc + (m.protein_g || 0), 0);
  const carbsConsumed = dayMeals.reduce((acc, m) => acc + (m.carbs_g || 0), 0);
  const fatConsumed = dayMeals.reduce((acc, m) => acc + (m.fat_g || 0), 0);
  const waterConsumed = dayWater.reduce((acc, w) => acc + (w.amount_ml || 0), 0);

  const caloriesGoal = userProfile.daily_calorie_goal;
  const proteinGoal = userProfile.daily_protein_goal_g;
  const carbsGoal = userProfile.daily_carbs_goal_g;
  const fatGoal = userProfile.daily_fat_goal_g;
  const waterGoal = userProfile.daily_water_goal_ml;

  const selectedDateStats = {
    caloriesConsumed,
    caloriesGoal,
    caloriesLeft: Math.max(0, caloriesGoal - caloriesConsumed),
    proteinConsumed,
    proteinGoal,
    proteinLeft: Math.max(0, proteinGoal - proteinConsumed),
    carbsConsumed,
    carbsGoal,
    carbsLeft: Math.max(0, carbsGoal - carbsConsumed),
    fatConsumed,
    fatGoal,
    fatLeft: Math.max(0, fatGoal - fatConsumed),
    waterConsumed,
    waterGoal,
    waterLeft: Math.max(0, waterGoal - waterConsumed),
  };

  return (
    <AppContext.Provider
      value={{
        currentRoute,
        setCurrentRoute,
        userProfile,
        updateUserProfile,
        selectedDate,
        setSelectedDate,
        diaryEntries,
        addDiaryEntry,
        updateDiaryEntry,
        deleteDiaryEntry,
        currentAnalysis,
        setCurrentAnalysis,
        waterLogs,
        addWaterLog,
        deleteWaterLog,
        weightEntries,
        addWeightEntry,
        deleteWeightEntry,
        selectedDateStats,
        toastMessage,
        showToast,
        streakDays,
        logout,
        loginAsDemo,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
