       import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
        import { getAuth, onAuthStateChanged, signInWithCustomToken, signInAnonymously } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
        import { getFirestore, doc, getDoc, setDoc, onSnapshot, collection, runTransaction } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
        import { setLogLevel } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

        setLogLevel('debug');

        // --- GLOBAL VARIABLES & FIREBASE INITIALIZATION ---
        const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';
        const firebaseConfig = JSON.parse(typeof __firebase_config !== 'undefined' ? __firebase_config : '{}');
        const initialAuthToken = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;

        const app = initializeApp(firebaseConfig);
        const db = getFirestore(app);
        const auth = getAuth(app);

        let currentUser = null;
        let chart;
        const ticketCollectionPath = `artifacts/${appId}/public/data/tickets`;

        // --- UI ELEMENTS ---
        const authButton = document.getElementById('auth-button');
        const userDisplay = document.getElementById('user-display');
        const appContent = document.getElementById('app-content');
        const authModal = document.getElementById('auth-modal');
        const loginFormContainer = document.getElementById('login-form-container');
        const signupFormContainer = document.getElementById('signup-form-container');
        const showSignupLink = document.getElementById('show-signup');
        const showLoginLink = document.getElementById('show-login');

        // --- HELPER FUNCTIONS ---
        function showMessage(message, type = 'success') {
            const container = document.getElementById('message-container');
            const messageBox = document.createElement('div');
            
            const typeClasses = type === 'success' ? 'bg-green-500' : 'bg-red-500';

            messageBox.className = `message-box ${typeClasses}`;
            messageBox.textContent = message;

            container.innerHTML = '';
            container.appendChild(messageBox);

            setTimeout(() => {
                messageBox.remove();
            }, 3000);
        }

        async function initializeTickets() {
            const initialTicketsData = [
                { id: 1001, event: "Tech Innovation Summit", isBooked: false, date: "2024-07-25" },
                { id: 1002, event: "Future of AI Conference", isBooked: false, date: "2024-07-26" },
                { id: 1003, event: "Global Music Festival", isBooked: false, date: "2024-07-27" },
                { id: 1004, event: "Art & Culture Expo", isBooked: false, date: "2024-07-25" },
                { id: 1005, event: "Gaming Tournament 2024", isBooked: false, date: "2024-07-28" },
                { id: 1006, event: "Science & Space Exploration", isBooked: false, date: "2024-07-26" },
                { id: 1007, event: "Photography Masterclass", isBooked: false, date: "2024-07-27" },
                { id: 1008, event: "Web Dev Workshop", isBooked: false, date: "2024-07-28" },
                { id: 1009, event: "Cooking & Culinary Arts", isBooked: false, date: "2024-07-25" },
                { id: 1010, event: "E-commerce Unlocked", isBooked: false, date: "2024-07-26" }
            ];

            const ticketCollectionRef = collection(db, ticketCollectionPath);
            try {
                for (const ticket of initialTicketsData) {
                    const ticketDocRef = doc(ticketCollectionRef, String(ticket.id));
                    const ticketDoc = await getDoc(ticketDocRef);
                    if (!ticketDoc.exists()) {
                        await setDoc(ticketDocRef, ticket);
                    }
                }
                console.log("Initial tickets checked/created in Firestore.");
            } catch (e) {
                console.error("Error initializing tickets:", e);
                showMessage("Error initializing tickets. Check the console.", "error");
            }
        }

        function renderTickets(ticketsToRender) {
            const container = document.getElementById('ticket-list');
            container.innerHTML = '';
            
            ticketsToRender.forEach(ticket => {
                const card = document.createElement('div');
                card.className = `card ${ticket.isBooked ? 'booked-card' : ''}`;
                card.innerHTML = `
                    <div class="flex items-center justify-between mb-4">
                        <span class="text-sm font-light text-gray-400">Event Ticket</span>
                        <span class="text-sm text-gray-400 font-mono">ID: ${ticket.id}</span>
                    </div>
                    <h3 class="text-xl font-semibold mb-2 text-white">${ticket.event}</h3>
                    <p class="text-gray-400 text-sm">Status: <span class="${ticket.isBooked ? 'text-red-400' : 'text-green-400'}">${ticket.isBooked ? 'Booked' : 'Available'}</span></p>
                `;
                container.appendChild(card);
            });
            renderCharts(ticketsToRender);
        }

        function renderCharts(tickets) {
            const dataByDate = {};
            
            tickets.forEach(ticket => {
                if (!dataByDate[ticket.date]) {
                    dataByDate[ticket.date] = { booked: 0, available: 0 };
                }
                if (ticket.isBooked) {
                    dataByDate[ticket.date].booked++;
                } else {
                    dataByDate[ticket.date].available++;
                }
            });

            const labels = Object.keys(dataByDate).sort();
            const bookedData = labels.map(date => dataByDate[date].booked);
            const availableData = labels.map(date => dataByDate[date].available);
            
            const ctx = document.getElementById('ticketChart').getContext('2d');
            
            if (chart) {
                chart.destroy();
            }

            chart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [
                        {
                            label: 'Booked',
                            data: bookedData,
                            backgroundColor: '#a855f7',
                            borderColor: '#a855f7',
                            borderWidth: 1
                        },
                        {
                            label: 'Available',
                            data: availableData,
                            backgroundColor: '#3b82f6',
                            borderColor: '#3b82f6',
                            borderWidth: 1
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        x: {
                            stacked: true,
                            title: {
                                display: true,
                                text: 'Date',
                                color: '#9ca3af'
                            },
                            ticks: {
                                color: '#9ca3af'
                            },
                            grid: {
                                color: 'rgba(55, 65, 81, 0.5)'
                            }
                        },
                        y: {
                            stacked: true,
                            title: {
                                display: true,
                                text: 'Number of Tickets',
                                color: '#9ca3af'
                            },
                            ticks: {
                                color: '#9ca3af'
                            },
                            grid: {
                                color: 'rgba(55, 65, 81, 0.5)'
                            }
                        }
                    },
                    plugins: {
                        legend: {
                            labels: {
                                color: '#e5e7eb'
                            }
                        }
                    }
                }
            });
        }

        // --- AUTH & DATA LOGIC ---
        onAuthStateChanged(auth, async (user) => {
            if (user) {
                currentUser = user;
                userDisplay.textContent = `User: ${user.uid}`;
                authButton.textContent = 'Sign Out';
                authModal.classList.add('hidden');
                appContent.classList.remove('hidden');

                await initializeTickets();

                onSnapshot(collection(db, ticketCollectionPath), (snapshot) => {
                    const tickets = [];
                    snapshot.forEach(doc => {
                        const data = doc.data();
                        tickets.push({ ...data, id: parseInt(doc.id, 10) });
                    });
                    renderTickets(tickets);
                }, (error) => {
                    console.error("Error listening to tickets:", error);
                    showMessage("Error fetching tickets. Check console.", "error");
                });

            } else {
                currentUser = null;
                userDisplay.textContent = `User: Not signed in`;
                authButton.textContent = 'Sign In';
                appContent.classList.add('hidden');
                authModal.classList.remove('hidden');
            }
        });

        // --- EVENT HANDLERS ---
        document.getElementById('login-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const username = document.getElementById("username").value;
            const password = document.getElementById("password").value;
            showMessage("Signing in...", "success");

            // For this dummy authentication, any input triggers login
            // A more secure setup would use actual Firebase email/password auth
            if (initialAuthToken) {
                 await signInWithCustomToken(auth, initialAuthToken);
             } else {
                 await signInAnonymously(auth);
             }
        });

        document.getElementById('signup-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const newUsername = document.getElementById("new-username").value;
            const newPassword = document.getElementById("new-password").value;
            showMessage("Signing up...", "success");

            // Since this is a simple example, we'll use the same sign-in flow
            // Real apps would use createUserWithEmailAndPassword here
            if (initialAuthToken) {
                 await signInWithCustomToken(auth, initialAuthToken);
             } else {
                 await signInAnonymously(auth);
             }
        });

        authButton.addEventListener('click', () => {
            if (auth.currentUser) {
                auth.signOut();
                showMessage("Signed out successfully!");
            } else {
                authModal.classList.remove('hidden');
            }
        });

        showSignupLink.addEventListener('click', (e) => {
            e.preventDefault();
            loginFormContainer.classList.remove('active');
            signupFormContainer.classList.add('active');
        });

        showLoginLink.addEventListener('click', (e) => {
            e.preventDefault();
            signupFormContainer.classList.remove('active');
            loginFormContainer.classList.add('active');
        });

        document.getElementById('booking-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const ticketId = parseInt(document.getElementById('ticketId').value, 10);
            const ticketDocRef = doc(db, ticketCollectionPath, String(ticketId));
            
            try {
                await runTransaction(db, async (transaction) => {
                    const ticketDoc = await transaction.get(ticketDocRef);
                    if (!ticketDoc.exists()) {
                        throw "Ticket not found!";
                    }
                    if (ticketDoc.data().isBooked) {
                        throw "Ticket is already booked!";
                    }
                    transaction.update(ticketDocRef, { isBooked: true });
                });
                showMessage("Ticket booked successfully!");
            } catch (e) {
                console.error("Error booking ticket:", e);
                showMessage(e, 'error');
            }
        });

        document.getElementById('cancellation-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const ticketId = parseInt(document.getElementById('cancelTicketId').value, 10);
            const ticketDocRef = doc(db, ticketCollectionPath, String(ticketId));
            
            try {
                await runTransaction(db, async (transaction) => {
                    const ticketDoc = await transaction.get(ticketDocRef);
                    if (!ticketDoc.exists()) {
                        throw "Ticket not found!";
                    }
                    if (!ticketDoc.data().isBooked) {
                        throw "Ticket is not booked!";
                    }
                    transaction.update(ticketDocRef, { isBooked: false });
                });
                showMessage("Ticket cancelled successfully!");
            } catch (e) {
                console.error("Error cancelling ticket:", e);
                showMessage(e, 'error');
            }
        });

        document.getElementById('reschedule-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const originalTicketId = parseInt(document.getElementById('originalTicketId').value, 10);
            const newTicketId = parseInt(document.getElementById('newTicketId').value, 10);
            
            try {
                await runTransaction(db, async (transaction) => {
                    const originalTicketDocRef = doc(db, ticketCollectionPath, String(originalTicketId));
                    const newTicketDocRef = doc(db, ticketCollectionPath, String(newTicketId));
                    
                    const originalTicketDoc = await transaction.get(originalTicketDocRef);
                    const newTicketDoc = await transaction.get(newTicketDocRef);
                    
                    if (!originalTicketDoc.exists()) {
                        throw "Original ticket not found!";
                    }
                    if (!newTicketDoc.exists()) {
                        throw "New ticket not found!";
                    }
                    if (!originalTicketDoc.data().isBooked) {
                        throw "Original ticket is not booked!";
                    }
                    if (newTicketDoc.data().isBooked) {
                        throw "New ticket is already booked!";
                    }
                    
                    transaction.update(originalTicketDocRef, { isBooked: false });
                    transaction.update(newTicketDocRef, { isBooked: true });
                });
                showMessage(`Ticket ${originalTicketId} successfully rescheduled to ${newTicketId}!`);
            } catch (e) {
                console.error("Error rescheduling ticket:", e);
                showMessage(e, 'error');
            }
        });

        document.getElementById('search-bar').addEventListener('input', (e) => {
            const searchQuery = e.target.value.toLowerCase();
            const allTickets = [];
            const snapshot = onSnapshot(collection(db, ticketCollectionPath), (querySnapshot) => {
                querySnapshot.forEach(doc => {
                    const data = doc.data();
                    allTickets.push({ ...data, id: parseInt(doc.id, 10) });
                });
                const filteredTickets = allTickets.filter(ticket =>
                    ticket.event.toLowerCase().includes(searchQuery)
                );
                renderTickets(filteredTickets);
            });
        });














































//  document.addEventListener('DOMContentLoaded', () => {

//             // Function to show a message box
//             function showMessage(message, type = 'success') {
//                 const container = document.getElementById('message-container');
//                 const messageBox = document.createElement('div');
                
//                 // Define classes based on message type
//                 const baseClasses = "message-box p-4 rounded-lg shadow-xl text-white font-semibold transition-all duration-300";
//                 const typeClasses = type === 'success' ? 'bg-green-500' : 'bg-red-500';

//                 messageBox.className = `${baseClasses} ${typeClasses}`;
//                 messageBox.textContent = message;

//                 container.innerHTML = '';
//                 container.appendChild(messageBox);

//                 // Auto-remove the message after a few seconds
//                 setTimeout(() => {
//                     messageBox.remove();
//                 }, 3000);
//             }

//             // Function to initialize tickets and save to localStorage
//             function initializeTickets() {
//                 const ticketsData = [
//                     { ticketId: 1001, event: "Tech Innovation Summit", isBooked: false },
//                     { ticketId: 1002, event: "Future of AI Conference", isBooked: false },
//                     { ticketId: 1003, event: "Global Music Festival", isBooked: false },
//                     { ticketId: 1004, event: "Art & Culture Expo", isBooked: false },
//                     { ticketId: 1005, event: "Gaming Tournament 2024", isBooked: false },
//                     { ticketId: 1006, event: "Science & Space Exploration", isBooked: false },
//                     { ticketId: 1007, event: "Photography Masterclass", isBooked: false },
//                     { ticketId: 1008, event: "Web Dev Workshop", isBooked: false },
//                     { ticketId: 1009, event: "Cooking & Culinary Arts", isBooked: false },
//                     { ticketId: 1010, event: "E-commerce Unlocked", isBooked: false }
//                 ];

//                 if (!localStorage.getItem('tickets')) {
//                     localStorage.setItem('tickets', JSON.stringify(ticketsData));
//                 }
//             }

//             // Function to load tickets from localStorage
//             function loadTickets() {
//                 const tickets = JSON.parse(localStorage.getItem('tickets'));
//                 if (!tickets) {
//                     initializeTickets();
//                     return JSON.parse(localStorage.getItem('tickets'));
//                 }
//                 return tickets;
//             }

//             // Function to render the ticket list
//             function renderTickets() {
//                 const tickets = loadTickets();
//                 const container = document.getElementById('ticket-list');
//                 container.innerHTML = ''; // Clear previous tickets
                
//                 tickets.forEach(ticket => {
//                     const card = document.createElement('div');
//                     card.className = `card p-6 rounded-2xl shadow-xl border border-gray-700 ${ticket.isBooked ? 'booked-card' : ''}`;
//                     card.innerHTML = `
//                         <div class="flex items-center justify-between mb-4">
//                             <span class="text-sm font-light text-gray-400">Event Ticket</span>
//                             <span class="text-sm text-gray-400 font-mono">ID: ${ticket.ticketId}</span>
//                         </div>
//                         <h3 class="text-xl font-semibold mb-2 text-white">${ticket.event}</h3>
//                         <p class="text-gray-400 text-sm">Status: <span class="${ticket.isBooked ? 'text-red-400' : 'text-green-400'}">${ticket.isBooked ? 'Booked' : 'Available'}</span></p>
//                     `;
//                     container.appendChild(card);
//                 });
//             }

//             // Handle booking form submission
//             document.getElementById('booking-form').addEventListener('submit', (e) => {
//                 e.preventDefault();

//                 const ticketId = parseInt(document.getElementById('ticketId').value, 10);
//                 let tickets = loadTickets();
//                 let foundTicket = false;

//                 for (let i = 0; i < tickets.length; i++) {
//                     if (tickets[i].ticketId === ticketId) {
//                         foundTicket = true;
//                         if (!tickets[i].isBooked) {
//                             tickets[i].isBooked = true;
//                             localStorage.setItem('tickets', JSON.stringify(tickets));
//                             renderTickets();
//                             showMessage("Ticket booked successfully!");
//                         } else {
//                             showMessage("Ticket is already booked!", 'error');
//                         }
//                         break;
//                     }
//                 }

//                 if (!foundTicket) {
//                     showMessage("Ticket not found!", 'error');
//                 }
//             });

//             // Handle cancellation form submission
//             document.getElementById('cancellation-form').addEventListener('submit', (e) => {
//                 e.preventDefault();

//                 const ticketId = parseInt(document.getElementById('cancelTicketId').value, 10);
//                 let tickets = loadTickets();
//                 let foundTicket = false;

//                 for (let i = 0; i < tickets.length; i++) {
//                     if (tickets[i].ticketId === ticketId) {
//                         foundTicket = true;
//                         if (tickets[i].isBooked) {
//                             tickets[i].isBooked = false;
//                             localStorage.setItem('tickets', JSON.stringify(tickets));
//                             renderTickets();
//                             showMessage("Ticket cancelled successfully!");
//                         } else {
//                             showMessage("Ticket is not booked!", 'error');
//                         }
//                         break;
//                     }
//                 }

//                 if (!foundTicket) {
//                     showMessage("Ticket not found!", 'error');
//                 }
//             });

//             // Handle reschedule form submission
//             document.getElementById('reschedule-form').addEventListener('submit', (e) => {
//                 e.preventDefault();

//                 const originalTicketId = parseInt(document.getElementById('originalTicketId').value, 10);
//                 const newTicketId = parseInt(document.getElementById('newTicketId').value, 10);
                
//                 let tickets = loadTickets();
//                 const originalTicket = tickets.find(t => t.ticketId === originalTicketId);
//                 const newTicket = tickets.find(t => t.ticketId === newTicketId);

//                 if (!originalTicket) {
//                     showMessage("Original ticket not found!", "error");
//                     return;
//                 }

//                 if (!newTicket) {
//                     showMessage("New ticket not found!", "error");
//                     return;
//                 }

//                 if (!originalTicket.isBooked) {
//                     showMessage("Original ticket is not booked!", "error");
//                     return;
//                 }

//                 if (newTicket.isBooked) {
//                     showMessage("New ticket is already booked!", "error");
//                     return;
//                 }
                
//                 // Perform the reschedule
//                 originalTicket.isBooked = false;
//                 newTicket.isBooked = true;

//                 localStorage.setItem('tickets', JSON.stringify(tickets));
//                 renderTickets();
//                 showMessage(`Ticket ${originalTicketId} successfully rescheduled to ${newTicketId}!`);
//             });

//             // Handle search bar input
//             document.getElementById('search-bar').addEventListener('input', (e) => {
//                 const searchQuery = e.target.value.toLowerCase();
//                 const tickets = loadTickets();
//                 const filteredTickets = tickets.filter(ticket =>
//                     ticket.event.toLowerCase().includes(searchQuery)
//                 );
//                 renderTickets(filteredTickets);
//             });
            
//             // Handle reschedule button click
//             document.getElementById('reschedule-btn').addEventListener('click', () => {
//                 showMessage("Reschedule feature is not yet implemented!", 'error');
//             });


//             // Initial render
//             initializeTickets();
//             renderTickets();
//         });