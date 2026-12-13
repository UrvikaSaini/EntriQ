-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: entriq_final
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `admin_notifications`
--

DROP TABLE IF EXISTS `admin_notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admin_notifications` (
  `id` int NOT NULL AUTO_INCREMENT,
  `type` enum('complaint_new','complaint_resolved','parking_assigned','parking_released') COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_admin_notifications_created_at` (`created_at`),
  KEY `idx_admin_notifications_is_read` (`is_read`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admin_notifications`
--

LOCK TABLES `admin_notifications` WRITE;
/*!40000 ALTER TABLE `admin_notifications` DISABLE KEYS */;
INSERT INTO `admin_notifications` VALUES (2,'parking_assigned','Vehicle PB0101010 assigned to parking slot D2.',1,'2026-12-11 05:11:16'),(3,'parking_assigned','Vehicle PB21G1616 assigned to parking slot C3.',1,'2026-12-12 12:05:09'),(4,'parking_released','Vehicle PB21G1616 released from parking slot C3.',1,'2026-12-12 12:05:20'),(5,'parking_assigned','Vehicle 252 assigned to parking slot C3.',1,'2026-12-12 12:06:59'),(6,'parking_released','Vehicle 252 released from parking slot C3.',1,'2026-12-12 12:07:06'),(7,'complaint_new','New complaint submitted by urvika (Flat 203).',1,'2026-12-12 12:10:53'),(8,'complaint_new','New complaint submitted by riddhi (Flat 301).',1,'2026-12-12 12:13:07'),(9,'parking_assigned','Vehicle PB01AA0101 assigned to parking slot D1.',1,'2026-12-12 13:20:32'),(10,'parking_assigned','riddhi\'s vehicle PB02AA0202 assigned to parking slot C4.',1,'2026-12-12 13:24:39'),(11,'parking_released','Vehicle PB01AA0101 released from parking slot D1.',1,'2026-12-12 13:24:59'),(12,'parking_assigned','URVIKA\'s vehicle PB01AA0101 assigned to parking slot D1.',1,'2026-12-12 13:25:18'),(13,'parking_released','Vehicle PB0101010 released from parking slot D2.',1,'2026-12-13 05:12:50'),(14,'complaint_resolved','Complaint from urvika (Flat 203) was marked as resolved.',1,'2026-12-13 05:13:00');
/*!40000 ALTER TABLE `admin_notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `admins`
--

DROP TABLE IF EXISTS `admins`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `admins` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `admins`
--

LOCK TABLES `admins` WRITE;
/*!40000 ALTER TABLE `admins` DISABLE KEYS */;
INSERT INTO `admins` VALUES (1,'Gurleen','gurleen@entriq.com','$2b$12$k.8lH/S8iRiuhuz/lcKTDu5SPQIuBLcvwpVMXOvwEUnI8Dw.8ICt.','2026-12-11 06:53:08');
/*!40000 ALTER TABLE `admins` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `complaints`
--

DROP TABLE IF EXISTS `complaints`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `complaints` (
  `id` int NOT NULL AUTO_INCREMENT,
  `resident_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('Pending','Resolved') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Pending',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `flat_no` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `complaints`
--

LOCK TABLES `complaints` WRITE;
/*!40000 ALTER TABLE `complaints` DISABLE KEYS */;
INSERT INTO `complaints` VALUES (1,'gurleen','electricity cut','General','Resolved','2026-10-25 11:11:40','101'),(2,'RIDHIMA','water logging','General','Resolved','2026-10-25 11:35:49','216'),(3,'riddhi','water supply cut','General','Pending','2026-10-25 11:50:11','712'),(4,'gurleen','garbage collection issue','General','Resolved','2026-12-10 16:52:03','101'),(5,'ARSHDEEP','garbage not collected.','General','Pending','2026-12-11 04:55:36','208'),(6,'urvika','water logging','General','Resolved','2026-12-12 12:10:53','203'),(7,'riddhi','water supply cut','General','Pending','2026-12-12 12:13:07','301');
/*!40000 ALTER TABLE `complaints` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `entry_logs`
--

DROP TABLE IF EXISTS `entry_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `entry_logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `visitor_id` int DEFAULT NULL,
  `entry_time` datetime DEFAULT CURRENT_TIMESTAMP,
  `exit_time` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_entry_visitor` (`visitor_id`),
  CONSTRAINT `fk_entry_visitor` FOREIGN KEY (`visitor_id`) REFERENCES `visitors` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `entry_logs`
--

LOCK TABLES `entry_logs` WRITE;
/*!40000 ALTER TABLE `entry_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `entry_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `guards`
--

DROP TABLE IF EXISTS `guards`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `guards` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
  `guard_code` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_guard_email` (`email`),
  UNIQUE KEY `uq_guard_code` (`guard_code`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `guards`
--

LOCK TABLES `guards` WRITE;
/*!40000 ALTER TABLE `guards` DISABLE KEYS */;
INSERT INTO `guards` VALUES (1,'Nikhil','nikhil@entriq.com','1098765432','Guard_01','$2b$12$LJZH2qtyo0CGOpS2PYb.ROYUYzx6Kcs4ahiMP0IMd9AHKgIi0MVau','2026-12-11 09:51:47');
/*!40000 ALTER TABLE `guards` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notice_read_receipts`
--

DROP TABLE IF EXISTS `notice_read_receipts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notice_read_receipts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `notice_id` int NOT NULL,
  `resident_id` int NOT NULL,
  `read_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_notice_resident_read` (`notice_id`,`resident_id`),
  KEY `fk_receipt_resident` (`resident_id`),
  CONSTRAINT `fk_receipt_notice` FOREIGN KEY (`notice_id`) REFERENCES `notices` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_receipt_resident` FOREIGN KEY (`resident_id`) REFERENCES `resident` (`residentId`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notice_read_receipts`
--

LOCK TABLES `notice_read_receipts` WRITE;
/*!40000 ALTER TABLE `notice_read_receipts` DISABLE KEYS */;
/*!40000 ALTER TABLE `notice_read_receipts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notices`
--

DROP TABLE IF EXISTS `notices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notices` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` enum('General','Maintenance','Event','Urgent') COLLATE utf8mb4_unicode_ci DEFAULT 'General',
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `priority` enum('Low','Medium','High') COLLATE utf8mb4_unicode_ci DEFAULT 'Medium',
  `is_pinned` tinyint(1) DEFAULT '0',
  `author_name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT 'Management Committee',
  `attachment_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notices`
--

LOCK TABLES `notices` WRITE;
/*!40000 ALTER TABLE `notices` DISABLE KEYS */;
/*!40000 ALTER TABLE `notices` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `parking_slots`
--

DROP TABLE IF EXISTS `parking_slots`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `parking_slots` (
  `slot_id` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `resident_name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('Available','Occupied') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Available',
  `vehicle_number` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`slot_id`),
  UNIQUE KEY `uq_parking_vehicle` (`vehicle_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `parking_slots`
--

LOCK TABLES `parking_slots` WRITE;
/*!40000 ALTER TABLE `parking_slots` DISABLE KEYS */;
INSERT INTO `parking_slots` VALUES ('A1','Aarav Sharma','Occupied','PB10CD5678'),('A2',NULL,'Available',NULL),('A3','Simran Kaur','Occupied','PB10AB1234'),('A4',NULL,'Available',NULL),('A5','Arjun Singh','Occupied','PB10XY4567'),('B1',NULL,'Available',NULL),('B2','Mehak Verma','Occupied','PB10MN9876'),('B3',NULL,'Available',NULL),('B4',NULL,'Available',NULL),('B5','Rohan Gupta','Occupied','PB10PQ3456'),('C1',NULL,'Available',NULL),('C2',NULL,'Available',NULL),('C3',NULL,'Available',NULL),('C4','riddhi','Occupied','PB02AA0202'),('C5',NULL,'Available',NULL),('D1','URVIKA','Occupied','PB01AA0101'),('D2',NULL,'Available',NULL),('D3',NULL,'Available',NULL),('D4',NULL,'Available',NULL),('D5',NULL,'Available',NULL);
/*!40000 ALTER TABLE `parking_slots` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `resident`
--

DROP TABLE IF EXISTS `resident`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `resident` (
  `residentId` int NOT NULL AUTO_INCREMENT,
  `resName` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phoneno` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `createdAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `vehicle` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `parking_slot` varchar(10) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`residentId`),
  UNIQUE KEY `uq_resident_email` (`email`),
  UNIQUE KEY `uq_resident_unit` (`unit`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `resident`
--

LOCK TABLES `resident` WRITE;
/*!40000 ALTER TABLE `resident` DISABLE KEYS */;
INSERT INTO `resident` VALUES (1,'Harpreet Kaur','harpreet.kaur@example.com','9000000001','$2b$12$yiDdG.KwexyWmdnvBHFbreoqjDUYe0KHJHA7kxBhScsNWDbnxQup.','A-204','2026-12-09 12:35:09',NULL,NULL),(2,'Arshdeep Singh','arshdeep.singh@example.com','9000000002','$2b$12$1k1Daam/VBxsSJQy8MSdouGI3f1qh.xSHpXtPrcu9GCYLhAjD8rS6','A-208','2026-12-09 12:35:09',NULL,NULL),(3,'Navjot Kaur','navjot.kaur@example.com','9000000003','$2b$12$/mjhcbRgKyJKgOBJcgOzVOotMIchpZRTsDzHNjDbLlpjYdG7TwriG','B-101','2026-12-09 12:35:09',NULL,NULL),(5,'Urvika Saini','urvika@entriq.com','8765432190','$2b$12$zUrGcFcfjVk5Jv67sCds5.Y82ZAL9EBQ7x8D.UF0VT1.ufQK/iZPi','203','2026-12-11 09:59:47','PB01AA0101',NULL),(7,'Riddhi Aggarwal','riddhi@entriq.com','1098765432','$2b$12$Hj9PPZu0HhQc4zFXkV5YGuKtOQDPshXOzS5gFiidbw9t/1sMKwTCK','301','2026-12-11 10:08:21',NULL,NULL);
/*!40000 ALTER TABLE `resident` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vehicles`
--

DROP TABLE IF EXISTS `vehicles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vehicles` (
  `id` int NOT NULL AUTO_INCREMENT,
  `vehicle_number` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner_name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `flat_number` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('Pending','Approved','Rejected','Entered','Exited') COLLATE utf8mb4_unicode_ci DEFAULT 'Pending',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_vehicle_number` (`vehicle_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vehicles`
--

LOCK TABLES `vehicles` WRITE;
/*!40000 ALTER TABLE `vehicles` DISABLE KEYS */;
/*!40000 ALTER TABLE `vehicles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `visitor_passes`
--

DROP TABLE IF EXISTS `visitor_passes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `visitor_passes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `residentId` int NOT NULL,
  `visName` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `visPhone` varchar(15) COLLATE utf8mb4_unicode_ci NOT NULL,
  `passCode` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` enum('Guest','Delivery','Cab','Service') COLLATE utf8mb4_unicode_ci DEFAULT 'Guest',
  `validFrom` datetime DEFAULT NULL,
  `validUpto` datetime DEFAULT NULL,
  `status` enum('Active','Used','Expired','Cancelled') COLLATE utf8mb4_unicode_ci DEFAULT 'Active',
  `createdAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_pass_code` (`passCode`),
  KEY `idx_pass_resident` (`residentId`),
  CONSTRAINT `fk_pass_resident` FOREIGN KEY (`residentId`) REFERENCES `resident` (`residentId`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `visitor_passes`
--

LOCK TABLES `visitor_passes` WRITE;
/*!40000 ALTER TABLE `visitor_passes` DISABLE KEYS */;
INSERT INTO `visitor_passes` VALUES (1,1,'Karan','1567894567','PASS-4C5TYK','Guest','2026-12-09 18:31:00','2026-12-10 18:31:00','Cancelled','2026-12-09 13:02:14'),(2,1,'gurleen','10987654321','PASS-52KI5C','Cab','2026-12-09 18:39:00','2026-12-10 18:39:00','Active','2026-12-09 13:10:05'),(3,1,'urvika','7894561297','PASS-EZ4RM6','Delivery','2026-12-09 18:40:00','2026-12-10 18:40:00','Active','2026-12-09 13:16:53'),(4,1,'Riddhi','8888888888','PASS-DA0TID','Guest','2026-12-11 21:06:00','2026-12-12 21:06:00','Active','2026-12-09 15:37:15'),(5,1,'vrinda','8794532587','PASS-ZF05IM','Guest','2026-12-10 21:08:00','2026-12-11 21:08:00','Active','2026-12-09 15:38:50'),(6,1,'yashasvi','1111111111','PASS-ZCW0VF','Guest','2026-12-09 21:08:00','2026-12-10 21:08:00','Active','2026-12-09 15:42:49'),(7,1,'gurleen','8888888888','PASS-CU973M','Guest','2026-12-09 21:00:00','2026-12-10 21:00:00','Active','2026-12-09 15:45:33'),(8,1,'riddhi','7777777777','PASS-W0RD00','Guest','2026-12-09 21:15:00','2026-12-10 21:15:00','Active','2026-12-09 15:47:04'),(9,7,'Kayra','8888888888','PASS-AZLBHX','Guest','2026-12-11 15:56:00','2026-12-12 15:56:00','Active','2026-12-11 10:26:13'),(10,5,'Rayna','8466247951','PASS-SXYHX3','Guest','2026-12-12 17:04:00','2026-12-13 17:04:00','Active','2026-12-12 11:35:18'),(11,5,'nikhil','7894561235','PASS-SDBZR0','Guest','2026-12-12 17:24:00','2026-12-13 17:24:00','Active','2026-12-12 11:54:38');
/*!40000 ALTER TABLE `visitor_passes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `visitor_requests`
--

DROP TABLE IF EXISTS `visitor_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `visitor_requests` (
  `id` int NOT NULL AUTO_INCREMENT,
  `residentId` int NOT NULL,
  `visitorId` int DEFAULT NULL,
  `visName` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `guardId` int DEFAULT NULL,
  `entryGate` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('Pending','Approved','Denied','Leave At Gate','Rejected','Entered','Exited') COLLATE utf8mb4_unicode_ci DEFAULT 'Pending',
  `entryTime` datetime DEFAULT NULL,
  `exitTime` datetime DEFAULT NULL,
  `createdAt` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `type` enum('Guest','Service','Delivery','Cab') COLLATE utf8mb4_unicode_ci DEFAULT 'Guest',
  PRIMARY KEY (`id`),
  KEY `idx_request_resident` (`residentId`),
  KEY `idx_request_visitor` (`visitorId`),
  CONSTRAINT `fk_request_resident` FOREIGN KEY (`residentId`) REFERENCES `resident` (`residentId`) ON DELETE CASCADE,
  CONSTRAINT `fk_request_visitor` FOREIGN KEY (`visitorId`) REFERENCES `visitors` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `visitor_requests`
--

LOCK TABLES `visitor_requests` WRITE;
/*!40000 ALTER TABLE `visitor_requests` DISABLE KEYS */;
INSERT INTO `visitor_requests` VALUES (1,1,19,'gurleen',1,'Main Gate','Exited','2026-12-10 10:03:25','2026-12-13 10:42:01','2026-12-10 04:31:20','Guest'),(2,7,22,'Akanksha',1,'Main Gate','Approved',NULL,NULL,'2026-12-12 11:40:11','Guest'),(3,5,24,'jahnavi',1,'Main Gate','Approved',NULL,NULL,'2026-12-12 12:00:32','Guest');
/*!40000 ALTER TABLE `visitor_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `visitors`
--

DROP TABLE IF EXISTS `visitors`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `visitors` (
  `id` int NOT NULL AUTO_INCREMENT,
  `visitor_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(15) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `flat_number` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `resident_id` int DEFAULT NULL,
  `purpose` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `vehicle_number` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `qr_code` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `passid` int DEFAULT NULL,
  `passcode` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('Pending','Approved','Rejected','Denied','Leave At Gate','Expected','Entered','Exited') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Pending',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `entry_time` datetime DEFAULT NULL,
  `exit_time` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_visitor_qr` (`qr_code`),
  KEY `idx_visitor_resident` (`resident_id`),
  KEY `idx_visitor_pass` (`passid`),
  KEY `idx_visitor_phone` (`phone`),
  CONSTRAINT `fk_visitor_pass` FOREIGN KEY (`passid`) REFERENCES `visitor_passes` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_visitor_resident` FOREIGN KEY (`resident_id`) REFERENCES `resident` (`residentId`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `visitors`
--

LOCK TABLES `visitors` WRITE;
/*!40000 ALTER TABLE `visitors` DISABLE KEYS */;
INSERT INTO `visitors` VALUES (1,'Rahul','9416153729','A-204',NULL,'Service Provider',NULL,'ENT-792A460401',NULL,NULL,'Pending','2026-10-25 12:33:10',NULL,NULL),(2,'Rohit','9856278310','A-208',NULL,'Family Visit',NULL,'ENTRIQ-1792935907500',NULL,NULL,'Pending','2026-10-25 13:45:07',NULL,NULL),(6,'Janhavi','9465128030','B-101',NULL,'Personal Visit',NULL,'ENTRIQ-1793007795353',NULL,NULL,'Rejected','2026-10-26 09:43:15',NULL,NULL),(7,'Saumya','9672346150','B-201',NULL,'Guest Visit',NULL,'ENTRIQ-1793114045457',NULL,NULL,'Pending','2026-10-27 15:14:05',NULL,NULL),(9,'Manya','9446517210','A-119',NULL,'Family Visit',NULL,'ENTRIQ-1793283769650',NULL,NULL,'Pending','2026-10-29 14:22:49',NULL,NULL),(10,'Test Visitor','9876543210','A-204',1,'Guest',NULL,NULL,NULL,NULL,'Exited','2026-12-09 12:47:14','2026-12-09 18:18:53','2026-12-09 18:19:48'),(11,'Karan','1567894567','A-204',1,'Guest',NULL,NULL,1,'PASS-4C5TYK','Expected','2026-12-09 13:02:14',NULL,NULL),(12,'gurleen','10987654321','A-204',1,'Cab',NULL,NULL,2,'PASS-52KI5C','Expected','2026-12-09 13:10:05',NULL,NULL),(13,'urvika','7894561297','A-204',1,'Delivery',NULL,NULL,3,'PASS-EZ4RM6','Expected','2026-12-09 13:16:53',NULL,NULL),(14,'Riddhi','8888888888','A-204',1,'Guest',NULL,NULL,4,'PASS-DA0TID','Expected','2026-12-09 15:37:15',NULL,NULL),(15,'vrinda','8794532587','A-204',1,'Guest',NULL,NULL,5,'PASS-ZF05IM','Expected','2026-12-09 15:38:50',NULL,NULL),(16,'yashasvi','1111111111','A-204',1,'Guest',NULL,NULL,6,'PASS-ZCW0VF','Expected','2026-12-09 15:42:49',NULL,NULL),(17,'gurleen','8888888888','A-204',1,'Guest',NULL,NULL,7,'PASS-CU973M','Expected','2026-12-09 15:45:33',NULL,NULL),(18,'riddhi','7777777777','A-204',1,'Guest',NULL,NULL,8,'PASS-W0RD00','Exited','2026-12-09 15:47:04','2026-12-10 09:26:39','2026-12-10 09:44:46'),(19,'gurleen','1010101010','A-204',1,'Guest Visit',NULL,NULL,NULL,NULL,'Exited','2026-12-10 04:31:20','2026-12-10 10:03:25','2026-12-13 10:42:01'),(20,'Kayra','8888888888','301',7,'Guest',NULL,NULL,9,'PASS-AZLBHX','Expected','2026-12-11 10:26:14',NULL,NULL),(21,'Rayna','8466247951','203',5,'Guest',NULL,NULL,10,'PASS-SXYHX3','Expected','2026-12-12 11:35:18',NULL,NULL),(22,'Akanksha','4444444444','301',7,'Family Visit',NULL,NULL,NULL,NULL,'Pending','2026-12-12 11:40:11',NULL,NULL),(23,'nikhil','7894561235','203',5,'Guest',NULL,NULL,11,'PASS-SDBZR0','Expected','2026-12-12 11:54:38',NULL,NULL),(24,'jahnavi','1212121212','203',5,'Guest Visit',NULL,NULL,NULL,NULL,'Pending','2026-12-12 12:00:32',NULL,NULL);
/*!40000 ALTER TABLE `visitors` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-13 10:59:10
