const admin = require('firebase-admin');
const moment = require('moment');

class ReminderService {
  constructor() {
    this.db = admin.firestore();
  }
  
  // Send event reminders
  async sendEventReminders() {
    try {
      const now = new Date();
      const oneDayLater = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000);
      
      // Get events happening in the next 24 hours
      const upcomingEvents = await this.db.collection('events')
        .where('date', '>=', now)
        .where('date', '<=', oneDayLater)
        .where('status', '==', 'upcoming')
        .get();
      
      for (const eventDoc of upcomingEvents.docs) {
        const event = { id: eventDoc.id, ...eventDoc.data() };
        const eventTime = event.date.toDate();
        
        // Determine reminder type based on time
        let reminderType = '24_hours';
        let reminderTime = '24 hours';
        
        if (eventTime <= twoHoursLater) {
          reminderType = '2_hours';
          reminderTime = '2 hours';
        } else if (eventTime.getTime() - now.getTime() <= 6 * 60 * 60 * 1000) {
          reminderType = '6_hours';
          reminderTime = '6 hours';
        }
        
        // Check if reminder was already sent
        const reminderSent = await this.checkReminderSent(event.id, reminderType);
        if (reminderSent) {
          continue;
        }
        
        // Get all registered users
        const registrations = await this.db.collection('registrations')
          .where('eventId', '==', event.id)
          .get();
        
        for (const regDoc of registrations.docs) {
          const registration = regDoc.data();
          const userId = registration.userId;
          
          // Get user preferences
          const userDoc = await this.db.collection('users').doc(userId).get();
          const user = userDoc.data();
          
          if (!user || user.notifications?.reminders === false) {
            continue;
          }
          
          // Send reminder (you would integrate with your notification system)
          await this.sendReminderNotification(user, event, reminderTime);
        }
        
        // Mark reminder as sent
        await this.markReminderSent(event.id, reminderType);
      }
      
      console.log('Event reminders processed successfully');
      
    } catch (error) {
      console.error('Error sending event reminders:', error);
      throw error;
    }
  }
  
  // Send volunteer opportunity reminders
  async sendVolunteerReminders() {
    try {
      const now = new Date();
      const oneWeekLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      
      // Get volunteer opportunities happening in the next week
      const opportunities = await this.db.collection('volunteerOpportunities')
        .where('date', '>=', now)
        .where('date', '<=', oneWeekLater)
        .where('status', '==', 'active')
        .get();
      
      for (const oppDoc of opportunities.docs) {
        const opportunity = { id: oppDoc.id, ...oppDoc.data() };
        const daysUntil = Math.ceil((opportunity.date.toDate() - now) / (1000 * 60 * 60 * 24));
        
        // Only send reminders for opportunities starting in 3 or 7 days
        if (daysUntil !== 3 && daysUntil !== 7) {
          continue;
        }
        
        // Get users interested in this category
        const interestedUsers = await this.db.collection('users')
          .where('volunteerInterests', 'array-contains', opportunity.category)
          .where('notifications.volunteerOpportunities', '==', true)
          .get();
        
        for (const userDoc of interestedUsers.docs) {
          const user = { id: userDoc.id, ...userDoc.data() };
          
          // Check if user already registered
          const existingRegistration = await this.db.collection('registrations')
            .where('eventId', '==', opportunity.id)
            .where('userId', '==', user.id)
            .get();
          
          if (existingRegistration.empty) {
            await this.sendVolunteerOpportunityNotification(user, opportunity, daysUntil);
          }
        }
      }
      
      console.log('Volunteer reminders processed successfully');
      
    } catch (error) {
      console.error('Error sending volunteer reminders:', error);
      throw error;
    }
  }
  
  // Send feedback reminders for completed events
  async sendFeedbackReminders() {
    try {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
      
      // Get events that ended 1-3 days ago
      const completedEvents = await this.db.collection('events')
        .where('endDate', '>=', threeDaysAgo)
        .where('endDate', '<=', oneDayAgo)
        .where('status', '==', 'completed')
        .get();
      
      for (const eventDoc of completedEvents.docs) {
        const event = { id: eventDoc.id, ...eventDoc.data() };
        
        // Check if feedback reminder was already sent
        const feedbackSent = await this.checkFeedbackSent(event.id);
        if (feedbackSent) {
          continue;
        }
        
        // Get all registered users
        const registrations = await this.db.collection('registrations')
          .where('eventId', '==', event.id)
          .get();
        
        for (const regDoc of registrations.docs) {
          const registration = regDoc.data();
          const userId = registration.userId;
          
          // Get user preferences
          const userDoc = await this.db.collection('users').doc(userId).get();
          const user = userDoc.data();
          
          if (!user || user.notifications?.feedback === false) {
            continue;
          }
          
          // Check if user already submitted feedback
          const existingFeedback = await this.db.collection('feedback')
            .where('eventId', '==', event.id)
            .where('userId', '==', userId)
            .get();
          
          if (existingFeedback.empty) {
            await this.sendFeedbackNotification(user, event);
          }
        }
        
        // Mark feedback reminder as sent
        await this.markFeedbackSent(event.id);
      }
      
      console.log('Feedback reminders processed successfully');
      
    } catch (error) {
      console.error('Error sending feedback reminders:', error);
      throw error;
    }
  }
  
  // Helper methods
  async checkReminderSent(eventId, reminderType) {
    const reminderDoc = await this.db.collection('reminders')
      .doc(`${eventId}_${reminderType}`)
      .get();
    
    return reminderDoc.exists;
  }
  
  async markReminderSent(eventId, reminderType) {
    await this.db.collection('reminders')
      .doc(`${eventId}_${reminderType}`)
      .set({
        sentAt: admin.firestore.FieldValue.serverTimestamp(),
        eventId,
        reminderType
      });
  }
  
  async checkFeedbackSent(eventId) {
    const feedbackDoc = await this.db.collection('feedbackReminders')
      .doc(eventId)
      .get();
    
    return feedbackDoc.exists;
  }
  
  async markFeedbackSent(eventId) {
    await this.db.collection('feedbackReminders')
      .doc(eventId)
      .set({
        sentAt: admin.firestore.FieldValue.serverTimestamp(),
        eventId
      });
  }
  
  async sendReminderNotification(user, event, timeUntil) {
    // This would integrate with your notification system (email, push, etc.)
    // For now, we'll log it
    console.log(`Reminder sent to ${user.email}: ${event.title} in ${timeUntil}`);
    
    // Store notification in user's notifications collection
    await this.db.collection('users').doc(user.id).collection('notifications').add({
      type: 'reminder',
      title: `Event Reminder: ${event.title}`,
      message: `Your event "${event.title}" is starting in ${timeUntil}.`,
      eventId: event.id,
      read: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
  }
  
  async sendVolunteerOpportunityNotification(user, opportunity, daysUntil) {
    console.log(`Volunteer opportunity sent to ${user.email}: ${opportunity.title} in ${daysUntil} days`);
    
    await this.db.collection('users').doc(user.id).collection('notifications').add({
      type: 'volunteer_opportunity',
      title: `Volunteer Opportunity: ${opportunity.title}`,
      message: `A volunteer opportunity you might be interested in is coming up in ${daysUntil} days.`,
      eventId: opportunity.id,
      read: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
  }
  
  async sendFeedbackNotification(user, event) {
    console.log(`Feedback request sent to ${user.email} for event: ${event.title}`);
    
    await this.db.collection('users').doc(user.id).collection('notifications').add({
      type: 'feedback',
      title: `Share Your Feedback: ${event.title}`,
      message: `How was your experience at "${event.title}"? Share your feedback to help improve future events.`,
      eventId: event.id,
      read: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });
  }
  
  // Clean up old notifications (older than 30 days)
  async cleanupOldNotifications() {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      // Get all users
      const usersSnapshot = await this.db.collection('users').get();
      
      for (const userDoc of usersSnapshot.docs) {
        const oldNotifications = await this.db.collection('users')
          .doc(userDoc.id)
          .collection('notifications')
          .where('createdAt', '<', thirtyDaysAgo)
          .get();
        
        const batch = this.db.batch();
        oldNotifications.docs.forEach(doc => {
          batch.delete(doc.ref);
        });
        
        await batch.commit();
      }
      
      console.log('Old notifications cleaned up successfully');
      
    } catch (error) {
      console.error('Error cleaning up old notifications:', error);
      throw error;
    }
  }
}

module.exports = ReminderService;