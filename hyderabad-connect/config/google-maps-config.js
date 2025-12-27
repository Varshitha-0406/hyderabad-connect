// Google Maps Configuration
const googleMapsConfig = {
  apiKey: 'AIzaSyYourGoogleMapsApiKeyHere',
  libraries: ['places', 'geometry'],
  region: 'IN',
  language: 'en',
  version: 'weekly'
};

// Hyderabad specific settings
const hyderabadConfig = {
  center: { lat: 17.3850, lng: 78.4867 },
  defaultZoom: 12,
  bounds: {
    north: 17.8,
    south: 17.2,
    west: 78.2,
    east: 78.8
  },
  colleges: {
    'Osmania University': { lat: 17.4126, lng: 78.5278 },
    'JNTU Hyderabad': { lat: 17.4833, lng: 78.3333 },
    'University of Hyderabad': { lat: 17.4590, lng: 78.3420 },
    'CBIT': { lat: 17.4452, lng: 78.3494 },
    'IIIT Hyderabad': { lat: 17.4446, lng: 78.3491 },
    'NIT Warangal': { lat: 17.9868, lng: 79.5431 }
  }
};

// Export configuration
window.googleMapsConfig = googleMapsConfig;
window.hyderabadConfig = hyderabadConfig;

console.log('Google Maps configuration loaded');