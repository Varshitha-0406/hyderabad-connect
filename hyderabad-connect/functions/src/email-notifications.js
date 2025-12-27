const admin = require('firebase-admin');
const nodemailer = require('nodemailer');

// Email templates
const emailTemplates = {
  welcome: (user) => ({
    subject: 'Welcome to Hyderabad Connect!',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a73e8;">Welcome to Hyderabad Connect! 🎉</h2>
        <p>Hello ${user.name},</p>
        <p>We're excited to have you join our community of students and volunteers across Hyderabad.</p>
        
        <div style="background: #f8f9fe; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="color: #202124;">Quick Start Guide:</h3>
          <ol>
            <li>Complete your profile to get personalized event recommendations</li>
            <li>Browse events by category or your college</li>
            <li>Register for events that interest you</li>
            <li>Track your volunteer hours and contributions</li>
          </ol>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="https://hyderabadconnect.com/dashboard" 
             style="background: #1a73e8; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
            Complete Your Profile
          </a>
        </div>
      </div>
    `
  }),
  
  eventCreated: (event, user) => ({
    subject: `Event Created: ${event.title}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a73e8;">Event Created Successfully! ✅</h2>
        <p>Hello ${user.name},</p>
        <p>Your event <strong>"${event.title}"</strong> has been published successfully.</p>
        
        <div style="background: #e8f5e9; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="color: #202124;">Next Steps:</h3>
          <ul>
            <li>Share your event link with potential participants</li>
            <li>Monitor registrations from your dashboard</li>
            <li>Update event details if anything changes</li>
            <li>Send updates to registered participants</li>
          </ul>
        </div>
        
        <p>Event Link: <a href="https://hyderabadconnect.com/event-detail.html?id=${event.id}">View Event</a></p>
        <p>Dashboard: <a href="https://hyderabadconnect.com/dashboard">Manage Event</a></p>
      </div>
    `
  }),
  
  eventUpdated: (event, user) => ({
    subject: `Event Updated: ${event.title}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1a73e8;">Event Updated 📝</h2>
        <p>Hello ${user.name},</p>
        <p>Your event <strong>"${event.title}"</strong> has been updated successfully.</p>
        
        <div style="background: #fff8e1; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="color: #202124;">Updated Details:</h3>
          <p><strong>Event Status:</strong> ${event.status}</p>
          ${event.venue ? `<p><strong>Venue:</strong> ${event.venue.name}</p>` : ''}
          ${event.date ? `<p><strong>Date:</strong> ${new Date(event.date).toLocaleDateString()}</p>` : ''}
        </div>
        
        <p>View updated event: <a href="https://hyderabadconnect.com/event-detail.html?id=${event.id}">Event Page</a></p>
      </div>
    `
  }),
  
  volunteerApproved: (opportunity, user) => ({
    subject: `Volunteer Application Approved: ${opportunity.title}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #34a853;">Volunteer Application Approved! 🌟</h2>
        <p>Hello ${user.name},</p>
        <p>Congratulations! Your application to volunteer for <strong>"${opportunity.title}"</strong> has been approved.</p>
        
        <div style="background: #e8f5e9; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="color: #202124;">Next Steps:</h3>
          <ul>
            <li>Review the event details and requirements</li>
            <li>Note the date, time, and venue</li>
            <li>Contact the organizer if you have questions</li>
            <li>Mark your calendar!</li>
          </ul>
        </div>
        
        <p>Event Details: <a href="https://hyderabadconnect.com/event-detail.html?id=${opportunity.id}">View Details</a></p>
        <p>Contact Organizer: ${opportunity.contactEmail}</p>
      </div>
    `
  })
};

// Send email function
async function sendEmail(to, templateName, data) {
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_PASS
      }
    });
    
    const template = emailTemplates[templateName];
    if (!template) {
      throw new Error(`Template ${templateName} not found`);
    }
    
    const emailContent = template(data);
    
    const mailOptions = {
      from: '"Hyderabad Connect" <noreply@hyderabadconnect.com>',
      to: to,
      subject: emailContent.subject,
      html: emailContent.html
    };
    
    await transporter.sendMail(mailOptions);
    console.log(`Email sent to ${to} with template ${templateName}`);
    
  } catch (error) {
    console.error('Error sending email:', error);
    throw error;
  }
}

module.exports = {
  sendEmail,
  emailTemplates
};