export interface City {
  id: string;
  name: string;
  tagline: string | null;
  country: string | null;
  /** the clock the city is lived on ("Asia/Ho_Chi_Minh"); null on Japan's cities: the trip's zone then */
  timeZone?: string | null;
  /** the key the plan tool gave this city (a trip built from a plan); null on a Guide's cities. A sample's slot names it */
  planKey?: string | null;
  latitude: number | null;
  longitude: number | null;
  sequenceOrder: number;
  arrivalDate: string | null;
  departureDate: string | null;
  hidden?: boolean;
  _count?: { experiences: number; days: number };
}

export interface ExperienceReactionGroup {
  emoji: string;
  count: number;
  travelers: string[];
}

export interface ExperienceNoteEntry {
  id: string;
  experienceId: string;
  travelerId: string;
  content: string;
  visibility: "group" | "private";
  createdAt: string;
  traveler: { displayName: string };
}

export interface PersonalItem {
  id: string;
  dayId: string;
  travelerId: string;
  content: string;
  timeWindow: string | null;
  createdAt: string;
}

export interface Day {
  id: string;
  tripId: string;
  cityId: string;
  date: string;
  /** the day's own clock and country, when it is lived somewhere other than its city (a plan trip's flight day that
   *  starts at home); null on a Guide's days: the city's, then the trip's (lib/dayZone) */
  timeZone?: string | null;
  country?: string | null;
  dayNumber: number | null;
  dayType: string; // "free" | "guided"
  explorationZone: string | null;
  notes: string | null;
  city: City;
  experiences: Experience[];
  reservations: Reservation[];
  accommodations: Accommodation[];
  personalItems?: PersonalItem[];
}

export interface RouteSegment {
  id: string;
  tripId: string;
  originCity: string;
  destinationCity: string;
  sequenceOrder: number;
  transportMode: string;
  departureDate: string | null;
  notes: string | null;
  confirmationNumber: string | null;
  serviceNumber: string | null;
  departureTime: string | null;
  arrivalTime: string | null;
  departureStation: string | null;
  arrivalStation: string | null;
  seatInfo: string | null;
}

export interface ExperienceRating {
  id: string;
  platform: "google" | "yelp" | "foursquare" | "tabelog";
  ratingValue: number;
  reviewCount: number;
}

export interface CulturalNote {
  tip: string;
  category: "etiquette" | "practical" | "timing";
}

export interface ExperienceInterest {
  id: string;
  experienceId: string;
  tripId: string;
  userCode: string;
  displayName: string;
  note: string | null;
  createdAt: string;
  experience?: { id: string; name: string; cityId: string; dayId: string | null; state: string; city: { name: string } };
  reactions: InterestReaction[];
}

export interface InterestReaction {
  id: string;
  interestId: string;
  userCode: string;
  displayName: string;
  reaction: "interested" | "maybe" | "pass";
  note: string | null;
  createdAt: string;
}


export interface TransitRoute {
  departureTime: string;
  arrivalTime: string;
  duration: string;
  transfers: number;
  fare: string | null;
  steps: TransitStep[];
}

export interface TransitStep {
  departureTime: string;
  arrivalTime: string;
  duration: string;
  line: string;
  vehicle: string;
  departureStop: string;
  arrivalStop: string;
  numStops: number;
  headsign: string;
}

export interface Experience {
  id: string;
  tripId: string;
  cityId: string;
  name: string;
  /** Who marked this idea (Larisa's Guide Activities tab, or in Wander) — userCode "wander:<traveler>" is "I'm in" said
   *  in Wander ("wander:<traveler>:for:julie" is Andy saying Julie's in); her marks carry the name from her column */
  interests?: { displayName: string; userCode?: string }[];
  description: string | null;
  sourceUrl: string | null;
  sourceText: string | null;
  /** Set when Wander's own plan wrote this idea ("plan:idea:<town>:<slug>"); null on every other row */
  planKey?: string | null;
  locationStatus: "unlocated" | "pending" | "confirmed";
  latitude: number | null;
  longitude: number | null;
  placeIdGoogle: string | null;
  state: "possible" | "selected" | "voting";
  dayId: string | null;
  routeSegmentId: string | null;
  timeWindow: string | null;
  transportModeToHere: string | null;
  priorityOrder: number;
  cloudinaryImageId: string | null;
  themes: string[];
  userNotes: string | null;
  createdBy: string;
  lastEditedBy: string | null;
  createdAt: string;
  updatedAt: string;
  city?: City;
  day?: Day;
  routeSegment?: RouteSegment;
  ratings: ExperienceRating[];
  culturalNotes?: CulturalNote[] | null;
  notes?: ExperienceNoteEntry[];
  sheetRowRef?: string | null;
  /** Taken off the Maybes list (by whoever put it there, or the trip's organizer) — hidden for everyone, can go back */
  removedBy?: string | null;
  removedAt?: string | null;
  conditionalAssignment?: {
    fallbackDate: string;
    waitFor: string;
    ifInterested: string;
    ifNot: string;
  } | null;
}

export interface Accommodation {
  id: string;
  tripId: string;
  cityId: string;
  dayId: string | null;
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  checkInTime: string | null;
  checkOutTime: string | null;
  confirmationNumber: string | null;
  notes: string | null;
}

export interface Reservation {
  id: string;
  tripId: string;
  dayId: string;
  name: string;
  type: string;
  datetime: string;
  durationMinutes: number | null;
  latitude: number | null;
  longitude: number | null;
  confirmationNumber: string | null;
  notes: string | null;
  transportModeToHere: string | null;
}

export interface Trip {
  id: string;
  name: string;
  tagline: string | null;
  startDate: string | null;
  endDate: string | null;
  datesKnown: boolean;
  anchorDate: string | null;
  status: string;
  createdAt?: string;
  lastOpenedAt?: string | null;
  cities: City[];
  routeSegments: RouteSegment[];
  days: Day[];
  experiences?: Experience[];
  accommodations?: Accommodation[];
  sheetSyncConfig?: { lastSyncAt: string | null };
  /** Built from a plan, not a sheet (S2d) */
  plan?: boolean;
}

export interface TravelerProfile {
  id: string;
  tripId: string;
  userCode: string;
  displayName: string;
  documents: TravelerDocument[];
}

export interface TravelerDocument {
  id: string;
  profileId: string;
  type: "passport" | "visa" | "frequent_flyer" | "insurance" | "ticket" | "custom";
  label: string | null;
  data: Record<string, string>;
  isPrivate: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ChangeLogEntry {
  id: string;
  tripId: string;
  userCode: string;
  userDisplayName: string;
  actionType: string;
  entityType: string;
  entityId: string;
  entityName: string;
  description: string;
  createdAt: string;
}

export interface DecisionVote {
  id: string;
  optionId: string | null;
  userCode: string;
  displayName: string;
  rank: number;
}

export interface Decision {
  id: string;
  tripId: string;
  cityId: string;
  dayId?: string | null;
  title: string;
  status: string;
  createdBy: string;
  createdAt: string;
  resolvedAt?: string | null;
  city: { id: string; name: string };
  options: Experience[];
  votes: DecisionVote[];
}
