export type Category = {
  id: string;
  name: string;
  slug: string;
};

export type City = {
  id: string;
  country: string;
  name: string;
  latitude: number;
  longitude: number;
};

export type ListingCondition = "NEW" | "LIKE_NEW" | "GOOD" | "FAIR" | "POOR";
export type ListingStatus = "ACTIVE" | "TRADED" | "INACTIVE";
export type ListingType = "ITEM" | "SERVICE";
/** HYBRID ya no se puede crear; solo puede aparecer en propuestas antiguas. */
export type OfferKind = "DIRECT" | "POINTS" | "HYBRID";
export type OfferStatus = "PENDING" | "ACCEPTED" | "REJECTED";
export type EscrowStatus = "NONE" | "HELD" | "RELEASED" | "REFUNDED";
export type NotificationType =
  | "WISHLIST_MATCH"
  | "OFFER_RECEIVED"
  | "OFFER_ACCEPTED"
  | "OFFER_REJECTED"
  | "MATCH_FOUND"
  | "CHAT_MESSAGE";

export type ListingImage = {
  id: string;
  url: string;
  sortOrder: number;
};

export type ListingOwner = {
  id: string;
  name: string;
};

export type Listing = {
  id: string;
  title: string;
  description: string;
  listingType: ListingType;
  condition: ListingCondition;
  durationMinutes: number | null;
  wantedExchange: string;
  pointsValue: number | null;
  allowDirectTrade: boolean;
  allowPoints: boolean;
  allowHybrid: boolean;
  country: string;
  cityName: string;
  /** Ciudad conocida enlazada (con coordenadas), si el texto coincidió. */
  city: City | null;
  status: ListingStatus;
  category: Category;
  owner: ListingOwner;
  images: ListingImage[];
  createdAt: string;
  distanceKm?: number;
};

export type ListingsResponse = {
  items: Listing[];
  total: number;
  page: number;
  pageSize: number;
};

export type User = {
  id: string;
  name: string;
  email: string;
  city: City | null;
  avatarUrl?: string | null;
  pointsBalance: number;
};

export type Offer = {
  id: string;
  message: string;
  kind: OfferKind;
  status: OfferStatus;
  pointsAmount: number | null;
  moneyAmountCents: number | null;
  escrowStatus: EscrowStatus;
  createdAt: string;
  respondedAt: string | null;
  listing: OfferListing & { ownerId?: string };
  sender?: { id: string; name: string };
  counterListing: OfferListing | null;
  /** Chat abierto al aceptar la propuesta. */
  match?: { id: string } | null;
};

/** Datos mínimos de una publicación dentro de una propuesta (con su foto principal). */
export type OfferListing = {
  id: string;
  title: string;
  images?: { url: string }[];
  /** Dueño de la publicación (viene en las propuestas enviadas). */
  owner?: { id: string; name: string };
};

/** Publicación marcada con "me gusta" (GET /likes). */
export type LikedListing = Listing & { likedAt: string };

export type WishlistSuggestions = {
  city: { id: string; name: string; country: string } | null;
  items: Listing[];
};

export type MyListingsResponse = {
  items: Listing[];
  counts: { total: number; active: number; inactive: number; traded: number };
};

export type PointsLedgerEntry = {
  id: string;
  amount: number;
  reason: string;
  createdAt: string;
};

export type ImpactSummary = {
  totalCo2Kg: number;
  itemsTraded: number;
  breakdown: { category: string; co2Kg: number; count: number }[];
};

export type WishlistItem = {
  id: string;
  title: string;
  description: string | null;
  category: Category | null;
  city: City | null;
  createdAt: string;
};

export type AppNotification = {
  id: string;
  type: NotificationType;
  message: string;
  link: string | null;
  read: boolean;
  createdAt: string;
};

export type MatchListing = { id: string; title: string; imageUrl: string | null };

export type MatchDetail = {
  id: string;
  createdAt: string;
  otherUser: { id: string; name: string };
  /** Tu artículo que le gustó a la otra persona. */
  myListing: MatchListing | null;
  /** El artículo de la otra persona que te gustó a ti. */
  theirListing: MatchListing | null;
  /** Fecha del trueque aceptado (null si el match vino solo de "me gusta"). */
  tradedAt: string | null;
  /** Puntos pagados si el trueque fue un canje con puntos. */
  tradePoints: number | null;
};

export type MatchSummary = MatchDetail & {
  lastMessage: ChatMessage | null;
};

export type LikeResponse = {
  liked: boolean;
  matched: boolean;
  newMatch: boolean;
  matchId: string | null;
  match: (Omit<MatchDetail, "otherUser"> & { otherUserId: string }) | null;
};

export type ChatMessage = {
  id: string;
  matchId: string;
  senderId: string;
  content: string;
  createdAt: string;
};
