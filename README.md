# 🎟️ Event Ticket Booking System
 
A full-stack event booking app built for the Incubyte TDD kata. Users can register, log in, search events, book tickets and cancel bookings. Admins can add, update and delete events and add seats.
 
## Tech stack
 
- **Backend:** Node.js, Express, TypeScript, MongoDB (Mongoose), JWT, bcrypt
- **Frontend:** React (Vite), TypeScript, Tailwind CSS, React Router
- **Tests:** Jest and Supertest (37 tests, written test-first)
 
## Features
 
- Register and log in with JWT authentication
- View upcoming events and search by name, venue, category, date range and price range
- Book tickets, with the number of tickets chosen by the user
- "My Bookings" page with a Cancel button
- Admin: add, edit and delete events, and add seats
- The Book button is disabled for sold-out and started events
 
## Business rules
 
- Event codes are unique (a duplicate is rejected with a 409 error).
- Tickets must be a whole number of at least 1 and not more than the seats available. Invalid requests are rejected and the seats stay unchanged.
- Past events cannot be booked.
- Each booking stores the user, event, tickets, total price (price at booking time x tickets), booking time and status.
- Only the owner can cancel a booking, only before the event starts, and never twice. Cancelling returns the tickets to the seats.
 
## Setup
 
### Requirements
 
Node.js (LTS), Git and a MongoDB database (a free MongoDB Atlas cluster works).
 
### Backend
 
```bash
cd backend
npm install
cp .env.example .env     # then fill in your own values
npm run seed             # creates the admin user from .env
npm run dev              # starts the API on http://localhost:5000
```
 
### Frontend
 
```bash
cd frontend
npm install
npm run dev              # opens on http://localhost:5173
```
 
### Run the tests
 
```bash
cd backend
npm test
```
 
Tests use a separate database (`MONGO_URI_TEST`), because they delete data before each test.
 
## API
 
| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/register | Public |
| POST | /api/auth/login | Public |
| POST | /api/events | Admin |
| GET | /api/events | Logged in |
| GET | /api/events/search | Logged in |
| PUT | /api/events/:id | Admin |
| DELETE | /api/events/:id | Admin |
| POST | /api/events/:id/book | Logged in |
| POST | /api/events/:id/add-seats | Admin |
| GET | /api/bookings/me | Logged in |
| POST | /api/bookings/:id/cancel | Booking owner |
 
## Design decisions
 
- **No overbooking:** seats are checked and reduced in a single atomic `findOneAndUpdate`, so two people cannot take the same last seat.
- **No double refund:** a booking is cancelled with a conditional update (`status: confirmed`), so a repeated request cannot return the tickets twice.
- **Admin users** are created with a seed script, never through the register form.
- **Same error for a wrong email or password** at login, so nobody can find out which emails exist.
 
## Screenshots
 
![Login](docs/screenshots/login.png)
![Events](docs/screenshots/events.png)
![Booking](docs/screenshots/book-modal.png)
![My bookings](docs/screenshots/my-bookings.png)
![Admin](docs/screenshots/admin.png)
 
## Test report
 
All 37 backend tests pass (3 test suites). The full output, including the coverage table, is in [docs/test-report.txt](docs/test-report.txt). The start-up scripts `server.ts` and `seedAdmin.ts` are left out of the coverage numbers because the tests do not run them.
 
The commit history shows the Red-Green pattern: each feature starts with a failing `test:` commit, followed by a `feat:` commit that makes it pass.
 
## Known limitations
 
- The frontend has no automated tests yet; I tested it by hand.
- The app is not deployed; it runs locally.
- Deleting an event keeps its bookings, which then show "Event no longer available".
 
## My AI Usage
 
**Tools used:** Claude (Anthropic).
 
**How I used it:**
 
- To plan the order of the project and choose the tech stack.
- To generate boilerplate: project setup, models, routes and the React pages.
- To write the tests first, one rule at a time, before each feature.
- To debug my setup problems: the `.env` file in the wrong folder, the MongoDB IP access list and file name typos.
 
Every commit where AI helped has a `Co-authored-by` line. The full chat history is in the `prompts/` folder, unedited.
 
**Reflection:** AI helped me build this project much faster, especially the setup and the first version of the code. I still had to solve problems myself: my `.env` file was in the wrong folder, my IP address was blocked by MongoDB Atlas, and some file names had typos. I learned how TDD works: write a failing test first (Red), then write the code to pass it (Green). I also learned how to stop two people from booking the same seat by using one atomic database update, and how JWT tokens protect the admin routes. Next time I would add frontend tests and deploy the app online.
 