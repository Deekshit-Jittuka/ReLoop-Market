// Values here must match the enums in the Spring Boot backend (entity/Enums.java).

export const UNITS = [
  { value: 'KG', label: 'Kilogram (kg)', short: 'kg' },
  { value: 'TONNE', label: 'Tonne (t)', short: 't' },
  { value: 'PIECE', label: 'Piece', short: 'pcs' },
  { value: 'METER', label: 'Meter (m)', short: 'm' },
  { value: 'SQUARE_METER', label: 'Square meter (m²)', short: 'm²' },
  { value: 'LITER', label: 'Liter (L)', short: 'L' },
  { value: 'BOX', label: 'Box', short: 'boxes' },
  { value: 'PALLET', label: 'Pallet', short: 'pallets' },
];

export const CONDITIONS = [
  { value: 'NEW', label: 'New' },
  { value: 'LIKE_NEW', label: 'Like new' },
  { value: 'GOOD', label: 'Good' },
  { value: 'FAIR', label: 'Fair' },
  { value: 'SALVAGE', label: 'Salvage' },
];

export const ORGANIZATION_TYPES = [
  'Manufacturer',
  'Construction company',
  'Logistics company',
  'Retailer',
  'Design studio',
  'Non-profit',
  'Educational institution',
  'Individual',
  'Other',
];

// Status -> badge colour class (defined in theme.css)
export const STATUS_STYLES = {
  PENDING: 'st-amber',
  ACCEPTED: 'st-green',
  REJECTED: 'st-red',
  COUNTERED: 'st-blue',
  CANCELLED: 'st-grey',
  DRAFT: 'st-grey',
  ACTIVE: 'st-green',
  UNAVAILABLE: 'st-grey',
  FLAGGED: 'st-red',
  REMOVED: 'st-red',
  AWAITING_COLLECTION: 'st-amber',
  COLLECTION_SCHEDULED: 'st-blue',
  AWAITING_CONFIRMATION: 'st-purple',
  COMPLETED: 'st-green',
  DISPUTED: 'st-red',
  VERIFIED: 'st-green',
  OPEN: 'st-amber',
  IN_REVIEW: 'st-blue',
  RESOLVED: 'st-green',
  APPROVED: 'st-green',
};

export const CATEGORY_ICONS = {
  'Wood Offcuts': 'bi-tree',
  'Packaging Materials': 'bi-box-seam',
  'Reusable Metals': 'bi-gear-wide-connected',
  'Furniture and Fixtures': 'bi-lamp',
  'Unused Equipment': 'bi-tools',
  'Construction Materials': 'bi-bricks',
  'Other Industrial Materials': 'bi-boxes',
};
