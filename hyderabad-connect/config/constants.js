// Application Constants

// Event Categories
const EVENT_CATEGORIES = {
  TECH: 'tech',
  CULTURAL: 'cultural',
  SPORTS: 'sports',
  COMMUNITY: 'community',
  VOLUNTEER: 'volunteer',
  WORKSHOP: 'workshop',
  SEMINAR: 'seminar',
  CONFERENCE: 'conference'
};

// College Names
const COLLEGES = [
  'Osmania University',
  'JNTU Hyderabad',
  'University of Hyderabad',
  'CBIT',
  'IIIT Hyderabad',
  'NIT Warangal',
  'BITS Hyderabad',
  'GITAM Hyderabad',
  'VIT Hyderabad',
  'Chaitanya Bharathi Institute of Technology',
  'Muffakham Jah College',
  'St. Francis College',
  'Badruka College',
  'Aurora College',
  'Other'
];

// Event Status
const EVENT_STATUS = {
  UPCOMING: 'upcoming',
  ONGOING: 'ongoing',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled'
};

// User Roles
const USER_ROLES = {
  STUDENT: 'student',
  ORGANIZER: 'organizer',
  ADMIN: 'admin',
  VOLUNTEER: 'volunteer',
  FACULTY: 'faculty'
};

// Volunteer Interests
const VOLUNTEER_INTERESTS = [
  'Education',
  'Environment',
  'Healthcare',
  'Community Development',
  'Tech for Good',
  'Animal Welfare',
  'Disaster Relief',
  'Cultural Preservation',
  'Sports Coaching',
  'Mentoring'
];

// Colors for categories
const CATEGORY_COLORS = {
  [EVENT_CATEGORIES.TECH]: '#4285f4',
  [EVENT_CATEGORIES.CULTURAL]: '#ea4335',
  [EVENT_CATEGORIES.SPORTS]: '#34a853',
  [EVENT_CATEGORIES.COMMUNITY]: '#fbbc05',
  [EVENT_CATEGORIES.VOLUNTEER]: '#8e44ad',
  [EVENT_CATEGORIES.WORKSHOP]: '#00bcd4',
  [EVENT_CATEGORIES.SEMINAR]: '#ff9800',
  [EVENT_CATEGORIES.CONFERENCE]: '#9c27b0'
};

// Icons for categories
const CATEGORY_ICONS = {
  [EVENT_CATEGORIES.TECH]: 'fas fa-laptop-code',
  [EVENT_CATEGORIES.CULTURAL]: 'fas fa-music',
  [EVENT_CATEGORIES.SPORTS]: 'fas fa-running',
  [EVENT_CATEGORIES.COMMUNITY]: 'fas fa-hands-helping',
  [EVENT_CATEGORIES.VOLUNTEER]: 'fas fa-handshake',
  [EVENT_CATEGORIES.WORKSHOP]: 'fas fa-tools',
  [EVENT_CATEGORIES.SEMINAR]: 'fas fa-chalkboard-teacher',
  [EVENT_CATEGORIES.CONFERENCE]: 'fas fa-users'
};

// Storage paths
const STORAGE_PATHS = {
  EVENT_IMAGES: 'events/images',
  USER_AVATARS: 'users/avatars',
  COLLEGE_LOGOS: 'colleges/logos'
};

// Export all constants
window.CONSTANTS = {
  EVENT_CATEGORIES,
  COLLEGES,
  EVENT_STATUS,
  USER_ROLES,
  VOLUNTEER_INTERESTS,
  CATEGORY_COLORS,
  CATEGORY_ICONS,
  STORAGE_PATHS
};

console.log('Application constants loaded');