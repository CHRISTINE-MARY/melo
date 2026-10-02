"use client";

import { useCallback, useState } from "react";
import { ApiError, createProfile, getProfile, updateProfile } from "@/lib/api";
import type { ProfileInput } from "@/types/api";
import { useAuth } from "./useAuth";
import { useApiData } from "./useApiData";

/** Loads GET /api/customers/profile and exposes a PATCH that keeps the auth cache in sync. */
export function useProfile() {
  const { customer, setCustomer } = useAuth();
  const { data, error, loading, reload, setData } = useApiData(async () => {
    try {
      return (await getProfile()).customer;
    } catch (err) {
      // Fall back to the customer from GET /api/auth/me if the profile route is unavailable.
      if (err instanceof ApiError && err.status === 404 && customer) return customer;
      throw err;
    }
  });
  const [saving, setSaving] = useState(false);

  const save = useCallback(
    async (input: Partial<ProfileInput>) => {
      setSaving(true);
      try {
        const res = await updateProfile(input);
        setData(res.customer);
        setCustomer(res.customer);
        return res.customer;
      } finally {
        setSaving(false);
      }
    },
    [setCustomer, setData],
  );

  return { profile: data, error, loading, reload, save, saving };
}

/** POST /api/customers/profile for first-time setup. */
export function useCreateProfile() {
  const { setCustomer } = useAuth();
  const [saving, setSaving] = useState(false);

  const create = useCallback(
    async (input: ProfileInput) => {
      setSaving(true);
      try {
        const res = await createProfile(input);
        setCustomer(res.customer);
        return res.customer;
      } finally {
        setSaving(false);
      }
    },
    [setCustomer],
  );

  return { create, saving };
}
