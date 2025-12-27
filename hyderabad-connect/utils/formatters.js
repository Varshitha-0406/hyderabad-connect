// Data Formatters

class Formatters {
  // Format event for display
  static formatEvent(event) {
    const formatted = { ...event };
    
    // Format date
    if (event.date) {
      if (event.date.toDate) {
        formatted.displayDate = Helpers.formatDate(event.date.toDate(), 'full');
        formatted.displayTime = Helpers.formatDate(event.date.toDate(), 'time');
        formatted.datetime = event.date.toDate().toISOString();
      } else {
        const date = new Date(event.date);
        formatted.displayDate = Helpers.formatDate(date, 'full');
        formatted.displayTime = Helpers.formatDate(date, 'time');
        formatted.datetime = date.toISOString();
      }
    }
    
    // Format category
    if (event.category) {
      formatted.categoryIcon = Helpers.getCategoryIcon(event.category);
      formatted.categoryColor = Helpers.getCategoryColor(event.category);
      formatted.categoryName = this.formatCategoryName(event.category);
    }
    
    // Format participants count
    formatted.participantsText = `${event.participantsCount || 0} registered`;
    
    // Format location
    if (event.venue) {
      formatted.displayLocation = `${event.venue.name}, ${event.venue.address}`;
    } else if (event.location) {
      formatted.displayLocation = event.location;
    }
    
    // Format description
    if (event.description) {
      formatted.shortDescription = Helpers.truncateText(event.description, 150);
    }
    
    // Format status
    if (event.status) {
      formatted.statusText = this.formatStatus(event.status);
      formatted.statusClass = `status-${event.status}`;
    }
    
    return formatted;
  }

  // Format category name
  static formatCategoryName(category) {
    const names = {
      'tech': 'Technology',
      'cultural': 'Cultural',
      'sports': 'Sports',
      'community': 'Community Service',
      'volunteer': 'Volunteering',
      'workshop': 'Workshop',
      'seminar': 'Seminar',
      'conference': 'Conference'
    };
    return names[category] || category;
  }

  // Format status
  static formatStatus(status) {
    const statuses = {
      'upcoming': 'Upcoming',
      'ongoing': 'Ongoing',
      'completed': 'Completed',
      'cancelled': 'Cancelled'
    };
    return statuses[status] || status;
  }

  // Format user name
  static formatUserName(user) {
    if (!user) return 'Anonymous';
    
    if (user.displayName) {
      return user.displayName;
    }
    
    if (user.email) {
      return user.email.split('@')[0];
    }
    
    return 'User';
  }

  // Format college name
  static formatCollegeName(college) {
    const abbreviations = {
      'OU': 'Osmania University',
      'JNTU': 'JNTU Hyderabad',
      'UoH': 'University of Hyderabad',
      'CBIT': 'Chaitanya Bharathi Institute of Technology',
      'IIITH': 'IIIT Hyderabad',
      'NITW': 'NIT Warangal'
    };
    
    return abbreviations[college] || college;
  }

  // Format volunteer hours
  static formatVolunteerHours(hours) {
    if (hours < 1) {
      const minutes = Math.round(hours * 60);
      return `${minutes} minute${minutes !== 1 ? 's' : ''}`;
    } else if (hours < 24) {
      return `${Math.round(hours * 10) / 10} hour${hours !== 1 ? 's' : ''}`;
    } else {
      const days = Math.floor(hours / 24);
      const remainingHours = Math.round((hours % 24) * 10) / 10;
      let result = `${days} day${days !== 1 ? 's' : ''}`;
      if (remainingHours > 0) {
        result += ` ${remainingHours} hour${remainingHours !== 1 ? 's' : ''}`;
      }
      return result;
    }
  }

  // Format registration count
  static formatRegistrationCount(count, max = null) {
    if (max) {
      return `${count}/${max} registered`;
    }
    return `${count} registered`;
  }

  // Format distance
  static formatDistance(km) {
    if (km < 1) {
      const meters = Math.round(km * 1000);
      return `${meters}m away`;
    } else {
      return `${Math.round(km * 10) / 10}km away`;
    }
  }

  // Format phone number for display
  static formatPhoneDisplay(phone) {
    if (!phone) return '';
    
    const cleaned = phone.replace(/\D/g, '');
    
    if (cleaned.length === 10) {
      return `+91 ${cleaned.substring(0, 5)} ${cleaned.substring(5)}`;
    }
    
    return phone;
  }

  // Format social media link
  static formatSocialLink(platform, username) {
    const platforms = {
      'facebook': `https://facebook.com/${username}`,
      'twitter': `https://twitter.com/${username}`,
      'instagram': `https://instagram.com/${username}`,
      'linkedin': `https://linkedin.com/in/${username}`,
      'github': `https://github.com/${username}`,
      'website': username.startsWith('http') ? username : `https://${username}`
    };
    
    return platforms[platform] || username;
  }

  // Format event share text
  static formatEventShareText(event) {
    const formatted = this.formatEvent(event);
    return `Join me at ${event.title} on ${formatted.displayDate} at ${formatted.displayLocation}. Register now: ${window.location.origin}/event-detail.html?id=${event.id}`;
  }
}

// Export formatters
window.Formatters = Formatters;