
import type {
  BootstrapMetrics,
  GroupOrder,
  MenuItem,
  Restaurant,
  User,
  Zone,
} from './types';

// Production uses Render; local development uses the Vite proxy.
const API_BASE_URL = import.meta.env.PROD
  ? 'https://swiggy-splitverse-api.onrender.com'
  : '';

async function request<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }

  return data as T;
}

export const api = {
  bootstrap: () =>
    request<{
      server_time: number;
      demo_notice: string;
      zones: Zone[];
      users: User[];
      metrics: BootstrapMetrics;
    }>('/api/bootstrap'),

  createDemoUser: (
    name: string,
    zone_id: string,
    college_name?: string,
    id_verified?: boolean
  ) =>
    request<{ user: User }>('/api/users/demo', {
      method: 'POST',
      body: JSON.stringify({
        name,
        zone_id,
        college_name,
        id_verified,
      }),
    }),

  updateUserZone: (userId: string, zone_id: string) =>
    request<{ user: User }>(`/api/users/${userId}/zone`, {
      method: 'PATCH',
      body: JSON.stringify({ zone_id }),
    }),

  getRestaurants: (params?: {
    search?: string;
    zone_id?: string;
  }) => {
    const qs = new URLSearchParams();

    if (params?.search) qs.set('search', params.search);
    if (params?.zone_id) qs.set('zone_id', params.zone_id);

    return request<{ restaurants: Restaurant[] }>(
      `/api/restaurants?${qs.toString()}`
    );
  },

  getMenu: (restaurantId: string) =>
    request<{
      restaurant: Restaurant;
      menu_items: MenuItem[];
    }>(`/api/restaurants/${restaurantId}/menu`),

  getGroups: (params?: {
    zone_id?: string;
    restaurant_id?: string;
    filter?: string;
    user_id?: string;
    include_past?: boolean;
  }) => {
    const qs = new URLSearchParams();

    if (params?.zone_id) qs.set('zone_id', params.zone_id);
    if (params?.restaurant_id)
      qs.set('restaurant_id', params.restaurant_id);
    if (params?.filter) qs.set('filter', params.filter);
    if (params?.user_id) qs.set('user_id', params.user_id);
    if (params?.include_past) qs.set('include_past', 'true');

    return request<{
      groups: GroupOrder[];
      server_time: number;
    }>(`/api/groups?${qs.toString()}`);
  },

  getGroup: (groupId: string) =>
    request<{
      group: GroupOrder;
      server_time: number;
    }>(`/api/groups/${groupId}`),

  createGroup: (payload: {
    title: string;
    restaurant_id: string;
    host_id: string;
    zone_id: string;
    duration_mins: number;
    capacity: number;
    note?: string;
    initial_item_id?: string;
  }) =>
    request<{ group: GroupOrder }>('/api/groups', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  joinGroup: (
    groupId: string,
    payload: {
      user_id: string;
      restaurant_id?: string;
      zone_id?: string;
    }
  ) =>
    request<{
      group: GroupOrder;
      already_joined?: boolean;
    }>(`/api/groups/${groupId}/join`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  leaveGroup: (groupId: string, user_id: string) =>
    request<{ group: GroupOrder }>(
      `/api/groups/${groupId}/leave`,
      {
        method: 'POST',
        body: JSON.stringify({ user_id }),
      }
    ),

  addItem: (
    groupId: string,
    user_id: string,
    menu_item_id: string,
    quantity = 1
  ) =>
    request<{ group: GroupOrder }>(
      `/api/groups/${groupId}/items`,
      {
        method: 'POST',
        body: JSON.stringify({
          user_id,
          menu_item_id,
          quantity,
        }),
      }
    ),

  updateItem: (
    groupId: string,
    lineId: string,
    user_id: string,
    quantity: number
  ) =>
    request<{ group: GroupOrder }>(
      `/api/groups/${groupId}/items/${lineId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ user_id, quantity }),
      }
    ),

  removeItem: (
    groupId: string,
    lineId: string,
    user_id: string
  ) =>
    request<{ group: GroupOrder }>(
      `/api/groups/${groupId}/items/${lineId}?user_id=${encodeURIComponent(user_id)}`,
      {
        method: 'DELETE',
      }
    ),

  lockGroup: (groupId: string, user_id?: string) =>
    request<{ group: GroupOrder }>(
      `/api/groups/${groupId}/lock`,
      {
        method: 'POST',
        body: JSON.stringify({ user_id }),
      }
    ),

  payShare: (
    groupId: string,
    user_id: string,
    outcome: 'Paid' | 'Pending' | 'Failed',
    method: string
  ) =>
    request<{
      group: GroupOrder;
      outcome: string;
      reference: string;
    }>(`/api/groups/${groupId}/pay`, {
      method: 'POST',
      body: JSON.stringify({
        user_id,
        outcome,
        method,
      }),
    }),

  advanceStatus: (
    groupId: string,
    target_status?: string
  ) =>
    request<{ group: GroupOrder }>(
      `/api/groups/${groupId}/advance-status`,
      {
        method: 'POST',
        body: JSON.stringify({ target_status }),
      }
    ),

  resetDemo: () =>
    request<{
      ok: boolean;
      message: string;
    }>('/api/demo/reset', {
      method: 'POST',
    }),
};

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
