const functions = require('firebase-functions');
const admin = require('firebase-admin');
const nodemailer = require('nodemailer');
const moment = require('moment');

// Initialize Firebase Admin
admin.initializeApp();

// Initialize Firestore
const db = admin.firestore();

// Email transporter configuration
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: functions.config().gmail.email,
    pass: functions.config().gmail.password
  }
});

/**
 * Send welcome email when user signs up
 */
exports.sendWelcomeEmail = functions.auth.user().onCreate(async (user) => {
  try {
    const mailOptions = {
      from: '"Hyderabad Connect" <noreply@hyderabadconnect.com>',
      to: user.email,
      subject: 'Welcome to Hyderabad Connect!',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a73e8;">Welcome to Hyderabad Connect! 🎉</h2>
          <p>Hello ${user.displayName || 'there'},</p>
          <p>Thank you for joining Hyderabad Connect, your gateway to events across Hyderabad campuses and communities.</p>
          
          <div style="background: #f8f9fe; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #202124;">Get Started:</h3>
            <ul>
              <li>📅 Browse events by category or college</li>
              <li>📍 Find events near you using our interactive map</li>
              <li>🤝 Register for volunteer opportunities</li>
              <li>📱 Get notifications about new events</li>
            </ul>
          </div>
          
          <p>Explore events now: <a href="https://hyderabadconnect.com/events">View Events</a></p>
          
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0;">
            <p style="color: #666; font-size: 14px;">
              Best regards,<br>
              Hyderabad Connect Team
            </p>
          </div>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    console.log(`Welcome email sent to ${user.email}`);
  } catch (error) {
    console.error('Error sending welcome email:', error);
  }
});

/**
 * Send event registration confirmation
 */
exports.sendRegistrationConfirmation = functions.firestore
  .document('registrations/{registrationId}')
  .onCreate(async (snap, context) => {
    try {
      const registration = snap.data();
      const eventId = registration.eventId;
      const userId = registration.userId;
      
      // Get event details
      const eventDoc = await db.collection('events').doc(eventId).get();
      const event = eventDoc.data();
      
      // Get user details
      const userDoc = await db.collection('users').doc(userId).get();
      const user = userDoc.data();
      
      if (!event || !user) {
        console.log('Event or user not found');
        return;
      }
      
      const eventDate = event.date.toDate();
      const formattedDate = moment(eventDate).format('DD MMM YYYY, hh:mm A');
      
      const mailOptions = {
        from: '"Hyderabad Connect" <noreply@hyderabadconnect.com>',
        to: user.email,
        subject: `Registration Confirmed: ${event.title}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #1a73e8;">Registration Confirmed! ✅</h2>
            <p>Hello ${user.name},</p>
            <p>Your registration for <strong>${event.title}</strong> has been confirmed.</p>
            
            <div style="background: #f8f9fe; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h3 style="color: #202124;">Event Details:</h3>
              <p><strong>📅 Date & Time:</strong> ${formattedDate}</p>
              <p><strong>📍 Venue:</strong> ${event.venue?.name || event.location}</p>
              <p><strong>🎯 Category:</strong> ${event.category}</p>
              <p><strong>🏫 College:</strong> ${event.college}</p>
              ${event.requirements ? `<p><strong>📋 Requirements:</strong> ${event.requirements}</p>` : ''}
            </div>
            
            <div style="background: #e8f5e9; padding: 15px; border-radius: 6px; margin: 20px 0;">
              <p><strong>📌 Important:</strong> Please carry your confirmation email and student ID to the event.</p>
            </div>
            
            <p>View event details: <a href="https://hyderabadconnect.com/event-detail.html?id=${eventId}">Event Page</a></p>
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; text-align: center;">
              <p style="color: #666; font-size: 12px;">
                If you can't attend, please cancel your registration so others can join.
              </p>
            </div>
          </div>
        `
      };
      
      await transporter.sendMail(mailOptions);
      console.log(`Registration confirmation sent to ${user.email}`);
      
      // Update event participants count
      await db.collection('events').doc(eventId).update({
        participantsCount: admin.firestore.FieldValue.increment(1)
      });
      
    } catch (error) {
      console.error('Error sending registration confirmation:', error);
    }
  });

/**
 * Send event reminder 24 hours before event
 */
exports.sendEventReminder = functions.pubsub
  .schedule('every 60 minutes')
  .onRun(async (context) => {
    try {
      const now = new Date();
      const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      
      // Get events happening in the next 24 hours
      const eventsSnapshot = await db.collection('events')
        .where('date', '>=', now)
        .where('date', '<=', tomorrow)
        .where('status', '==', 'upcoming')
        .get();
      
      for (const eventDoc of eventsSnapshot.docs) {
        const event = eventDoc.data();
        const eventId = eventDoc.id;
        
        // Get all registrations for this event
        const registrationsSnapshot = await db.collection('registrations')
          .where('eventId', '==', eventId)
          .get();
        
        for (const regDoc of registrationsSnapshot.docs) {
          const registration = regDoc.data();
          
          // Get user details
          const userDoc = await db.collection('users').doc(registration.userId).get();
          const user = userDoc.data();
          
          if (!user || user.reminders === false) continue;
          
          const eventDate = event.date.toDate();
          const formattedDate = moment(eventDate).format('DD MMM YYYY, hh:mm A');
          
          const mailOptions = {
            from: '"Hyderabad Connect" <noreply@hyderabadconnect.com>',
            to: user.email,
            subject: `Reminder: ${event.title} is tomorrow!`,
            html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2 style="color: #1a73e8;">Event Reminder 🔔</h2>
                <p>Hello ${user.name},</p>
                <p>This is a reminder that <strong>${event.title}</strong> is happening tomorrow!</p>
                
                <div style="background: #fff8e1; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <h3 style="color: #202124;">Event Details:</h3>
                  <p><strong>📅 Date & Time:</strong> ${formattedDate}</p>
                  <p><strong>📍 Venue:</strong> ${event.venue?.name || event.location}</p>
                  <p><strong>🎯 Category:</strong> ${event.category}</p>
                  ${event.requirements ? `<p><strong>📋 Requirements:</strong> ${event.requirements}</p>` : ''}
                </div>
                
                <p>View event details: <a href="https://hyderabadconnect.com/event-detail.html?id=${eventId}">Event Page</a></p>
                
                <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; text-align: center;">
                  <p style="color: #666; font-size: 12px;">
                    Don't forget to bring your confirmation email and required items.
                  </p>
                </div>
              </div>
            `
          };
          
          await transporter.sendMail(mailOptions);
          console.log(`Reminder sent to ${user.email} for event ${eventId}`);
        }
      }
      
      return null;
    } catch (error) {
      console.error('Error sending event reminders:', error);
      return null;
    }
  });

/**
 * Update event status automatically
 */
exports.updateEventStatus = functions.pubsub
  .schedule('every 30 minutes')
  .onRun(async (context) => {
    try {
      const now = new Date();
      
      // Update ongoing events
      const ongoingEvents = await db.collection('events')
        .where('date', '<=', now)
        .where('endDate', '>=', now)
        .where('status', '==', 'upcoming')
        .get();
      
      const ongoingUpdates = ongoingEvents.docs.map(doc =>
        doc.ref.update({ status: 'ongoing' })
      );
      
      // Update completed events
      const completedEvents = await db.collection('events')
        .where('endDate', '<', now)
        .where('status', 'in', ['upcoming', 'ongoing'])
        .get();
      
      const completedUpdates = completedEvents.docs.map(doc =>
        doc.ref.update({ status: 'completed' })
      );
      
      await Promise.all([...ongoingUpdates, ...completedUpdates]);
      
      console.log(`Updated ${ongoingEvents.size} events to ongoing, ${completedEvents.size} events to completed`);
      
      return null;
    } catch (error) {
      console.error('Error updating event status:', error);
      return null;
    }
  });

/**
 * Send weekly digest email
 */
exports.sendWeeklyDigest = functions.pubsub
  .schedule('0 9 * * 1') // Every Monday at 9 AM
  .timeZone('Asia/Kolkata')
  .onRun(async (context) => {
    try {
      // Get date range for next week
      const startDate = new Date();
      const endDate = new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000);
      
      // Get upcoming events for next week
      const eventsSnapshot = await db.collection('events')
        .where('date', '>=', startDate)
        .where('date', '<=', endDate)
        .where('status', '==', 'upcoming')
        .orderBy('date')
        .limit(10)
        .get();
      
      const events = eventsSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      if (events.length === 0) {
        console.log('No events for weekly digest');
        return null;
      }
      
      // Get all users who opted in for digest
      const usersSnapshot = await db.collection('users')
        .where('emailPreferences.digest', '==', true)
        .get();
      
      for (const userDoc of usersSnapshot.docs) {
        const user = userDoc.data();
        
        const eventsHtml = events.map(event => {
          const eventDate = event.date.toDate();
          const formattedDate = moment(eventDate).format('DD MMM, hh:mm A');
          
          return `
            <div style="margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px solid #e0e0e0;">
              <h4 style="margin: 0 0 10px 0; color: #202124;">${event.title}</h4>
              <p style="margin: 5px 0; color: #5f6368;">
                <strong>📅</strong> ${formattedDate} | 
                <strong>📍</strong> ${event.location} | 
                <strong>🎯</strong> ${event.category}
              </p>
              <p style="margin: 10px 0;">${event.description?.substring(0, 150)}...</p>
              <a href="https://hyderabadconnect.com/event-detail.html?id=${event.id}" 
                 style="background: #1a73e8; color: white; padding: 8px 16px; text-decoration: none; border-radius: 4px; display: inline-block;">
                View Details
              </a>
            </div>
          `;
        }).join('');
        
        const mailOptions = {
          from: '"Hyderabad Connect" <noreply@hyderabadconnect.com>',
          to: user.email,
          subject: `Your Weekly Events Digest - ${moment().format('DD MMM YYYY')}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #1a73e8;">📅 Your Weekly Events Digest</h2>
              <p>Hello ${user.name},</p>
              <p>Here are the upcoming events in Hyderabad this week:</p>
              
              <div style="background: #f8f9fe; padding: 25px; border-radius: 8px; margin: 20px 0;">
                ${eventsHtml}
              </div>
              
              <div style="text-align: center; margin-top: 30px;">
                <a href="https://hyderabadconnect.com/events" 
                   style="background: #34a853; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
                  View All Events
                </a>
              </div>
              
              <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e0e0e0; text-align: center;">
                <p style="color: #666; font-size: 12px;">
                  To change your email preferences, visit your <a href="https://hyderabadconnect.com/dashboard">Dashboard</a>
                </p>
              </div>
            </div>
          `
        };
        
        await transporter.sendMail(mailOptions);
        console.log(`Weekly digest sent to ${user.email}`);
      }
      
      return null;
    } catch (error) {
      console.error('Error sending weekly digest:', error);
      return null;
    }
  });

/**
 * Export event registrations as CSV
 */
exports.exportRegistrations = functions.https.onCall(async (data, context) => {
  // Check if user is authenticated and is admin/organizer
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required');
  }
  
  const userId = context.auth.uid;
  const userDoc = await db.collection('users').doc(userId).get();
  const user = userDoc.data();
  
  if (!user || (user.role !== 'admin' && user.role !== 'organizer')) {
    throw new functions.https.HttpsError('permission-denied', 'Insufficient permissions');
  }
  
  try {
    const eventId = data.eventId;
    
    // Get event details
    const eventDoc = await db.collection('events').doc(eventId).get();
    const event = eventDoc.data();
    
    if (!event) {
      throw new functions.https.HttpsError('not-found', 'Event not found');
    }
    
    // Check if user is creator or admin
    if (event.createdBy !== userId && user.role !== 'admin') {
      throw new functions.https.HttpsError('permission-denied', 'Not authorized to export registrations');
    }
    
    // Get registrations for this event
    const registrationsSnapshot = await db.collection('registrations')
      .where('eventId', '==', eventId)
      .get();
    
    // Get user details for each registration
    const registrations = [];
    for (const regDoc of registrationsSnapshot.docs) {
      const registration = regDoc.data();
      const userDoc = await db.collection('users').doc(registration.userId).get();
      const userData = userDoc.data();
      
      if (userData) {
        registrations.push({
          name: userData.name,
          email: userData.email,
          college: userData.college,
          phone: userData.phone,
          registeredAt: registration.registeredAt.toDate().toISOString(),
          status: registration.status
        });
      }
    }
    
    // Convert to CSV
    const headers = ['Name', 'Email', 'College', 'Phone', 'Registration Date', 'Status'];
    const csvRows = registrations.map(reg => [
      `"${reg.name}"`,
      `"${reg.email}"`,
      `"${reg.college}"`,
      `"${reg.phone}"`,
      `"${reg.registeredAt}"`,
      `"${reg.status}"`
    ].join(','));
    
    const csv = [headers.join(','), ...csvRows].join('\n');
    
    return {
      csv: csv,
      eventTitle: event.title,
      totalRegistrations: registrations.length,
      generatedAt: new Date().toISOString()
    };
    
  } catch (error) {
    console.error('Error exporting registrations:', error);
    throw new functions.https.HttpsError('internal', 'Failed to export registrations');
  }
});

/**
 * Get platform analytics
 */
exports.getPlatformAnalytics = functions.https.onCall(async (data, context) => {
  // Check if user is admin
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Authentication required');
  }
  
  const userId = context.auth.uid;
  const userDoc = await db.collection('users').doc(userId).get();
  const user = userDoc.data();
  
  if (!user || user.role !== 'admin') {
    throw new functions.https.HttpsError('permission-denied', 'Admin access required');
  }
  
  try {
    // Get total users
    const usersSnapshot = await db.collection('users').get();
    const totalUsers = usersSnapshot.size;
    
    // Get total events
    const eventsSnapshot = await db.collection('events').get();
    const totalEvents = eventsSnapshot.size;
    
    // Get total registrations
    const registrationsSnapshot = await db.collection('registrations').get();
    const totalRegistrations = registrationsSnapshot.size;
    
    // Get events by category
    const eventsByCategory = {};
    eventsSnapshot.docs.forEach(doc => {
      const event = doc.data();
      const category = event.category;
      eventsByCategory[category] = (eventsByCategory[category] || 0) + 1;
    });
    
    // Get events by college
    const eventsByCollege = {};
    eventsSnapshot.docs.forEach(doc => {
      const event = doc.data();
      const college = event.college;
      eventsByCollege[college] = (eventsByCollege[college] || 0) + 1;
    });
    
    // Get recent events (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const recentEventsSnapshot = await db.collection('events')
      .where('createdAt', '>=', thirtyDaysAgo)
      .get();
    const recentEvents = recentEventsSnapshot.size;
    
    // Get active users (last 30 days)
    const activeUsersSnapshot = await db.collection('users')
      .where('lastLogin', '>=', thirtyDaysAgo)
      .get();
    const activeUsers = activeUsersSnapshot.size;
    
    return {
      totalUsers,
      totalEvents,
      totalRegistrations,
      eventsByCategory,
      eventsByCollege,
      recentEvents,
      activeUsers,
      generatedAt: new Date().toISOString()
    };
    
  } catch (error) {
    console.error('Error getting analytics:', error);
    throw new functions.https.HttpsError('internal', 'Failed to get analytics');
  }
});