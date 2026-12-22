import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Home, PlusCircle, Package } from 'lucide-react';
import type {
  BootstrapMetrics,
  GroupOrder,
  PageRoute,
  Restaurant,
  User,
  Zone,
} from './types';
import { api } from './api';
import { Navbar } from './components/Navbar';
import { ToastContainer, type ToastItem } from './components/ToastContainer';
import { Snowfall } from './components/Snowfall';
import { OnboardingPage } from './pages/OnboardingPage';
import { HomePage } from './pages/HomePage';
import { CreateGroupPage } from './pages/CreateGroupPage';
import { GroupDetailPage } from './pages/GroupDetailPage';
import { SplitCheckoutPage } from './pages/SplitCheckoutPage';
import { PaymentResultPage } from './pages/PaymentResultPage';
import { TrackingPage } from './pages/TrackingPage';
import { OrdersProfilePage } from './pages/OrdersProfilePage';

export default function App() {
  const [zones, setZones] = useState<Zone[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [groups, setGroups] = useState<GroupOrder[]>([]);
  const [metrics, setMetrics] = useState<BootstrapMetrics | null>(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [route, setRoute] = useState<PageRoute>({ name: 'onboarding' });
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [initializing, setInitializing] = useState(true);
  const [localIdPhoto, setLocalIdPhoto] = useState<string | null>(() => {
    try {
      return localStorage.getItem('splitverse_demo_id_photo');
    } catch {
      return null;
    }
  });

  const pushToast = useCallback((type: ToastItem['type'], message: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const [boot, rests, grps] = await Promise.all([
        api.bootstrap(),
        api.getRestaurants(),
        api.getGroups({ include_past: false }),
      ]);
      setServerOffsetMs(boot.server_time - Date.now());
      setZones(boot.zones);
      setUsers(boot.users);
      setMetrics(boot.metrics);
      setRestaurants(rests.restaurants);
      setGroups(grps.groups);

      setCurrentUser((prev) => {
        if (!prev) return null;
        return boot.users.find((u) => u.id === prev.id) || boot.users[0] || null;
      });
    } catch (err: any) {
      pushToast('error', `Could not reach backend API: ${err.message}`);
    } finally {
      setInitializing(false);
    }
  }, [pushToast]);

  useEffect(() => {
    refreshData();
    const es = new EventSource('/api/events');
    const onUpdate = () => refreshData();
    es.addEventListener('group_created', onUpdate);
    es.addEventListener('group_updated', onUpdate);
    es.addEventListener('demo_reset', () => {
      refreshData();
      pushToast('info', 'Demo reset to fresh Campus Crust scenario!');
    });
    return () => es.close();
  }, [refreshData, pushToast]);

  const handleSignIn = async (name: string, zoneId: string, collegeName: string, idPhotoPreview?: string) => {
    try {
      const { user } = await api.createDemoUser(name, zoneId, collegeName, Boolean(idPhotoPreview));
      if (idPhotoPreview) {
        setLocalIdPhoto(idPhotoPreview);
        try {
          localStorage.setItem('splitverse_demo_id_photo', idPhotoPreview);
        } catch {}
      }
      setUsers((prev) => [...prev, user]);
      setCurrentUser(user);
      setRoute({ name: 'home' });
      pushToast('success', `Welcome ${user.display_name}! Winter drop unlocked for ${collegeName}.`);
    } catch (err: any) {
      pushToast('error', err.message);
    }
  };

  const handleSelectExisting = (user: User) => {
    setCurrentUser(user);
    setRoute({ name: 'home' });
    pushToast('success', `Signed in as ${user.display_name} (demo mode).`);
  };

  const handleZoneChange = async (zoneId: string) => {
    if (!currentUser) return;
    try {
      const { user } = await api.updateUserZone(currentUser.id, zoneId);
      setCurrentUser(user);
      setUsers((prev) => prev.map((u) => (u.id === user.id ? user : u)));
      const zoneName = zones.find((z) => z.id === zoneId)?.name || 'zone';
      pushToast('info', `Campus drop zone switched to ${zoneName}.`);
      refreshData();
    } catch (err: any) {
      pushToast('error', err.message);
    }
  };

  const handleJoinGroup = async (group: GroupOrder) => {
    if (!currentUser) return;
    try {
      await api.joinGroup(group.id, {
        user_id: currentUser.id,
        restaurant_id: group.restaurant_id,
        zone_id: currentUser.zone_id,
      });
      pushToast('success', `Joined ${group.title}! Add your items now.`);
      setRoute({ name: 'group', groupId: group.id });
      refreshData();
    } catch (err: any) {
      pushToast('error', err.message);
    }
  };

  const handleResetDemo = async () => {
    try {
      await api.resetDemo();
      await refreshData();
      setRoute({ name: 'home' });
    } catch (err: any) {
      pushToast('error', err.message);
    }
  };

  const activeOrderCount = useMemo(() => {
    if (!currentUser) return 0;
    return groups.filter(
      (g) =>
        !['Delivered', 'Expired', 'Cancelled'].includes(g.status) &&
        g.participants.some((p) => p.user_id === currentUser.id)
    ).length;
  }, [groups, currentUser]);

  if (initializing) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#071526] via-[#0E2A47] to-[#133B5C] flex flex-col items-center justify-center text-white gap-3">
        <Snowfall count={22} />
        <div className="w-12 h-12 rounded-2xl bg-[#FC8019]/80 animate-pulse" />
        <p className="font-display font-extrabold tracking-tight text-xl">Warming up Swiggy SplitVerse ❄️</p>
      </div>
    );
  }

  if (!currentUser || route.name === 'onboarding') {
    return (
      <>
        <OnboardingPage
          zones={zones}
          onSignIn={handleSignIn}
        />
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen winter-bg text-[#0B192C] relative">
      <Snowfall count={20} />
      <Navbar
        currentUser={currentUser}
        zones={zones}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onZoneChange={handleZoneChange}
        onNavigate={setRoute}
        activeRoute={route}
        activeOrderCount={activeOrderCount}
      />

      <main className="animate-slide-up relative z-30">
        {route.name === 'home' && (
          <HomePage
            currentUser={currentUser}
            zones={zones}
            groups={groups}
            restaurants={restaurants}
            metrics={metrics}
            searchQuery={searchQuery}
            serverOffsetMs={serverOffsetMs}
            onSearchChange={setSearchQuery}
            onOpenGroup={(groupId) => setRoute({ name: 'group', groupId })}
            onJoinGroup={handleJoinGroup}
            onCreateGroup={(restaurantId) => setRoute({ name: 'create', restaurantId })}
            onRefresh={refreshData}
          />
        )}

        {route.name === 'create' && (
          <CreateGroupPage
            currentUser={currentUser}
            restaurants={restaurants}
            zones={zones}
            initialRestaurantId={route.restaurantId}
            onBack={() => setRoute({ name: 'home' })}
            onCreated={(group) => {
              refreshData();
              setRoute({ name: 'group', groupId: group.id });
            }}
            onToast={pushToast}
          />
        )}

        {route.name === 'group' && (
          <GroupDetailPage
            groupId={route.groupId}
            currentUser={currentUser}
            serverOffsetMs={serverOffsetMs}
            onBack={() => setRoute({ name: 'home' })}
            onCheckout={(groupId) => setRoute({ name: 'checkout', groupId })}
            onTrack={(groupId) => setRoute({ name: 'tracking', groupId })}
            onToast={pushToast}
          />
        )}

        {route.name === 'checkout' && (
          <SplitCheckoutPage
            groupId={route.groupId}
            currentUser={currentUser}
            serverOffsetMs={serverOffsetMs}
            onBack={() => setRoute({ name: 'group', groupId: route.groupId })}
            onProceedToPay={(groupId) => setRoute({ name: 'payment', groupId })}
            onToast={pushToast}
          />
        )}

        {route.name === 'payment' && (
          <PaymentResultPage
            groupId={route.groupId}
            currentUser={currentUser}
            onBack={() => setRoute({ name: 'checkout', groupId: route.groupId })}
            onTrack={(groupId) => setRoute({ name: 'tracking', groupId })}
            onToast={pushToast}
          />
        )}

        {route.name === 'tracking' && (
          <TrackingPage
            groupId={route.groupId}
            currentUser={currentUser}
            onBack={() => setRoute({ name: 'orders' })}
            onToast={pushToast}
          />
        )}

        {route.name === 'orders' && (
          <OrdersProfilePage
            currentUser={currentUser}
            users={users}
            zones={zones}
            serverOffsetMs={serverOffsetMs}
            localIdPhoto={localIdPhoto}
            onZoneChange={handleZoneChange}
            onSwitchUser={(u) => {
              setCurrentUser(u);
              pushToast('info', `Now acting as ${u.display_name}`);
            }}
            onOpenGroup={(groupId) => setRoute({ name: 'group', groupId })}
            onTrackGroup={(groupId) => setRoute({ name: 'tracking', groupId })}
            onResetDemo={handleResetDemo}
            onToast={pushToast}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-slate-200 px-4 py-2 flex items-center justify-around">
        {[
          { id: 'home', label: 'Explore', icon: Home },
          { id: 'create', label: 'Create', icon: PlusCircle },
          { id: 'orders', label: 'Orders', icon: Package },
        ].map((item) => {
          const Icon = item.icon;
          const active = route.name === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setRoute({ name: item.id as 'home' | 'create' | 'orders' })}
              className={`flex flex-col items-center gap-0.5 text-[11px] font-bold px-3 py-1 rounded-xl ${
                active ? 'text-[#FC8019]' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
