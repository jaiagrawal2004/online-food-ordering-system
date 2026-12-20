🍔 Online Food Ordering System

An Online Food Ordering System is a web-based application that allows customers to browse restaurants, explore food items, add products to their cart, and place food orders online.

The application provides separate functionalities for Customers, Restaurant Owners, and Admins, making food ordering and restaurant management simple and efficient.

🚀 Features

👤 Customer Module

- User Registration and Login
- Browse Restaurants
- View Food Items and Categories
- Search Food Items
- Add Food Items to Cart
- Update and Remove Cart Items
- Place Food Orders
- Manage User Profile
- Manage Delivery Addresses
- View Order History
- Add and Remove Favorite Foods
- Secure Authentication using JWT

🏪 Restaurant Owner Module

- Restaurant Owner Registration and Login
- Manage Restaurant Profile
- Add, Update and Delete Food Items
- Manage Food Categories
- Manage Ingredients
- View Customer Orders
- Accept or Reject Orders
- Update Order Status
- Manage Food Availability

🔐 Admin Module

- Admin Login
- Manage Customers
- Manage Restaurant Owners
- Manage Restaurants
- Manage Food Categories
- Manage Orders
- Manage Ingredients
- Monitor Application Activities

🛠️ Technologies Used

Frontend

- HTML5
- CSS3
- JavaScript
- Responsive Web Design

Backend

- Java
- Spring Boot
- Spring Security
- Spring Data JPA
- Hibernate
- RESTful APIs
- JWT Authentication
- Maven

Database

- MySQL

Development Tools

- Visual Studio Code
- IntelliJ IDEA
- MySQL Workbench
- Postman
- Git
- GitHub

🏗️ Project Architecture

The project follows a layered architecture:

1. Frontend Layer – HTML, CSS and JavaScript.
2. Controller Layer – Handles incoming REST API requests.
3. Service Layer – Contains business logic.
4. Repository Layer – Handles database operations using Spring Data JPA.
5. Entity Layer – Defines database entities.
6. Database Layer – MySQL stores application data.

📂 Project Structure

Online-Food-Ordering-System/
│
├── frontend/
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── customer/
│   ├── admin/
│   ├── restaurant/
│   ├── css/
│   ├── js/
│   └── images/
│
├── backend/
│   ├── src/
│   │   └── main/
│   │       ├── java/
│   │       │   └── com/jai/
│   │       │       ├── config/
│   │       │       ├── controller/
│   │       │       ├── model/
│   │       │       ├── repository/
│   │       │       ├── service/
│   │       │       └── OnlineFoodOrderingApplication.java
│   │       │
│   │       └── resources/
│   │           └── application.properties
│   │
│   └── pom.xml
│
└── README.md

⚙️ Installation and Setup

1. Clone Repository

git clone YOUR_GITHUB_REPOSITORY_URL

2. Open Backend Project

Open the backend folder in VS Code or IntelliJ IDEA.

3. Configure MySQL Database

Create a MySQL database:

CREATE DATABASE foods;

Configure your "application.properties" file:

spring.datasource.url=jdbc:mysql://localhost:3306/foods
spring.datasource.username=root
spring.datasource.password=YOUR_PASSWORD

spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true

server.port=8080

Update the database username and password according to your MySQL configuration.

4. Run Spring Boot Application

Using Maven:

mvn clean install
mvn spring-boot:run

Backend URL:

http://localhost:8080

5. Run Frontend

Open the frontend folder and run "index.html" using Live Server in VS Code.

🔗 API Testing

Use Postman to test backend REST APIs.

Base URL:

http://localhost:8080

The application uses REST APIs for communication between frontend and backend.

🔒 Security

- JWT-based authentication
- Spring Security
- Password encryption using BCrypt
- Role-based access control
- Protected REST API endpoints

🎯 Project Objectives

- Provide a simple and user-friendly food ordering platform.
- Connect customers with restaurants.
- Simplify restaurant and food management.
- Provide secure online ordering.
- Reduce manual restaurant ordering processes.

🔮 Future Enhancements

- Online Payment Gateway Integration
- Live Order Tracking
- Email and SMS Notifications
- Customer Reviews and Ratings
- Delivery Partner Module
- Offers and Discount Coupons

👨‍💻 Developer

Jai Agrawal

Project: Online Food Ordering System

Technologies: HTML, CSS, JavaScript, Java, Spring Boot and MySQL.

📄 License

This project is developed for educational and learning purposes.

---

⭐ If you like this project, don't forget to give it a star on GitHub!
