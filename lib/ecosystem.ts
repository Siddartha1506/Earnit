import { KORATLA_COORDS } from "@/lib/constants";
import {
  DEMO_LISTINGS,
  DEMO_PROFILES,
  getAllDemoListings,
  saveDemoListing,
} from "@/lib/demo-data";
import { haversineKm } from "@/lib/format";
import type {
  AgentApprovalStatus,
  AgentAvailability,
  AppNotification,
  DeliveryAgent,
  DeliveryComplaint,
  DeliveryPricingConfig,
  DeliveryRequest,
  DeliveryReview,
  DeliveryStage,
  OwnedInventoryItem,
  Profile,
  PublicAgentSummary,
  ReversePingResponse,
  ReverseRequest,
  VehicleType,
} from "@/types/database";

const KEYS = {
  inventory: "earnit_owned_inventory_v1",
  reverse: "earnit_reverse_requests_v1",
  agents: "earnit_ikshana_agents_v1",
  deliveries: "earnit_ikshana_deliveries_v1",
  pricing: "earnit_ikshana_pricing_v1",
  complaints: "earnit_ikshana_complaints_v1",
  reviews: "earnit_ikshana_reviews_v1",
  notifications: "earnit_notifications_v1",
};

export const DELIVERY_STAGES_ORDER: Array<{
  stage: DeliveryStage;
  label: string;
  shortLabel: string;
}> = [
  { stage: "delivery_requested", label: "Delivery requested", shortLabel: "Requested" },
  { stage: "finding_agents", label: "Finding nearby agents", shortLabel: "Finding" },
  { stage: "agent_accepted", label: "Agent accepts request", shortLabel: "Accepted" },
  { stage: "owner_notified", label: "Owner receives pickup notification", shortLabel: "Owner Notified" },
  { stage: "item_collected", label: "Agent collects the item", shortLabel: "Collected" },
  { stage: "in_transit", label: "Item is in transit", shortLabel: "In Transit" },
  { stage: "reached_customer", label: "Agent reaches customer", shortLabel: "Arrived" },
  { stage: "otp_verified", label: "Customer verifies delivery using OTP", shortLabel: "OTP Verified" },
  { stage: "completed", label: "Delivery completed", shortLabel: "Completed" },
];

export function emitEcosystemUpdate() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("earnit-ecosystem-updated"));
  }
}

function readJson<T>(key: string, fallback: () => T): T {
  if (typeof window === "undefined") return fallback();
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
    const init = fallback();
    localStorage.setItem(key, JSON.stringify(init));
    return init;
  } catch {
    return fallback();
  }
}

function writeJson<T>(key: string, value: T) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
    emitEcosystemUpdate();
  } catch {
    // Ignore quota errors
  }
}

export function maskPhone(phone: string | null | undefined): string {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 4) return "+91 •••••• 0000";
  return `+91 •••••• ${digits.slice(-4)}`;
}

export function maskGovId(rawId: string): string {
  const clean = rawId.replace(/\s+/g, "");
  if (clean.length <= 4) return `XXXX-${clean}`;
  return `XXXX-XXXX-${clean.slice(-4).toUpperCase()}`;
}

export function toPublicAgent(agent: DeliveryAgent): PublicAgentSummary {
  return {
    id: agent.id,
    full_name: agent.full_name,
    photo_url: agent.photo_url,
    vehicle_type: agent.vehicle_type,
    masked_phone: maskPhone(agent.phone),
    rating: agent.rating,
    completed_deliveries: agent.completed_deliveries,
  };
}

// ======================================================
// 1. Sleeping & Unlisted Owned Inventory
// ======================================================

function getInitialInventory(): OwnedInventoryItem[] {
  return [
    {
      id: "inv-1",
      owner_id: DEMO_PROFILES.ramesh.id,
      owner_name: DEMO_PROFILES.ramesh.full_name!,
      owner_area: DEMO_PROFILES.ramesh.area!,
      lat: 18.8182,
      lng: 78.7185,
      title: "Hero Sprint 26T Gear Bicycle",
      category_name: "Vehicles",
      description:
        "21-speed alloy mountain bicycle parked in garage. Rarely ridden since October.",
      estimated_daily_price: 200,
      photo_url:
        "https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=900&q=80",
      is_public_listing: false,
      last_used_or_rented_at: "2026-10-12T10:00:00.000Z",
      idle_days: 60,
    },
    {
      id: "inv-2",
      owner_id: DEMO_PROFILES.suresh.id,
      owner_name: DEMO_PROFILES.suresh.full_name!,
      owner_area: DEMO_PROFILES.suresh.area!,
      lat: 18.8154,
      lng: 78.7142,
      title: "Decathlon 4-Person Camping Tent",
      category_name: "Party & Decoration",
      description:
        "Waterproof Quechua dome tent used once on a weekend trip.",
      estimated_daily_price: 450,
      photo_url:
        "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=900&q=80",
      is_public_listing: false,
      last_used_or_rented_at: "2026-10-08T10:00:00.000Z",
      idle_days: 64,
    },
    {
      id: "inv-3",
      owner_id: DEMO_PROFILES.karthik.id,
      owner_name: DEMO_PROFILES.karthik.full_name!,
      owner_area: DEMO_PROFILES.karthik.area!,
      lat: 18.8138,
      lng: 78.7214,
      title: "Epson Home & Event Projector (Private)",
      category_name: "Party & Decoration",
      description:
        "Compact HDMI projector kept for family movies. Available on request if neighbors need one.",
      estimated_daily_price: 850,
      photo_url:
        "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=900&q=80",
      is_public_listing: false,
      last_used_or_rented_at: "2026-10-20T10:00:00.000Z",
      idle_days: 52,
    },
    {
      id: "inv-4",
      owner_id: DEMO_PROFILES.priya.id,
      owner_name: DEMO_PROFILES.priya.full_name!,
      owner_area: DEMO_PROFILES.priya.area!,
      lat: 18.8211,
      lng: 78.7118,
      title: "Hero Sprint Ladies Bicycle",
      category_name: "Vehicles",
      description: "Basket-fitted city bicycle sitting unused in balcony.",
      estimated_daily_price: 180,
      photo_url:
        "https://images.unsplash.com/photo-1507035895480-2b3156c31fc8?auto=format&fit=crop&w=900&q=80",
      is_public_listing: false,
      last_used_or_rented_at: "2026-10-10T10:00:00.000Z",
      idle_days: 62,
    },
    {
      id: "inv-5",
      owner_id: DEMO_PROFILES.ramesh.id,
      owner_name: DEMO_PROFILES.ramesh.full_name!,
      owner_area: DEMO_PROFILES.ramesh.area!,
      lat: 18.8182,
      lng: 78.7185,
      title: "Portable Car Tyre Inflator & Jump Starter",
      category_name: "Tools",
      description: "Digital 12V air compressor kept in boot.",
      estimated_daily_price: 200,
      photo_url:
        "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=900&q=80",
      is_public_listing: false,
      last_used_or_rented_at: "2026-10-25T10:00:00.000Z",
      idle_days: 47,
    },
  ];
}

export function getOwnedInventory(): OwnedInventoryItem[] {
  return readJson<OwnedInventoryItem[]>(KEYS.inventory, getInitialInventory);
}

export function getSleepingInventory(ownerId?: string): OwnedInventoryItem[] {
  const all = getOwnedInventory();
  return all.filter((item) => {
    const matchesOwner = ownerId ? item.owner_id === ownerId : true;
    return matchesOwner && !item.is_public_listing && item.idle_days >= 30;
  });
}

export function addOwnedPrivateItem(params: {
  owner: Profile;
  title: string;
  categoryName: string;
  description: string;
  estimatedDailyPrice: number;
  idleDays: number;
  photoUrl?: string | null;
}): OwnedInventoryItem {
  const items = getOwnedInventory();
  const newItem: OwnedInventoryItem = {
    id: `inv-${Date.now()}`,
    owner_id: params.owner.id,
    owner_name: params.owner.full_name || "Neighbor",
    owner_area: params.owner.area || KORATLA_COORDS.area,
    lat: params.owner.lat ?? KORATLA_COORDS.lat,
    lng: params.owner.lng ?? KORATLA_COORDS.lng,
    title: params.title,
    category_name: params.categoryName,
    description: params.description,
    estimated_daily_price: params.estimatedDailyPrice,
    photo_url: params.photoUrl || null,
    is_public_listing: false,
    last_used_or_rented_at: new Date(
      Date.now() - params.idleDays * 86400000
    ).toISOString(),
    idle_days: params.idleDays,
  };
  writeJson(KEYS.inventory, [newItem, ...items]);
  return newItem;
}

export function listSleepingInventoryItem(
  inventoryId: string,
  customPrice?: number
) {
  const items = getOwnedInventory();
  const target = items.find((i) => i.id === inventoryId);
  if (!target) return null;

  const listingId = `demo-sleeping-${Date.now()}`;
  const price = customPrice || target.estimated_daily_price;

  saveDemoListing({
    id: listingId,
    owner_id: target.owner_id,
    category_id: 5,
    title: target.title,
    description: target.description,
    type: "item",
    price_per_day: price,
    price_with_owner: null,
    deposit: Math.round(price * 1.5),
    photo_url: target.photo_url,
    area: target.owner_area,
    lat: target.lat,
    lng: target.lng,
    is_active: true,
    created_at: new Date().toISOString(),
    owner:
      Object.values(DEMO_PROFILES).find((p) => p.id === target.owner_id) ||
      null,
    category: { id: 5, name: target.category_name, type: "item" },
  });

  const updated = items.map((i) =>
    i.id === inventoryId
      ? {
          ...i,
          is_public_listing: true,
          linked_listing_id: listingId,
          idle_days: 0,
        }
      : i
  );
  writeJson(KEYS.inventory, updated);
  return listingId;
}

// ======================================================
// 2. Reverse Availability Search
// ======================================================

function getInitialReverseRequests(): ReverseRequest[] {
  return [
    {
      id: "revreq-1",
      customer_id: DEMO_PROFILES.suresh.id,
      customer_name: DEMO_PROFILES.suresh.full_name!,
      item_query: "Projector for cricket screening tomorrow",
      needed_date: "2026-12-13",
      max_budget_per_day: 1000,
      notes: "Need HDMI support for a 15-person family screening in Gandhi Nagar.",
      area: "Gandhi Nagar, Koratla",
      lat: 18.8154,
      lng: 78.7142,
      status: "matched",
      created_at: "2026-12-12T06:00:00.000Z",
      matches: [
        {
          id: "ping-1",
          request_id: "revreq-1",
          owner_id: DEMO_PROFILES.karthik.id,
          owner_name: DEMO_PROFILES.karthik.full_name!,
          owner_area: DEMO_PROFILES.karthik.area!,
          distance_km: 0.8,
          item_title: "Epson Home & Event Projector (Private)",
          suggested_price: 850,
          is_unlisted_inventory: true,
          status: "pinged",
          owner_note: null,
        },
        {
          id: "ping-2",
          request_id: "revreq-1",
          owner_id: DEMO_PROFILES.karthik.id,
          owner_name: DEMO_PROFILES.karthik.full_name!,
          owner_area: DEMO_PROFILES.karthik.area!,
          distance_km: 0.8,
          item_title: "Full HD Projector & 100-inch Screen",
          suggested_price: 950,
          is_unlisted_inventory: false,
          status: "matched",
          owner_note: null,
        },
      ],
    },
  ];
}

export function getReverseRequests(): ReverseRequest[] {
  return readJson<ReverseRequest[]>(KEYS.reverse, getInitialReverseRequests);
}

function findReverseMatches(
  query: string,
  userLat: number,
  userLng: number,
  requestId: string,
  requesterId: string
): ReversePingResponse[] {
  const words = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !["need", "want", "tomorrow", "today", "for", "with", "near"].includes(w));

  const matches: ReversePingResponse[] = [];
  const inventory = getOwnedInventory();
  const publicListings = getAllDemoListings(userLat, userLng);

  // 1. Search private/unlisted owned inventory first!
  for (const inv of inventory) {
    if (inv.owner_id === requesterId || inv.is_public_listing) continue;
    const hay = `${inv.title} ${inv.category_name} ${inv.description}`.toLowerCase();
    if (words.some((w) => hay.includes(w))) {
      matches.push({
        id: `ping-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        request_id: requestId,
        owner_id: inv.owner_id,
        owner_name: inv.owner_name,
        owner_area: inv.owner_area,
        distance_km: Number(
          haversineKm(userLat, userLng, inv.lat, inv.lng).toFixed(1)
        ),
        item_title: inv.title,
        suggested_price: inv.estimated_daily_price,
        is_unlisted_inventory: true,
        status: "matched",
      });
    }
  }

  // 2. Also include nearby public listings
  for (const lst of publicListings) {
    if (lst.owner_id === requesterId) continue;
    const hay = `${lst.title} ${lst.description || ""} ${lst.category?.name || ""}`.toLowerCase();
    if (words.some((w) => hay.includes(w))) {
      matches.push({
        id: `ping-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        request_id: requestId,
        owner_id: lst.owner_id,
        owner_name: lst.owner?.full_name || "Koratla Owner",
        owner_area: lst.area || "Koratla",
        distance_km: Number((lst.distance_km ?? 1.2).toFixed(1)),
        item_title: lst.title,
        suggested_price: Number(lst.price_per_day),
        is_unlisted_inventory: false,
        status: "matched",
      });
    }
  }

  return matches.sort((a, b) => a.distance_km - b.distance_km);
}

export function createReverseRequest(params: {
  customer: Profile;
  itemQuery: string;
  neededDate: string;
  maxBudgetPerDay: number;
  notes?: string;
}): ReverseRequest {
  const id = `revreq-${Date.now()}`;
  const lat = params.customer.lat ?? KORATLA_COORDS.lat;
  const lng = params.customer.lng ?? KORATLA_COORDS.lng;
  const matches = findReverseMatches(
    params.itemQuery,
    lat,
    lng,
    id,
    params.customer.id
  );

  const req: ReverseRequest = {
    id,
    customer_id: params.customer.id,
    customer_name: params.customer.full_name || "Neighbor",
    item_query: params.itemQuery.trim(),
    needed_date: params.neededDate,
    max_budget_per_day: params.maxBudgetPerDay,
    notes: params.notes?.trim() || null,
    area: params.customer.area || KORATLA_COORDS.area,
    lat,
    lng,
    status: matches.length > 0 ? "matched" : "open",
    matches,
    created_at: new Date().toISOString(),
  };

  const current = getReverseRequests();
  writeJson(KEYS.reverse, [req, ...current]);
  return req;
}

export function pingOwnerForReverseMatch(requestId: string, pingId: string) {
  const all = getReverseRequests();
  let notifiedOwnerId: string | null = null;
  let itemTitle = "";

  const updated = all.map((r) => {
    if (r.id !== requestId) return r;
    return {
      ...r,
      matches: r.matches.map((m) => {
        if (m.id !== pingId) return m;
        notifiedOwnerId = m.owner_id;
        itemTitle = m.item_title;
        return { ...m, status: "pinged" as const };
      }),
    };
  });

  writeJson(KEYS.reverse, updated);

  if (notifiedOwnerId) {
    pushNotification({
      user_id: notifiedOwnerId,
      role_target: "owner",
      title: "Nearby neighbor needs your item!",
      message: `Someone nearby requested "${itemTitle}". Open Requests to share or list it.`,
      link: "/requests",
    });
  }
}

export function respondToReversePing(
  requestId: string,
  pingId: string,
  decision: "owner_accepted" | "owner_declined",
  ownerNote?: string
) {
  const all = getReverseRequests();
  let customerId: string | null = null;
  let itemTitle = "";

  const updated = all.map((r) => {
    if (r.id !== requestId) return r;
    customerId = r.customer_id;
    return {
      ...r,
      status:
        decision === "owner_accepted" ? ("fulfilled" as const) : r.status,
      matches: r.matches.map((m) => {
        if (m.id !== pingId) return m;
        itemTitle = m.item_title;
        return { ...m, status: decision, owner_note: ownerNote || null };
      }),
    };
  });

  writeJson(KEYS.reverse, updated);

  if (customerId) {
    pushNotification({
      user_id: customerId,
      role_target: "customer",
      title:
        decision === "owner_accepted"
          ? "Owner accepted your item request!"
          : "Owner responded to your request",
      message:
        decision === "owner_accepted"
          ? `Good news! Owner agreed to share "${itemTitle}".`
          : `Owner cannot share "${itemTitle}" on that date.`,
      link: "/requests",
    });
  }
}

// ======================================================
// 3. Ikshana Go: Pricing, Agents, Deliveries, Complaints
// ======================================================

const DEFAULT_PRICING: DeliveryPricingConfig = {
  base_fee: 35,
  per_km_rate: 12,
  min_fee: 35,
  agent_payout_ratio: 0.85,
};

export function getDeliveryPricing(): DeliveryPricingConfig {
  return readJson<DeliveryPricingConfig>(KEYS.pricing, () => DEFAULT_PRICING);
}

export function updateDeliveryPricing(next: DeliveryPricingConfig) {
  writeJson(KEYS.pricing, next);
}

export function calculateDeliveryCharge(
  distanceKm: number,
  config?: DeliveryPricingConfig
): { fee: number; agentPayout: number } {
  const c = config || getDeliveryPricing();
  const raw = Math.round(c.base_fee + Math.max(0.5, distanceKm) * c.per_km_rate);
  const fee = Math.max(c.min_fee, raw);
  const agentPayout = Math.round(fee * c.agent_payout_ratio);
  return { fee, agentPayout };
}

function getInitialAgents(): DeliveryAgent[] {
  return [
    {
      id: "agent-vikram",
      user_id: "demo-agent-vikram",
      full_name: "Vikram Nayak",
      phone: "+91 98490 44112",
      email: "vikram.go@earnit.demo",
      photo_url:
        "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80",
      area: "Koratla Main Road",
      lat: 18.8174,
      lng: 78.7169,
      service_areas: [
        "Koratla Main Road",
        "Gandhi Nagar, Koratla",
        "Subhash Nagar, Koratla",
        "Bus Stand Colony, Koratla",
      ],
      availability_status: "available",
      vehicle_type: "Two-Wheeler",
      gov_id_type: "Driving License",
      gov_id_masked: "XXXX-XXXX-9281",
      gov_id_verified: true,
      approval_status: "approved",
      rating: 4.9,
      review_count: 14,
      completed_deliveries: 28,
      total_earnings: 2140,
      created_at: "2026-11-15T09:00:00.000Z",
    },
    {
      id: "agent-shiva",
      user_id: "demo-agent-shiva",
      full_name: "Shiva Kumar",
      phone: "+91 98491 55223",
      email: "shiva.go@earnit.demo",
      photo_url:
        "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
      area: "Vidya Nagar, Koratla",
      lat: 18.8205,
      lng: 78.713,
      service_areas: [
        "Vidya Nagar, Koratla",
        "Ambedkar Chowk, Koratla",
        "Chintakunta, Koratla",
        "Jagtial Road, Koratla",
      ],
      availability_status: "available",
      vehicle_type: "Auto / 3-Wheeler",
      gov_id_type: "Aadhaar ID",
      gov_id_masked: "XXXX-XXXX-3714",
      gov_id_verified: true,
      approval_status: "approved",
      rating: 4.8,
      review_count: 9,
      completed_deliveries: 19,
      total_earnings: 1890,
      created_at: "2026-11-22T09:00:00.000Z",
    },
    {
      id: "agent-kiran",
      user_id: "demo-agent-kiran",
      full_name: "Kiran Mudiraj",
      phone: "+91 98492 66334",
      email: "kiran.go@earnit.demo",
      photo_url:
        "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80",
      area: "Gandhi Nagar, Koratla",
      lat: 18.8159,
      lng: 78.715,
      service_areas: ["Gandhi Nagar, Koratla", "Koratla Main Road"],
      availability_status: "available",
      vehicle_type: "Two-Wheeler",
      gov_id_type: "Driving License",
      gov_id_masked: "XXXX-XXXX-6104",
      gov_id_verified: true,
      approval_status: "pending",
      rating: 5.0,
      review_count: 0,
      completed_deliveries: 0,
      total_earnings: 0,
      created_at: "2026-12-11T14:00:00.000Z",
    },
  ];
}

export function getDeliveryAgents(): DeliveryAgent[] {
  return readJson<DeliveryAgent[]>(KEYS.agents, getInitialAgents);
}

export function getAgentByUserId(userId: string): DeliveryAgent | undefined {
  return getDeliveryAgents().find((a) => a.user_id === userId);
}

export function registerDeliveryAgent(params: {
  userId: string;
  fullName: string;
  phone: string;
  email: string;
  photoUrl: string | null;
  area: string;
  lat: number;
  lng: number;
  serviceAreas: string[];
  availability: AgentAvailability;
  vehicleType: VehicleType;
  govIdType: string;
  govIdNumber: string;
}): DeliveryAgent {
  const agents = getDeliveryAgents();
  const existing = agents.find((a) => a.user_id === params.userId);
  const masked = maskGovId(params.govIdNumber);

  const agentRecord: DeliveryAgent = {
    id: existing?.id || `agent-${Date.now()}`,
    user_id: params.userId,
    full_name: params.fullName.trim(),
    phone: params.phone.trim(),
    email: params.email.trim(),
    photo_url: params.photoUrl,
    area: params.area,
    lat: params.lat,
    lng: params.lng,
    service_areas: params.serviceAreas,
    availability_status: params.availability,
    vehicle_type: params.vehicleType,
    gov_id_type: params.govIdType,
    gov_id_masked: masked,
    gov_id_verified: true,
    approval_status: existing?.approval_status || "pending",
    rating: existing?.rating || 5.0,
    review_count: existing?.review_count || 0,
    completed_deliveries: existing?.completed_deliveries || 0,
    total_earnings: existing?.total_earnings || 0,
    created_at: existing?.created_at || new Date().toISOString(),
  };

  const next = existing
    ? agents.map((a) => (a.id === existing.id ? agentRecord : a))
    : [agentRecord, ...agents];
  writeJson(KEYS.agents, next);

  pushNotification({
    user_id: "admin",
    role_target: "admin",
    title: "New Ikshana Go Agent Application",
    message: `${agentRecord.full_name} (${agentRecord.vehicle_type}) registered and is awaiting approval.`,
    link: "/admin/delivery",
  });

  return agentRecord;
}

export function toggleAgentAvailability(agentId: string) {
  const agents = getDeliveryAgents();
  const next = agents.map((a) =>
    a.id === agentId
      ? {
          ...a,
          availability_status:
            a.availability_status === "available"
              ? ("unavailable" as const)
              : ("available" as const),
        }
      : a
  );
  writeJson(KEYS.agents, next);
}

export function adminUpdateAgentStatus(
  agentId: string,
  status: AgentApprovalStatus
) {
  const agents = getDeliveryAgents();
  let updatedAgent: DeliveryAgent | undefined;
  const next = agents.map((a) => {
    if (a.id !== agentId) return a;
    updatedAgent = { ...a, approval_status: status };
    return updatedAgent;
  });
  writeJson(KEYS.agents, next);

  if (updatedAgent) {
    pushNotification({
      user_id: updatedAgent.user_id,
      role_target: "agent",
      title: `Ikshana Go Account ${status.toUpperCase()}`,
      message:
        status === "approved"
          ? "You are approved! Switch Available to start accepting Koratla deliveries."
          : `Your agent status was updated to ${status} by Admin.`,
      link: "/delivery",
    });
  }
}

function getInitialDeliveries(): DeliveryRequest[] {
  const agents = getInitialAgents();
  return [
    {
      id: "del-sample-1",
      booking_id: "demo-booking-2",
      customer_id: DEMO_PROFILES.suresh.id,
      customer_name: DEMO_PROFILES.suresh.full_name!,
      owner_id: DEMO_PROFILES.karthik.id,
      owner_name: DEMO_PROFILES.karthik.full_name!,
      item_summary: "JBL PartyBox 310 Bluetooth Speaker",
      pickup_area: "Subhash Nagar, Koratla",
      pickup_lat: 18.8138,
      pickup_lng: 78.7214,
      dropoff_address: "House 4-12, Gandhi Nagar, Koratla",
      dropoff_landmark: "Near Hanuman Temple",
      dropoff_lat: 18.8154,
      dropoff_lng: 78.7142,
      customer_phone_masked: maskPhone(DEMO_PROFILES.suresh.phone),
      distance_km: 1.3,
      delivery_fee: 51,
      agent_payout: 43,
      stage: "finding_agents",
      assigned_agent_id: null,
      assigned_agent: null,
      rejected_agent_ids: [],
      otp_code: "4829",
      owner_handover_confirmed: false,
      pickup_photo_url: null,
      delivery_proof_photo_url: null,
      cancelled_reason: null,
      created_at: "2026-12-12T05:30:00.000Z",
      updated_at: "2026-12-12T05:30:00.000Z",
    },
    {
      id: "del-sample-completed",
      booking_id: "demo-booking-1",
      customer_id: DEMO_PROFILES.suresh.id,
      customer_name: DEMO_PROFILES.suresh.full_name!,
      owner_id: DEMO_PROFILES.priya.id,
      owner_name: DEMO_PROFILES.priya.full_name!,
      item_summary: "Canon EOS DSLR Camera with Tripod",
      pickup_area: "Vidya Nagar, Koratla",
      pickup_lat: 18.8211,
      pickup_lng: 78.7118,
      dropoff_address: "House 4-12, Gandhi Nagar, Koratla",
      dropoff_landmark: "Opp ZP High School",
      dropoff_lat: 18.8154,
      dropoff_lng: 78.7142,
      customer_phone_masked: maskPhone(DEMO_PROFILES.suresh.phone),
      distance_km: 1.1,
      delivery_fee: 48,
      agent_payout: 41,
      stage: "completed",
      assigned_agent_id: agents[0].id,
      assigned_agent: toPublicAgent(agents[0]),
      rejected_agent_ids: [],
      otp_code: "7391",
      owner_handover_confirmed: true,
      pickup_photo_url: DEMO_LISTINGS[2].photo_url,
      delivery_proof_photo_url: DEMO_LISTINGS[2].photo_url,
      cancelled_reason: null,
      created_at: "2026-12-01T08:00:00.000Z",
      updated_at: "2026-12-01T11:20:00.000Z",
    },
  ];
}

export function getDeliveryRequests(): DeliveryRequest[] {
  return readJson<DeliveryRequest[]>(KEYS.deliveries, getInitialDeliveries);
}

export function createDeliveryRequest(params: {
  bookingId: string;
  customerId: string;
  customerName: string;
  ownerId: string;
  ownerName: string;
  itemSummary: string;
  pickupArea: string;
  pickupLat: number;
  pickupLng: number;
  dropoffAddress: string;
  dropoffLandmark?: string;
  dropoffLat: number;
  dropoffLng: number;
  customerPhone: string;
}): DeliveryRequest {
  const distanceKm = Number(
    Math.max(
      0.4,
      haversineKm(
        params.pickupLat,
        params.pickupLng,
        params.dropoffLat,
        params.dropoffLng
      )
    ).toFixed(1)
  );
  const { fee, agentPayout } = calculateDeliveryCharge(distanceKm);
  const otp = String(Math.floor(1000 + Math.random() * 9000));

  const newReq: DeliveryRequest = {
    id: `del-${Date.now()}`,
    booking_id: params.bookingId,
    customer_id: params.customerId,
    customer_name: params.customerName,
    owner_id: params.ownerId,
    owner_name: params.ownerName,
    item_summary: params.itemSummary,
    pickup_area: params.pickupArea,
    pickup_lat: params.pickupLat,
    pickup_lng: params.pickupLng,
    dropoff_address: params.dropoffAddress.trim(),
    dropoff_landmark: params.dropoffLandmark?.trim() || null,
    dropoff_lat: params.dropoffLat,
    dropoff_lng: params.dropoffLng,
    customer_phone_masked: maskPhone(params.customerPhone),
    customer_phone: params.customerPhone.trim(),
    distance_km: distanceKm,
    delivery_fee: fee,
    agent_payout: agentPayout,
    stage: "finding_agents", // Transitions immediately from delivery_requested -> finding_agents
    assigned_agent_id: null,
    assigned_agent: null,
    rejected_agent_ids: [],
    otp_code: otp,
    owner_handover_confirmed: false,
    pickup_photo_url: null,
    delivery_proof_photo_url: null,
    cancelled_reason: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const current = getDeliveryRequests();
  writeJson(KEYS.deliveries, [newReq, ...current]);

  // Notify customer, owner, and nearby approved available agents
  pushNotification({
    user_id: params.customerId,
    role_target: "customer",
    title: "Ikshana Go Delivery Requested",
    message: `Finding nearby agents for ${params.itemSummary}. Delivery OTP: ${otp}`,
    link: "/bookings",
  });

  pushNotification({
    user_id: params.ownerId,
    role_target: "owner",
    title: "Customer Requested Ikshana Go Delivery",
    message: `Prepare "${params.itemSummary}" for agent pickup in ${params.pickupArea}.`,
    link: "/bookings",
  });

  const agents = getDeliveryAgents().filter(
    (a) => a.approval_status === "approved" && a.availability_status === "available"
  );
  for (const agent of agents) {
    pushNotification({
      user_id: agent.user_id,
      role_target: "agent",
      title: `New Delivery Job · ₹${agentPayout}`,
      message: `${params.pickupArea} → ${params.dropoffAddress} (${distanceKm} km)`,
      link: "/delivery",
    });
  }

  return newReq;
}

export function agentAcceptDelivery(requestId: string, agentId: string): {
  ok: boolean;
  error?: string;
} {
  const agents = getDeliveryAgents();
  const agent = agents.find((a) => a.id === agentId);
  if (!agent) return { ok: false, error: "Agent profile not found." };
  if (agent.approval_status !== "approved") {
    return {
      ok: false,
      error: `Your account status is "${agent.approval_status}". Admin approval is required before accepting requests.`,
    };
  }
  if (agent.availability_status !== "available") {
    return {
      ok: false,
      error: "Switch your status to Available to accept deliveries.",
    };
  }

  const deliveries = getDeliveryRequests();
  const target = deliveries.find((d) => d.id === requestId);
  if (!target) return { ok: false, error: "Delivery request not found." };
  if (target.assigned_agent_id) {
    return { ok: false, error: "Another agent already accepted this delivery." };
  }

  const updated = deliveries.map((d) =>
    d.id === requestId
      ? {
          ...d,
          assigned_agent_id: agent.id,
          assigned_agent: toPublicAgent(agent),
          stage: "owner_notified" as const,
          updated_at: new Date().toISOString(),
        }
      : d
  );
  writeJson(KEYS.deliveries, updated);

  pushNotification({
    user_id: target.owner_id,
    role_target: "owner",
    title: "Delivery Agent Assigned — Confirm Handover",
    message: `${agent.full_name} (${agent.vehicle_type}) is heading to pick up "${target.item_summary}".`,
    link: "/bookings",
  });

  pushNotification({
    user_id: target.customer_id,
    role_target: "customer",
    title: "Ikshana Go Agent Assigned",
    message: `${agent.full_name} accepted your delivery for "${target.item_summary}".`,
    link: "/bookings",
  });

  return { ok: true };
}

export function agentRejectDelivery(requestId: string, agentId: string) {
  const deliveries = getDeliveryRequests();
  const updated = deliveries.map((d) =>
    d.id === requestId
      ? {
          ...d,
          rejected_agent_ids: Array.from(
            new Set([...d.rejected_agent_ids, agentId])
          ),
        }
      : d
  );
  writeJson(KEYS.deliveries, updated);
}

export function ownerConfirmDeliveryHandover(requestId: string) {
  const deliveries = getDeliveryRequests();
  let target: DeliveryRequest | undefined;
  const updated = deliveries.map((d) => {
    if (d.id !== requestId) return d;
    target = {
      ...d,
      owner_handover_confirmed: true,
      stage:
        d.stage === "owner_notified" || d.stage === "agent_accepted"
          ? ("item_collected" as const)
          : d.stage,
      updated_at: new Date().toISOString(),
    };
    return target;
  });
  writeJson(KEYS.deliveries, updated);

  if (target?.assigned_agent_id) {
    const agent = getDeliveryAgents().find(
      (a) => a.id === target!.assigned_agent_id
    );
    if (agent) {
      pushNotification({
        user_id: agent.user_id,
        role_target: "agent",
        title: "Owner Confirmed Handover",
        message: `Handover confirmed for "${target.item_summary}". Proceed to customer drop-off.`,
        link: "/delivery",
      });
    }
  }
  if (target) {
    pushNotification({
      user_id: target.customer_id,
      role_target: "customer",
      title: "Item Handed Over to Ikshana Go",
      message: `"${target.item_summary}" has been collected by the delivery agent.`,
      link: "/bookings",
    });
  }
}

export function updateDeliveryStage(
  requestId: string,
  nextStage: DeliveryStage,
  opts?: {
    otpInput?: string;
    pickupPhotoUrl?: string;
    proofPhotoUrl?: string;
  }
): { ok: boolean; error?: string } {
  const deliveries = getDeliveryRequests();
  const target = deliveries.find((d) => d.id === requestId);
  if (!target) return { ok: false, error: "Delivery request not found." };

  if (nextStage === "otp_verified" || nextStage === "completed") {
    if (opts?.otpInput !== undefined && opts.otpInput.trim() !== target.otp_code) {
      return {
        ok: false,
        error: "Invalid 4-digit OTP. Ask the customer for their delivery OTP.",
      };
    }
    if (!opts?.proofPhotoUrl && !target.delivery_proof_photo_url) {
      return {
        ok: false,
        error: "Please upload a delivery proof photo before completing.",
      };
    }
  }

  const finalStage: DeliveryStage =
    nextStage === "otp_verified" ? "completed" : nextStage;

  const updated = deliveries.map((d) =>
    d.id === requestId
      ? {
          ...d,
          stage: finalStage,
          pickup_photo_url: opts?.pickupPhotoUrl || d.pickup_photo_url,
          delivery_proof_photo_url:
            opts?.proofPhotoUrl || d.delivery_proof_photo_url,
          updated_at: new Date().toISOString(),
        }
      : d
  );
  writeJson(KEYS.deliveries, updated);

  // Credit agent earnings & count when completed
  if (finalStage === "completed" && target.assigned_agent_id) {
    const agents = getDeliveryAgents();
    writeJson(
      KEYS.agents,
      agents.map((a) =>
        a.id === target.assigned_agent_id
          ? {
              ...a,
              completed_deliveries: a.completed_deliveries + 1,
              total_earnings: a.total_earnings + target.agent_payout,
            }
          : a
      )
    );
  }

  const msgMap: Partial<Record<DeliveryStage, string>> = {
    item_collected: `Agent collected "${target.item_summary}" from owner.`,
    in_transit: `"${target.item_summary}" is in transit to your drop-off location.`,
    reached_customer: `Agent has arrived! Share OTP ${target.otp_code} to receive "${target.item_summary}".`,
    completed: `Delivery completed for "${target.item_summary}"!`,
  };

  if (msgMap[finalStage]) {
    pushNotification({
      user_id: target.customer_id,
      role_target: "customer",
      title: "Ikshana Go Delivery Update",
      message: msgMap[finalStage]!,
      link: "/bookings",
    });
  }

  return { ok: true };
}

export function cancelDeliveryRequest(
  requestId: string,
  reason = "Cancelled by user"
): { ok: boolean; error?: string } {
  const deliveries = getDeliveryRequests();
  const target = deliveries.find((d) => d.id === requestId);
  if (!target) return { ok: false, error: "Delivery not found." };
  if (
    ["item_collected", "in_transit", "reached_customer", "otp_verified", "completed"].includes(
      target.stage
    )
  ) {
    return {
      ok: false,
      error: "Cannot cancel delivery after item has been collected.",
    };
  }

  writeJson(
    KEYS.deliveries,
    deliveries.map((d) =>
      d.id === requestId
        ? {
            ...d,
            stage: "cancelled" as const,
            cancelled_reason: reason,
            updated_at: new Date().toISOString(),
          }
        : d
    )
  );

  pushNotification({
    user_id: target.owner_id,
    role_target: "owner",
    title: "Delivery Cancelled",
    message: `Delivery for "${target.item_summary}" was cancelled (${reason}).`,
    link: "/bookings",
  });

  return { ok: true };
}

// ======================================================
// 4. Delivery Reviews, Complaints & Notifications
// ======================================================

export function getDeliveryReviews(): DeliveryReview[] {
  return readJson<DeliveryReview[]>(KEYS.reviews, () => []);
}

export function submitDeliveryReview(params: {
  deliveryRequestId: string;
  agentId: string;
  reviewerId: string;
  reviewerName: string;
  rating: number;
  comment: string;
}) {
  const reviews = getDeliveryReviews();
  const nextReviews: DeliveryReview[] = [
    {
      id: `drev-${Date.now()}`,
      delivery_request_id: params.deliveryRequestId,
      agent_id: params.agentId,
      reviewer_id: params.reviewerId,
      reviewer_name: params.reviewerName,
      rating: params.rating,
      comment: params.comment.trim() || null,
      created_at: new Date().toISOString(),
    },
    ...reviews,
  ];
  writeJson(KEYS.reviews, nextReviews);

  const agentRevs = nextReviews.filter((r) => r.agent_id === params.agentId);
  const avg =
    agentRevs.reduce((s, r) => s + r.rating, 0) / Math.max(1, agentRevs.length);
  const agents = getDeliveryAgents();
  writeJson(
    KEYS.agents,
    agents.map((a) =>
      a.id === params.agentId
        ? {
            ...a,
            rating: Number(avg.toFixed(1)),
            review_count: agentRevs.length,
          }
        : a
    )
  );
}

export function getDeliveryComplaints(): DeliveryComplaint[] {
  return readJson<DeliveryComplaint[]>(KEYS.complaints, () => [
    {
      id: "comp-sample-1",
      delivery_request_id: "del-sample-completed",
      reporter_id: DEMO_PROFILES.suresh.id,
      reporter_name: DEMO_PROFILES.suresh.full_name!,
      subject: "Minor delay at pickup",
      description: "Agent arrived 12 minutes late due to Koratla main road traffic.",
      status: "resolved",
      admin_note: "Verified traffic delay; customer acknowledged safe delivery.",
      created_at: "2026-12-01T12:00:00.000Z",
    },
  ]);
}

export function submitDeliveryComplaint(params: {
  deliveryRequestId: string;
  reporterId: string;
  reporterName: string;
  subject: string;
  description: string;
}) {
  const current = getDeliveryComplaints();
  const next: DeliveryComplaint = {
    id: `comp-${Date.now()}`,
    delivery_request_id: params.deliveryRequestId,
    reporter_id: params.reporterId,
    reporter_name: params.reporterName,
    subject: params.subject.trim(),
    description: params.description.trim(),
    status: "open",
    admin_note: null,
    created_at: new Date().toISOString(),
  };
  writeJson(KEYS.complaints, [next, ...current]);
  pushNotification({
    user_id: "admin",
    role_target: "admin",
    title: "New Delivery Complaint Filed",
    message: `${params.reporterName}: ${params.subject}`,
    link: "/admin/delivery",
  });
}

export function adminUpdateComplaint(
  complaintId: string,
  status: "resolved" | "dismissed",
  adminNote: string
) {
  const current = getDeliveryComplaints();
  writeJson(
    KEYS.complaints,
    current.map((c) =>
      c.id === complaintId ? { ...c, status, admin_note: adminNote } : c
    )
  );
}

export function getNotifications(): AppNotification[] {
  return readJson<AppNotification[]>(KEYS.notifications, () => [
    {
      id: "notif-1",
      user_id: DEMO_PROFILES.suresh.id,
      role_target: "customer",
      title: "Ikshana Go is now live in Koratla",
      message: "Choose Self Pickup or Request a Delivery Agent at checkout.",
      link: "/cart",
      read: false,
      created_at: "2026-12-12T05:00:00.000Z",
    },
    {
      id: "notif-2",
      user_id: DEMO_PROFILES.ramesh.id,
      role_target: "owner",
      title: "Sleeping Inventory Alert",
      message: "Your Hero Sprint 26T Gear Bicycle hasn't been rented in 60 days!",
      link: "/dashboard",
      read: false,
      created_at: "2026-12-12T05:05:00.000Z",
    },
  ]);
}

export function pushNotification(
  n: Omit<AppNotification, "id" | "read" | "created_at">
) {
  const current = getNotifications();
  const next: AppNotification = {
    ...n,
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    read: false,
    created_at: new Date().toISOString(),
  };
  writeJson(KEYS.notifications, [next, ...current].slice(0, 40));
}

export function markNotificationsRead(userId?: string) {
  const current = getNotifications();
  writeJson(
    KEYS.notifications,
    current.map((n) =>
      !userId || n.user_id === userId || n.user_id === "admin"
        ? { ...n, read: true }
        : n
    )
  );
}
