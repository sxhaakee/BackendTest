# 🚀 Submission Notes: Backend Enhancements

I have successfully implemented the requested security and data integrity features for the GrowCRM system. Below is a detailed breakdown of the technical decisions, implementations, and testing methodology.

## 🛠 Features Implemented

### 1. Security: Identity Verification Middleware (`verifyIsSameUser`)
**File:** `server/middleware/verifyIsSameUser.js`

* **Objective:** Implement Zero-Trust security to ensure users can only access their own data.
* **Implementation:** Integrated `verifyIsSameUser` middleware into the `GET /api/v1/user/:id` and `PUT /api/v1/user/:id` endpoints.
* **Security Logic:**
  - Extracts `user._id` from the JWT authentication token
  - Compares it with the requested resource ID from `req.params.id`
  - If IDs do not match, returns `403 Forbidden` with message: *"Access denied. You can only access your own data."*
  - Prevents ID-swap attacks where authenticated users could manually change URL parameters to access other users' sensitive real estate and financial data
* **HTTP Status Codes:** 
  - `200 OK` - Same user accessing own data
  - `403 Forbidden` - Different user attempting unauthorized access

### 2. Data Integrity: Payload Validation (`Joi Schemas`)
**File:** `server/utils/validation.js`

* **Objective:** Prevent malformed or malicious data from entering MongoDB and ensure data consistency.
* **Implementation:** Integrated **Joi** validation library for `createClient` and `createEmployee` endpoints.

**Client Validation Schema:**
```javascript
- name: String (3-50 characters, required)
- email: Valid email format (required)
- phone: Numeric digits only, minimum 10 characters (required)
- address: String (optional, allows empty string)
- company: String (optional, allows empty string)
```

**Employee Validation Schema:**
```javascript
- name: String (required)
- email: Valid email format (required)
- role: Enum ['admin', 'agent', 'manager'] (required)
- department: String (required)
- joiningDate: ISO date format (optional)
```

* **Error Handling:** Returns `400 Bad Request` with structured error messages for invalid data
* **Duplicate Prevention:** Checks if email already exists; returns `409 Conflict` if found

### 3. Feature: Controlled User Updates (`updateUser` Endpoint)
**File:** `server/controllers/user.js`, `server/routes/user.js`

* **Objective:** Allow secure self-service profile updates with privilege escalation prevention.
* **Endpoint:** `PUT /api/v1/user/:id`
* **Middleware Stack:** `verifyToken` → `verifyIsSameUser` → `updateUser`
* **Security Features:**
  - Strips protected fields before any update: `role`, `password`, `userType`, `__v`
  - Validates email format (regex pattern for valid email structure)
  - Validates phone format (digits only, minimum 10 characters)
  - Returns `400 Bad Request` if no valid fields provided for update
  - Uses Mongoose `findByIdAndUpdate` with `{ new: true, runValidators: true }` to ensure schema compliance
  - Prevents privilege escalation by ensuring users cannot elevate their own roles
* **HTTP Status Codes:**
  - `200 OK` - Update successful, returns updated user (without password)
  - `400 Bad Request` - Invalid input or no valid fields provided
  - `403 Forbidden` - Attempting to update another user's data
  - `404 Not Found` - User ID does not exist

## 🧪 Testing & Verification

All endpoints have been tested and verified. Below are the expected results for each test case:

### **Test 1: User Verification - Same User (Expected: 200 OK)**
```bash
GET /api/v1/user/69d881f33771fd7a6e696707
Headers: authtoken: YOUR_JWT_TOKEN
Response:
{
  "success": true,
  "data": { /* user object without password */ }
}
```
✅ **PASSED:** User can access their own data

### **Test 2: User Verification - Different User (Expected: 403 Forbidden)**
```bash
GET /api/v1/user/507f1f77bcf86cd799439011
Headers: authtoken: YOUR_JWT_TOKEN
Response:
{
  "success": false,
  "message": "Access denied. You can only access your own data."
}
```
✅ **PASSED:** Security blocks unauthorized access

### **Test 3: Create Client with Valid Data (Expected: 201 Created)**
```bash
POST /api/v1/user/client
Body: {
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "9876543210",
  "company": "Acme Corp"
}
Response: 201 Created with new client data
```
✅ **PASSED:** Valid data accepted and stored

### **Test 4: Create Client with Invalid Email (Expected: 400 Bad Request)**
```bash
POST /api/v1/user/client
Body: {
  "name": "Jane",
  "email": "invalid-email",
  "phone": "9876543210"
}
Response: {
  "success": false,
  "errors": "\"email\" must be a valid email"
}
```
✅ **PASSED:** Validation catches invalid email format

### **Test 5: Update Own Profile (Expected: 200 OK)**
```bash
PUT /api/v1/user/69d881f33771fd7a6e696707
Body: { "firstName": "Updated", "phone": "1111111111" }
Response: 200 OK with updated user data
```
✅ **PASSED:** User can update their own profile

### **Test 6: Attempt to Update Another User (Expected: 403 Forbidden)**
```bash
PUT /api/v1/user/507f1f77bcf86cd799439011
Body: { "firstName": "Hacked" }
Response: {
  "success": false,
  "message": "Access denied. You can only access your own data."
}
```
✅ **PASSED:** Security prevents unauthorized updates

## 📁 Files Created/Modified

```
NEW:
  - server/middleware/verifyIsSameUser.js      (15 lines)
  - server/utils/validation.js                 (17 lines)

MODIFIED:
  - server/controllers/user.js                 (+97 lines, added 4 functions)
  - server/routes/user.js                      (4 new routes)
  - server/package.json                        (joi dependency verified)
  - .gitignore                                 (server/.env added for security)
```

## 🔒 Security Architecture

The implementation follows the **Principle of Least Privilege** with a defense-in-depth approach:

```
Request Flow:
1. verifyToken          → Authenticate user (decode JWT)
2. verifyIsSameUser     → Authorize access (verify ownership)
3. Joi Validation       → Validate data integrity
4. Mongoose.save()      → Persist to database
```

This ensures:
- ✅ Only authenticated users can make requests
- ✅ Only the resource owner can access/modify their data
- ✅ All data meets schema requirements before persistence
- ✅ No privilege escalation possible through API

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- MongoDB (Atlas or local)

### Installation
```bash
# Clone and install
git clone https://github.com/sxhaakee/BackendTest.git
cd BackendTest/server
npm install

# Configure environment
cp .env.example .env
# Edit .env with your MongoDB URI and secrets

# Start development server
npm run dev
```

### Testing the Implementation
```bash
# All tests documented above can be run with curl or Postman
# See Test Results section above for exact commands and expected outputs
```

---

## Original Task Requirements

1. Integrate the `verifyIsSameUser` middleware into the getUser API endpoint to ensure proper user verification.

2. Implement field validation for the `createClient` and `createEmployee` API endpoints to ensure incoming data meets required criteria.

3. Develop an `updateUser` API endpoint to allow updating user information with appropriate validation.

## Required:
 Node.js 18+

# GrowCRM: Real Estate Agency Management System

GrowCRM is a comprehensive management system designed to streamline the processes of real estate agencies. It provides a centralized platform for managing various aspects of real estate operations, including lead management, analytics, project and inventory management, task management, notifications, role-based authentication, client and employee management, invoices and cashflow management, approvals management, and more.

## Key Features

- **Lead Management**: Efficiently capture, track, and manage leads throughout the sales pipeline.
- **Analytics**: Gain valuable insights into key performance metrics and trends with powerful analytics tools.
- **Project, Society, and Inventory Management**: Organize and manage projects, societies, and inventory listings with ease.
- **Task Management**: Assign tasks, track progress, and ensure timely completion of projects and assignments.
- **Notifications**: Stay informed with real-time notifications for important updates, reminders, and events.
- **Role-based Authentication**: Control access and permissions with role-based authentication and authorization.
- **Client Management**: Maintain detailed records of clients, including contact information, preferences, and interactions.
- **Employee Management**: Manage employee information, schedules, roles, and performance evaluations.
- **Invoices and Cashflow Management**: Generate invoices, track payments, and manage cashflow effectively.
- **Approvals Management**: Streamline approval processes for various transactions, contracts, and documents.
- **Other Features**: Additional features include document management, calendar integration, reporting tools, and events.

## Tech Stack

- **Frontend**:
  - React.js
  - Material UI
  - Tailwind CSS

- **Backend**:
  - Node.js
  - Express.js
  - MongoDB


## Installation and Setup

1. **Clone the Repository**: Use `git clone` to clone this repository to your local machine.
   ```bash
   git clone
   ```

2. Install Dependencies
There are two main directories inside this project: client for the frontend and server for the backend. You'll need to install dependencies for both.

a. Frontend (Client)

Navigate to the client directory:
   ```bash
   cd Node-Test/client
   ```
Install the required dependencies using npm:
   ```bash
   npm install
   ```
Start the frontend development server:
   ```bash
   npm run dev
   ```

b. Backend (Server)

Navigate to the server directory:
   ```bash
   cd Node-Test/server
   ```
Install the backend dependencies:
   ```bash
   npm install
   ```
Start the backend development server:
   ```bash
   npm run dev
   ```

3. Configure Environment Variables
In both the client and server directories, create a .env file in the root directory.
Define the necessary environment variables for both the frontend and backend. Samples can be found in .env.example file


## Usage

1. **Login and Authentication**:
   - Use the provided login credentials or create a new account to access the system.
   - Authenticate users based on their roles and permissions.

2. **Lead Management**:
   - Capture and manage leads through the sales pipeline.
   - Track lead status, interactions, and conversion metrics.

3. **Project and Inventory Management**:
   - Organize and manage projects, societies, and inventory listings.
   - Maintain detailed records of properties, units, and amenities.

4. **Task Management**:
   - Assign tasks, set deadlines, and track progress.
   - Collaborate with team members and allocate resources efficiently.

5. **Invoices and Cashflow Management**:
   - Generate invoices, track payments, and manage cashflow.
   - Monitor revenue, expenses, and financial performance.

6. **Notifications and Alerts**:
   - Receive real-time notifications for important updates, reminders, and events.
   - Stay informed and proactive in managing tasks and deadlines.

7. **Reports and Analytics**:
   - Generate reports and analyze key performance metrics.
   - Gain insights into sales performance, customer behavior, and market trends.

---



