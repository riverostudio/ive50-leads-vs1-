'use client';

import { useState, useEffect, useCallback, createContext, useContext, useMemo } from 'react';
import type { Coordenadas } from '@/lib/types';

type UserLocation = {
  address: string;
  coords: Coordenadas;
};

interface UserLocationContextType {
    userLocation: UserLocation | null;
    setUserLocation: (location: UserLocation | null) => void;
    isLoading: boolean;
}

const UserLocationContext = createContext<UserLocationContextType | undefined>(undefined);

const USER_LOCATION_KEY = 'hive50-user-location';

export function UserLocationProvider({ children }: { children: React.ReactNode }) {
  const [userLocation, setUserLocationState] = useState<UserLocation | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      const item = window.localStorage.getItem(USER_LOCATION_KEY);
      if (item) {
        setUserLocationState(JSON.parse(item));
      }
    } catch (error) {
      console.error('Failed to read user location from localStorage', error);
      setUserLocationState(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const setUserLocation = useCallback((location: UserLocation | null) => {
    try {
      setUserLocationState(location);
      if (location) {
        window.localStorage.setItem(USER_LOCATION_KEY, JSON.stringify(location));
      } else {
        window.localStorage.removeItem(USER_LOCATION_KEY);
      }
    } catch (error) {
      console.error('Failed to save user location to localStorage', error);
    }
  }, []);
  
  const value = useMemo(() => ({
    userLocation,
    setUserLocation,
    isLoading
  }), [userLocation, setUserLocation, isLoading]);

  return (
    <UserLocationContext.Provider value={value}>
      {children}
    </UserLocationContext.Provider>
  );
}

export function useUserLocation() {
    const context = useContext(UserLocationContext);
    if(context === undefined) {
        throw new Error('useUserLocation must be used within a UserLocationProvider');
    }
    return context;
}
