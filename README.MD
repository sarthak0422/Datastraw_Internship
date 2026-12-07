# Smart Roster Management System

A browser-based roster management application built for the Datastraw Technologies AI + Tech Internship Assessment.

The application helps operations managers manage employees, operational pods, brands, processes, resource allocations, employee availability and monthly rosters. It uses configurable working calendars and deterministic scheduling logic to generate and validate employee schedules.

---

## 1. Project Overview

Operations teams managing multiple brands and processes need to maintain adequate staffing while accounting for employee availability, weekly offs, public holidays, planned leaves and process-specific working requirements.

Manually preparing these schedules can lead to staffing gaps, overlapping assignments and operational conflicts.

The Smart Roster Management System addresses this problem by providing:

- Centralized employee, pod, brand and process management.
- Primary and backup employee-to-process assignments.
- Configurable operating calendars and staffing requirements.
- Employee availability, leave and holiday management.
- Monthly roster generation.
- Scheduling validation and coverage-gap detection.
- Different roster perspectives for operational planning.

The sample dataset contains 36 employees, 5 pods, 20 brands, 43 processes, 120 resource assignments, 3 holidays and 6 leave records.

## 2. Technology Stack

### Frontend
- React
- TypeScript
- Vite
- Tailwind CSS
- Axios

### Backend
- Node.js
- Express.js
- JavaScript
- Mongoose

### Database
- MongoDB Atlas

### Testing
- Node.js built-in test runner (`node:test`)

### Deployment
- Render (Frontend and Backend)
- MongoDB Atlas (Database)

### Development Tools
- Visual Studio Code
- Git and GitHub
- REST Client extension for VS Code

## 3. System Architecture

The application follows a frontend-backend architecture.

```text
React + TypeScript Frontend
          |
          | HTTP / REST API
          |
     Express Backend
          |
    Controllers / Routes
          |
    Business Logic Services
          |
       Mongoose
          |
      MongoDB Atlas
```

The shared scheduling logic is separated from the backend so that calendar calculations and allocation rules can be tested independently.

### Main Project Structure

```text
Datastraw_Internship/
│
├── client/
│   └── src/
│       ├── components/
│       ├── services/
│       │   └── api.ts
│       ├── App.tsx
│       ├── App.css
│       ├── index.css
│       └── main.tsx
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── seed/
│   │   ├── services/
│   │   ├── validators/
│   │   └── server.js
│   └── package.json
│
├── shared/
│   ├── calendar/
│   │   ├── Calendar.js
│   │   └── Calendar.test.js
│   ├── scheduler/
│   │   ├── Allocation.js
│   │   └── Allocation.test.js
│   ├── constants/
│   ├── utils/
│   ├── seedData.js
│   └── package.json
│
├── screenshots/
│   ├── dashboard.png
│   ├── employees.png
│   ├── pods.png
│   ├── brands.png
│   ├── processes.png
│   ├── assignments.png
│   ├── leaves-holidays.png
│   ├── monthly-roster.png
│   └── roster-validation.png
│
├── api-tests.http
├── package.json
├── .gitignore
└── README.md
```

## 4. Core Features

### 4.1 Team and Resource Management

The system maintains the following operational entities:

- Employees
- Operational pods
- Pod leads
- Brands
- Processes
- Employee-to-process assignments

Employees can be associated with pods and assigned to processes as primary or backup resources.

The system supports multiple employees working across different brands and processes.

### 4.2 Client-Specific Working Rules

Each process can have its own operating calendar and staffing requirements.

The scheduling engine supports these calendar types:

| Calendar | Operating Rule |
|---|---|
| `ALL_365` | Operates every day, including Sundays and public holidays |
| `ALL_EXCEPT_HOLIDAYS` | Operates every day except public holidays |
| `NO_SUNDAY_NO_HOLIDAYS` | Does not operate on Sundays or public holidays |

The system also supports minimum staffing requirements, weekday overrides and date-specific staffing overrides.

This allows different processes belonging to the same brand to follow different operating schedules.

### 4.3 Employee Availability

Employee availability is evaluated using:

- Employee active status.
- Approved planned leave.
- Approved comp-off.
- Preferred weekly off.
- Existing roster assignments.
- Shift-overlap restrictions.

Preferred weekly offs are treated as soft preferences rather than mandatory constraints. Required operational coverage takes priority where necessary.

### 4.4 Monthly Roster Generation

The operations manager can select a month and generate a monthly roster.

The scheduling engine considers:

1. Process operating calendars.
2. Minimum staffing requirements.
3. Primary employee eligibility.
4. Backup employee eligibility.
5. Employee availability.
6. Approved leaves and comp-offs.
7. Weekly-off preferences.
8. Existing shift overlaps.

When staffing requirements cannot be satisfied, the application reports unfilled staffing slots rather than inventing employees or silently treating the requirement as fulfilled.

### 4.5 Roster Validation

Roster validation is used to identify scheduling problems, including:

- Insufficient process staffing.
- Unfilled staffing slots.
- Employee scheduling conflicts.
- Overlapping shifts.
- Weekly-off overrides.
- Employee availability issues.

The validation results help the operations manager identify issues that require attention before finalizing a roster.

### 4.6 Roster Perspectives

The assessment calls for five operational perspectives:

1. **Company:** Overall monthly roster across the organization.
2. **Pod:** Roster grouped by operational pod.
3. **Brand:** Employees and processes associated with a brand.
4. **Process:** Staffing and assignments for an individual process.
5. **Employee:** An individual employee's working schedule and availability.

The purpose of these views is to allow different stakeholders to inspect the same roster from different operational perspectives.

### 4.7 Leaves and Holidays

The system provides APIs for managing:

- Public holidays.
- Planned leaves.
- Comp-off records.
- Leave approval and rejection.

Approved absence records are considered during scheduling.

## 5. Scheduling Algorithm

The system uses deterministic scheduling logic rather than relying on an AI model to make staffing decisions.

The scheduling process can be summarized as follows:

```text
Select Month
     |
     v
Load Employees, Processes
and Resource Assignments
     |
     v
Calculate Process Requirements
for Each Operating Date
     |
     v
Evaluate Employee Availability
     |
     v
Select Eligible Primary Employees
     |
     v
Use Backup Employees if Required
     |
     v
Check Shift Overlaps
and Weekly-Off Preferences
     |
     v
Allocate Available Employees
     |
     v
Identify Unfilled Slots
     |
     v
Generate Monthly Roster
     |
     v
Validate Roster
     |
     v
Display Coverage and Conflicts
```

### Primary and Backup Allocation

The allocation logic prioritizes primary employees before backup employees.

If primary staffing is insufficient, eligible backup employees can be considered.

### Weekly-Off Handling

Preferred weekly offs are treated as soft constraints.

The allocator attempts to avoid assigning employees on their preferred weekly-off day. If no suitable alternative is available, it can record a weekly-off override.

### Shift Conflict Prevention

An employee should not be allocated to overlapping shifts.

The allocation logic also accounts for overnight shifts that overlap with the following day.

### Insufficient Staffing

If the number of eligible employees is lower than the required staffing level, the system records the unfilled slots for validation.

It does not create fictional employee allocations to make the roster appear complete.

## 6. Database Model

The main entities are:

| Entity | Purpose |
|---|---|
| Employee | Stores employee details and availability preferences |
| Pod | Groups employees under operational pod leads |
| Brand | Represents a client brand |
| Process | Defines operational work, calendars and staffing requirements |
| Assignment | Connects employees to processes with primary or backup roles |
| Holiday | Stores public holiday information |
| Leave | Stores planned leave and comp-off information |
| Roster assignment | Stores generated or managed employee scheduling records |

The application uses MongoDB references to connect related entities.

This separates employee information, brand information, process requirements and resource allocations rather than storing the entire operational structure in a single collection.

## 7. Installation and Setup

### Prerequisites

Install the following:

- Node.js and npm.
- MongoDB Atlas account or a compatible MongoDB instance.
- Git.
- Visual Studio Code (recommended).

### Step 1: Clone the Repository

```bash
git clone https://github.com/sarthak0422/Datastraw_Internship.git
cd Datastraw_Internship
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Configure Environment Variables

Create a `.env` file inside the `server` directory.

Example:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
CLIENT_URL=http://localhost:5173
```

**Important:** Confirm the exact environment variable names against `server/src/config/db.js` and `server/src/server.js`. If the source code uses different names, update this example to match the implementation.

Never commit the actual `.env` file or MongoDB credentials.

### Step 4: Seed the Database

From the project root:

```bash
npm run seed
```

This initializes the database with the sample operational dataset.

Only run the seed command when you intend to initialize or reset the sample data according to the seed implementation.

### Step 5: Start the Backend

```bash
npm run dev:server
```

The backend should be available at:

```text
http://localhost:5000
```

### Step 6: Start the Frontend

Open another terminal:

```bash
npm run dev:client
```

The frontend should be available at:

```text
http://localhost:5173
```

## 8. API Overview

The backend exposes REST API endpoints for managing operational data and generating rosters.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/employees` | Retrieve employees |
| POST | `/api/employees` | Create employee |
| PUT | `/api/employees/:id` | Update employee |
| PATCH | `/api/employees/:id/deactivate` | Deactivate employee |
| GET | `/api/pods` | Retrieve pods |
| POST | `/api/pods` | Create pod |
| PUT | `/api/pods/:id` | Update pod |
| GET | `/api/brands` | Retrieve brands |
| POST | `/api/brands` | Create brand |
| PUT | `/api/brands/:id` | Update brand |
| GET | `/api/processes` | Retrieve processes |
| POST | `/api/processes` | Create process |
| PUT | `/api/processes/:id` | Update process |
| DELETE | `/api/processes/:id` | Delete process |
| GET | `/api/assignments` | Retrieve resource assignments |
| POST | `/api/assignments` | Create resource assignment |
| PUT | `/api/assignments/:id` | Update assignment role |
| DELETE | `/api/assignments/:id` | Delete assignment |
| GET | `/api/holidays` | Retrieve holidays |
| POST | `/api/holidays` | Create holiday |
| GET | `/api/leaves` | Retrieve leave records |
| POST | `/api/leaves` | Create leave record |
| PATCH | `/api/leaves/:id/status` | Approve or reject leave |
| GET | `/api/dashboard` | Retrieve dashboard data |
| GET | `/api/scheduling/requirements?month=2027-01` | Retrieve staffing requirements |
| GET | `/api/scheduling/availability?month=2027-01` | Retrieve employee availability |
| GET | `/api/scheduling/eligibility` | Retrieve process eligibility |
| POST | `/api/rosters/generate` | Generate monthly roster |
| GET | `/api/rosters/2027-01` | Retrieve monthly roster |
| GET | `/api/rosters/2027-01/validation` | Validate monthly roster |

For request payloads and additional test scenarios, refer to `api-tests.http`.

## 9. Testing

The project uses Node.js's built-in test runner.

Run the shared tests:

```bash
npm test
```

The shared package includes tests for calendar calculations and employee allocation.

Run the individual test files:

```bash
node --test calendar/Calendar.test.js
node --test scheduler/Allocation.test.js
```

Run the frontend production build:

```bash
npm run build
```

### Current Test Results

| Test Suite | Tests | Result |
|---|---:|---|
| Calendar | 14 | Passed |
| Allocation | 7 | Passed |
| Total | 21 | Passed |

The tests cover:

- Month and date calculations.
- Operating calendar rules.
- Holiday handling.
- Minimum staffing overrides.
- Primary and backup allocation.
- Shift-overlap prevention.
- Unfilled staffing slots.
- Preferred weekly-off handling.
- Overnight shift conflicts.

These results represent the shared calendar and allocation test suites. They do not constitute complete end-to-end testing of every API and frontend workflow.

## 10. Sample Dataset

The sample dataset is designed to represent a multi-brand operations team.

| Collection | Sample Records |
|---|---:|
| Employees | 36 |
| Pods | 5 |
| Brands | 20 |
| Processes | 43 |
| Assignments | 120 |
| Holidays | 3 |
| Leaves | 6 |

The dataset includes employees distributed across multiple pods, brands and processes.

The assessment specifies that approximately 80% of brands should be managed by one dedicated employee, while the remaining brands generally have two or three employees.

The dataset should be checked against this distribution before submission.

## 11. Design Decisions — Assessment Questions

### 1. How did you model employees, brands, processes, pods, and their relationships?

I separated the main operational entities into Employees, Pods, Brands, Processes and Assignments.

Employees belong to operational pods, while pods have designated leads. Brands contain operational processes, and employees are connected to processes through assignment records.

The Assignment entity stores the employee, process and role (PRIMARY or BACKUP). This allows multiple employees to work on the same process and employees to support multiple processes without duplicating employee or process information.

### 2. How does your system generate a roster and determine whether it satisfies the required constraints?

The system first calculates staffing requirements for each process and operating date using its configured calendar and minimum staffing rules.

It then evaluates employee eligibility and availability, prioritizes primary employees, considers backup employees when necessary and checks for overlapping shifts.

The generated roster is subsequently validated to identify unfilled staffing requirements and scheduling conflicts.

The scheduling engine uses deterministic rules so that the allocation process is predictable and explainable.

### 3. How did you handle the difference between single-resource brands and brands with multiple employees?

I used a flexible employee-to-process assignment model rather than assuming that every brand has the same staffing structure.

A brand can have one dedicated employee assigned to its processes or multiple employees handling separate or overlapping processes.

This makes it possible to represent both single-resource and multi-resource operational arrangements without changing the database structure.

### 4. What happens when an employee manages all processes for a brand but is unavailable on a required working day?

The availability service considers approved leave and other applicable availability constraints before allocating an employee.

If the dedicated employee is unavailable, the scheduler can consider eligible backup employees for the affected processes.

If no eligible replacement is available, the system reports the resulting staffing gap for the operations manager rather than silently treating the process as fully staffed.

### 5. How does your system handle conflicting requirements or insufficient staffing?

The allocation logic prevents overlapping employee assignments and considers employee availability and process requirements.

When eligible staffing is insufficient, the scheduler records unfilled slots.

Validation makes these problems visible so that an operations manager can review the affected process and decide how to resolve the issue.

Mandatory operational coverage takes priority over soft preferences such as preferred weekly offs.

### 6. Which parts of the process did you automate, and which did you leave under human control? Why?

The system automates calendar calculations, staffing requirement evaluation, employee eligibility checks, primary and backup prioritization, roster allocation and validation.

Operational decisions such as changing resource assignments, approving leave and resolving conflicts remain under manager control.

This approach automates repetitive scheduling work while allowing managers to make decisions when operational requirements cannot all be satisfied automatically.

### 7. If the company doubled its team and brand count, what would you change about your solution?

I would improve the scheduling engine's performance for larger datasets by optimizing database queries, adding appropriate indexes and reducing unnecessary data loading.

I would also consider background processing for large roster-generation jobs, stronger audit logging and more comprehensive automated integration tests.

The current separation of employees, brands, processes, pods and assignments provides a foundation for supporting additional operational resources.

### 8. If you had one additional week to work on this, what would you improve first?

I would prioritize stronger roster editing and validation workflows, including impact previews when an employee becomes unavailable or a resource assignment changes.

I would also improve fairness in weekly-off distribution, add roster versioning and approval workflows, and introduce CSV or Excel exports.

These improvements would make the system more useful for real-world operations while preserving the reliability of the scheduling logic.

## 12. Assumptions and Limitations

The sample data is fictional and intended for demonstrating the scheduling workflow.

Preferred weekly offs are treated as soft preferences, while required process coverage and shift-conflict prevention are treated as more important scheduling constraints.

The scheduling engine uses deterministic allocation rather than machine learning or an AI model.

The system is an internship assessment implementation, not a fully hardened enterprise workforce-management platform.

Features such as advanced optimization, notifications, alternative roster comparisons and detailed approval workflows may require further development.

Any manual-editing, publishing, export or deployment functionality should be considered available only where it has been implemented and tested in the submitted version.

## 13. Future Improvements

Potential improvements include:

- Fairer weekly-off distribution.
- Roster versioning and publishing workflows.
- Impact previews for employee availability changes.
- Automated roster regeneration after approved leave.
- Backup employee recommendations.
- CSV and Excel exports.
- Manager and pod-lead approval workflows.
- Notifications for roster changes.
- Improved scheduling optimization for larger teams.

## 14. Deployment Information

The Smart Roster Management System is deployed using Render, with the frontend and backend hosted as separate services.

MongoDB Atlas is used as the cloud database.

### Live Application URLs

| Component | Platform | URL |
|---|---|---|
| Frontend | Render | https://datastraw-roster-frontend.onrender.com/ |
| Backend | Render | https://datastraw-internship.onrender.com/ |
| Database | MongoDB Atlas | Cloud-hosted database |

### Deployment Architecture

```text
       User / Browser
             |
             v
      React Frontend
         (Render)
             |
             | HTTPS / REST API
             |
             v
      Express Backend
         (Render)
             |
             v
        Mongoose
             |
             v
       MongoDB Atlas
```

### Deployment Configuration

- The React frontend is deployed independently from the backend.
- The frontend communicates with the backend using REST API requests.
- The backend connects to MongoDB Atlas using environment-based configuration.
- Environment variables and database credentials are configured in the hosting environment.
- Sensitive credentials are excluded from the public GitHub repository.

### Live Links

**Frontend Application:**  
https://datastraw-roster-frontend.onrender.com/

**Backend Service:**  
https://datastraw-internship.onrender.com/

**GitHub Repository:**  
https://github.com/sarthak0422/Datastraw_Internship

The application was deployed successfully on Render. Availability of individual application features depends on the deployed backend, database connection and configured environment variables.

## 15. Application Screenshots

Screenshots of important application screens are included in the `screenshots/` directory.

These screenshots are intended to demonstrate the application's user interface and its main operational workflows.

### 15.1 Dashboard

Provides an overview of the operational data and workforce information.

<!-- ![Dashboard](screenshots/dashboard.png) -->

### 15.2 Employee Management

Displays employee records and employee management functionality.

<!-- ![Employee Management](screenshots/employees.png) -->

### 15.3 Pod Management

Displays operational pods and their associated information.

<!-- ![Pod Management](screenshots/pods.png) -->

### 15.4 Brand Management

Displays brands configured in the application.

<!-- ![Brand Management](screenshots/brands.png) -->

### 15.5 Process Management

Displays processes and their operating requirements.

<!-- ![Process Management](screenshots/processes.png) -->

### 15.6 Resource Assignments

Displays primary and backup employee-to-process assignments.

<!-- ![Resource Assignments](screenshots/assignments.png) -->

### 15.7 Leave and Holiday Management

Displays employee leave and public holiday information.

<!-- ![Leaves and Holidays](screenshots/leaves-holidays.png) -->

### 15.8 Monthly Roster

Displays the generated monthly roster and employee schedules.

<!-- ![Monthly Roster](screenshots/monthly-roster.png) -->

### 15.9 Roster Validation

Displays roster validation results, staffing gaps and scheduling conflicts.

<!-- ![Roster Validation](screenshots/roster-validation.png) -->


## 16. Approach Note

### 16.1 Problem Understanding

The objective was to develop a Smart Roster Management System that helps operations managers manage employees, brands, processes, resource assignments and monthly workforce schedules.

The main challenge was to design a flexible scheduling system that could handle different process calendars, employee availability, primary and backup assignments, weekly offs and minimum staffing requirements.

### 16.2 Development Approach

I approached the project by separating the application into three major areas:

**1. Data Management**

Designed separate models for employees, pods, brands, processes, assignments, leaves and holidays.

**2. Scheduling Logic**

Developed reusable calendar and allocation logic to calculate staffing requirements, evaluate employee availability and generate monthly rosters.

**3. Frontend and Integration**

Built a React and TypeScript interface that communicates with the Express backend through REST APIs.

This separation makes the application easier to maintain, test and extend.

### 16.3 Scheduling Approach

The scheduling engine follows a deterministic allocation strategy.

It evaluates process-specific operating calendars and staffing requirements, checks employee eligibility and availability, prioritizes primary resources and considers backup resources when required.

It also prevents overlapping assignments and identifies unfilled staffing slots when sufficient resources are unavailable.

Preferred weekly offs are treated as soft constraints, while operational coverage and scheduling conflicts receive higher priority.

### 16.4 Technology and Design Decisions

- React and TypeScript were selected for a structured and maintainable frontend.
- Node.js and Express.js were used to develop REST APIs.
- MongoDB and Mongoose were used to manage operational entities and their relationships.
- Shared scheduling logic was separated from backend API implementation to support independent testing.
- Deterministic scheduling rules were preferred to make roster generation predictable and explainable.
- Separate frontend and backend deployments provide independent service configuration and deployment.

### 16.5 Testing and Validation

The shared calendar and allocation modules were tested using Node.js's built-in test runner.

The project includes 21 passing unit tests covering:

- Calendar calculations.
- Holiday handling.
- Employee allocation.
- Primary and backup resource selection.
- Shift-conflict prevention.
- Unfilled staffing requirements.
- Preferred weekly-off handling.
- Overnight shift conflicts.

The frontend production build was also verified before deployment.

These test results cover the shared scheduling modules and should not be interpreted as complete end-to-end coverage.

### 16.6 Deployment Approach

The frontend and backend were deployed independently using Render.

MongoDB Atlas was used as the cloud database.

The frontend connects to the deployed backend through REST APIs. Deployment-specific configuration and sensitive credentials are managed through environment variables rather than committed to source control.

### 16.7 Future Scope

With additional development time, I would focus on:

- Roster versioning and publishing.
- Improved weekly-off fairness.
- Roster exports.
- Manager and pod-lead approval workflows.
- Impact previews for availability changes.
- Scheduling optimization for larger datasets.
- More comprehensive integration and end-to-end tests.

### 16.8 Conclusion

The project demonstrates how operational scheduling can be structured using configurable business rules, reusable scheduling logic and a centralized management interface.

My primary focus was to build a modular, maintainable and explainable solution that addresses the core requirements of the Datastraw Technologies AI + Tech Internship Assessment.

## 17. Final Submission Information

### Project Deliverables

| Deliverable | Details |
|---|---|
| GitHub Repository | https://github.com/sarthak0422/Datastraw_Internship |
| Live Frontend | https://datastraw-roster-frontend.onrender.com/ |
| Live Backend | https://datastraw-internship.onrender.com/ |
| Project Documentation | This README.md |
| Application Screenshots | `screenshots/` directory |
| Approach Note | Section 16 of this README |


## 18. Author

**Sarthak Suresh Tambde**

B.E. — Information Technology

LinkedIn: https://linkedin.com/in/sarthaktambde

Portfolio: https://sarthaktambde.vercel.app/

---

Built as part of the Datastraw Technologies AI + Tech Internship Assessment.
