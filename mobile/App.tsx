import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { Session, User } from '@supabase/supabase-js';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from './lib/supabase';

type Tab = 'Home' | 'Services' | 'Bookings' | 'Messages' | 'Profile' | 'BookingDetail' | 'BookingChat';
type AccountType = 'customer' | 'business' | 'agent' | 'provider';
type Service = { id: string; name: string; category: string; description: string };
type Booking = {
  id: string;
  service_type: string;
  hiring_type: string;
  status: string;
  location: string;
  preferred_date: string | null;
  description: string | null;
  assigned_provider_name: string | null;
  assigned_provider_phone: string | null;
  assigned_provider_email: string | null;
  admin_notes: string | null;
  batch_id: string | null;
  created_at: string;
};
type BookingMessage = { id: string; booking_id: string; sender_role: 'admin' | 'customer'; sender_id: string; message: string; read_by_customer: boolean; read_by_admin: boolean; created_at: string };
type DirectMessage = { id: string; customer_id: string; admin_id: string | null; sender_role: 'admin' | 'customer'; sender_id: string; message: string; read_by_customer: boolean; read_by_admin: boolean; created_at: string };
type Profile = { full_name: string; email: string; phone: string; location: string };
type RequestServiceItem = { id: string; service_type: string; hiring_type: 'contract' | 'permanent'; preferred_date: string; description: string };

function createUuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, character => {
    const random = Math.floor(Math.random() * 16);
    return (character === 'x' ? random : (random & 0x3) | 0x8).toString(16);
  });
}

function newRequestService(serviceType = ''): RequestServiceItem {
  return { id: createUuid(), service_type: serviceType, hiring_type: 'contract', preferred_date: '', description: '' };
}

const GREEN = '#176447';
const INK = '#17352b';
const MUTED = '#6b7b73';
const BORDER = '#e3eae5';

function AppContent() {
  const [session, setSession] = useState<Session | null>(null);
  const [registeredRole, setRegisteredRole] = useState<AccountType | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [tab, setTab] = useState<Tab>('Home');
  const [services, setServices] = useState<Service[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [bookingMessages, setBookingMessages] = useState<BookingMessage[]>([]);
  const [bookingDraft, setBookingDraft] = useState('');
  const [directMessages, setDirectMessages] = useState<DirectMessage[]>([]);
  const [directDraft, setDirectDraft] = useState('');
  const [unreadByBooking, setUnreadByBooking] = useState<Record<string, number>>({});
  const [directUnread, setDirectUnread] = useState(0);
  const [messageSending, setMessageSending] = useState(false);
  const [profile, setProfile] = useState<Profile>({ full_name: '', email: '', phone: '', location: '' });
  const [bookingLocation, setBookingLocation] = useState('');
  const [requestServices, setRequestServices] = useState<RequestServiceItem[]>([newRequestService()]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const user = session?.user;
  const firstName = useMemo(() => profile.full_name.trim().split(/\s+/)[0] || 'there', [profile.full_name]);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setCheckingSession(false);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setBookings([]);
        setProfile({ full_name: '', email: '', phone: '', location: '' });
      }
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    void loadServices();
  }, []);

  useEffect(() => {
    if (user) void loadCustomerData(user);
  }, [user?.id]);

  useEffect(() => {
    if (!user || tab !== 'Messages') return;
    void loadDirectMessages(user);
    const channel = supabase.channel(`mobile-customer-direct-${user.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'customer_direct_messages', filter: `customer_id=eq.${user.id}` }, payload => {
        const message = payload.new as DirectMessage;
        setDirectMessages(current => current.some(item => item.id === message.id) ? current : [...current, message]);
        if (message.sender_role === 'admin') {
          void supabase.from('customer_direct_messages').update({ read_by_customer: true }).eq('id', message.id);
        }
      }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [tab, user?.id]);

  useEffect(() => {
    if (!user || tab !== 'BookingChat' || !selectedBooking) return;
    void loadBookingThread(selectedBooking.id);
    const channel = supabase.channel(`mobile-booking-messages-${selectedBooking.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'customer_messages', filter: `booking_id=eq.${selectedBooking.id}` }, payload => {
        const message = payload.new as BookingMessage;
        setBookingMessages(current => current.some(item => item.id === message.id) ? current : [...current, message]);
        if (message.sender_role === 'admin') {
          void supabase.from('customer_messages').update({ read_by_customer: true }).eq('id', message.id);
        }
      }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [tab, selectedBooking?.id, user?.id]);

  async function loadServices() {
    const { data, error } = await supabase
      .from('service_catalog')
      .select('id,name,category,description')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });
    if (error) return;
    const activeServices = data ?? [];
    setServices(activeServices);
    setRequestServices(current => current.map(item => item.service_type && activeServices.some(service => service.name === item.service_type)
      ? item
      : { ...item, service_type: activeServices[0]?.name ?? '' }));
  }

  async function loadCustomerData(currentUser: User) {
    setRefreshing(true);
    const [{ data: profileData }, { data: bookingData }] = await Promise.all([
      supabase.from('customer_profiles').select('full_name,email,phone,location').eq('id', currentUser.id).maybeSingle(),
      supabase.from('service_bookings').select('id,service_type,hiring_type,status,location,preferred_date,description,assigned_provider_name,assigned_provider_phone,assigned_provider_email,admin_notes,batch_id,created_at')
        .eq('customer_id', currentUser.id).order('created_at', { ascending: false }),
    ]);
    setProfile({
      full_name: profileData?.full_name || String(currentUser.user_metadata?.full_name ?? ''),
      email: profileData?.email || currentUser.email || '',
      phone: profileData?.phone || String(currentUser.user_metadata?.phone ?? ''),
      location: profileData?.location || String(currentUser.user_metadata?.location ?? ''),
    });
    const nextBookings = bookingData ?? [];
    setBookings(nextBookings);
    await loadUnreadMessages(currentUser, nextBookings);
    setRefreshing(false);
  }

  async function loadUnreadMessages(currentUser: User, customerBookings: Booking[]) {
    const ids = customerBookings.map(booking => booking.id);
    if (ids.length) {
      const { data } = await supabase.from('customer_messages').select('booking_id')
        .in('booking_id', ids).eq('sender_role', 'admin').eq('read_by_customer', false);
      const unread: Record<string, number> = {};
      (data ?? []).forEach(message => { unread[message.booking_id] = (unread[message.booking_id] ?? 0) + 1; });
      setUnreadByBooking(unread);
    } else setUnreadByBooking({});
    const { data: direct } = await supabase.from('customer_direct_messages').select('id')
      .eq('customer_id', currentUser.id).eq('sender_role', 'admin').eq('read_by_customer', false);
    setDirectUnread((direct ?? []).length);
  }

  async function loadDirectMessages(currentUser: User) {
    const { data, error } = await supabase.from('customer_direct_messages').select('*')
      .eq('customer_id', currentUser.id).order('created_at', { ascending: true });
    if (error) { Alert.alert('Messages unavailable', error.message); return; }
    setDirectMessages(data ?? []);
    const { error: readError } = await supabase.from('customer_direct_messages').update({ read_by_customer: true })
      .eq('customer_id', currentUser.id).eq('sender_role', 'admin').eq('read_by_customer', false);
    if (!readError) setDirectUnread(0);
  }

  async function loadBookingThread(bookingId: string) {
    const { data, error } = await supabase.from('customer_messages').select('*')
      .eq('booking_id', bookingId).order('created_at', { ascending: true });
    if (error) { Alert.alert('Booking messages unavailable', error.message); return; }
    setBookingMessages(data ?? []);
    const { error: readError } = await supabase.from('customer_messages').update({ read_by_customer: true })
      .eq('booking_id', bookingId).eq('sender_role', 'admin').eq('read_by_customer', false);
    if (!readError) setUnreadByBooking(current => ({ ...current, [bookingId]: 0 }));
  }

  async function sendBookingMessage() {
    if (!user || !selectedBooking || !bookingDraft.trim() || messageSending) return;
    const message = bookingDraft.trim();
    setMessageSending(true);
    const { data, error } = await supabase.from('customer_messages').insert({
      booking_id: selectedBooking.id, sender_role: 'customer', sender_id: user.id,
      message, read_by_customer: true, read_by_admin: false,
    }).select('*').single();
    setMessageSending(false);
    if (error) { Alert.alert('Message not sent', error.message); return; }
    setBookingDraft('');
    setBookingMessages(current => current.some(item => item.id === data.id) ? current : [...current, data as BookingMessage]);
  }

  async function sendDirectMessage() {
    if (!user || !directDraft.trim() || messageSending) return;
    const message = directDraft.trim();
    setMessageSending(true);
    const { data, error } = await supabase.from('customer_direct_messages').insert({
      customer_id: user.id, admin_id: null, sender_role: 'customer', sender_id: user.id,
      message, read_by_customer: true, read_by_admin: false,
    }).select('*').single();
    setMessageSending(false);
    if (error) { Alert.alert('Message not sent', error.message); return; }
    setDirectDraft('');
    setDirectMessages(current => current.some(item => item.id === data.id) ? current : [...current, data as DirectMessage]);
  }

  async function cancelSelectedBooking() {
    if (!user || !selectedBooking) return;
    const { data, error } = await supabase.from('service_bookings').update({ status: 'cancelled' })
      .eq('id', selectedBooking.id).eq('customer_id', user.id).select('id').maybeSingle();
    if (error || !data) {
      Alert.alert('Request not cancelled', error?.message || 'Refresh the request and try again.');
      return;
    }
    const updated = { ...selectedBooking, status: 'cancelled' };
    setSelectedBooking(updated);
    setBookings(current => current.map(booking => booking.id === updated.id ? updated : booking));
  }

  async function submitBooking() {
    if (!user) return;
    if (!requestServices.length || requestServices.some(item => !item.service_type) || !profile.full_name.trim() || !profile.phone.trim() || !bookingLocation.trim()) {
      Alert.alert('A few details are missing', 'Choose at least one service, enter your shared location, and add your name and phone number in Profile.');
      return;
    }
    setLoading(true);
    const batchId = createUuid();
    const rows = requestServices.map(item => ({
      batch_id: batchId,
      customer_id: user.id,
      service_type: item.service_type,
      hiring_type: item.hiring_type,
      customer_name: profile.full_name.trim(),
      customer_phone: profile.phone.trim(),
      customer_email: profile.email,
      location: bookingLocation.trim(),
      preferred_date: item.preferred_date.trim() || null,
      description: item.description.trim() || null,
      status: 'new',
    }));
    const { error } = await supabase.from('service_bookings').insert(rows);
    setLoading(false);
    if (error) {
      Alert.alert('Could not send request', error.message);
      return;
    }
    setRequestServices([newRequestService(services[0]?.name ?? '')]);
    setBookingLocation('');
    await loadCustomerData(user);
    setTab('Bookings');
    Alert.alert(rows.length === 1 ? 'Request sent' : 'Combined request sent', rows.length === 1
      ? 'Your service request is in. Danhausa Services will contact you to confirm the details.'
      : `${rows.length} services were submitted together as one request. Danhausa Services will contact you to confirm the details.`);
  }

  function updateRequestService(id: string, updates: Partial<Omit<RequestServiceItem, 'id'>>) {
    setRequestServices(current => current.map(item => item.id === id ? { ...item, ...updates } : item));
  }

  async function saveProfile() {
    if (!user || !profile.full_name.trim() || !profile.phone.trim()) {
      Alert.alert('Add your name and phone number');
      return;
    }
    setLoading(true);
    const { error } = await supabase.from('customer_profiles').upsert({
      id: user.id,
      full_name: profile.full_name.trim(),
      email: profile.email,
      phone: profile.phone.trim(),
      location: profile.location.trim(),
    });
    setLoading(false);
    if (error) Alert.alert('Could not save profile', error.message);
    else Alert.alert('Profile saved');
  }

  if (checkingSession) {
    return <SafeAreaView style={styles.loading}><ActivityIndicator size="large" color={GREEN} /><Text style={styles.muted}>Opening Danhausa Services…</Text></SafeAreaView>;
  }

  if (registeredRole) return <RegistrationComplete accountType={registeredRole} onContinue={() => { setRegisteredRole(null); setSession(null); }} />;

  if (!session) {
    return <AuthScreen services={services} onAuthenticated={setSession} onRegistered={setRegisteredRole} />;
  }

  const accountType = (user?.user_metadata?.account_type as AccountType | undefined) ?? 'customer';
  if (user && accountType !== 'customer') return <RoleDashboard accountType={accountType} user={user} />;

  const requestBooking = (serviceName?: string) => {
    setRequestServices([newRequestService(serviceName ?? services[0]?.name ?? '')]);
    setBookingLocation(profile.location);
    setTab('Bookings');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ExpoStatusBar style="dark" />
      <View style={styles.topbar}>
        <View style={styles.brandMark}><Text style={styles.brandMarkText}>D</Text></View>
        <View style={styles.brandCopy}><Text style={styles.brand}>Danhausa</Text><Text style={styles.brandSub}>SERVICES</Text></View>
        <Pressable accessibilityLabel="Refresh data" style={styles.refreshButton} onPress={() => user && loadCustomerData(user)}>
          {refreshing ? <ActivityIndicator color={GREEN} /> : <Text style={styles.refreshGlyph}>↻</Text>}
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {tab === 'Home' && <>
          <View style={styles.hero}>
            <Text style={styles.heroEyebrow}>RELIABLE HELP, RIGHT WHEN YOU NEED IT</Text>
            <Text style={styles.heroTitle}>Good to see you, {firstName}.</Text>
            <Text style={styles.heroBody}>Book trusted home and business professionals across Northern Nigeria.</Text>
            <Pressable style={styles.heroButton} onPress={() => requestBooking()}><Text style={styles.heroButtonText}>Request a service  →</Text></Pressable>
          </View>
          <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Your requests</Text><Pressable onPress={() => setTab('Bookings')}><Text style={styles.link}>View all</Text></Pressable></View>
          {bookings.length ? <RequestGroups bookings={bookings} unreadByBooking={unreadByBooking} maxGroups={2} onSelect={booking => { setSelectedBooking(booking); setTab('BookingDetail'); }} /> : <View style={styles.emptyCard}><Text style={styles.emptyTitle}>Your next step is simple</Text><Text style={styles.muted}>Choose a service and send us what you need. We’ll take it from there.</Text></View>}
          <View style={styles.sectionHeading}><Text style={styles.sectionTitle}>Popular services</Text><Pressable onPress={() => setTab('Services')}><Text style={styles.link}>Explore</Text></Pressable></View>
          {services.slice(0, 3).map(service => <ServiceCard key={service.id} service={service} onBook={() => requestBooking(service.name)} />)}
        </>}

        {tab === 'Services' && <>
          <Text style={styles.pageTitle}>Services</Text><Text style={styles.pageIntro}>Skilled, dependable people for your home and business.</Text>
          {services.map(service => <ServiceCard key={service.id} service={service} onBook={() => requestBooking(service.name)} />)}
          {!services.length && <EmptyState text="Services are loading or temporarily unavailable. Pull down the refresh button above to try again." />}
        </>}

        {tab === 'Bookings' && <>
          <Text style={styles.pageTitle}>Bookings & requests</Text><Text style={styles.pageIntro}>Track what you’ve asked us to help with.</Text>
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>Request multiple services together</Text>
            <Text style={styles.muted}>Add one or more services. Each service has its own details and preferred date.</Text>
            {requestServices.map((item, index) => <View key={item.id} style={styles.requestItemCard}>
              <View style={styles.requestItemHeading}><Text style={styles.requestItemTitle}>Service {index + 1}</Text>{requestServices.length > 1 && <Pressable onPress={() => setRequestServices(current => current.filter(service => service.id !== item.id))}><Text style={styles.removeServiceText}>Remove</Text></Pressable>}</View>
              <Text style={styles.label}>Service type</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.choiceRow}>
                {services.map(service => <Pressable key={service.id} onPress={() => updateRequestService(item.id, { service_type: service.name })} style={[styles.choice, item.service_type === service.name && styles.choiceActive]}><Text style={[styles.choiceText, item.service_type === service.name && styles.choiceTextActive]}>{service.name}</Text></Pressable>)}
              </ScrollView>
              <Text style={styles.label}>Hiring type</Text>
              <View style={styles.segment}>
                {(['contract', 'permanent'] as const).map(type => <Pressable key={type} onPress={() => updateRequestService(item.id, { hiring_type: type })} style={[styles.segmentItem, item.hiring_type === type && styles.segmentActive]}><Text style={[styles.segmentText, item.hiring_type === type && styles.segmentTextActive]}>{type === 'contract' ? 'Contract' : 'Permanent'}</Text></Pressable>)}
              </View>
              <Field label="Preferred date (optional)" value={item.preferred_date} onChangeText={value => updateRequestService(item.id, { preferred_date: value })} placeholder="YYYY-MM-DD" />
              <Field label="What do you need for this service? (optional)" value={item.description} onChangeText={value => updateRequestService(item.id, { description: value })} placeholder="Add details for this service" multiline />
            </View>)}
            <Pressable style={styles.addServiceButton} onPress={() => setRequestServices(current => [...current, newRequestService(services[0]?.name ?? '')])}><Text style={styles.addServiceText}>＋ Add another service</Text></Pressable>
            <Field label="Service location" value={bookingLocation} onChangeText={setBookingLocation} placeholder="Town, area, or address" />
            <PrimaryButton title={loading ? 'Sending…' : requestServices.length === 1 ? 'Send service request' : `Send ${requestServices.length} services together`} disabled={loading} onPress={submitBooking} />
          </View>
          <Text style={[styles.sectionTitle, styles.listTitle]}>Recent requests</Text>
          {bookings.length ? <RequestGroups bookings={bookings} unreadByBooking={unreadByBooking} onSelect={booking => { setSelectedBooking(booking); setTab('BookingDetail'); }} /> : <EmptyState text="No requests yet. Send one above and it will show here." />}
        </>}

        {tab === 'BookingDetail' && selectedBooking && <>
          <Pressable onPress={() => setTab('Bookings')} style={styles.backLink}><Text style={styles.link}>‹  Back to requests</Text></Pressable>
          <Text style={styles.pageTitle}>Request details</Text>
          <Text style={styles.pageIntro}>Submitted {new Date(selectedBooking.created_at).toLocaleDateString()}</Text>
          <View style={styles.formCard}>
            <View style={styles.detailHeading}><Text style={styles.detailTitle}>{selectedBooking.service_type}</Text><View style={styles.statusPill}><Text style={styles.statusText}>{statusLabel(selectedBooking.status)}</Text></View></View>
            <DetailRow label="Hiring type" value={`${selectedBooking.hiring_type || 'contract'} hire`} />
            <DetailRow label="Location" value={selectedBooking.location} />
            <DetailRow label="Preferred date" value={selectedBooking.preferred_date ? new Date(selectedBooking.preferred_date).toLocaleDateString() : 'Flexible'} />
            <DetailRow label="Request ID" value={(selectedBooking.batch_id || selectedBooking.id).slice(0, 8).toUpperCase()} />
            {!!selectedBooking.description && <View style={styles.detailNote}><Text style={styles.label}>Your request</Text><Text style={styles.detailBody}>{selectedBooking.description}</Text></View>}
            {!!selectedBooking.assigned_provider_name && <View style={styles.providerCard}><Text style={styles.providerTitle}>Assigned professional</Text><Text style={styles.detailBody}>{selectedBooking.assigned_provider_name}</Text>{!!selectedBooking.assigned_provider_phone && <Text style={styles.detailBody}>Phone: {selectedBooking.assigned_provider_phone}</Text>}{!!selectedBooking.assigned_provider_email && <Text style={styles.detailBody}>Email: {selectedBooking.assigned_provider_email}</Text>}</View>}
            {!!selectedBooking.admin_notes && <View style={styles.adminNote}><Text style={styles.label}>Note from Danhausa</Text><Text style={styles.detailBody}>{selectedBooking.admin_notes}</Text></View>}
            <PrimaryButton title={`Message about this request${unreadByBooking[selectedBooking.id] ? ` · ${unreadByBooking[selectedBooking.id]} new` : ''}`} onPress={() => setTab('BookingChat')} />
            {['new', 'contacted'].includes(selectedBooking.status) && <Pressable style={styles.cancelButton} onPress={() => Alert.alert('Cancel this request?', 'You can request service again at any time.', [{ text: 'Keep request', style: 'cancel' }, { text: 'Cancel request', style: 'destructive', onPress: () => { void cancelSelectedBooking(); } }])}><Text style={styles.cancelText}>Cancel request</Text></Pressable>}
          </View>
        </>}

        {tab === 'BookingChat' && selectedBooking && <>
          <Pressable onPress={() => setTab('BookingDetail')} style={styles.backLink}><Text style={styles.link}>‹  Request details</Text></Pressable>
          <Text style={styles.pageTitle}>Booking messages</Text><Text style={styles.pageIntro}>{selectedBooking.service_type} · {selectedBooking.location}</Text>
          <View style={styles.chatCard}>
            <ScrollView contentContainerStyle={styles.chatList}>
              {bookingMessages.length ? bookingMessages.map(message => <MessageBubble key={message.id} message={message.message} fromCustomer={message.sender_role === 'customer'} time={message.created_at} />) : <EmptyState text="No messages on this request yet. Send a message to talk with the Danhausa team." />}
            </ScrollView>
            <MessageComposer value={bookingDraft} onChange={setBookingDraft} onSend={sendBookingMessage} sending={messageSending} placeholder="Message about this request…" />
          </View>
        </>}

        {tab === 'Messages' && <>
          <Text style={styles.pageTitle}>Messages</Text><Text style={styles.pageIntro}>Direct messages with the Danhausa support team.</Text>
          {directUnread > 0 && <View style={styles.unreadBanner}><Text style={styles.unreadText}>{directUnread} unread message{directUnread === 1 ? '' : 's'}</Text></View>}
          <View style={styles.chatCard}>
            <ScrollView contentContainerStyle={styles.chatList}>
              {directMessages.length ? directMessages.map(message => <MessageBubble key={message.id} message={message.message} fromCustomer={message.sender_role === 'customer'} time={message.created_at} />) : <EmptyState text="No direct messages yet. You can message support here anytime." />}
            </ScrollView>
            <MessageComposer value={directDraft} onChange={setDirectDraft} onSend={sendDirectMessage} sending={messageSending} placeholder="Message the support team…" />
          </View>
        </>}

        {tab === 'Profile' && <>
          <Text style={styles.pageTitle}>Your profile</Text><Text style={styles.pageIntro}>Keep your contact details up to date so we can confirm your booking.</Text>
          <View style={styles.formCard}>
            <Field label="Full name" value={profile.full_name} onChangeText={value => setProfile({ ...profile, full_name: value })} placeholder="Your full name" />
            <Field label="Email" value={profile.email} onChangeText={value => setProfile({ ...profile, email: value })} placeholder="you@example.com" keyboardType="email-address" editable={false} />
            <Field label="Phone number" value={profile.phone} onChangeText={value => setProfile({ ...profile, phone: value })} placeholder="Your phone number" keyboardType="phone-pad" />
            <Field label="Location" value={profile.location} onChangeText={value => setProfile({ ...profile, location: value })} placeholder="Town or area" />
            <PrimaryButton title={loading ? 'Saving…' : 'Save profile'} disabled={loading} onPress={saveProfile} />
          </View>
          <Pressable style={styles.signout} onPress={() => supabase.auth.signOut()}><Text style={styles.signoutText}>Sign out</Text></Pressable>
        </>}
      </ScrollView>

      <View style={styles.tabbar}>
        {(['Home', 'Services', 'Bookings', 'Messages', 'Profile'] as const).map(item => {
          const selected = tab === item || (item === 'Bookings' && ['BookingDetail', 'BookingChat'].includes(tab));
          return <Pressable key={item} style={styles.tabItem} onPress={() => setTab(item)}><View><Text style={[styles.tabGlyph, selected && styles.tabSelected]}>{({ Home: '⌂', Services: '◇', Bookings: '▣', Messages: '✉', Profile: '○' })[item]}</Text>{item === 'Messages' && directUnread > 0 && <View style={styles.tabBadge} />}</View><Text style={[styles.tabLabel, selected && styles.tabSelected]}>{item}</Text></Pressable>;
        })}
      </View>
    </SafeAreaView>
  );
}

const accountOptions: { value: AccountType; title: string; description: string }[] = [
  { value: 'customer', title: 'Individual', description: 'Book services for yourself' },
  { value: 'business', title: 'Business', description: 'Request staff for your company' },
  { value: 'agent', title: 'Agent', description: 'Manage requests for clients' },
  { value: 'provider', title: 'Professional', description: 'Join the service team' },
];

const industries = [
  'Offices & Corporations', 'Hotels & Hospitality', 'Educational Institutions',
  'Healthcare Facilities', 'Retail & Shopping', 'Manufacturing & Warehouses',
  'Real Estate', 'Events & Entertainment', 'Other',
];
const companySizes = ['1–10', '11–50', '51–100', '101–500', '500+'];

function AuthScreen({ services, onAuthenticated, onRegistered }: { services: Service[]; onAuthenticated: (session: Session | null) => void; onRegistered: (role: AccountType) => void }) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [accountType, setAccountType] = useState<AccountType>('customer');
  const [form, setForm] = useState({ fullName: '', contactName: '', companyName: '', phone: '', location: '', email: '', password: '', industry: industries[0], companySize: companySizes[0], serviceCategory: '', experienceYears: '', bio: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const set = (key: keyof typeof form, value: string) => setForm(current => ({ ...current, [key]: value }));

  useEffect(() => {
    if (accountType === 'provider' && !services.some(service => service.name === form.serviceCategory)) {
      set('serviceCategory', services[0]?.name ?? '');
    }
  }, [accountType, services, form.serviceCategory]);

  async function submit() {
    setError('');
    if (!form.email.trim() || form.password.length < 6) { setError('Enter your email and a password with at least 6 characters.'); return; }
    setLoading(true);
    if (mode === 'login') {
      const { data, error: authError } = await supabase.auth.signInWithPassword({ email: form.email.trim(), password: form.password });
      setLoading(false);
      if (authError) setError(authError.message);
      else onAuthenticated(data.session);
      return;
    }
    if (accountType === 'customer' && (!form.fullName.trim() || !form.phone.trim())) { setLoading(false); setError('Add your full name and phone number to create an account.'); return; }
    if (accountType === 'business' && (!form.companyName.trim() || !form.contactName.trim() || !form.phone.trim() || !form.location.trim())) { setLoading(false); setError('Add your company, contact name, phone number, and location.'); return; }
    if (accountType === 'agent' && (!form.fullName.trim() || !form.phone.trim() || !form.location.trim())) { setLoading(false); setError('Add your full name, phone number, and location.'); return; }
    if (accountType === 'provider' && (!form.fullName.trim() || !form.phone.trim() || !form.location.trim() || !form.serviceCategory)) { setLoading(false); setError('Add your name, phone, location, and service category.'); return; }

    const commonMetadata = { account_type: accountType, phone: form.phone.trim(), location: form.location.trim() };
    const metadata = accountType === 'business'
      ? { ...commonMetadata, company_name: form.companyName.trim(), contact_name: form.contactName.trim(), industry: form.industry, company_size: form.companySize }
      : accountType === 'agent'
        ? { ...commonMetadata, full_name: form.fullName.trim(), company_name: form.companyName.trim() }
        : accountType === 'provider'
          ? { ...commonMetadata, full_name: form.fullName.trim(), service_category: form.serviceCategory, experience_years: form.experienceYears || '0', bio: form.bio.trim() }
          : { ...commonMetadata, full_name: form.fullName.trim() };

    const { data, error: authError } = await supabase.auth.signUp({
      email: form.email.trim(), password: form.password,
      options: { data: metadata },
    });
    if (authError) { setLoading(false); setError(authError.message); return; }
    if (data.session) await supabase.auth.signOut();
    setLoading(false);
    onRegistered(accountType);
  }

  return <SafeAreaView style={styles.safe}>
    <ExpoStatusBar style="dark" />
    <KeyboardAvoidingView style={styles.authWrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.authContent} keyboardShouldPersistTaps="handled">
        <View style={styles.authBrand}><View style={styles.brandMark}><Text style={styles.brandMarkText}>D</Text></View><Text style={styles.brand}>Danhausa Services</Text></View>
        <Text style={styles.authKicker}>NORTHERN NIGERIA’S SERVICE TEAM</Text>
        <Text style={styles.authTitle}>{mode === 'login' ? 'A better way to get help.' : 'Choose how you’ll use Danhausa.'}</Text>
        <Text style={styles.authBody}>Sign in or create the right account for your work with Danhausa Services.</Text>
        <View style={styles.authCard}>
            <View style={styles.authMode}><Pressable onPress={() => { setMode('login'); setError(''); }} style={[styles.authModeItem, mode === 'login' && styles.authModeActive]}><Text style={[styles.authModeText, mode === 'login' && styles.authModeTextActive]}>Sign in</Text></Pressable><Pressable onPress={() => { setMode('signup'); setError(''); }} style={[styles.authModeItem, mode === 'signup' && styles.authModeActive]}><Text style={[styles.authModeText, mode === 'signup' && styles.authModeTextActive]}>Create account</Text></Pressable></View>
            {mode === 'signup' && <>
              <Text style={styles.label}>I’m joining as</Text>
              <View style={styles.roleGrid}>{accountOptions.map(option => <Pressable key={option.value} onPress={() => { setAccountType(option.value); setError(''); }} style={[styles.roleCard, accountType === option.value && styles.roleCardActive]}><Text style={[styles.roleTitle, accountType === option.value && styles.roleTitleActive]}>{option.title}</Text><Text style={styles.roleDescription}>{option.description}</Text></Pressable>)}</View>
              {accountType === 'business' ? <>
                <Field label="Company name" value={form.companyName} onChangeText={value => set('companyName', value)} placeholder="Registered or trading name" />
                <Field label="Contact person" value={form.contactName} onChangeText={value => set('contactName', value)} placeholder="Primary contact name" />
                <Field label="Phone number" value={form.phone} onChangeText={value => set('phone', value)} placeholder="Company contact phone" keyboardType="phone-pad" />
                <Field label="Location" value={form.location} onChangeText={value => set('location', value)} placeholder="Town or service location" />
                <ChoiceChips label="Industry" options={industries} value={form.industry} onChange={value => set('industry', value)} />
                <ChoiceChips label="Company size" options={companySizes} value={form.companySize} onChange={value => set('companySize', value)} />
              </> : accountType === 'provider' ? <>
                <Field label="Full name" value={form.fullName} onChangeText={value => set('fullName', value)} placeholder="Your full name" />
                <Field label="Phone number" value={form.phone} onChangeText={value => set('phone', value)} placeholder="Your phone number" keyboardType="phone-pad" />
                <Field label="Location" value={form.location} onChangeText={value => set('location', value)} placeholder="Town or area" />
                <ChoiceChips label="Service category" options={services.map(service => service.name)} value={form.serviceCategory} onChange={value => set('serviceCategory', value)} />
                <Field label="Years of experience" value={form.experienceYears} onChangeText={value => set('experienceYears', value)} placeholder="0" keyboardType="default" />
                <Field label="Short introduction (optional)" value={form.bio} onChangeText={value => set('bio', value)} placeholder="Tell us about your experience" multiline />
              </> : <>
                <Field label="Full name" value={form.fullName} onChangeText={value => set('fullName', value)} placeholder="Your full name" />
                <Field label="Phone number" value={form.phone} onChangeText={value => set('phone', value)} placeholder="Your phone number" keyboardType="phone-pad" />
                <Field label="Location" value={form.location} onChangeText={value => set('location', value)} placeholder="Town or area" />
                {accountType === 'agent' && <Field label="Company name (optional)" value={form.companyName} onChangeText={value => set('companyName', value)} placeholder="Your company" />}
              </>}
            </>}
            <Field label="Email" value={form.email} onChangeText={value => set('email', value)} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
            <Field label="Password" value={form.password} onChangeText={value => set('password', value)} placeholder="At least 6 characters" secureTextEntry />
            {!!error && <Text style={styles.error}>{error}</Text>}
            <PrimaryButton title={loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Submit registration'} disabled={loading} onPress={submit} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

function RegistrationComplete({ accountType, onContinue }: { accountType: AccountType; onContinue: () => void }) {
  const roleTitle = accountOptions.find(option => option.value === accountType)?.title ?? 'Account';
  const isCustomer = accountType === 'customer';
  return <SafeAreaView style={styles.safe}>
    <ExpoStatusBar style="dark" />
    <ScrollView contentContainerStyle={styles.authContent}>
      <View style={styles.authBrand}><View style={styles.brandMark}><Text style={styles.brandMarkText}>D</Text></View><Text style={styles.brand}>Danhausa Services</Text></View>
      <Text style={styles.authKicker}>REGISTRATION SUBMITTED</Text>
      <Text style={styles.authTitle}>{isCustomer ? 'Your account is ready.' : 'Your application is in review.'}</Text>
      <Text style={styles.authBody}>{isCustomer ? 'Your individual account has been created. Confirm your email if prompted, then sign in to request a service.' : `Your ${roleTitle.toLowerCase()} profile has been created and is awaiting admin approval. Confirm your email if prompted; the team will review your application.`}</Text>
      <View style={styles.authCard}>
        <View style={styles.successPanel}><Text style={styles.successTitle}>{roleTitle} account</Text><Text style={styles.muted}>{isCustomer ? 'You can sign in and start requesting services.' : 'You can sign in after your account is approved.'}</Text></View>
        <PrimaryButton title="Continue to sign in" onPress={onContinue} />
      </View>
    </ScrollView>
  </SafeAreaView>;
}

function ChoiceChips({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (value: string) => void }) {
  return <View style={styles.choiceField}><Text style={styles.label}>{label}</Text><View style={styles.roleGrid}>{options.map(option => <Pressable key={option} onPress={() => onChange(option)} style={[styles.optionChip, value === option && styles.optionChipActive]}><Text style={[styles.optionText, value === option && styles.optionTextActive]}>{option}</Text></Pressable>)}</View></View>;
}

function RoleDashboard({ accountType, user }: { accountType: Exclude<AccountType, 'customer'>; user: User }) {
  const role = {
    business: { table: 'business_profiles', title: 'Business dashboard', nameKey: 'company_name', pending: 'Your business application is awaiting admin review.' },
    agent: { table: 'agent_profiles', title: 'Agent dashboard', nameKey: 'full_name', pending: 'Your agent application is awaiting admin review.' },
    provider: { table: 'provider_profiles', title: 'Professional dashboard', nameKey: 'full_name', pending: 'Your professional profile is awaiting admin review.' },
  }[accountType];
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    supabase.from(role.table).select('*').eq('id', user.id).maybeSingle().then(({ data }) => {
      if (active) { setProfile(data as Record<string, unknown> | null); setLoading(false); }
    });
    return () => { active = false; };
  }, [role.table, user.id]);
  const status = String(profile?.status || 'pending');
  const displayName = String(profile?.[role.nameKey] || user.user_metadata?.[role.nameKey] || user.email || 'Account');
  return <SafeAreaView style={styles.safe}>
    <ExpoStatusBar style="dark" />
    <View style={styles.topbar}><View style={styles.brandMark}><Text style={styles.brandMarkText}>D</Text></View><View style={styles.brandCopy}><Text style={styles.brand}>Danhausa</Text><Text style={styles.brandSub}>SERVICES</Text></View></View>
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.pageTitle}>{role.title}</Text><Text style={styles.pageIntro}>Welcome, {displayName}.</Text>
      <View style={styles.formCard}>
        <View style={styles.sectionHeading}><Text style={styles.formTitle}>Account status</Text><View style={styles.statusPill}><Text style={styles.statusText}>{status}</Text></View></View>
        {loading ? <ActivityIndicator color={GREEN} /> : <Text style={styles.muted}>{status === 'approved' ? 'Your application is approved. Your role dashboard is ready.' : status === 'rejected' ? 'The team has reviewed your application. Contact Danhausa Services for next steps.' : role.pending}</Text>}
      </View>
      <View style={styles.emptyCard}><Text style={styles.emptyTitle}>{accountType === 'business' ? 'Business account' : accountType === 'agent' ? 'Agent account' : 'Professional account'}</Text><Text style={styles.muted}>Signed in as {user.email}. Your website account and this mobile app use the same profile.</Text></View>
      <Pressable style={styles.signout} onPress={() => supabase.auth.signOut()}><Text style={styles.signoutText}>Sign out</Text></Pressable>
    </ScrollView>
  </SafeAreaView>;
}

function Field(props: {
  label: string; value: string; onChangeText: (value: string) => void; placeholder: string;
  keyboardType?: 'default' | 'email-address' | 'phone-pad'; secureTextEntry?: boolean; multiline?: boolean; editable?: boolean; autoCapitalize?: 'none' | 'sentences';
}) {
  return <View style={styles.field}><Text style={styles.label}>{props.label}</Text><TextInput
    value={props.value} onChangeText={props.onChangeText} placeholder={props.placeholder}
    placeholderTextColor="#94a39a" keyboardType={props.keyboardType ?? 'default'}
    secureTextEntry={props.secureTextEntry} multiline={props.multiline} editable={props.editable}
    autoCapitalize={props.autoCapitalize ?? 'sentences'} style={[styles.input, props.multiline && styles.textarea, props.editable === false && styles.disabledInput]}
  /></View>;
}

function PrimaryButton({ title, onPress, disabled }: { title: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled} style={[styles.primaryButton, disabled && styles.buttonDisabled]}><Text style={styles.primaryButtonText}>{title}</Text></Pressable>;
}

function ServiceCard({ service, onBook }: { service: Service; onBook: () => void }) {
  return <View style={styles.serviceCard}><View style={styles.serviceIcon}><Text style={styles.serviceIconText}>{service.name.trim().slice(0, 1)}</Text></View><View style={styles.serviceCopy}><Text style={styles.serviceCategory}>{service.category}</Text><Text style={styles.serviceName}>{service.name}</Text><Text style={styles.serviceDescription} numberOfLines={2}>{service.description}</Text><Pressable style={styles.serviceAction} onPress={onBook}><Text style={styles.link}>Request this service  →</Text></Pressable></View></View>;
}

function statusLabel(value: string) {
  return ({ new: 'Pending', contacted: 'Contacted', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled' })[value] ?? value;
}

function BookingCard({ booking, unread = 0, onPress }: { booking: Booking; unread?: number; onPress: () => void }) {
  return <Pressable accessibilityRole="button" onPress={onPress} style={styles.bookingCard}>
    <View style={styles.bookingTop}><Text style={styles.bookingName}>{booking.service_type}</Text><View style={styles.statusPill}><Text style={styles.statusText}>{statusLabel(booking.status || 'new')}</Text></View></View>
    <Text style={styles.bookingMeta}>{booking.location}</Text>
    <Text style={styles.bookingMeta}>{booking.preferred_date ? `Preferred ${new Date(booking.preferred_date).toLocaleDateString()}` : `Requested ${new Date(booking.created_at).toLocaleDateString()}`}</Text>
    <View style={styles.bookingFooter}><Text style={styles.link}>View request details  →</Text>{unread > 0 && <Text style={styles.unreadPill}>{unread} new</Text>}</View>
  </Pressable>;
}

type BookingGroup = { key: string; batchId: string | null; items: Booking[] };

function getBookingGroups(bookings: Booking[]): BookingGroup[] {
  const grouped = new Map<string, Booking[]>();
  bookings.forEach(booking => {
    const key = booking.batch_id || booking.id;
    grouped.set(key, [...(grouped.get(key) ?? []), booking]);
  });
  return [...grouped.entries()]
    .map(([key, items]) => ({ key, batchId: items[0].batch_id, items }))
    .sort((a, b) => new Date(b.items[0].created_at).getTime() - new Date(a.items[0].created_at).getTime());
}

function RequestGroups({ bookings, unreadByBooking, onSelect, maxGroups }: { bookings: Booking[]; unreadByBooking: Record<string, number>; onSelect: (booking: Booking) => void; maxGroups?: number }) {
  const groups = getBookingGroups(bookings).slice(0, maxGroups);
  return <>{groups.map(group => <RequestGroupCard key={group.key} group={group} unreadByBooking={unreadByBooking} onSelect={onSelect} />)}</>;
}

function RequestGroupCard({ group, unreadByBooking, onSelect }: { group: BookingGroup; unreadByBooking: Record<string, number>; onSelect: (booking: Booking) => void }) {
  const [expanded, setExpanded] = useState(false);
  if (group.items.length === 1) {
    const booking = group.items[0];
    return <BookingCard booking={booking} unread={unreadByBooking[booking.id] ?? 0} onPress={() => onSelect(booking)} />;
  }
  const first = group.items[0];
  const unread = group.items.reduce((total, booking) => total + (unreadByBooking[booking.id] ?? 0), 0);
  return <View style={styles.groupCard}>
    <Pressable accessibilityRole="button" onPress={() => setExpanded(value => !value)} style={styles.groupHeader}>
      <View style={styles.groupIcon}><Text style={styles.groupIconText}>☷</Text></View>
      <View style={styles.groupCopy}><Text style={styles.groupTitle}>{group.items.length} services in one request</Text><Text style={styles.groupMeta}>{group.items.map(item => item.service_type).join(' · ')}</Text><Text style={styles.groupMeta}>{first.location} · {new Date(first.created_at).toLocaleDateString()}</Text></View>
      <View style={styles.groupSide}><View style={styles.statusPill}><Text style={styles.statusText}>{expanded ? 'Hide' : 'View'}</Text></View>{unread > 0 && <Text style={styles.unreadPill}>{unread} new</Text>}</View>
    </Pressable>
    {expanded && <View style={styles.groupItems}>{group.items.map(booking => <BookingCard key={booking.id} booking={booking} unread={unreadByBooking[booking.id] ?? 0} onPress={() => onSelect(booking)} />)}</View>}
  </View>;
}

function EmptyState({ text }: { text: string }) { return <View style={styles.emptyCard}><Text style={styles.muted}>{text}</Text></View>; }

function DetailRow({ label, value }: { label: string; value: string }) {
  return <View style={styles.detailRow}><Text style={styles.detailLabel}>{label}</Text><Text style={styles.detailBody}>{value}</Text></View>;
}

function MessageBubble({ message, fromCustomer, time }: { message: string; fromCustomer: boolean; time: string }) {
  return <View style={[styles.messageRow, fromCustomer && styles.messageRowMine]}>
    <View style={[styles.messageBubble, fromCustomer ? styles.messageMine : styles.messageTheirs]}>
      {!fromCustomer && <Text style={styles.messageSender}>Danhausa support</Text>}
      <Text style={[styles.messageText, fromCustomer && styles.messageTextMine]}>{message}</Text>
      <Text style={[styles.messageTime, fromCustomer && styles.messageTimeMine]}>{new Date(time).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</Text>
    </View>
  </View>;
}

function MessageComposer({ value, onChange, onSend, sending, placeholder }: { value: string; onChange: (value: string) => void; onSend: () => void; sending: boolean; placeholder: string }) {
  return <View style={styles.composer}>
    <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor="#87978e" style={styles.composerInput} multiline maxLength={2000} />
    <Pressable accessibilityRole="button" accessibilityLabel="Send message" disabled={sending || !value.trim()} onPress={onSend} style={[styles.sendButton, (sending || !value.trim()) && styles.buttonDisabled]}><Text style={styles.sendButtonText}>{sending ? '…' : 'Send'}</Text></Pressable>
  </View>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f7faf8' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: '#f7faf8' },
  topbar: { height: 68, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#eaf0ec' },
  brandMark: { width: 40, height: 40, borderRadius: 14, backgroundColor: GREEN, alignItems: 'center', justifyContent: 'center' },
  brandMarkText: { color: 'white', fontSize: 22, fontWeight: '800' },
  brandCopy: { marginLeft: 10 }, brand: { color: INK, fontSize: 16, fontWeight: '800', letterSpacing: -0.3 }, brandSub: { marginTop: 1, color: GREEN, fontSize: 9, fontWeight: '800', letterSpacing: 2.1 },
  refreshButton: { marginLeft: 'auto', width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: '#eaf3ee' }, refreshGlyph: { fontSize: 24, color: GREEN },
  content: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 30 },
  hero: { borderRadius: 26, padding: 23, backgroundColor: '#e7f1eb', marginBottom: 24, overflow: 'hidden' }, heroEyebrow: { color: GREEN, fontSize: 10, fontWeight: '800', letterSpacing: 1.1 }, heroTitle: { marginTop: 13, maxWidth: 300, color: INK, fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -1 }, heroBody: { marginTop: 10, color: '#526b5e', fontSize: 15, lineHeight: 23 }, heroButton: { marginTop: 20, alignSelf: 'flex-start', paddingHorizontal: 17, paddingVertical: 13, borderRadius: 14, backgroundColor: GREEN }, heroButtonText: { color: 'white', fontSize: 14, fontWeight: '700' },
  sectionHeading: { marginTop: 6, marginBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, sectionTitle: { color: INK, fontSize: 18, fontWeight: '800' }, link: { color: GREEN, fontSize: 13, fontWeight: '700' }, pageTitle: { color: INK, fontSize: 29, lineHeight: 35, fontWeight: '800', letterSpacing: -0.8 }, pageIntro: { marginTop: 7, marginBottom: 20, color: MUTED, fontSize: 15, lineHeight: 22 },
  emptyCard: { padding: 18, marginBottom: 20, borderRadius: 18, backgroundColor: 'white', borderWidth: 1, borderColor: BORDER }, emptyTitle: { marginBottom: 5, color: INK, fontWeight: '800', fontSize: 15 }, muted: { color: MUTED, fontSize: 14, lineHeight: 21 },
  serviceCard: { flexDirection: 'row', padding: 15, marginBottom: 12, borderRadius: 18, borderWidth: 1, borderColor: BORDER, backgroundColor: 'white' }, serviceIcon: { width: 44, height: 44, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: '#edf5ef' }, serviceIconText: { color: GREEN, fontSize: 20, fontWeight: '800' }, serviceCopy: { flex: 1, marginLeft: 12 }, serviceCategory: { color: GREEN, fontSize: 10, fontWeight: '800', letterSpacing: 0.7, textTransform: 'uppercase' }, serviceName: { marginTop: 3, color: INK, fontWeight: '800', fontSize: 16 }, serviceDescription: { marginTop: 5, color: MUTED, fontSize: 13, lineHeight: 19 }, serviceAction: { marginTop: 9, alignSelf: 'flex-start' },
  bookingCard: { padding: 16, marginBottom: 10, borderWidth: 1, borderColor: BORDER, borderRadius: 17, backgroundColor: 'white' }, bookingTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, bookingName: { flex: 1, color: INK, fontSize: 15, fontWeight: '800' }, statusPill: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, backgroundColor: '#eaf3ee' }, statusText: { color: GREEN, fontSize: 11, fontWeight: '800' }, bookingMeta: { marginTop: 7, color: MUTED, fontSize: 13 }, bookingFooter: { marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#edf1ee', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, unreadPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10, color: '#9d3d1e', backgroundColor: '#fff0e8', fontSize: 10, fontWeight: '800' },
  requestItemCard: { marginTop: 14, padding: 13, borderWidth: 1, borderColor: BORDER, borderRadius: 15, backgroundColor: '#fbfdfb' }, requestItemHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }, requestItemTitle: { color: INK, fontSize: 14, fontWeight: '800' }, removeServiceText: { color: '#a33a35', fontSize: 12, fontWeight: '700' }, addServiceButton: { minHeight: 45, marginTop: 12, marginBottom: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderStyle: 'dashed', borderColor: GREEN, borderRadius: 12, backgroundColor: '#f4f8f5' }, addServiceText: { color: GREEN, fontSize: 13, fontWeight: '800' },
  groupCard: { marginBottom: 10, overflow: 'hidden', borderWidth: 1, borderColor: BORDER, borderRadius: 17, backgroundColor: 'white' }, groupHeader: { minHeight: 88, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14 }, groupIcon: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: '#edf5ef' }, groupIconText: { color: GREEN, fontSize: 18, fontWeight: '800' }, groupCopy: { flex: 1 }, groupTitle: { color: INK, fontSize: 14, fontWeight: '800' }, groupMeta: { marginTop: 4, color: MUTED, fontSize: 11, lineHeight: 16 }, groupSide: { alignItems: 'flex-end', gap: 6 }, groupItems: { paddingHorizontal: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: '#edf1ee', backgroundColor: '#f7faf8' },
  backLink: { alignSelf: 'flex-start', marginBottom: 12, paddingVertical: 4 }, detailHeading: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }, detailTitle: { flex: 1, color: INK, fontSize: 18, fontWeight: '800' }, detailRow: { paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#eef2ef' }, detailLabel: { marginBottom: 4, color: MUTED, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 }, detailBody: { color: INK, fontSize: 14, lineHeight: 21 }, detailNote: { marginTop: 14, padding: 13, borderRadius: 13, backgroundColor: '#f3f6f4' }, providerCard: { marginTop: 14, padding: 14, borderRadius: 13, borderWidth: 1, borderColor: '#d3e8d9', backgroundColor: '#f0f8f2', gap: 3 }, providerTitle: { marginBottom: 5, color: GREEN, fontSize: 12, fontWeight: '800' }, adminNote: { marginTop: 14, marginBottom: 16, padding: 13, borderRadius: 13, borderWidth: 1, borderColor: '#d6e8dc', backgroundColor: '#f1f7f3' }, cancelButton: { marginTop: 10, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, cancelText: { color: '#a33a35', fontWeight: '700' },
  chatCard: { minHeight: 430, flex: 1, overflow: 'hidden', borderWidth: 1, borderColor: BORDER, borderRadius: 18, backgroundColor: 'white' }, chatList: { flexGrow: 1, padding: 13, gap: 10, backgroundColor: '#f5f8f6' }, messageRow: { flexDirection: 'row', justifyContent: 'flex-start' }, messageRowMine: { justifyContent: 'flex-end' }, messageBubble: { maxWidth: '86%', paddingHorizontal: 13, paddingVertical: 10, borderRadius: 16 }, messageMine: { backgroundColor: GREEN, borderBottomRightRadius: 5 }, messageTheirs: { backgroundColor: 'white', borderWidth: 1, borderColor: BORDER, borderBottomLeftRadius: 5 }, messageSender: { marginBottom: 4, color: GREEN, fontSize: 10, fontWeight: '800' }, messageText: { color: INK, fontSize: 14, lineHeight: 20 }, messageTextMine: { color: 'white' }, messageTime: { marginTop: 6, color: MUTED, fontSize: 9, textAlign: 'right' }, messageTimeMine: { color: '#d8ece2' }, composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 10, borderTopWidth: 1, borderTopColor: BORDER, backgroundColor: 'white' }, composerInput: { flex: 1, maxHeight: 110, minHeight: 44, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: BORDER, borderRadius: 12, color: INK, fontSize: 14, backgroundColor: '#fafcfb' }, sendButton: { minWidth: 58, height: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, borderRadius: 12, backgroundColor: GREEN }, sendButtonText: { color: 'white', fontSize: 13, fontWeight: '800' }, unreadBanner: { alignSelf: 'flex-start', marginBottom: 10, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 11, backgroundColor: '#fff0e8' }, unreadText: { color: '#9d3d1e', fontSize: 11, fontWeight: '800' },
  formCard: { padding: 17, marginBottom: 22, borderWidth: 1, borderColor: BORDER, borderRadius: 20, backgroundColor: 'white' }, formTitle: { marginBottom: 14, color: INK, fontSize: 17, fontWeight: '800' }, field: { marginBottom: 14 }, label: { marginBottom: 7, color: '#3e5348', fontSize: 12, fontWeight: '700' }, input: { minHeight: 49, paddingHorizontal: 13, paddingVertical: 12, borderRadius: 12, borderWidth: 1, borderColor: BORDER, color: INK, backgroundColor: '#fbfdfb', fontSize: 14 }, textarea: { minHeight: 92, textAlignVertical: 'top' }, disabledInput: { color: '#75877c', backgroundColor: '#f1f5f2' }, choiceRow: { gap: 8, paddingBottom: 15 }, choice: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 11, borderWidth: 1, borderColor: BORDER, backgroundColor: '#fbfdfb' }, choiceActive: { borderColor: GREEN, backgroundColor: '#eaf3ee' }, choiceText: { color: MUTED, fontSize: 12, fontWeight: '600' }, choiceTextActive: { color: GREEN, fontWeight: '800' }, segment: { flexDirection: 'row', marginBottom: 15, padding: 4, borderRadius: 13, backgroundColor: '#f0f4f1' }, segmentItem: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10 }, segmentActive: { backgroundColor: 'white' }, segmentText: { color: MUTED, fontSize: 13, fontWeight: '700' }, segmentTextActive: { color: GREEN }, primaryButton: { minHeight: 50, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', borderRadius: 13, backgroundColor: GREEN }, primaryButtonText: { color: 'white', fontSize: 14, fontWeight: '800' }, buttonDisabled: { opacity: 0.6 }, listTitle: { marginBottom: 12 },
  signout: { padding: 16, alignItems: 'center' }, signoutText: { color: '#a33a35', fontWeight: '700' }, tabbar: { flexDirection: 'row', paddingTop: 9, paddingBottom: Platform.OS === 'ios' ? 4 : 8, borderTopWidth: 1, borderTopColor: '#e6ece8', backgroundColor: '#fff' }, tabItem: { flex: 1, alignItems: 'center', gap: 2 }, tabGlyph: { color: '#85968b', fontSize: 21, lineHeight: 25 }, tabLabel: { color: '#85968b', fontSize: 10, fontWeight: '600' }, tabSelected: { color: GREEN, fontWeight: '800' }, tabBadge: { position: 'absolute', top: 1, right: -5, width: 8, height: 8, borderRadius: 4, backgroundColor: '#e24b38' },
  authWrap: { flex: 1 }, authContent: { flexGrow: 1, padding: 23, paddingTop: 38, paddingBottom: 35, justifyContent: 'center' }, authBrand: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 38 }, authKicker: { color: GREEN, fontSize: 10, fontWeight: '800', letterSpacing: 1.3 }, authTitle: { maxWidth: 350, marginTop: 10, color: INK, fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -1.2 }, authBody: { maxWidth: 330, marginTop: 10, marginBottom: 22, color: MUTED, fontSize: 15, lineHeight: 23 }, authCard: { padding: 17, borderRadius: 21, borderWidth: 1, borderColor: BORDER, backgroundColor: 'white' }, authMode: { flexDirection: 'row', padding: 4, marginBottom: 17, borderRadius: 13, backgroundColor: '#f0f4f1' }, authModeItem: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10 }, authModeActive: { backgroundColor: 'white' }, authModeText: { color: MUTED, fontSize: 12, fontWeight: '700' }, authModeTextActive: { color: GREEN }, error: { marginBottom: 12, color: '#a33a35', fontSize: 13, lineHeight: 18 },
  successPanel: { padding: 16, marginBottom: 16, borderRadius: 15, backgroundColor: '#edf5ef' }, successTitle: { marginBottom: 6, color: INK, fontSize: 16, fontWeight: '800' }, roleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 15 }, roleCard: { width: '48%', minHeight: 70, padding: 10, borderWidth: 1, borderColor: BORDER, borderRadius: 12, backgroundColor: '#fbfdfb' }, roleCardActive: { borderColor: GREEN, backgroundColor: '#edf5ef' }, roleTitle: { color: INK, fontSize: 12, fontWeight: '800' }, roleTitleActive: { color: GREEN }, roleDescription: { marginTop: 4, color: MUTED, fontSize: 10, lineHeight: 14 }, choiceField: { marginBottom: 14 }, optionChip: { maxWidth: '100%', paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: BORDER, backgroundColor: '#fbfdfb' }, optionChipActive: { borderColor: GREEN, backgroundColor: '#edf5ef' }, optionText: { color: MUTED, fontSize: 11, fontWeight: '600' }, optionTextActive: { color: GREEN, fontWeight: '800' },
});

export default function App() {
  return <SafeAreaProvider><AppContent /></SafeAreaProvider>;
}
