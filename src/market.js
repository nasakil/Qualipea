import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { createMarketStore } from './marketStore';
import { fetchReferenceMarketPrice } from './pricing';

export const market = createMarketStore(AsyncStorage, fetchReferenceMarketPrice);
export const useMarket = () => useSyncExternalStore(market.subscribe, market.snapshot, market.snapshot);
