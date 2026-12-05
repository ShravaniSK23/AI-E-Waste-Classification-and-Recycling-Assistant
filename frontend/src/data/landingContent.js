export const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Scan E-Waste', to: '/scan' },
  { label: 'AI Assistant', to: '/assistant' },
  { label: 'History', to: '/history' },
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'About', to: '/about' },
]

export const CORE_FEATURES = [
  {
    id: 'classification',
    title: 'AI-Powered Classification',
    description:
      'Identify electronic waste categories, visible condition, and non-electronic items from uploaded photos via Gemini multimodal vision (with optional ONNX CNN mode).',
    statusNote: 'Live backend vision classification (Demo Mode optional)',
    iconName: 'ScanSearch',
  },
  {
    id: 'assistant',
    title: 'Intelligent Recycling Assistant',
    description:
      'Ask targeted follow-up questions about your scanned item and receive CPCB-aligned disposal and safety guidance powered by Gemini via the backend.',
    statusNote: 'Live Gemini backend Q&A with scan context',
    iconName: 'MessageSquareText',
  },
  {
    id: 'disposal',
    title: 'Safe and Sustainable Disposal',
    description:
      'Review clear disposal workflows, hazardous material warnings, and repair guidance aligned with CPCB E-Waste (Management) Rules.',
    statusNote: 'Grounded in curated 21-entry backend knowledge base',
    iconName: 'ShieldCheck',
  },
]

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Upload an image',
    description:
      'Select or drag and drop a clear photo of an electronic device or component in JPG, JPEG, PNG, or WEBP format (up to 5 MB).',
  },
  {
    step: '02',
    title: 'AI identifies the electronic waste category',
    description:
      'The backend validates the image with Pillow and runs Gemini multimodal identification (or optional experimental ONNX CNN classification).',
  },
  {
    step: '03',
    title: 'Receive recycling and disposal guidance',
    description:
      'Review CPCB-aligned drop-off actions, hazardous material warnings, safety precautions, and context-aware AI assistant follow-ups.',
  },
]

export const ILLUSTRATIVE_CATEGORIES = [
  {
    id: 'battery',
    name: 'Battery',
    description:
      'Portable rechargeable or single-use cells that require dedicated collection points rather than household waste.',
    guidanceHint: 'Keep separate from municipal trash; protect terminals when storing.',
  },
  {
    id: 'smartphone',
    name: 'Smartphone',
    description:
      'Handheld mobile devices suited for certified electronics recycling, manufacturer take-back, or functional reuse.',
    guidanceHint: 'Back up and factory-reset personal data before drop-off.',
  },
  {
    id: 'circuit_board',
    name: 'Circuit Board',
    description:
      'Printed circuit boards and internal assemblies containing recoverable metals and specialized components.',
    guidanceHint: 'Deliver to certified e-waste recyclers; avoid breaking or sanding.',
  },
  {
    id: 'cable_and_charger',
    name: 'Cable and Charger',
    description:
      'Power adapters, USB cords, and external wiring that tangle curbside sorting lines if discarded improperly.',
    guidanceHint: 'Bundle neatly and drop off at electronics retail recycling bins.',
  },
]

export const SUSTAINABILITY_PILLARS = [
  {
    title: 'Environmental Protection',
    description:
      'Diverting discarded electronics from landfills helps prevent heavy metals and battery electrolytes from leaching into soil and groundwater.',
    iconName: 'Leaf',
  },
  {
    title: 'Resource Recovery',
    description:
      'Sorted electronic components allow certified recyclers to reclaim copper, aluminum, gold, and plastics instead of relying solely on virgin extraction.',
    iconName: 'Recycle',
  },
  {
    title: 'Safe Handling of Electronic Waste',
    description:
      'Clear pre-disposal precautions reduce risks from swollen lithium batteries, fragile glass displays, and frayed power adapters.',
    iconName: 'ShieldAlert',
  },
  {
    title: 'Responsible Recycling Decisions',
    description:
      'Accessible category-level guidance empowers everyday users to choose repair, take-back, or certified collection instead of guessing.',
    iconName: 'Compass',
  },
]
