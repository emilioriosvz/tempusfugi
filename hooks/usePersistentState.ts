import { useEffect, useState } from 'react';

type PersistentStateOptions<T> = {
  deserialize?: (raw: string) => T;
  serialize?: (value: T) => string;
};

const defaultDeserialize = <T,>(raw: string, fallback: T) => {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

export const usePersistentState = <T,>(
  key: string,
  defaultValue: T,
  options: PersistentStateOptions<T> = {}
) => {
  const { deserialize, serialize } = options;
  const [state, setState] = useState<T>(() => {
    if (typeof window === 'undefined') return defaultValue;
    const stored = window.localStorage.getItem(key);
    if (!stored) return defaultValue;
    return deserialize ? deserialize(stored) : defaultDeserialize(stored, defaultValue);
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const payload = serialize ? serialize(state) : JSON.stringify(state);
    window.localStorage.setItem(key, payload);
  }, [key, serialize, state]);

  return [state, setState] as const;
};
