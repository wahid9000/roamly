export type Traveler = {
  id: number;
  full_name: string;
  avatar_url: string | null;
  bio: string;
  interests: string[];
  visited_countries: string[];
  current_location: string;
  latitude: number | null;
  longitude: number | null;
  is_verified: boolean;
  average_rating: number | null;
  review_count: number;
};

export type CurrentUser = Traveler & {
  email: string;
  role: "user" | "admin";
};

export type TravelPlan = {
  id: number;
  owner_id: number;
  destination: string;
  country: string;
  starts_on: string;
  ends_on: string;
  budget_min: number | null;
  budget_max: number | null;
  travel_type: "solo" | "family" | "friends";
  description: string;
  itinerary: string;
  interests: string[];
  status: "upcoming" | "completed" | "cancelled";
  created_at: string;
  owner: Traveler;
};

export type Review = {
  id: number;
  reviewer_id: number;
  reviewee_id: number;
  plan_id: number;
  rating: number;
  comment: string;
  created_at: string;
  reviewer: Traveler;
};

export type NotificationItem = {
  id: number;
  message: string;
  link: string;
  read_at: string | null;
  created_at: string;
};

export type JoinRequest = {
  id: number;
  plan_id: number;
  requester_id: number;
  message: string;
  status: "pending" | "accepted" | "declined";
  created_at: string;
};

export type JoinRequestWithPlan = JoinRequest & {
  plan: TravelPlan;
};

export type ActivityItem = {
  id: number;
  actor_id: number | null;
  action: string;
  entity_type: string;
  entity_id: number | null;
  summary: string;
  created_at: string;
};

export type TripPhoto = {
  id: number;
  owner_id: number;
  plan_id: number | null;
  image_url: string;
  caption: string;
  created_at: string;
};
