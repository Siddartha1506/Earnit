export type AppLanguage = "en" | "te" | "hi";

export interface TranslationDictionary {
  tagline: string;
  greetingPrefix: string;
  greetingNeighbor: string;
  searchPlaceholder: string;
  all: string;
  items: string;
  skills: string;
  nearYou: string;
  listView: string;
  mapView: string;
  within: string;
  navHome: string;
  navSearch: string;
  navAdd: string;
  navBookings: string;
  navProfile: string;
  withOwnerBadge: string;
  trustProtected: string;
  earnBannerTitle: string;
  earnBannerSub: string;
}

export const DICTIONARY: Record<AppLanguage, TranslationDictionary> = {
  en: {
    tagline: "Turn What You Have Into What You Earn",
    greetingPrefix: "Namaste",
    greetingNeighbor: "Neighbor",
    searchPlaceholder: "Search car, camera, DJ, electrician...",
    all: "All",
    items: "Items",
    skills: "Skills",
    nearYou: "Near you",
    listView: "List",
    mapView: "Map",
    within: "Within",
    navHome: "Home",
    navSearch: "Search",
    navAdd: "Add",
    navBookings: "Bookings",
    navProfile: "Profile",
    withOwnerBadge: "With owner",
    trustProtected: "Trust Shield",
    earnBannerTitle: "Earn from idle items & skills",
    earnBannerSub: "List in 60 seconds. Protected by Trust Shield.",
  },
  te: {
    tagline: "మీ దగ్గర ఉన్నదాన్ని ఆదాయంగా మార్చుకోండి",
    greetingPrefix: "నమస్కారం",
    greetingNeighbor: "మిత్రమా",
    searchPlaceholder: "కారు, కెమెరా, DJ, ఎలక్ట్రీషియన్ వెతకండి...",
    all: "అన్నీ",
    items: "వస్తువులు",
    skills: "నైపుణ్యాలు",
    nearYou: "మీ దగ్గరలో",
    listView: "జాబితా",
    mapView: "మ్యాప్",
    within: "పరిధి",
    navHome: "హోమ్",
    navSearch: "వెతకండి",
    navAdd: "జోడించు",
    navBookings: "బుకింగ్స్",
    navProfile: "ప్రొఫైల్",
    withOwnerBadge: "యజమానితో",
    trustProtected: "ట్రస్ట్ షీల్డ్",
    earnBannerTitle: "ఖాళీగా ఉన్న వస్తువులతో సంపాదించండి",
    earnBannerSub: "60 సెకన్లలో లిస్ట్ చేయండి. ట్రస్ట్ షీల్డ్ రక్షణ.",
  },
  hi: {
    tagline: "जो आपके पास है, उससे कमाई शुरू करें",
    greetingPrefix: "नमस्ते",
    greetingNeighbor: "पड़ोसी",
    searchPlaceholder: "कार, कैमरा, DJ, इलेक्ट्रिशियन खोजें...",
    all: "सभी",
    items: "सामान",
    skills: "कौशल",
    nearYou: "आपके पास",
    listView: "लिस्ट",
    mapView: "मैप",
    within: "दूरी",
    navHome: "होम",
    navSearch: "खोजें",
    navAdd: "जोड़ें",
    navBookings: "बुकिंग",
    navProfile: "प्रोफ़ाइल",
    withOwnerBadge: "मालिक के साथ",
    trustProtected: "ट्रस्ट शील्ड",
    earnBannerTitle: "अपने सामान और हुनर से कमाएँ",
    earnBannerSub: "60 सेकंड में लिस्ट करें। ट्रस्ट शील्ड सुरक्षा।",
  },
};

export const LANGUAGE_LABELS: Record<AppLanguage, string> = {
  en: "English",
  te: "తెలుగు",
  hi: "हिन्दी",
};
