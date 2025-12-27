// Form Validators

class Validators {
  // Email validation
  static validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(String(email).toLowerCase());
  }

  // Phone number validation (Indian format)
  static validatePhone(phone) {
    const re = /^[6-9]\d{9}$/;
    return re.test(String(phone).replace(/\D/g, ''));
  }

  // Password validation
  static validatePassword(password) {
    // At least 8 characters, 1 uppercase, 1 lowercase, 1 number
    const re = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{8,}$/;
    return re.test(password);
  }

  // Event date validation
  static validateEventDate(date) {
    const eventDate = new Date(date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return eventDate >= today;
  }

  // Required field validation
  static validateRequired(value) {
    return value !== null && value !== undefined && value.toString().trim() !== '';
  }

  // Number validation
  static validateNumber(value, min = null, max = null) {
    const num = Number(value);
    if (isNaN(num)) return false;
    if (min !== null && num < min) return false;
    if (max !== null && num > max) return false;
    return true;
  }

  // URL validation
  static validateURL(url) {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  // College name validation
  static validateCollege(college) {
    return CONSTANTS.COLLEGES.includes(college);
  }

  // Event title validation
  static validateEventTitle(title) {
    return this.validateRequired(title) && title.length >= 5 && title.length <= 100;
  }

  // Event description validation
  static validateEventDescription(description) {
    return this.validateRequired(description) && description.length >= 20 && description.length <= 2000;
  }

  // Bulk validation
  static validateForm(formData, rules) {
    const errors = {};
    
    for (const [field, rule] of Object.entries(rules)) {
      const value = formData[field];
      
      if (rule.required && !this.validateRequired(value)) {
        errors[field] = rule.message || `${field} is required`;
        continue;
      }
      
      if (rule.type === 'email' && !this.validateEmail(value)) {
        errors[field] = 'Please enter a valid email address';
      } else if (rule.type === 'phone' && !this.validatePhone(value)) {
        errors[field] = 'Please enter a valid 10-digit phone number';
      } else if (rule.type === 'password' && !this.validatePassword(value)) {
        errors[field] = 'Password must be at least 8 characters with uppercase, lowercase, and number';
      } else if (rule.type === 'date' && !this.validateEventDate(value)) {
        errors[field] = 'Event date must be today or in the future';
      } else if (rule.type === 'number' && !this.validateNumber(value, rule.min, rule.max)) {
        errors[field] = `Please enter a valid number${rule.min ? ` (min: ${rule.min})` : ''}${rule.max ? ` (max: ${rule.max})` : ''}`;
      } else if (rule.type === 'url' && !this.validateURL(value)) {
        errors[field] = 'Please enter a valid URL';
      } else if (rule.minLength && value.length < rule.minLength) {
        errors[field] = `Minimum length is ${rule.minLength} characters`;
      } else if (rule.maxLength && value.length > rule.maxLength) {
        errors[field] = `Maximum length is ${rule.maxLength} characters`;
      } else if (rule.pattern && !rule.pattern.test(value)) {
        errors[field] = rule.message || 'Invalid format';
      }
    }
    
    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  }

  // Sanitize input
  static sanitizeInput(input) {
    if (typeof input !== 'string') return input;
    
    return input
      .trim()
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .replace(/\//g, '&#x2F;');
  }

  // Format phone number
  static formatPhone(phone) {
    const cleaned = ('' + phone).replace(/\D/g, '');
    const match = cleaned.match(/^(\d{3})(\d{3})(\d{4})$/);
    if (match) {
      return '(' + match[1] + ') ' + match[2] + '-' + match[3];
    }
    return phone;
  }
}

// Export validators
window.Validators = Validators;