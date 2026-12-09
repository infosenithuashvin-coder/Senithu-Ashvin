/**
 * Curated System Background Wallpaper Presets
 * High-definition scenic travel and executive backdrops for Hansana Tours & Travels
 */

export interface BackgroundPreset {
  id: string;
  name: string;
  category: 'sri-lanka' | 'luxury' | 'abstract' | 'minimal';
  thumbnailUrl: string;
  fullUrl: string;
  description: string;
  suggestedOpacity: number;
  suggestedBlur: number;
}

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: 'sigiriya-sunrise',
    name: 'Sigiriya Rock Fortress Sunrise',
    category: 'sri-lanka',
    thumbnailUrl: 'https://images.unsplash.com/photo-1586861635167-e5223aadc9fe?auto=format&fit=crop&w=400&q=75',
    fullUrl: 'https://images.unsplash.com/photo-1586861635167-e5223aadc9fe?auto=format&fit=crop&w=2000&q=85',
    description: 'Golden morning rays over the ancient UNESCO lion rock citadel',
    suggestedOpacity: 0.35,
    suggestedBlur: 1,
  },
  {
    id: 'ceylon-tea-hills',
    name: 'Misty Ella & Nuwara Eliya Highlands',
    category: 'sri-lanka',
    thumbnailUrl: 'https://images.unsplash.com/photo-1546708973-b339540b5162?auto=format&fit=crop&w=400&q=75',
    fullUrl: 'https://images.unsplash.com/photo-1546708973-b339540b5162?auto=format&fit=crop&w=2000&q=85',
    description: 'Rolling emerald green tea plantations shrouded in morning mist',
    suggestedOpacity: 0.30,
    suggestedBlur: 0,
  },
  {
    id: 'mirissa-palm-ocean',
    name: 'Mirissa Palm Grove & Indian Ocean',
    category: 'sri-lanka',
    thumbnailUrl: 'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?auto=format&fit=crop&w=400&q=75',
    fullUrl: 'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?auto=format&fit=crop&w=2000&q=85',
    description: 'Vibrant turquoise coastal shoreline and tropical coconut palms',
    suggestedOpacity: 0.28,
    suggestedBlur: 2,
  },
  {
    id: 'luxury-chauffeur-fleet',
    name: 'Executive Luxury Travel Fleet',
    category: 'luxury',
    thumbnailUrl: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=400&q=75',
    fullUrl: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=2000&q=85',
    description: 'Sleek luxury automotive transport and first-class chauffeur styling',
    suggestedOpacity: 0.32,
    suggestedBlur: 1,
  },
  {
    id: 'nine-arch-bridge',
    name: 'Demodara Nine Arch Bridge, Demodara',
    category: 'sri-lanka',
    thumbnailUrl: 'https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=400&q=75',
    fullUrl: 'https://images.unsplash.com/photo-1589182373726-e4f658ab50f0?auto=format&fit=crop&w=2000&q=85',
    description: 'Historic colonial stone viaduct surrounded by dense tropical jungle',
    suggestedOpacity: 0.30,
    suggestedBlur: 1,
  },
  {
    id: 'stark-cyan-grid',
    name: 'J.A.R.V.I.S. Mark 95 Holographic Mesh',
    category: 'abstract',
    thumbnailUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" viewBox="0 0 400 250"><rect width="100%" height="100%" fill="%23020617"/><defs><pattern id="g" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M 30 0 L 0 0 0 30" fill="none" stroke="%2306b6d4" stroke-width="0.8" stroke-opacity="0.25"/></pattern><radialGradient id="r" cx="50%" cy="40%" r="50%"><stop offset="0%" stop-color="%230891b2" stop-opacity="0.3"/><stop offset="100%" stop-color="%23020617" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(%23g)"/><circle cx="200" cy="125" r="100" fill="url(%23r)"/><circle cx="200" cy="125" r="60" fill="none" stroke="%2322d3ee" stroke-width="1.5" stroke-dasharray="6,4" stroke-opacity="0.4"/></svg>',
    fullUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080"><rect width="100%" height="100%" fill="%23020617"/><defs><pattern id="g2" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="%2306b6d4" stroke-width="0.75" stroke-opacity="0.25"/></pattern><radialGradient id="rad" cx="50%" cy="35%" r="60%"><stop offset="0%" stop-color="%230891b2" stop-opacity="0.35"/><stop offset="60%" stop-color="%230e7490" stop-opacity="0.12"/><stop offset="100%" stop-color="%23020617" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(%23g2)"/><rect width="100%" height="100%" fill="url(%23rad)"/><circle cx="960" cy="540" r="320" fill="none" stroke="%2306b6d4" stroke-width="1.5" stroke-dasharray="8,6" stroke-opacity="0.35"/><circle cx="960" cy="540" r="220" fill="none" stroke="%2322d3ee" stroke-width="1" stroke-opacity="0.2"/></svg>',
    description: 'Deep obsidian backdrop with tactical cyan vector mesh and arc glow',
    suggestedOpacity: 0.50,
    suggestedBlur: 0,
  },
  {
    id: 'aurora-sapphire',
    name: 'Cosmic Emerald & Sapphire Glass',
    category: 'abstract',
    thumbnailUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=400&q=75',
    fullUrl: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=2000&q=85',
    description: 'Deep glowing crystalline emerald and indigo ambient refraction',
    suggestedOpacity: 0.30,
    suggestedBlur: 3,
  },
];
