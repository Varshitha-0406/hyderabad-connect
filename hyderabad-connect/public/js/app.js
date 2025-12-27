/**
 * Hyderabad Connect - Main Application Controller
 * Coordinates all modules and handles core functionality
 */

class HyderabadConnectApp {
    constructor() {
        this.authManager = null;
        this.eventManager = null;
        this.mapManager = null;
        this.currentUser = null;
        this.init();
    }

    async init() {
        console.log('Initializing Hyderabad Connect App...');
        
        // Initialize modules
        this.initializeModules();
        
        // Setup event listeners
        this.setupEventListeners();
        
        // Load initial data
        await this.loadInitialData();
        
        // Update UI
        this.updateUI();
        
        console.log('App initialized successfully');
    }

    initializeModules() {
        // Initialize Auth Manager
        this.authManager = new AuthManager();
        
        // Initialize Event Manager
        this.eventManager = new EventManager();
        
        // Initialize Map Manager
        this.mapManager = new MapManager();
        
        // Listen for auth state changes
        this.authManager.addAuthListener((user) => {
            this.currentUser = user;
            this.updateUI();
        });
    }

    setupEventListeners() {
        // Navigation toggle for mobile
        const navToggle = document.getElementById('navToggle');
        if (navToggle) {
            navToggle.addEventListener('click', () => {
                const navMenu = document.getElementById('navMenu');
                navMenu.classList.toggle('show');
            });
        }
        
        // Search functionality
        const searchBtn = document.getElementById('searchBtn');
        const heroSearchBtn = document.getElementById('heroSearchBtn');
        
        if (searchBtn) {
            searchBtn.addEventListener('click', () => this.handleSearch());
        }
        
        if (heroSearchBtn) {
            heroSearchBtn.addEventListener('click', () => this.handleSearch());
        }
        
        // Create event button
        const createEventBtn = document.getElementById('createEventBtn');
        if (createEventBtn) {
            createEventBtn.addEventListener('click', () => {
                if (this.currentUser) {
                    this.showCreateEventModal();
                } else {
                    this.authManager.showAuthModal('login');
                }
            });
        }
        
        // View toggle for events page
        const viewToggleButtons = document.querySelectorAll('.view-toggle button');
        viewToggleButtons.forEach(button => {
            button.addEventListener('click', () => {
                const view = button.dataset.view;
                this.switchView(view);
            });
        });
        
        // Filter changes
        const filters = ['categoryFilter', 'collegeFilter', 'dateFilter', 'typeFilter', 'sortBy'];
        filters.forEach(filterId => {
            const filter = document.getElementById(filterId);
            if (filter) {
                filter.addEventListener('change', () => this.handleFilterChange());
            }
        });
        
        // Clear filters
        const clearFiltersBtn = document.getElementById('clearFilters');
        if (clearFiltersBtn) {
            clearFiltersBtn.addEventListener('click', () => this.clearFilters());
        }
        
        // CTA buttons
        const ctaSignupBtn = document.getElementById('ctaSignup');
        if (ctaSignupBtn) {
            ctaSignupBtn.addEventListener('click', () => {
                this.authManager.showAuthModal('signup');
            });
        }
        
        // Use my location button
        const locateMeBtn = document.getElementById('locateMeBtn');
        if (locateMeBtn) {
            locateMeBtn.addEventListener('click', () => this.handleLocationRequest());
        }
        
        // Sync calendar button
        const syncCalendarBtn = document.getElementById('syncCalendarBtn');
        if (syncCalendarBtn) {
            syncCalendarBtn.addEventListener('click', () => this.syncWithGoogleCalendar());
        }
    }

    async loadInitialData() {
        try {
            // Load featured events on homepage
            if (document.getElementById('featuredEvents')) {
                const featuredEvents = await this.eventManager.getFeaturedEvents();
                this.renderEvents(featuredEvents, 'featuredEvents');
            }
            
            // Load colleges
            if (document.getElementById('collegesList')) {
                this.renderColleges();
            }
            
            // Load volunteer opportunities
            if (document.getElementById('volunteerOpportunities')) {
                const opportunities = await this.eventManager.getVolunteerOpportunities();
                this.renderVolunteerOpportunities(opportunities);
            }
            
            // Load events for events page
            if (document.getElementById('eventsList')) {
                const events = await this.eventManager.loadEvents();
                this.renderEvents(events, 'eventsList');
            }
            
            // Update stats
            this.updateStats();
            
        } catch (error) {
            console.error('Error loading initial data:', error);
        }
    }

    updateUI() {
        // Update navigation based on auth state
        this.updateNavigation();
        
        // Update dashboard link
        this.updateDashboardLink();
        
        // Update user info if available
        this.updateUserInfo();
    }

    updateNavigation() {
        const navAuth = document.getElementById('navAuth');
        const navUser = document.getElementById('navUser');
        
        if (this.currentUser) {
            if (navAuth) navAuth.style.display = 'none';
            if (navUser) navUser.style.display = 'flex';
        } else {
            if (navAuth) navAuth.style.display = 'flex';
            if (navUser) navUser.style.display = 'none';
        }
    }

    updateDashboardLink() {
        const dashboardLink = document.getElementById('dashboardLink');
        if (dashboardLink) {
            dashboardLink.style.display = this.currentUser ? 'block' : 'none';
        }
    }

    updateUserInfo() {
        if (!this.currentUser) return;
        
        const userName = document.getElementById('userName');
        if (userName) {
            userName.textContent = this.currentUser.displayName || 
                                 this.currentUser.email.split('@')[0];
        }
    }

    async updateStats() {
        try {
            const stats = await this.eventManager.getPlatformStats();
            
            // Update homepage stats
            const totalEvents = document.getElementById('totalEvents');
            const totalVolunteers = document.getElementById('totalVolunteers');
            const totalColleges = document.getElementById('totalColleges');
            
            if (totalEvents) totalEvents.textContent = stats.totalEvents || '0';
            if (totalVolunteers) totalVolunteers.textContent = stats.totalVolunteers || '0';
            if (totalColleges) totalColleges.textContent = stats.totalColleges || '12';
            
        } catch (error) {
            console.error('Error updating stats:', error);
        }
    }

    renderEvents(events, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        if (events.length === 0) {
            container.innerHTML = `
                <div class="text-center" style="grid-column: 1/-1;">
                    <i class="fas fa-calendar-times fa-3x mb-3" style="color: var(--gray);"></i>
                    <h3>No events found</h3>
                    <p>Try changing your filters or check back later</p>
                </div>
            `;
            return;
        }
        
        const eventsHTML = events.map(event => this.createEventCard(event)).join('');
        container.innerHTML = eventsHTML;
        
        // Add event listeners to register buttons
        events.forEach(event => {
            const registerBtn = document.getElementById(`register-${event.id}`);
            if (registerBtn) {
                registerBtn.addEventListener('click', () => this.handleEventRegistration(event.id));
            }
        });
    }

    createEventCard(event) {
        const formattedEvent = Formatters.formatEvent(event);
        const date = new Date(event.date.seconds * 1000);
        const formattedDate = date.toLocaleDateString('en-IN', {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
        
        return `
            <div class="event-card" data-event-id="${event.id}">
                <div class="event-image">
                    ${event.imageUrl ? 
                        `<img src="${event.imageUrl}" alt="${event.title}">` :
                        `<div class="event-image-placeholder" style="background: ${formattedEvent.categoryColor}">
                            <i class="${formattedEvent.categoryIcon}"></i>
                        </div>`
                    }
                    <span class="event-category-badge" style="background: ${formattedEvent.categoryColor}">
                        ${formattedEvent.categoryName}
                    </span>
                    ${event.status === 'upcoming' ? 
                        `<span class="event-status-badge status-${event.status}">Upcoming</span>` : ''}
                </div>
                
                <div class="event-content">
                    <div class="event-date-time">
                        <i class="far fa-calendar"></i>
                        <span>${formattedDate}</span>
                        <i class="far fa-clock"></i>
                        <span>${event.time || 'All day'}</span>
                    </div>
                    
                    <h3 class="event-title">${event.title}</h3>
                    
                    <div class="event-details">
                        <p>
                            <i class="fas fa-map-marker-alt"></i>
                            <span>${event.venue?.name || event.location}</span>
                        </p>
                        <p>
                            <i class="fas fa-university"></i>
                            <span>${event.college}</span>
                        </p>
                        <p>
                            <i class="fas fa-users"></i>
                            <span>${event.participantsCount || 0} registered</span>
                        </p>
                    </div>
                    
                    <p class="event-description">
                        ${event.description ? Helpers.truncateText(event.description, 150) : 'No description available'}
                    </p>
                    
                    <div class="event-actions">
                        <button class="btn btn-primary btn-register" id="register-${event.id}">
                            <i class="fas fa-user-plus"></i>
                            Register Now
                        </button>
                        <a href="event-detail.html?id=${event.id}" class="btn btn-outline">
                            <i class="fas fa-info-circle"></i>
                            Details
                        </a>
                    </div>
                </div>
            </div>
        `;
    }

    renderColleges() {
        const collegesList = document.getElementById('collegesList');
        if (!collegesList) return;
        
        const colleges = [
            {
                name: "Osmania University",
                events: 24,
                icon: "fas fa-university"
            },
            {
                name: "JNTU Hyderabad",
                events: 18,
                icon: "fas fa-graduation-cap"
            },
            {
                name: "University of Hyderabad",
                events: 15,
                icon: "fas fa-school"
            },
            {
                name: "CBIT",
                events: 12,
                icon: "fas fa-building"
            },
            {
                name: "IIIT Hyderabad",
                events: 20,
                icon: "fas fa-laptop-code"
            },
            {
                name: "NIT Warangal",
                events: 10,
                icon: "fas fa-flask"
            }
        ];
        
        const collegesHTML = colleges.map(college => `
            <div class="college-card">
                <i class="${college.icon}"></i>
                <h3>${college.name}</h3>
                <p>${college.events} upcoming events</p>
                <button class="btn btn-outline btn-block" onclick="window.location.href='events.html?college=${encodeURIComponent(college.name)}'">
                    View Events
                </button>
            </div>
        `).join('');
        
        collegesList.innerHTML = collegesHTML;
    }

    renderVolunteerOpportunities(opportunities) {
        const container = document.getElementById('volunteerOpportunities');
        if (!container) return;
        
        if (opportunities.length === 0) {
            container.innerHTML = `
                <div class="text-center" style="grid-column: 1/-1;">
                    <i class="fas fa-hands-helping fa-3x mb-3" style="color: var(--gray);"></i>
                    <h3>No volunteer opportunities</h3>
                    <p>Check back soon for new opportunities</p>
                </div>
            `;
            return;
        }
        
        const opportunitiesHTML = opportunities.map(opp => `
            <div class="opportunity-card">
                <div class="opportunity-header">
                    <h4>${opp.title}</h4>
                    <span class="opportunity-category">${opp.category || 'Volunteer'}</span>
                </div>
                
                <p class="opportunity-organization">
                    <i class="fas fa-building"></i>
                    ${opp.organization}
                </p>
                
                <div class="opportunity-details">
                    <p>
                        <i class="fas fa-calendar"></i>
                        <span>${Helpers.formatDate(opp.date?.toDate(), 'medium')}</span>
                    </p>
                    <p>
                        <i class="fas fa-map-marker-alt"></i>
                        <span>${opp.location}</span>
                    </p>
                    <p>
                        <i class="fas fa-users"></i>
                        <span>${opp.volunteersNeeded} volunteers needed</span>
                    </p>
                </div>
                
                <div class="opportunity-requirements">
                    <h4>Requirements:</h4>
                    <ul class="requirements-list">
                        ${opp.requirements ? `
                            <li><i class="fas fa-check"></i> ${opp.requirements}</li>
                        ` : `
                            <li><i class="fas fa-check"></i> No experience required</li>
                            <li><i class="fas fa-check"></i> Enthusiasm to help</li>
                        `}
                    </ul>
                </div>
                
                <button class="btn btn-secondary btn-block" onclick="app.applyForVolunteer('${opp.id}')">
                    <i class="fas fa-handshake"></i>
                    Apply to Volunteer
                </button>
            </div>
        `).join('');
        
        container.innerHTML = opportunitiesHTML;
    }

    async handleSearch() {
        const searchInput = document.getElementById('heroSearch') || document.getElementById('eventSearch');
        if (!searchInput) return;
        
        const query = searchInput.value.trim();
        if (!query) {
            Helpers.showNotification('Please enter a search term', 'warning');
            return;
        }
        
        try {
            const events = await this.eventManager.searchEvents(query);
            this.renderEvents(events, 'eventsList' || 'featuredEvents');
            
            if (events.length === 0) {
                Helpers.showNotification('No events found matching your search', 'info');
            }
        } catch (error) {
            console.error('Search error:', error);
            Helpers.showNotification('Error searching events', 'error');
        }
    }

    async handleEventRegistration(eventId) {
        if (!this.currentUser) {
            this.authManager.showAuthModal('login');
            return;
        }
        
        try {
            const result = await this.eventManager.registerForEvent(eventId);
            
            if (result.success) {
                Helpers.showNotification('Successfully registered for the event!', 'success');
                
                // Update the register button
                const registerBtn = document.getElementById(`register-${eventId}`);
                if (registerBtn) {
                    registerBtn.disabled = true;
                    registerBtn.innerHTML = '<i class="fas fa-check"></i> Registered';
                    registerBtn.classList.remove('btn-primary');
                    registerBtn.classList.add('btn-secondary');
                }
            } else {
                Helpers.showNotification(result.error, 'error');
            }
        } catch (error) {
            console.error('Registration error:', error);
            Helpers.showNotification('Error registering for event', 'error');
        }
    }

    async handleFilterChange() {
        const filters = {
            category: document.getElementById('categoryFilter')?.value || '',
            college: document.getElementById('collegeFilter')?.value || '',
            date: document.getElementById('dateFilter')?.value || '',
            type: document.getElementById('typeFilter')?.value || '',
            sortBy: document.getElementById('sortBy')?.value || 'date_asc'
        };
        
        this.eventManager.currentFilters = filters;
        this.eventManager.sortBy = filters.sortBy;
        
        const events = await this.eventManager.loadEvents(filters);
        this.renderEvents(events, 'eventsList');
    }

    clearFilters() {
        const filters = ['categoryFilter', 'collegeFilter', 'dateFilter', 'typeFilter'];
        filters.forEach(filterId => {
            const filter = document.getElementById(filterId);
            if (filter) filter.value = '';
        });
        
        // Reset to default sort
        const sortBy = document.getElementById('sortBy');
        if (sortBy) sortBy.value = 'date_asc';
        
        this.handleFilterChange();
    }

    switchView(view) {
        // Hide all views
        const views = ['listView', 'calendarView', 'mapView'];
        views.forEach(viewId => {
            const element = document.getElementById(viewId);
            if (element) element.style.display = 'none';
        });
        
        // Show selected view
        const selectedView = document.getElementById(`${view}View`);
        if (selectedView) {
            selectedView.style.display = 'block';
            
            // Initialize map if needed
            if (view === 'map' && this.mapManager) {
                setTimeout(() => {
                    this.mapManager.initMap('eventsMap');
                    this.mapManager.addEventsMarkers(this.eventManager.events);
                }, 100);
            }
        }
    }

    async showCreateEventModal() {
        const modalHTML = `
            <div class="modal-overlay" id="createEventModal">
                <div class="modal-container">
                    <div class="modal-header">
                        <h2 class="modal-title">Create New Event</h2>
                        <button class="modal-close">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="createEventForm">
                            <div class="form-group">
                                <label class="form-label">Event Title *</label>
                                <input type="text" class="form-control" id="eventTitle" 
                                       placeholder="Enter event title" required>
                            </div>
                            
                            <div class="form-group">
                                <label class="form-label">Category *</label>
                                <select class="form-select" id="eventCategory" required>
                                    <option value="">Select category</option>
                                    <option value="tech">Technology</option>
                                    <option value="cultural">Cultural</option>
                                    <option value="sports">Sports</option>
                                    <option value="community">Community Service</option>
                                    <option value="volunteer">Volunteering</option>
                                    <option value="workshop">Workshop</option>
                                    <option value="seminar">Seminar</option>
                                    <option value="conference">Conference</option>
                                </select>
                            </div>
                            
                            <div class="form-group">
                                <label class="form-label">Description *</label>
                                <textarea class="form-control" id="eventDescription" 
                                          placeholder="Describe your event..." rows="4" required></textarea>
                            </div>
                            
                            <div class="form-row">
                                <div class="form-group">
                                    <label class="form-label">Date *</label>
                                    <input type="date" class="form-control" id="eventDate" required>
                                </div>
                                <div class="form-group">
                                    <label class="form-label">Time *</label>
                                    <input type="time" class="form-control" id="eventTime" required>
                                </div>
                            </div>
                            
                            <div class="form-row">
                                <div class="form-group">
                                    <label class="form-label">College *</label>
                                    <select class="form-select" id="eventCollege" required>
                                        <option value="">Select college</option>
                                        ${CONSTANTS.COLLEGES.map(college => 
                                            `<option value="${college}">${college}</option>`
                                        ).join('')}
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label class="form-label">Event Type *</label>
                                    <select class="form-select" id="eventType" required>
                                        <option value="physical">Physical Event</option>
                                        <option value="online">Online Event</option>
                                        <option value="hybrid">Hybrid Event</option>
                                    </select>
                                </div>
                            </div>
                            
                            <div class="form-group">
                                <label class="form-label">Venue/Location *</label>
                                <input type="text" class="form-control" id="eventLocation" 
                                       placeholder="Enter venue name or online platform" required>
                            </div>
                            
                            <div class="form-group">
                                <label class="form-label">Max Participants</label>
                                <input type="number" class="form-control" id="eventMaxParticipants" 
                                       placeholder="Leave empty for unlimited" min="1">
                            </div>
                            
                            <div class="form-group">
                                <label class="form-label">Contact Email *</label>
                                <input type="email" class="form-control" id="eventContactEmail" 
                                       placeholder="organizer@college.edu" required>
                            </div>
                            
                            <div class="form-group">
                                <label class="form-label">Contact Phone</label>
                                <input type="tel" class="form-control" id="eventContactPhone" 
                                       placeholder="9876543210">
                            </div>
                            
                            <div class="modal-footer">
                                <button type="button" class="btn btn-outline" id="cancelEventBtn">
                                    Cancel
                                </button>
                                <button type="submit" class="btn btn-primary">
                                    Create Event
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        `;
        
        document.getElementById('modalsContainer').innerHTML = modalHTML;
        
        // Show modal
        setTimeout(() => {
            const modal = document.getElementById('createEventModal');
            modal.classList.add('show');
            
            // Set min date to today
            const today = new Date().toISOString().split('T')[0];
            document.getElementById('eventDate').min = today;
            
            // Add event listeners
            this.setupCreateEventModalEvents();
        }, 10);
    }

    setupCreateEventModalEvents() {
        const modal = document.getElementById('createEventModal');
        
        // Close modal
        modal.querySelector('.modal-close').addEventListener('click', () => {
            this.closeCreateEventModal();
        });
        
        modal.querySelector('#cancelEventBtn').addEventListener('click', () => {
            this.closeCreateEventModal();
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeCreateEventModal();
            }
        });
        
        // Form submission
        document.getElementById('createEventForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const eventData = {
                title: document.getElementById('eventTitle').value,
                category: document.getElementById('eventCategory').value,
                description: document.getElementById('eventDescription').value,
                date: document.getElementById('eventDate').value,
                time: document.getElementById('eventTime').value,
                college: document.getElementById('eventCollege').value,
                type: document.getElementById('eventType').value,
                location: document.getElementById('eventLocation').value,
                maxParticipants: document.getElementById('eventMaxParticipants').value || null,
                contactEmail: document.getElementById('eventContactEmail').value,
                contactPhone: document.getElementById('eventContactPhone').value || '',
                status: 'upcoming'
            };
            
            try {
                const result = await this.eventManager.createEvent(eventData);
                
                if (result.success) {
                    Helpers.showNotification('Event created successfully!', 'success');
                    this.closeCreateEventModal();
                    
                    // Reload events
                    await this.eventManager.loadEvents();
                    this.renderEvents(this.eventManager.events, 'eventsList');
                } else {
                    Helpers.showNotification(result.error, 'error');
                }
            } catch (error) {
                console.error('Create event error:', error);
                Helpers.showNotification('Error creating event', 'error');
            }
        });
    }

    closeCreateEventModal() {
        const modal = document.getElementById('createEventModal');
        if (modal) {
            modal.classList.remove('show');
            setTimeout(() => {
                modal.remove();
            }, 300);
        }
    }

    async handleLocationRequest() {
        try {
            const position = await Helpers.getUserLocation();
            
            if (this.mapManager) {
                this.mapManager.map.setCenter({
                    lat: position.lat,
                    lng: position.lng
                });
                this.mapManager.map.setZoom(14);
                
                // Add user marker
                new google.maps.Marker({
                    position: { lat: position.lat, lng: position.lng },
                    map: this.mapManager.map,
                    title: 'Your Location',
                    icon: {
                        url: 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png'
                    }
                });
                
                Helpers.showNotification('Location found! Showing events near you.', 'success');
            }
        } catch (error) {
            console.error('Location error:', error);
            Helpers.showNotification('Unable to get your location. Please enable location services.', 'error');
        }
    }

    async syncWithGoogleCalendar() {
        if (!this.currentUser) {
            this.authManager.showAuthModal('login');
            return;
        }
        
        Helpers.showNotification('Google Calendar sync coming soon!', 'info');
    }

    async applyForVolunteer(opportunityId) {
        if (!this.currentUser) {
            this.authManager.showAuthModal('login');
            return;
        }
        
        try {
            const result = await this.eventManager.applyForVolunteer(opportunityId);
            
            if (result.success) {
                Helpers.showNotification('Applied successfully! The organizer will contact you soon.', 'success');
            } else {
                Helpers.showNotification(result.error, 'error');
            }
        } catch (error) {
            console.error('Volunteer application error:', error);
            Helpers.showNotification('Error applying for volunteer opportunity', 'error');
        }
    }
}

// Initialize the app when DOM is loaded
let app = null;

document.addEventListener('DOMContentLoaded', () => {
    app = new HyderabadConnectApp();
    window.app = app; // Make app available globally
    
    // Hide loading screen
    const loadingScreen = document.getElementById('loadingScreen');
    if (loadingScreen) {
        setTimeout(() => {
            loadingScreen.style.opacity = '0';
            setTimeout(() => {
                loadingScreen.style.display = 'none';
            }, 500);
        }, 1000);
    }
});