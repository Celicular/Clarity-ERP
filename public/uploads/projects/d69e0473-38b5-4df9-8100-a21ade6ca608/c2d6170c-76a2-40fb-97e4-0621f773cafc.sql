-- MySQL dump 10.13  Distrib 8.0.41, for Win64 (x86_64)
--
-- Host: localhost    Database: relyonus
-- ------------------------------------------------------
-- Server version	8.0.41

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `amenities`
--

DROP TABLE IF EXISTS `amenities`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `amenities` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `icon` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`),
  KEY `idx_name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `amenities`
--

LOCK TABLES `amenities` WRITE;
/*!40000 ALTER TABLE `amenities` DISABLE KEYS */;
INSERT INTO `amenities` VALUES (1,'Wi-Fi','fas fa-wifi','2025-11-12 17:05:28'),(2,'Swimming Pool','fas fa-swimming-pool','2025-11-12 17:05:28'),(3,'Air Conditioning','fas fa-fan','2025-11-12 17:05:28'),(4,'Kitchen','fas fa-utensils','2025-11-12 17:05:28'),(5,'Parking','fas fa-parking','2025-11-12 17:05:28'),(6,'TV','fas fa-tv','2025-11-12 17:05:28'),(7,'Washer','fas fa-water','2025-11-12 17:05:28'),(8,'Dryer','fas fa-fan','2025-11-12 17:05:28'),(9,'Gym','fas fa-dumbbell','2025-11-12 17:05:28'),(10,'Hot Tub','fas fa-hot-tub','2025-11-12 17:05:28'),(11,'BBQ Grill','fas fa-fire','2025-11-12 17:05:28'),(12,'Garden','fas fa-tree','2025-11-12 17:05:28'),(13,'Beach Access','fas fa-water','2025-11-12 17:05:28'),(14,'Elevator','fas fa-arrow-up','2025-11-12 17:05:28');
/*!40000 ALTER TABLE `amenities` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `booking_details`
--

DROP TABLE IF EXISTS `booking_details`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_details` (
  `id` int NOT NULL AUTO_INCREMENT,
  `booking_id` int NOT NULL,
  `adults_count` int DEFAULT '0',
  `children_count` int DEFAULT '0',
  `infants_count` int DEFAULT '0',
  `pets_count` int DEFAULT '0',
  `male_guests` int DEFAULT '0',
  `female_guests` int DEFAULT '0',
  `special_requests` text COLLATE utf8mb4_unicode_ci,
  `guest_notes` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `booking_id` (`booking_id`),
  KEY `idx_booking` (`booking_id`),
  CONSTRAINT `booking_details_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `booking_details`
--

LOCK TABLES `booking_details` WRITE;
/*!40000 ALTER TABLE `booking_details` DISABLE KEYS */;
INSERT INTO `booking_details` VALUES (1,2,4,3,0,0,4,3,'No not really','Its gooood','2025-11-14 15:52:15','2025-11-14 15:52:15'),(2,3,2,1,1,0,2,2,'I ahve tree allergy','Be good','2025-11-14 19:56:37','2025-11-14 19:56:37'),(3,4,3,2,0,1,4,2,'High Chair needed','Be good','2025-11-15 16:47:18','2025-11-15 16:47:18'),(4,5,2,1,0,0,2,1,'THis','That','2025-11-17 08:21:46','2025-11-17 08:21:46'),(5,6,3,2,0,0,3,2,'High chair needed','Must be good','2025-11-17 09:33:15','2025-11-17 09:33:15'),(6,7,3,2,0,0,3,2,'No','Keep it good and clean','2025-11-17 15:55:22','2025-11-17 15:55:22');
/*!40000 ALTER TABLE `booking_details` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `booking_payment`
--

DROP TABLE IF EXISTS `booking_payment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_payment` (
  `id` int NOT NULL AUTO_INCREMENT,
  `booking_id` int NOT NULL,
  `payment_method` enum('card','upi','paypal','bank_transfer','apple_pay','google_pay') COLLATE utf8mb4_unicode_ci NOT NULL,
  `payment_status` enum('pending','completed','failed','refunded') COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  `transaction_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `payment_date` timestamp NULL DEFAULT NULL,
  `refund_date` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `booking_id` (`booking_id`),
  KEY `idx_booking` (`booking_id`),
  KEY `idx_status` (`payment_status`),
  CONSTRAINT `booking_payment_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `booking_payment`
--

LOCK TABLES `booking_payment` WRITE;
/*!40000 ALTER TABLE `booking_payment` DISABLE KEYS */;
INSERT INTO `booking_payment` VALUES (1,2,'upi','completed','txn-1231231241','2025-11-14 18:13:11',NULL,'2025-11-14 15:52:15','2025-11-14 18:13:11'),(2,3,'google_pay','completed','123124801280','2025-11-14 19:57:45',NULL,'2025-11-14 19:56:37','2025-11-14 19:57:45'),(3,4,'paypal','completed','0','2025-11-15 16:51:16',NULL,'2025-11-15 16:47:18','2025-11-15 16:51:16'),(4,5,'upi','pending',NULL,NULL,NULL,'2025-11-17 08:21:46','2025-11-17 08:21:46'),(5,6,'card','pending',NULL,NULL,NULL,'2025-11-17 09:33:15','2025-11-17 09:33:15'),(6,7,'card','pending',NULL,NULL,NULL,'2025-11-17 15:55:22','2025-11-17 15:55:22');
/*!40000 ALTER TABLE `booking_payment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `booking_reviews`
--

DROP TABLE IF EXISTS `booking_reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_reviews` (
  `id` int NOT NULL AUTO_INCREMENT,
  `booking_id` int NOT NULL,
  `guest_id` int NOT NULL,
  `host_id` int NOT NULL,
  `rating` int DEFAULT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `comment` text COLLATE utf8mb4_unicode_ci,
  `review_date` timestamp NULL DEFAULT NULL,
  `status` enum('pending','published','rejected') COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  `can_review` int DEFAULT '0',
  `review_eligible_date` date DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `booking_id` (`booking_id`),
  KEY `idx_booking` (`booking_id`),
  KEY `idx_guest` (`guest_id`),
  KEY `idx_host` (`host_id`),
  KEY `idx_status` (`status`),
  KEY `idx_eligible_date` (`review_eligible_date`),
  CONSTRAINT `booking_reviews_ibfk_1` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`id`) ON DELETE CASCADE,
  CONSTRAINT `booking_reviews_ibfk_2` FOREIGN KEY (`guest_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `booking_reviews_ibfk_3` FOREIGN KEY (`host_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `booking_reviews_chk_1` CHECK (((`rating` >= 1) and (`rating` <= 5)))
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `booking_reviews`
--

LOCK TABLES `booking_reviews` WRITE;
/*!40000 ALTER TABLE `booking_reviews` DISABLE KEYS */;
INSERT INTO `booking_reviews` VALUES (1,2,16,4,1,'Good property honestly','NIce hotel','2025-11-17 07:20:10','published',0,'2025-11-16','2025-11-14 15:52:15','2025-11-17 07:24:11'),(2,3,17,4,NULL,NULL,NULL,NULL,'pending',0,'2025-11-21','2025-11-14 19:56:37','2025-11-14 19:56:37'),(3,4,19,18,NULL,NULL,NULL,NULL,'pending',0,'2025-11-24','2025-11-15 16:47:18','2025-11-15 16:47:18'),(4,5,16,29,NULL,NULL,NULL,NULL,'published',1,'2025-11-30','2025-11-17 08:21:46','2025-11-17 09:40:32'),(5,6,16,4,4,'Good property honestly','It was a good property','2025-11-17 09:39:47','pending',0,'2025-11-16','2025-11-17 09:33:15','2025-11-17 09:39:47'),(6,7,15,32,4,'Good property','It was a very good  experience','2025-11-17 15:59:11','published',0,'2025-11-16','2025-11-17 15:55:22','2025-11-17 16:00:09');
/*!40000 ALTER TABLE `booking_reviews` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bookings`
--

DROP TABLE IF EXISTS `bookings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bookings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `property_id` int NOT NULL,
  `guest_id` int NOT NULL,
  `host_id` int NOT NULL,
  `check_in_date` date NOT NULL,
  `check_out_date` date NOT NULL,
  `total_guests` int NOT NULL,
  `total_price` decimal(12,2) NOT NULL,
  `currency` varchar(3) COLLATE utf8mb4_unicode_ci DEFAULT 'USD',
  `status` enum('pending','confirmed','rejected','cancelled','completed') COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_property` (`property_id`),
  KEY `idx_guest` (`guest_id`),
  KEY `idx_host` (`host_id`),
  KEY `idx_status` (`status`),
  KEY `idx_dates` (`check_in_date`,`check_out_date`),
  CONSTRAINT `bookings_ibfk_1` FOREIGN KEY (`property_id`) REFERENCES `properties` (`id`) ON DELETE CASCADE,
  CONSTRAINT `bookings_ibfk_2` FOREIGN KEY (`guest_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `bookings_ibfk_3` FOREIGN KEY (`host_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bookings`
--

LOCK TABLES `bookings` WRITE;
/*!40000 ALTER TABLE `bookings` DISABLE KEYS */;
INSERT INTO `bookings` VALUES (2,14,16,4,'2025-11-16','2025-11-16',7,70.00,'USD','confirmed','2025-11-14 15:52:15','2025-11-17 07:12:10'),(3,15,17,4,'2025-11-16','2025-11-20',4,80.00,'USD','confirmed','2025-11-14 19:56:37','2025-11-14 19:57:33'),(4,16,19,18,'2025-11-16','2025-11-23',6,70.00,'USD','confirmed','2025-11-15 16:47:18','2025-11-15 16:48:23'),(5,20,16,29,'2025-11-21','2025-11-29',3,160.00,'USD','pending','2025-11-17 08:21:46','2025-11-17 08:21:46'),(6,13,16,4,'2025-11-20','2025-11-16',5,3.00,'USD','confirmed','2025-11-17 09:33:15','2025-11-17 09:38:40'),(7,21,15,32,'2025-11-19','2025-11-16',5,100.00,'USD','confirmed','2025-11-17 15:55:22','2025-11-17 15:58:11');
/*!40000 ALTER TABLE `bookings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `events`
--

DROP TABLE IF EXISTS `events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `events` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT 'Unique event ID',
  `event_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Name of the event',
  `description` text COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Detailed description of the event',
  `event_type` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Type of event (conference, workshop, networking, etc)',
  `event_date` datetime NOT NULL COMMENT 'Date and time of the event',
  `location` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Name/address of the location',
  `location_latitude` decimal(10,8) NOT NULL COMMENT 'Latitude of the event location',
  `location_longitude` decimal(11,8) NOT NULL COMMENT 'Longitude of the event location',
  `event_image` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'URL to the event image',
  `image_file_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Original file name of uploaded image',
  `max_attendees` int DEFAULT NULL COMMENT 'Maximum number of attendees (null = unlimited)',
  `current_attendees` int DEFAULT '0' COMMENT 'Current number of registered attendees',
  `status` enum('draft','published','cancelled','completed') COLLATE utf8mb4_unicode_ci DEFAULT 'draft' COMMENT 'Status of the event',
  `created_by_admin_id` int NOT NULL COMMENT 'Admin who created the event',
  `updated_by_admin_id` int DEFAULT NULL COMMENT 'Admin who last updated the event',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Event creation timestamp',
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
  PRIMARY KEY (`id`),
  KEY `updated_by_admin_id` (`updated_by_admin_id`),
  KEY `idx_event_date` (`event_date`),
  KEY `idx_event_type` (`event_type`),
  KEY `idx_status` (`status`),
  KEY `idx_created_by` (`created_by_admin_id`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `events_ibfk_1` FOREIGN KEY (`created_by_admin_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT,
  CONSTRAINT `events_ibfk_2` FOREIGN KEY (`updated_by_admin_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Stores event information including location, date, and details';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `events`
--

LOCK TABLES `events` WRITE;
/*!40000 ALTER TABLE `events` DISABLE KEYS */;
INSERT INTO `events` VALUES (8,'Travis Scott','its a good event','workshop','2025-11-30 02:38:00','Jamshedpur',22.81045136,86.19787216,'uploads/events/event_1763358128_691ab5b0bdd24.png','2025-04-15_20.20.32.png',NULL,0,'published',1,1,'2025-11-16 21:09:26','2025-11-17 05:42:08'),(9,'Travis Scott 2','Its a good eventIts a good eventIts a good eventIts a good eventIts a good eventIts a good eventIts a good eventIts a good eventIts a good eventIts a good eventIts a good eventIts a good eventIts a good eventIts a good eventIts a good event','seminar','2025-12-12 12:20:00','goa',15.30045430,74.08551340,'uploads/events/event_1763358242_691ab6224e1a0.jpg','1519403 - Copy.jpg',NULL,0,'published',1,1,'2025-11-17 05:44:02','2025-11-17 09:37:32');
/*!40000 ALTER TABLE `events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `guest_details`
--

DROP TABLE IF EXISTS `guest_details`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `guest_details` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `address` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `city` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `pin_code` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `country` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `bio` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_city` (`city`),
  KEY `idx_country` (`country`),
  CONSTRAINT `guest_details_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `guest_details`
--

LOCK TABLES `guest_details` WRITE;
/*!40000 ALTER TABLE `guest_details` DISABLE KEYS */;
INSERT INTO `guest_details` VALUES (7,15,'abc229@gmail.com','9942868093','Qr 229/2/4 Road no 4','Jamshedpur','831013','India','I am the Top G','2025-11-14 13:10:54','2025-11-14 13:11:22'),(8,16,'abc230@gmail.com','07488991572','Qr 229/2/4 Road no 4','Jamshedpur','831013','India','am better','2025-11-14 13:22:24','2025-11-14 13:23:28'),(9,17,'abc231@gmail.com','8239046735','Opposite of adharshila tower','Jamshedpur','831013','India','I am a good boi','2025-11-14 19:55:12','2025-11-14 19:55:42'),(10,19,'ayush234@gmail.com','07488991572','Qr 229/2/4 Road no 4','Jamshedpur','831013','India','','2025-11-15 16:43:29','2025-11-15 16:43:56');
/*!40000 ALTER TABLE `guest_details` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `host_packages`
--

DROP TABLE IF EXISTS `host_packages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `host_packages` (
  `id` int NOT NULL AUTO_INCREMENT COMMENT 'Unique package record ID',
  `host_id` int NOT NULL COMMENT 'Reference to host user ID',
  `package_type` enum('basic','premium') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'basic',
  `package_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Display name: Basic Package or Premium Package',
  `is_paid` tinyint(1) NOT NULL DEFAULT '0' COMMENT 'Payment status: 1=Paid, 0=Pending or Free Trial',
  `transaction_id` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Payment gateway transaction ID for future reference',
  `payment_method` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Payment method used (credit_card, paypal, etc)',
  `payment_date` datetime DEFAULT NULL COMMENT 'When payment was made',
  `price` decimal(10,2) NOT NULL DEFAULT '29.00' COMMENT 'Price of the package at time of signup',
  `billing_cycle` enum('one-time') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'one-time',
  `expiry_date` datetime DEFAULT NULL COMMENT 'When the package access expires (1 year from purchase)',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Record creation timestamp',
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Last update timestamp',
  `notes` text COLLATE utf8mb4_unicode_ci COMMENT 'Additional notes about the transaction',
  PRIMARY KEY (`id`),
  UNIQUE KEY `host_id` (`host_id`),
  KEY `idx_host_id` (`host_id`),
  KEY `idx_package_type` (`package_type`),
  KEY `idx_is_paid` (`is_paid`),
  KEY `idx_created_at` (`created_at`),
  CONSTRAINT `host_packages_ibfk_1` FOREIGN KEY (`host_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Stores hosting package information and payment details for each host';
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `host_packages`
--

LOCK TABLES `host_packages` WRITE;
/*!40000 ALTER TABLE `host_packages` DISABLE KEYS */;
INSERT INTO `host_packages` VALUES (3,27,'basic','Basic Package',1,'TXN1763313558152DZXTNTZW1','credit_card','2025-11-16 18:19:18',29.00,'one-time','2026-11-16 18:19:18','2025-11-16 16:55:39','2025-11-16 17:19:18','Account created via registration. Payment pending. User can upgrade or pay later.'),(4,16,'basic','Basic Package',1,'TXN17633646543310IHEY5N2S','credit_card','2025-11-17 08:30:54',29.00,'one-time','2026-11-17 08:30:54','2025-11-17 07:30:09','2025-11-17 07:30:54','Account created via registration. Payment received via credit_card. Card ending in 2222.'),(5,29,'basic','Basic Package',1,'TXN1763365864648CF72WEKOT','credit_card','2025-11-17 08:51:04',29.00,'one-time','2026-11-17 08:51:04','2025-11-17 07:39:24','2025-11-17 07:51:04','Account created via registration. Payment pending. User can upgrade or pay later.'),(6,4,'basic','Basic Package',0,NULL,NULL,NULL,29.00,'one-time','2026-11-17 10:26:12','2025-11-17 09:26:12','2025-11-17 09:26:12','Account created via registration. Payment pending. User can upgrade or pay later.'),(7,31,'basic','0',1,NULL,NULL,'2025-11-17 15:35:31',29.00,'one-time','2026-11-17 15:24:09','2025-11-17 14:24:09','2025-11-17 14:35:31',''),(9,32,'basic','0',1,NULL,NULL,'2025-11-17 16:42:09',29.00,'one-time','2026-11-17 16:40:22','2025-11-17 15:40:22','2025-11-17 15:42:09','Done');
/*!40000 ALTER TABLE `host_packages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nearby_landmarks`
--

DROP TABLE IF EXISTS `nearby_landmarks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `nearby_landmarks` (
  `id` int NOT NULL AUTO_INCREMENT,
  `property_id` int NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `distance` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `icon_type` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `landmark_order` int DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_property` (`property_id`),
  KEY `idx_order` (`landmark_order`),
  CONSTRAINT `nearby_landmarks_ibfk_1` FOREIGN KEY (`property_id`) REFERENCES `properties` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nearby_landmarks`
--

LOCK TABLES `nearby_landmarks` WRITE;
/*!40000 ALTER TABLE `nearby_landmarks` DISABLE KEYS */;
INSERT INTO `nearby_landmarks` VALUES (1,13,'ahahah','2 from property','2','fas fa-shopping-bag',1,'2025-11-13 12:08:59'),(2,13,'qf21 f12f 21','3 from property','3','fas fa-shopping-bag',2,'2025-11-13 12:08:59'),(3,13,'hey','','20m','location',3,'2025-11-13 12:38:34');
/*!40000 ALTER TABLE `nearby_landmarks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `properties`
--

DROP TABLE IF EXISTS `properties`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `properties` (
  `id` int NOT NULL AUTO_INCREMENT,
  `host_id` int NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `house_rules` text COLLATE utf8mb4_unicode_ci,
  `property_type` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('draft','pending','approved','rejected') COLLATE utf8mb4_unicode_ci DEFAULT 'draft',
  `rejection_reason` text COLLATE utf8mb4_unicode_ci,
  `approved_by_admin_id` int DEFAULT NULL,
  `approved_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_host` (`host_id`),
  KEY `idx_status` (`status`),
  KEY `idx_created` (`created_at`),
  KEY `approved_by_admin_id` (`approved_by_admin_id`),
  CONSTRAINT `properties_ibfk_1` FOREIGN KEY (`host_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `properties_ibfk_2` FOREIGN KEY (`approved_by_admin_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `properties`
--

LOCK TABLES `properties` WRITE;
/*!40000 ALTER TABLE `properties` DISABLE KEYS */;
INSERT INTO `properties` VALUES (13,4,'21421421','21r12 r21 its ok nowwww','r 21rn21jkn r21nr jk12r 12','bungalow','approved',NULL,1,'2025-11-13 16:30:28','2025-11-13 12:08:58','2025-11-17 09:30:40'),(14,4,'Beach Villa','Its a beach villa what do you  expect','nothing','Villa','approved',NULL,1,'2025-11-14 09:10:14','2025-11-14 09:09:49','2025-11-14 09:10:14'),(15,4,'kanak villa','its kanak  villa made out of gold','No smoking, No drinking','Townhouse','approved',NULL,1,'2025-11-14 19:52:33','2025-11-14 19:51:51','2025-11-14 19:52:33'),(16,18,'Ayush villa','Its a very good property','No Smoking, No Drinking','Bungalow','approved',NULL,1,'2025-11-15 16:40:42','2025-11-15 16:39:52','2025-11-15 16:40:42'),(20,29,'Canoe Cove on the Beach Villa','In the 1950’s, Kingston attorney Clinton Hart happened onto this remarkable 3-acre waterfront location, bought it and built a simple beach cottage for his family. Through four generations, Canoe Cove has been their beloved family home. In 2015 Hart’s grandson replaced the worn cottage with a new sort of architecture, straightforward, uncomplicated and loaded with thoughtful comforts and essentials to','Children Allowed\nNo smoking\nNo pets\nNo parties/events','','approved',NULL,1,'2025-11-17 08:02:45','2025-11-17 08:01:56','2025-11-17 08:03:47'),(21,32,'Bungalow Villa','This 1 bedroom, 1 bath retreat is the perfect getaway for a couple. Located on Harbour Key it features all the amenities needed to enjoy your time at the beach.\n\nAn open floor plan with a fully equipped kitchen, coffee bar, dining area for 4 and spacious living room with a Smart TV. There is a day bed with a trundle in the living room which allows the house to sleep 4.','No Smoking, Children Allowed','Bungalow','approved',NULL,1,'2025-11-17 15:50:34','2025-11-17 15:48:48','2025-11-17 15:50:34');
/*!40000 ALTER TABLE `properties` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `property_amenities`
--

DROP TABLE IF EXISTS `property_amenities`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `property_amenities` (
  `id` int NOT NULL AUTO_INCREMENT,
  `property_id` int NOT NULL,
  `amenity_id` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_property_amenity` (`property_id`,`amenity_id`),
  KEY `idx_property` (`property_id`),
  KEY `idx_amenity` (`amenity_id`),
  CONSTRAINT `property_amenities_ibfk_1` FOREIGN KEY (`property_id`) REFERENCES `properties` (`id`) ON DELETE CASCADE,
  CONSTRAINT `property_amenities_ibfk_2` FOREIGN KEY (`amenity_id`) REFERENCES `amenities` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=56 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `property_amenities`
--

LOCK TABLES `property_amenities` WRITE;
/*!40000 ALTER TABLE `property_amenities` DISABLE KEYS */;
INSERT INTO `property_amenities` VALUES (1,13,1,'2025-11-13 12:08:58'),(2,13,2,'2025-11-13 12:08:58'),(3,13,3,'2025-11-13 12:08:58'),(4,13,6,'2025-11-13 12:08:58'),(5,13,7,'2025-11-13 12:08:58'),(6,13,8,'2025-11-13 12:08:59'),(8,13,13,'2025-11-13 12:08:59'),(9,13,5,'2025-11-13 13:55:54'),(10,14,2,'2025-11-14 09:09:50'),(11,14,3,'2025-11-14 09:09:50'),(12,14,4,'2025-11-14 09:09:50'),(13,14,5,'2025-11-14 09:09:50'),(14,14,6,'2025-11-14 09:09:50'),(15,14,8,'2025-11-14 09:09:50'),(16,14,11,'2025-11-14 09:09:50'),(17,14,12,'2025-11-14 09:09:50'),(18,14,13,'2025-11-14 09:09:50'),(19,14,14,'2025-11-14 09:09:50'),(20,15,2,'2025-11-14 19:51:51'),(21,15,3,'2025-11-14 19:51:51'),(22,15,4,'2025-11-14 19:51:51'),(23,15,5,'2025-11-14 19:51:51'),(24,15,6,'2025-11-14 19:51:51'),(25,15,9,'2025-11-14 19:51:51'),(26,15,12,'2025-11-14 19:51:51'),(27,15,13,'2025-11-14 19:51:51'),(28,15,14,'2025-11-14 19:51:51'),(29,16,1,'2025-11-15 16:39:52'),(30,16,2,'2025-11-15 16:39:52'),(31,16,3,'2025-11-15 16:39:52'),(32,16,4,'2025-11-15 16:39:52'),(33,16,10,'2025-11-15 16:39:52'),(34,16,11,'2025-11-15 16:39:52'),(35,16,12,'2025-11-15 16:39:52'),(46,20,5,'2025-11-17 08:01:56'),(47,20,6,'2025-11-17 08:01:57'),(48,20,12,'2025-11-17 08:01:57'),(49,20,13,'2025-11-17 08:01:57'),(50,20,14,'2025-11-17 08:01:57'),(51,21,1,'2025-11-17 15:48:48'),(52,21,2,'2025-11-17 15:48:48'),(53,21,10,'2025-11-17 15:48:48'),(54,21,11,'2025-11-17 15:48:48'),(55,21,12,'2025-11-17 15:48:48');
/*!40000 ALTER TABLE `property_amenities` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `property_details`
--

DROP TABLE IF EXISTS `property_details`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `property_details` (
  `id` int NOT NULL AUTO_INCREMENT,
  `property_id` int NOT NULL,
  `bedrooms` int DEFAULT '1',
  `bathrooms` int DEFAULT '1',
  `guests_max` int DEFAULT '1',
  `property_type` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `location_city` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `location_address` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `location_description` text COLLATE utf8mb4_unicode_ci,
  `location_latitude` decimal(10,8) DEFAULT NULL,
  `location_longitude` decimal(11,8) DEFAULT NULL,
  `check_in_time` time DEFAULT '14:00:00',
  `check_out_time` time DEFAULT '11:00:00',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `property_id` (`property_id`),
  KEY `idx_property` (`property_id`),
  KEY `idx_city` (`location_city`),
  CONSTRAINT `property_details_ibfk_1` FOREIGN KEY (`property_id`) REFERENCES `properties` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `property_details`
--

LOCK TABLES `property_details` WRITE;
/*!40000 ALTER TABLE `property_details` DISABLE KEYS */;
INSERT INTO `property_details` VALUES (8,13,3,2,12,'House','Jamshedpur','qr 229/2/4, Road no 4, Adityapur-2 Jamshedpur','214124 214 21 4214 124',22.91579773,85.27587891,'14:00:00','14:03:00','2025-11-13 12:08:58','2025-11-13 12:55:24'),(9,14,2,2,12,'Villa','Ranchi','qr 229/2/4, Road no 4, Adityapur-2 Jamshedpur','Its a good locaiton honestly',23.37925181,85.31759262,'14:00:00','17:00:00','2025-11-14 09:09:49','2025-11-14 09:12:06'),(10,15,2,2,4,'Townhouse','Goa','Goa goa goa','Beach area very good area',15.32497621,74.14947510,'14:00:00','11:00:00','2025-11-14 19:51:51','2025-11-14 19:51:51'),(11,16,2,2,6,'Bungalow','Bhubaneshwar','qr 229/2/4, Road no 4, Adityapur-2 Jamshedpur','This is a good address',20.28272012,85.80287724,'14:00:00','11:00:00','2025-11-15 16:39:52','2025-11-15 16:39:52'),(15,20,2,2,6,'Villa','Goa','Goa, India','Villas in Jamaica can make the dream of a Jamaica villa vacation a reality in the sun-soaked tropical paradise we call home.Villas in Jamaica…',15.30045430,74.08551340,'14:00:00','11:00:00','2025-11-17 08:01:56','2025-11-17 08:01:56'),(16,21,2,2,6,'Bungalow','751001','Bhubaneswar, Bhubaneswar Municipal Corporation, Bhubaneswar (M.Corp.), Khordha, Odisha, 751001, Indi','Guests loved the peaceful location with extraordinary views, well-equipped kitchen, and cozy accommodations. Perfect for a relaxing getaway with stunning sunrises and sunsets.',20.28083635,85.82777023,'14:00:00','11:00:00','2025-11-17 15:48:48','2025-11-17 15:48:48');
/*!40000 ALTER TABLE `property_details` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `property_highlights`
--

DROP TABLE IF EXISTS `property_highlights`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `property_highlights` (
  `id` int NOT NULL AUTO_INCREMENT,
  `property_id` int NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `icon_type` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `highlight_order` int DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_property` (`property_id`),
  KEY `idx_order` (`highlight_order`),
  CONSTRAINT `property_highlights_ibfk_1` FOREIGN KEY (`property_id`) REFERENCES `properties` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `property_highlights`
--

LOCK TABLES `property_highlights` WRITE;
/*!40000 ALTER TABLE `property_highlights` DISABLE KEYS */;
INSERT INTO `property_highlights` VALUES (2,13,'pool','pool','fas fa-star',1,'2025-11-13 12:08:59'),(3,14,'Pool','We have a pool too','fas fa-star',1,'2025-11-14 09:09:50'),(4,15,'Rooftop Kitchen','It ahs a rooftop Kitchen','fas fa-star',1,'2025-11-14 19:51:52'),(5,15,'Pool','Private Pool','fas fa-lightning',2,'2025-11-14 19:51:52'),(6,16,'Pool','We Have a Private Pool','fas fa-star',1,'2025-11-15 16:39:52'),(7,20,'Private Pool','We have a private Pool','fas fa-star',1,'2025-11-17 08:01:57'),(8,21,'Private Pool','A giant swimming pool','fas fa-star',1,'2025-11-17 15:48:48');
/*!40000 ALTER TABLE `property_highlights` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `property_images`
--

DROP TABLE IF EXISTS `property_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `property_images` (
  `id` int NOT NULL AUTO_INCREMENT,
  `property_id` int NOT NULL,
  `image_url` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `alt_text` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `image_order` int DEFAULT '0',
  `is_primary` int DEFAULT '0',
  `file_size` int DEFAULT NULL,
  `mime_type` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `uploaded_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_property` (`property_id`),
  KEY `idx_order` (`image_order`),
  KEY `idx_primary` (`is_primary`),
  CONSTRAINT `property_images_ibfk_1` FOREIGN KEY (`property_id`) REFERENCES `properties` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=62 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `property_images`
--

LOCK TABLES `property_images` WRITE;
/*!40000 ALTER TABLE `property_images` DISABLE KEYS */;
INSERT INTO `property_images` VALUES (1,13,'uploads/properties/property_13_1763035738_3800.png','property_13_1763035738_3800.png','',1,0,NULL,NULL,'2025-11-13 12:08:58'),(2,13,'uploads/properties/property_13_1763035738_9316.jpg','property_13_1763035738_9316.jpg','',2,0,NULL,NULL,'2025-11-13 12:08:58'),(3,13,'uploads/properties/property_13_1763037479_3494.png','property_13_1763037479_3494.png','',3,0,NULL,NULL,'2025-11-13 12:37:59'),(4,13,'uploads/properties/property_13_1763054816_5411.png','property_13_1763054816_5411.png','',4,0,NULL,NULL,'2025-11-13 17:26:56'),(5,14,'uploads/properties/property_14_1763111389_8499.jpg','property_14_1763111389_8499.jpg','',1,0,NULL,NULL,'2025-11-14 09:09:49'),(6,14,'uploads/properties/property_14_1763111389_5925.png','property_14_1763111389_5925.png','',2,0,NULL,NULL,'2025-11-14 09:09:49'),(7,14,'uploads/properties/property_14_1763111389_8299.png','property_14_1763111389_8299.png','',3,0,NULL,NULL,'2025-11-14 09:09:50'),(8,14,'uploads/properties/property_14_1763111390_5085.jpg','property_14_1763111390_5085.jpg','',4,0,NULL,NULL,'2025-11-14 09:09:50'),(9,14,'uploads/properties/property_14_1763112661_2836.png','property_14_1763112661_2836.png','',5,0,NULL,NULL,'2025-11-14 09:31:01'),(10,14,'uploads/properties/property_14_1763112661_9909.png','property_14_1763112661_9909.png','',6,0,NULL,NULL,'2025-11-14 09:31:01'),(11,14,'uploads/properties/property_14_1763112661_2625.png','property_14_1763112661_2625.png','',7,0,NULL,NULL,'2025-11-14 09:31:01'),(12,14,'uploads/properties/property_14_1763112661_4965.jpg','property_14_1763112661_4965.jpg','',8,0,NULL,NULL,'2025-11-14 09:31:01'),(13,14,'uploads/properties/property_14_1763112661_8526.jpg','property_14_1763112661_8526.jpg','',9,0,NULL,NULL,'2025-11-14 09:31:01'),(14,15,'uploads/properties/property_15_1763149911_1857.png','property_15_1763149911_1857.png','',1,0,NULL,NULL,'2025-11-14 19:51:51'),(15,15,'uploads/properties/property_15_1763149911_8253.jpg','property_15_1763149911_8253.jpg','',2,0,NULL,NULL,'2025-11-14 19:51:51'),(16,15,'uploads/properties/property_15_1763149911_4111.jpg','property_15_1763149911_4111.jpg','',3,0,NULL,NULL,'2025-11-14 19:51:51'),(17,15,'uploads/properties/property_15_1763149911_7793.jpg','property_15_1763149911_7793.jpg','',4,0,NULL,NULL,'2025-11-14 19:51:51'),(18,15,'uploads/properties/property_15_1763149911_9044.png','property_15_1763149911_9044.png','',5,0,NULL,NULL,'2025-11-14 19:51:51'),(19,15,'uploads/properties/property_15_1763149911_9110.png','property_15_1763149911_9110.png','',6,0,NULL,NULL,'2025-11-14 19:51:51'),(20,15,'uploads/properties/property_15_1763149911_4384.png','property_15_1763149911_4384.png','',7,0,NULL,NULL,'2025-11-14 19:51:51'),(21,16,'uploads/properties/property_16_1763224792_4873.jpg','property_16_1763224792_4873.jpg','',1,0,NULL,NULL,'2025-11-15 16:39:52'),(22,16,'uploads/properties/property_16_1763224792_5622.png','property_16_1763224792_5622.png','',2,0,NULL,NULL,'2025-11-15 16:39:52'),(23,16,'uploads/properties/property_16_1763224792_7037.png','property_16_1763224792_7037.png','',3,0,NULL,NULL,'2025-11-15 16:39:52'),(24,16,'uploads/properties/property_16_1763224792_8075.jpg','property_16_1763224792_8075.jpg','',4,0,NULL,NULL,'2025-11-15 16:39:52'),(49,20,'uploads/properties/property_20_1763366516_6776.jpg','property_20_1763366516_6776.jpg','',1,0,NULL,NULL,'2025-11-17 08:01:56'),(50,20,'uploads/properties/property_20_1763366516_3333.jpg','property_20_1763366516_3333.jpg','',2,0,NULL,NULL,'2025-11-17 08:01:56'),(51,20,'uploads/properties/property_20_1763366516_7785.jpg','property_20_1763366516_7785.jpg','',3,0,NULL,NULL,'2025-11-17 08:01:56'),(52,20,'uploads/properties/property_20_1763366516_8928.jpg','property_20_1763366516_8928.jpg','',4,0,NULL,NULL,'2025-11-17 08:01:56'),(53,20,'uploads/properties/property_20_1763366516_8289.jpg','property_20_1763366516_8289.jpg','',5,0,NULL,NULL,'2025-11-17 08:01:56'),(54,20,'uploads/properties/property_20_1763366516_4682.jpg','property_20_1763366516_4682.jpg','',6,0,NULL,NULL,'2025-11-17 08:01:56'),(55,20,'uploads/properties/property_20_1763366516_1876.jpg','property_20_1763366516_1876.jpg','',7,0,NULL,NULL,'2025-11-17 08:01:56'),(56,21,'uploads/properties/property_21_1763394528_6965.jpg','property_21_1763394528_6965.jpg','',1,0,NULL,NULL,'2025-11-17 15:48:48'),(57,21,'uploads/properties/property_21_1763394528_1052.jpg','property_21_1763394528_1052.jpg','',2,0,NULL,NULL,'2025-11-17 15:48:48'),(58,21,'uploads/properties/property_21_1763394528_7228.jpg','property_21_1763394528_7228.jpg','',3,0,NULL,NULL,'2025-11-17 15:48:48'),(59,21,'uploads/properties/property_21_1763394528_1967.jpg','property_21_1763394528_1967.jpg','',4,0,NULL,NULL,'2025-11-17 15:48:48'),(60,21,'uploads/properties/property_21_1763394528_6596.jpg','property_21_1763394528_6596.jpg','',5,0,NULL,NULL,'2025-11-17 15:48:48'),(61,21,'uploads/properties/property_21_1763394528_4415.jpg','property_21_1763394528_4415.jpg','',6,0,NULL,NULL,'2025-11-17 15:48:48');
/*!40000 ALTER TABLE `property_images` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `property_pricing`
--

DROP TABLE IF EXISTS `property_pricing`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `property_pricing` (
  `id` int NOT NULL AUTO_INCREMENT,
  `property_id` int NOT NULL,
  `base_price` decimal(10,2) NOT NULL DEFAULT '0.00',
  `currency` varchar(3) COLLATE utf8mb4_unicode_ci DEFAULT 'USD',
  `weekly_discount` decimal(5,2) DEFAULT '0.00',
  `monthly_discount` decimal(5,2) DEFAULT '0.00',
  `cancellation_policy` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT 'flexible',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `property_id` (`property_id`),
  KEY `idx_property` (`property_id`),
  CONSTRAINT `property_pricing_ibfk_1` FOREIGN KEY (`property_id`) REFERENCES `properties` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `property_pricing`
--

LOCK TABLES `property_pricing` WRITE;
/*!40000 ALTER TABLE `property_pricing` DISABLE KEYS */;
INSERT INTO `property_pricing` VALUES (7,13,3.00,'USD',0.00,0.00,'flexible','2025-11-13 12:08:58','2025-11-13 12:39:08'),(8,14,10.00,'USD',0.00,0.00,'strict','2025-11-14 09:09:49','2025-11-14 09:09:49'),(9,15,20.00,'USD',0.00,0.00,'moderate','2025-11-14 19:51:51','2025-11-14 19:51:51'),(10,16,10.00,'USD',0.00,0.00,'moderate','2025-11-15 16:39:52','2025-11-15 16:39:52'),(14,20,20.00,'USD',0.00,0.00,'moderate','2025-11-17 08:01:56','2025-11-17 08:01:56'),(15,21,50.00,'USD',0.00,0.00,'non-refundable','2025-11-17 15:48:48','2025-11-17 15:48:48');
/*!40000 ALTER TABLE `property_pricing` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `property_reviews`
--

DROP TABLE IF EXISTS `property_reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `property_reviews` (
  `id` int NOT NULL AUTO_INCREMENT,
  `property_id` int NOT NULL,
  `guest_id` int NOT NULL,
  `guest_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `rating` int NOT NULL,
  `comment` text COLLATE utf8mb4_unicode_ci,
  `status` enum('pending','approved','rejected') COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_property` (`property_id`),
  KEY `idx_guest` (`guest_id`),
  KEY `idx_status` (`status`),
  CONSTRAINT `property_reviews_ibfk_1` FOREIGN KEY (`property_id`) REFERENCES `properties` (`id`) ON DELETE CASCADE,
  CONSTRAINT `property_reviews_ibfk_2` FOREIGN KEY (`guest_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `property_reviews_chk_1` CHECK (((`rating` >= 1) and (`rating` <= 5)))
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `property_reviews`
--

LOCK TABLES `property_reviews` WRITE;
/*!40000 ALTER TABLE `property_reviews` DISABLE KEYS */;
INSERT INTO `property_reviews` VALUES (6,13,0,'himadri2cd',2,'hahaha','rejected','2025-11-13 16:56:21','2025-11-13 16:59:45'),(7,13,0,'cel',5,'aaaa','approved','2025-11-13 17:24:27','2025-11-13 17:24:47'),(8,13,0,'cleo',5,'21e4213 1','approved','2025-11-13 17:24:34','2025-11-13 17:24:49'),(9,14,16,'OM',1,'NIce hotel','approved','2025-11-17 07:20:10','2025-11-17 07:21:09'),(10,13,16,'OM',4,'It was a good property','approved','2025-11-17 09:39:47','2025-11-17 09:40:32'),(11,21,15,'Propleyer',4,'It was a very good  experience','approved','2025-11-17 15:59:11','2025-11-17 16:00:09');
/*!40000 ALTER TABLE `property_reviews` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `saved_properties`
--

DROP TABLE IF EXISTS `saved_properties`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `saved_properties` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `property_id` int NOT NULL,
  `saved_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_save` (`user_id`,`property_id`),
  KEY `idx_user_id` (`user_id`),
  KEY `idx_property_id` (`property_id`),
  KEY `idx_saved_at` (`saved_at`),
  CONSTRAINT `saved_properties_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  CONSTRAINT `saved_properties_ibfk_2` FOREIGN KEY (`property_id`) REFERENCES `properties` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=40 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `saved_properties`
--

LOCK TABLES `saved_properties` WRITE;
/*!40000 ALTER TABLE `saved_properties` DISABLE KEYS */;
/*!40000 ALTER TABLE `saved_properties` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `full_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `role` enum('host','guest','admin') COLLATE utf8mb4_unicode_ci DEFAULT 'guest',
  `current_package` enum('basic','premium') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `profile_image` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_verified` int DEFAULT '0',
  `otp` varchar(6) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `otp_created_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_email` (`email`),
  KEY `idx_role` (`role`),
  KEY `idx_verified` (`is_verified`)
) ENGINE=InnoDB AUTO_INCREMENT=33 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (0,'host@mail.com','','Host','','guest','basic','',1,NULL,NULL,'2025-11-13 16:55:58','2025-11-16 16:41:18'),(1,'admin@relyonus.com','$2y$10$L1udErv5r67dajKVjp0eXeiQoBy97Og5NrfvhCfsa.pNsRGDZTXL.','Admin User',NULL,'admin',NULL,'',1,NULL,NULL,'2025-11-12 16:40:20','2025-11-13 16:56:01'),(4,'hsg090907.jsr@gmail.com','$2y$10$L1udErv5r67dajKVjp0eXeiQoBy97Og5NrfvhCfsa.pNsRGDZTXL.','Himadri Shekhar','+919942868093','host','basic','',1,NULL,'2025-11-14 13:06:30','2025-11-13 09:38:55','2025-11-17 09:26:12'),(15,'abc229@gmail.com','$2y$10$k569DN0y6gE.zXpmKlTofuRUjit/ctgDeezXSX8Bj3QRBmHBm9lGi','Propleyer',NULL,'guest',NULL,NULL,1,NULL,NULL,'2025-11-14 13:10:54','2025-11-14 13:11:22'),(16,'abc230@gmail.com','$2y$10$/iymCvitd1jjCRrNyKX2K.nUVvFYQhfy69HxeJX8hAP1A8XOazvzG','OM',NULL,'guest','basic',NULL,1,NULL,NULL,'2025-11-14 13:22:24','2025-11-17 07:30:09'),(17,'abc231@gmail.com','$2y$10$qDCcgec2PMAaYBLuWo3dVOsrS6Wl08RCUIHTDq0fZ28jtDYm0KFq6','sandy',NULL,'guest',NULL,NULL,1,NULL,NULL,'2025-11-14 19:55:12','2025-11-14 19:55:42'),(18,'ayush123@gmail.com','$2y$10$i651xcWUbWAvQg9fVmlCTONxCFzqwE3T0YH4hbIrLdn6yyl6bVQBS','Tanmoy Goswami','+917488991572','host',NULL,NULL,1,'506245','2025-11-15 16:33:43','2025-11-15 16:33:43','2025-11-16 15:25:40'),(19,'ayush234@gmail.com','$2y$10$Sd7Ej1w6YpjMtIBL9Cz.UOd5F9nv8yVSac6dzZdFqvGF4kwRYdH6y','ayush',NULL,'guest',NULL,NULL,1,NULL,NULL,'2025-11-15 16:43:29','2025-11-15 16:43:56'),(27,'cde111@gmail.com','$2y$10$7/QK90p7Yf8VWTfmAoMxPuyniGKWDy8d.7Sp8FGTJTtUva/hYV7o6','Tanmoy Goswami','+917488991572','host','basic',NULL,1,NULL,NULL,'2025-11-16 16:55:18','2025-11-16 16:57:44'),(28,'test123@gmail.com','$2y$10$nGrss1kFCTZ6fLDJ5UJ65uVjaQ8ZaJT1W0uwUyReFOhH.Xyz/6LSm','Tanmoy Goswami','+917488991572','host',NULL,NULL,1,NULL,NULL,'2025-11-17 07:29:30','2025-11-17 07:30:24'),(29,'himadri123@gmail.com','$2y$10$TNLigSJpF6.0LKCsjyqcDOSSEcy.DpC7Ju0WtPN3V8fKKi7bGghQC','John Smith','+91 6204675623','host','basic',NULL,1,NULL,NULL,'2025-11-17 07:38:36','2025-11-17 07:40:12'),(30,'abc12345@gmail.com','$2y$10$QriM0CdIpNUEA751vVR3C.IOO3kDd5hwCuORBIO/KvJU2Om.2Yd7G','John Smith','+919942868093','host',NULL,NULL,1,NULL,NULL,'2025-11-17 09:25:02','2025-11-17 09:26:52'),(31,'abc159753@gmail.com','$2y$10$Gx1ncrMJNKo0awY6n8lXjOfOejvjr9XAewACcJcXpsiE2cRtrp6sG','Tanmoy Goswami','+917488991572','host','basic',NULL,1,NULL,NULL,'2025-11-17 14:23:39','2025-11-17 14:24:20'),(32,'test159@gmail.com','$2y$10$Yg09n1adWjVzfzW2FPE0a.FmX0u/Zvhx26Do..soc8MjgiU1lllOm','Taylor','+917488991572','host','basic',NULL,1,NULL,NULL,'2025-11-17 15:39:53','2025-11-17 15:40:49');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `wishlist_properties`
--

DROP TABLE IF EXISTS `wishlist_properties`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `wishlist_properties` (
  `id` int NOT NULL AUTO_INCREMENT,
  `wishlist_id` int NOT NULL,
  `property_id` int NOT NULL,
  `added_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_property_per_wishlist` (`wishlist_id`,`property_id`),
  KEY `idx_wishlist_id` (`wishlist_id`),
  KEY `idx_property_id` (`property_id`),
  CONSTRAINT `wishlist_properties_ibfk_1` FOREIGN KEY (`wishlist_id`) REFERENCES `wishlists` (`id`) ON DELETE CASCADE,
  CONSTRAINT `wishlist_properties_ibfk_2` FOREIGN KEY (`property_id`) REFERENCES `properties` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `wishlist_properties`
--

LOCK TABLES `wishlist_properties` WRITE;
/*!40000 ALTER TABLE `wishlist_properties` DISABLE KEYS */;
/*!40000 ALTER TABLE `wishlist_properties` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `wishlists`
--

DROP TABLE IF EXISTS `wishlists`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `wishlists` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `list_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unique_list_name_per_user` (`user_id`,`list_name`),
  KEY `idx_user_id` (`user_id`),
  CONSTRAINT `wishlists_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `guest_details` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `wishlists`
--

LOCK TABLES `wishlists` WRITE;
/*!40000 ALTER TABLE `wishlists` DISABLE KEYS */;
INSERT INTO `wishlists` VALUES (5,15,'My Wishlist','2025-11-18 16:54:01','2025-11-18 16:54:01');
/*!40000 ALTER TABLE `wishlists` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-11-19  0:11:56
