const admin = require('firebase-admin');

class AnalyticsService {
  constructor() {
    this.db = admin.firestore();
  }
  
  // Track event view
  async trackEventView(eventId, userId) {
    try {
      const analyticsRef = this.db.collection('analytics').doc('eventViews');
      const eventViews = await analyticsRef.get();
      
      const data = eventViews.exists ? eventViews.data() : {};
      const today = new Date().toISOString().split('T')[0];
      
      if (!data[today]) {
        data[today] = {};
      }
      
      if (!data[today][eventId]) {
        data[today][eventId] = {
          totalViews: 0,
          uniqueUsers: new Set()
        };
      }
      
      data[today][eventId].totalViews += 1;
      if (userId) {
        data[today][eventId].uniqueUsers.add(userId);
      }
      
      // Convert Set to Array for Firestore storage
      data[today][eventId].uniqueUsers = Array.from(data[today][eventId].uniqueUsers);
      
      await analyticsRef.set(data);
      
    } catch (error) {
      console.error('Error tracking event view:', error);
    }
  }
  
  // Track registration
  async trackRegistration(eventId, userId) {
    try {
      const analyticsRef = this.db.collection('analytics').doc('registrations');
      const registrations = await analyticsRef.get();
      
      const data = registrations.exists ? registrations.data() : {};
      const today = new Date().toISOString().split('T')[0];
      
      if (!data[today]) {
        data[today] = {};
      }
      
      if (!data[today][eventId]) {
        data[today][eventId] = {
          totalRegistrations: 0,
          users: []
        };
      }
      
      data[today][eventId].totalRegistrations += 1;
      if (userId && !data[today][eventId].users.includes(userId)) {
        data[today][eventId].users.push(userId);
      }
      
      await analyticsRef.set(data);
      
      // Update event's total registration count
      const eventRef = this.db.collection('events').doc(eventId);
      await eventRef.update({
        participantsCount: admin.firestore.FieldValue.increment(1)
      });
      
    } catch (error) {
      console.error('Error tracking registration:', error);
    }
  }
  
  // Get event analytics
  async getEventAnalytics(eventId, startDate, endDate) {
    try {
      const analyticsRef = this.db.collection('analytics');
      
      // Get event views
      const viewsSnapshot = await analyticsRef.doc('eventViews').get();
      const viewsData = viewsSnapshot.exists ? viewsSnapshot.data() : {};
      
      // Get registrations
      const regSnapshot = await analyticsRef.doc('registrations').get();
      const regData = regSnapshot.exists ? regSnapshot.data() : {};
      
      // Filter by date range
      const filteredViews = this.filterByDateRange(viewsData, startDate, endDate, eventId);
      const filteredRegistrations = this.filterByDateRange(regData, startDate, endDate, eventId);
      
      // Calculate totals
      const totalViews = filteredViews.reduce((sum, day) => sum + day.totalViews, 0);
      const totalUniqueUsers = new Set();
      filteredViews.forEach(day => {
        day.uniqueUsers.forEach(userId => totalUniqueUsers.add(userId));
      });
      
      const totalRegistrations = filteredRegistrations.reduce((sum, day) => sum + day.totalRegistrations, 0);
      
      // Get conversion rate
      const conversionRate = totalViews > 0 ? (totalRegistrations / totalViews) * 100 : 0;
      
      return {
        eventId,
        period: { startDate, endDate },
        views: {
          total: totalViews,
          unique: totalUniqueUsers.size,
          daily: filteredViews
        },
        registrations: {
          total: totalRegistrations,
          daily: filteredRegistrations
        },
        conversionRate: Math.round(conversionRate * 100) / 100
      };
      
    } catch (error) {
      console.error('Error getting event analytics:', error);
      throw error;
    }
  }
  
  // Get platform analytics
  async getPlatformAnalytics(startDate, endDate) {
    try {
      // Get all events
      const eventsSnapshot = await this.db.collection('events').get();
      const events = eventsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      // Get all users
      const usersSnapshot = await this.db.collection('users').get();
      const users = usersSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      // Get all registrations
      const regSnapshot = await this.db.collection('registrations').get();
      const registrations = regSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      // Calculate statistics
      const stats = {
        totalEvents: events.length,
        totalUsers: users.length,
        totalRegistrations: registrations.length,
        
        eventsByCategory: {},
        eventsByCollege: {},
        eventsByStatus: {},
        
        userGrowth: this.calculateUserGrowth(users, startDate, endDate),
        registrationGrowth: this.calculateRegistrationGrowth(registrations, startDate, endDate),
        
        topEvents: this.getTopEvents(events, registrations, 5),
        activeColleges: this.getActiveColleges(events, registrations, 5)
      };
      
      // Categorize events
      events.forEach(event => {
        // By category
        stats.eventsByCategory[event.category] = (stats.eventsByCategory[event.category] || 0) + 1;
        
        // By college
        stats.eventsByCollege[event.college] = (stats.eventsByCollege[event.college] || 0) + 1;
        
        // By status
        stats.eventsByStatus[event.status] = (stats.eventsByStatus[event.status] || 0) + 1;
      });
      
      return stats;
      
    } catch (error) {
      console.error('Error getting platform analytics:', error);
      throw error;
    }
  }
  
  // Helper methods
  filterByDateRange(data, startDate, endDate, eventId = null) {
    const filtered = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    Object.entries(data).forEach(([date, events]) => {
      const currentDate = new Date(date);
      
      if (currentDate >= start && currentDate <= end) {
        if (eventId) {
          if (events[eventId]) {
            filtered.push({
              date,
              ...events[eventId]
            });
          }
        } else {
          Object.entries(events).forEach(([evId, stats]) => {
            filtered.push({
              date,
              eventId: evId,
              ...stats
            });
          });
        }
      }
    });
    
    return filtered;
  }
  
  calculateUserGrowth(users, startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    const newUsers = users.filter(user => {
      const createdAt = user.createdAt?.toDate?.() || new Date(user.createdAt);
      return createdAt >= start && createdAt <= end;
    });
    
    const previousPeriodStart = new Date(start);
    previousPeriodStart.setMonth(previousPeriodStart.getMonth() - 1);
    const previousPeriodEnd = new Date(end);
    previousPeriodEnd.setMonth(previousPeriodEnd.getMonth() - 1);
    
    const previousUsers = users.filter(user => {
      const createdAt = user.createdAt?.toDate?.() || new Date(user.createdAt);
      return createdAt >= previousPeriodStart && createdAt <= previousPeriodEnd;
    });
    
    const growth = previousUsers.length > 0 
      ? ((newUsers.length - previousUsers.length) / previousUsers.length) * 100
      : newUsers.length > 0 ? 100 : 0;
    
    return {
      current: newUsers.length,
      previous: previousUsers.length,
      growth: Math.round(growth * 100) / 100
    };
  }
  
  calculateRegistrationGrowth(registrations, startDate, endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    const newRegistrations = registrations.filter(reg => {
      const registeredAt = reg.registeredAt?.toDate?.() || new Date(reg.registeredAt);
      return registeredAt >= start && registeredAt <= end;
    });
    
    const previousPeriodStart = new Date(start);
    previousPeriodStart.setMonth(previousPeriodStart.getMonth() - 1);
    const previousPeriodEnd = new Date(end);
    previousPeriodEnd.setMonth(previousPeriodEnd.getMonth() - 1);
    
    const previousRegistrations = registrations.filter(reg => {
      const registeredAt = reg.registeredAt?.toDate?.() || new Date(reg.registeredAt);
      return registeredAt >= previousPeriodStart && registeredAt <= previousPeriodEnd;
    });
    
    const growth = previousRegistrations.length > 0 
      ? ((newRegistrations.length - previousRegistrations.length) / previousRegistrations.length) * 100
      : newRegistrations.length > 0 ? 100 : 0;
    
    return {
      current: newRegistrations.length,
      previous: previousRegistrations.length,
      growth: Math.round(growth * 100) / 100
    };
  }
  
  getTopEvents(events, registrations, limit = 5) {
    const eventRegistrations = {};
    
    registrations.forEach(reg => {
      eventRegistrations[reg.eventId] = (eventRegistrations[reg.eventId] || 0) + 1;
    });
    
    const topEvents = events
      .map(event => ({
        ...event,
        registrations: eventRegistrations[event.id] || 0
      }))
      .sort((a, b) => b.registrations - a.registrations)
      .slice(0, limit);
    
    return topEvents;
  }
  
  getActiveColleges(events, registrations, limit = 5) {
    const collegeRegistrations = {};
    
    registrations.forEach(reg => {
      const event = events.find(e => e.id === reg.eventId);
      if (event) {
        collegeRegistrations[event.college] = (collegeRegistrations[event.college] || 0) + 1;
      }
    });
    
    const activeColleges = Object.entries(collegeRegistrations)
      .map(([college, count]) => ({ college, registrations: count }))
      .sort((a, b) => b.registrations - a.registrations)
      .slice(0, limit);
    
    return activeColleges;
  }
}

module.exports = AnalyticsService;