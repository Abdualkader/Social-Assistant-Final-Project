-- ==============================================================================
-- Social Assistant Platform (منصة المساعد الاجتماعي لأطفال التوحد)
-- Database: social_assistant_db
-- Target: MySQL 8.0+ / MariaDB 10.4+ (XAMPP / phpMyAdmin / Standalone)
-- Character Set: utf8mb4 | Collation: utf8mb4_unicode_ci
-- ==============================================================================
-- 
-- INSTRUCTIONS (طريقة الاستخدام):
-- 1. Open phpMyAdmin (e.g. http://localhost/phpmyadmin) or MySQL Workbench.
-- 2. Click on the "SQL" tab.
-- 3. Copy and paste the entire content of this script.
-- 4. Click "Go" (انطلق) or Execute.
-- 
-- The script automatically checks if `social_assistant_db` exists:
--   - If it doesn't exist, it creates it with utf8mb4 encoding.
--   - It selects the database, creates all 3NF normalized tables, and inserts
--     all initial seed data (users, children, activities, and permissions).
--
-- DEFAULT TEST ACCOUNTS (حسابات الاختبار الافتراضية):
-- 1. Administrator (مدير النظام):
--    Email:    admin@socialassistant.org
--    Password: AdminPassword123!
-- 2. Parent (ولي الأمر):
--    Email:    sarah.parent@example.com
--    Password: ParentPassword123!
-- 3. Specialist (الأخصائي):
--    Email:    dr.khalid@example.com
--    Password: SpecialistPassword123!
-- ==============================================================================

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

-- ------------------------------------------------------------------------------
-- 1. Database Creation & Context Switch
-- ------------------------------------------------------------------------------
CREATE DATABASE IF NOT EXISTS `social_assistant_db` 
  CHARACTER SET utf8mb4 
  COLLATE utf8mb4_unicode_ci;

USE `social_assistant_db`;

--
-- Table structure for table `auth_group`
--

DROP TABLE IF EXISTS `auth_group`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `auth_group` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(150) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_group`
--

LOCK TABLES `auth_group` WRITE;
/*!40000 ALTER TABLE `auth_group` DISABLE KEYS */;
/*!40000 ALTER TABLE `auth_group` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `auth_group_permissions`
--

DROP TABLE IF EXISTS `auth_group_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `auth_group_permissions` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `group_id` int(11) NOT NULL,
  `permission_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `auth_group_permissions_group_id_permission_id_0cd325b0_uniq` (`group_id`,`permission_id`),
  KEY `auth_group_permissio_permission_id_84c5c92e_fk_auth_perm` (`permission_id`),
  CONSTRAINT `auth_group_permissio_permission_id_84c5c92e_fk_auth_perm` FOREIGN KEY (`permission_id`) REFERENCES `auth_permission` (`id`),
  CONSTRAINT `auth_group_permissions_group_id_b120cbf9_fk_auth_group_id` FOREIGN KEY (`group_id`) REFERENCES `auth_group` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_group_permissions`
--

LOCK TABLES `auth_group_permissions` WRITE;
/*!40000 ALTER TABLE `auth_group_permissions` DISABLE KEYS */;
/*!40000 ALTER TABLE `auth_group_permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `auth_permission`
--

DROP TABLE IF EXISTS `auth_permission`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `auth_permission` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `content_type_id` int(11) NOT NULL,
  `codename` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `auth_permission_content_type_id_codename_01ab375a_uniq` (`content_type_id`,`codename`),
  CONSTRAINT `auth_permission_content_type_id_2f476e4b_fk_django_co` FOREIGN KEY (`content_type_id`) REFERENCES `django_content_type` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=61 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_permission`
--

LOCK TABLES `auth_permission` WRITE;
/*!40000 ALTER TABLE `auth_permission` DISABLE KEYS */;
INSERT INTO `auth_permission` VALUES (1,'Can add log entry',1,'add_logentry'),(2,'Can change log entry',1,'change_logentry'),(3,'Can delete log entry',1,'delete_logentry'),(4,'Can view log entry',1,'view_logentry'),(5,'Can add permission',2,'add_permission'),(6,'Can change permission',2,'change_permission'),(7,'Can delete permission',2,'delete_permission'),(8,'Can view permission',2,'view_permission'),(9,'Can add group',3,'add_group'),(10,'Can change group',3,'change_group'),(11,'Can delete group',3,'delete_group'),(12,'Can view group',3,'view_group'),(13,'Can add content type',4,'add_contenttype'),(14,'Can change content type',4,'change_contenttype'),(15,'Can delete content type',4,'delete_contenttype'),(16,'Can view content type',4,'view_contenttype'),(17,'Can add session',5,'add_session'),(18,'Can change session',5,'change_session'),(19,'Can delete session',5,'delete_session'),(20,'Can view session',5,'view_session'),(21,'Can add Activity',6,'add_activity'),(22,'Can change Activity',6,'change_activity'),(23,'Can delete Activity',6,'delete_activity'),(24,'Can view Activity',6,'view_activity'),(25,'Can add User',7,'add_user'),(26,'Can change User',7,'change_user'),(27,'Can delete User',7,'delete_user'),(28,'Can view User',7,'view_user'),(29,'Can add Child',8,'add_child'),(30,'Can change Child',8,'change_child'),(31,'Can delete Child',8,'delete_child'),(32,'Can view Child',8,'view_child'),(33,'Can add Behavior Log',9,'add_behaviorlog'),(34,'Can change Behavior Log',9,'change_behaviorlog'),(35,'Can delete Behavior Log',9,'delete_behaviorlog'),(36,'Can view Behavior Log',9,'view_behaviorlog'),(37,'Can add AI Interaction',10,'add_aiinteraction'),(38,'Can change AI Interaction',10,'change_aiinteraction'),(39,'Can delete AI Interaction',10,'delete_aiinteraction'),(40,'Can view AI Interaction',10,'view_aiinteraction'),(41,'Can add Activity Log',11,'add_activitylog'),(42,'Can change Activity Log',11,'change_activitylog'),(43,'Can delete Activity Log',11,'delete_activitylog'),(44,'Can view Activity Log',11,'view_activitylog'),(45,'Can add Community Post',12,'add_communitypost'),(46,'Can change Community Post',12,'change_communitypost'),(47,'Can delete Community Post',12,'delete_communitypost'),(48,'Can view Community Post',12,'view_communitypost'),(49,'Can add Community Comment',13,'add_communitycomment'),(50,'Can change Community Comment',13,'change_communitycomment'),(51,'Can delete Community Comment',13,'delete_communitycomment'),(52,'Can view Community Comment',13,'view_communitycomment'),(53,'Can add Progress Report',14,'add_report'),(54,'Can change Progress Report',14,'change_report'),(55,'Can delete Progress Report',14,'delete_report'),(56,'Can view Progress Report',14,'view_report'),(57,'Can add Specialist Assignment',15,'add_specialistchildassignment'),(58,'Can change Specialist Assignment',15,'change_specialistchildassignment'),(59,'Can delete Specialist Assignment',15,'delete_specialistchildassignment'),(60,'Can view Specialist Assignment',15,'view_specialistchildassignment');
/*!40000 ALTER TABLE `auth_permission` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `core_activity`
--

DROP TABLE IF EXISTS `core_activity`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `core_activity` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `category` varchar(40) NOT NULL,
  `description` longtext NOT NULL,
  `difficulty` varchar(20) NOT NULL,
  `learning_objectives` longtext NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `core_activity_category_9f146b59` (`category`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_activity`
--

LOCK TABLES `core_activity` WRITE;
/*!40000 ALTER TABLE `core_activity` DISABLE KEYS */;
INSERT INTO `core_activity` VALUES (1,'Sensory Calming Corner with Deep Pressure','SENSORY','Guide child to a designated calming quiet corner with dim lighting, weighted lap pad, and visual sensory liquid timer for 10-15 minutes.','EASY','Emotional self-regulation, body awareness, reducing sensory overload triggers.','2026-10-06 20:23:23.043360','2026-10-06 20:23:23.043387'),(2,'Visual Turn-Taking Card Matching Game','SOCIAL','Play a simple matching card game with 4 pairs using an overt \"My Turn / Your Turn\" visual cue paddle.','MEDIUM','Reciprocal turn-taking, sustained joint attention, peer social tolerance.','2026-10-06 20:23:23.046644','2026-10-06 20:23:23.046671'),(3,'PECS / Visual Symbol Request Routine','COMMUNICATION','Encourage child to select a picture exchange communication card (e.g. snack, bubble toy) and hand it to parent to communicate intent.','EASY','Functional spontaneous communication, intentional signaling, lowering frustration.','2026-10-06 20:23:23.051368','2026-10-06 20:23:23.051395'),(4,'Fine Motor Button & Bead Threading','MOTOR','Thread 8 large wooden colored beads onto a firm lace while counting each bead aloud.','MEDIUM','Bilateral hand-eye coordination, fine pincer grasp, focused visual persistence.','2026-10-06 20:23:23.053120','2026-10-06 20:23:23.053144'),(5,'Visual Routine: Step-by-Step Handwashing','DAILY_LIVING','Follow a 4-step picture strip placed over the sink: (1) Turn water on, (2) Soap & scrub palms, (3) Rinse, (4) Towel dry.','EASY','Daily living independence, sequencing ability, lowering anxiety around water transitions.','2026-10-06 20:23:23.055595','2026-10-06 20:23:23.055617');
/*!40000 ALTER TABLE `core_activity` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `core_activitylog`
--

DROP TABLE IF EXISTS `core_activitylog`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `core_activitylog` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `assignment_status` varchar(20) NOT NULL,
  `completion_status` tinyint(1) NOT NULL,
  `score` smallint(5) unsigned DEFAULT NULL CHECK (`score` >= 0),
  `notes` longtext NOT NULL,
  `assigned_at` datetime(6) NOT NULL,
  `completed_at` datetime(6) DEFAULT NULL,
  `activity_id` bigint(20) NOT NULL,
  `assigned_by_id` bigint(20) DEFAULT NULL,
  `child_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `core_activi_child_i_99371a_idx` (`child_id`),
  KEY `core_activi_complet_5f30aa_idx` (`completed_at`),
  KEY `core_activi_child_i_68ba92_idx` (`child_id`,`activity_id`),
  KEY `core_activitylog_activity_id_c75d0b2e_fk_core_activity_id` (`activity_id`),
  KEY `core_activitylog_assigned_by_id_f16bd18f_fk_core_user_id` (`assigned_by_id`),
  KEY `core_activitylog_completed_at_a7ac0b6e` (`completed_at`),
  CONSTRAINT `core_activitylog_activity_id_c75d0b2e_fk_core_activity_id` FOREIGN KEY (`activity_id`) REFERENCES `core_activity` (`id`),
  CONSTRAINT `core_activitylog_assigned_by_id_f16bd18f_fk_core_user_id` FOREIGN KEY (`assigned_by_id`) REFERENCES `core_user` (`id`),
  CONSTRAINT `core_activitylog_child_id_1d664081_fk_core_child_id` FOREIGN KEY (`child_id`) REFERENCES `core_child` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_activitylog`
--

LOCK TABLES `core_activitylog` WRITE;
/*!40000 ALTER TABLE `core_activitylog` DISABLE KEYS */;
INSERT INTO `core_activitylog` VALUES (1,'COMPLETED',1,90,'Rayan sat calmly for 12 minutes with weighted lap pad. Heart rate and breathing visibly steady.','2026-10-06 20:23:23.058172','2026-10-06 14:23:23.056112',1,3,1),(2,'COMPLETED',1,85,'Independently handed the \"Apple Juice\" symbol card without physical prompting.','2026-10-06 20:23:23.060516','2026-10-06 18:23:23.056112',3,2,1),(3,'IN_PROGRESS',0,NULL,'Scheduled for evening sibling play session.','2026-10-06 20:23:23.063066',NULL,2,2,2);
/*!40000 ALTER TABLE `core_activitylog` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `core_aiinteraction`
--

DROP TABLE IF EXISTS `core_aiinteraction`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `core_aiinteraction` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `parent_query` longtext NOT NULL,
  `ai_response` longtext NOT NULL,
  `child_context_snapshot` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`child_context_snapshot`)),
  `timestamp` datetime(6) NOT NULL,
  `parent_id` bigint(20) NOT NULL,
  `child_id` bigint(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `core_aiinte_parent__48dd94_idx` (`parent_id`),
  KEY `core_aiinte_timesta_7cd6f9_idx` (`timestamp`),
  KEY `core_aiinteraction_child_id_e42a07ea_fk_core_child_id` (`child_id`),
  KEY `core_aiinteraction_timestamp_7c47fe96` (`timestamp`),
  CONSTRAINT `core_aiinteraction_child_id_e42a07ea_fk_core_child_id` FOREIGN KEY (`child_id`) REFERENCES `core_child` (`id`),
  CONSTRAINT `core_aiinteraction_parent_id_e95bc845_fk_core_user_id` FOREIGN KEY (`parent_id`) REFERENCES `core_user` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_aiinteraction`
--

LOCK TABLES `core_aiinteraction` WRITE;
/*!40000 ALTER TABLE `core_aiinteraction` DISABLE KEYS */;
INSERT INTO `core_aiinteraction` VALUES (1,'My 7-year-old child covers his ears and panics during sudden appliance noise. What advance de-escalation routine can we build?','Children with sensory processing sensitivity often experience sharp physical discomfort from unexpected high-decibel motor vibrations.\n\nRecommended multi-step routine:\n1. Provide a visual 3-minute sand timer warning before starting loud appliances.\n2. Proactively place comfortable noise-reducing ear protection on the child.\n3. Invite the child to push the appliance power button alongside you to foster agency and control over the sound onset.\n\nDisclaimer: This guidance is for educational and supportive purposes only and does not replace professional clinical therapy.','{\"age\": 7, \"diagnosis\": \"Level 2 ASD\", \"primary_triggers\": \"High-frequency sudden kitchen appliance noises\"}','2026-10-06 20:23:23.077558',2,1);
/*!40000 ALTER TABLE `core_aiinteraction` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `core_behaviorlog`
--

DROP TABLE IF EXISTS `core_behaviorlog`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `core_behaviorlog` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `behavior_type` varchar(40) NOT NULL,
  `observation` varchar(255) NOT NULL,
  `event_description` longtext NOT NULL,
  `trigger_description` longtext NOT NULL,
  `intensity` smallint(5) unsigned NOT NULL CHECK (`intensity` >= 0),
  `intervention_used` longtext NOT NULL,
  `timestamp` datetime(6) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `child_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `core_behavi_child_i_968448_idx` (`child_id`),
  KEY `core_behavi_timesta_50ad60_idx` (`timestamp`),
  KEY `core_behavi_child_i_82ae16_idx` (`child_id`,`timestamp`),
  KEY `core_behaviorlog_timestamp_1a1d14e5` (`timestamp`),
  CONSTRAINT `core_behaviorlog_child_id_b02817f8_fk_core_child_id` FOREIGN KEY (`child_id`) REFERENCES `core_child` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_behaviorlog`
--

LOCK TABLES `core_behaviorlog` WRITE;
/*!40000 ALTER TABLE `core_behaviorlog` DISABLE KEYS */;
INSERT INTO `core_behaviorlog` VALUES (1,'SENSORY_OVERLOAD','Covering ears and vocal distress','Rayan covered his ears and began crying when a food processor was turned on in the kitchen.','High-decibel, sudden kitchen appliance sound without prior countdown warning.',3,'Immediately fitted noise-canceling headphones and redirected to the quiet corner.','2026-10-05 18:23:23.056112','2026-10-06 20:23:23.066596',1),(2,'POSITIVE_ENGAGEMENT','Focused block sorting engagement','Rayan spent 20 minutes arranging colored wooden blocks in perfect descending height order.','Quiet room environment following afternoon snack.',1,'Gentle positive verbal acknowledgment without disrupting his focus.','2026-10-06 16:23:23.056112','2026-10-06 20:23:23.069405',1),(3,'TANTRUM','Protest during playground departure','Lina dropped to ground and cried when informed the park trip had concluded.','Sudden verbal transition without a 5-minute visual timer warning.',2,'Offered a visual choice board with two favorite car ride audio songs.','2026-10-04 20:23:23.056112','2026-10-06 20:23:23.074098',2);
/*!40000 ALTER TABLE `core_behaviorlog` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `core_child`
--

DROP TABLE IF EXISTS `core_child`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `core_child` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `name` varchar(150) NOT NULL,
  `date_of_birth` date NOT NULL,
  `diagnosis_info` varchar(40) NOT NULL,
  `developmental_level` varchar(255) NOT NULL,
  `sensory_notes` longtext NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `parent_id` bigint(20) NOT NULL,
  `relationship` varchar(30) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `core_child_parent__e05faf_idx` (`parent_id`),
  KEY `core_child_parent__80c2a8_idx` (`parent_id`,`name`),
  CONSTRAINT `core_child_parent_id_182a588d_fk_core_user_id` FOREIGN KEY (`parent_id`) REFERENCES `core_user` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_child`
--

LOCK TABLES `core_child` WRITE;
/*!40000 ALTER TABLE `core_child` DISABLE KEYS */;
INSERT INTO `core_child` VALUES (1,'Rayan','2019-04-12','LEVEL_2','Emerging verbal speech (2-3 word sentences), sensory processing sensitivity','Sensitive to sudden loud sounds (blenders, vacuum). Enjoys deep lap pressure, swinging, and soft blue nightlight.','2026-10-06 20:23:23.033721','2026-10-06 20:23:23.033751',2,'MOTHER'),(2,'Lina','2021-08-25','LEVEL_1','Conversational vocabulary; difficulty with social turn-taking and abrupt routine shifts','Tactile seeker (loves playdough, water play). Responsive to visual countdown timers.','2026-10-06 20:23:23.036342','2026-10-06 20:23:23.036364',2,'MOTHER');
/*!40000 ALTER TABLE `core_child` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `core_communitycomment`
--

DROP TABLE IF EXISTS `core_communitycomment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `core_communitycomment` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `content` longtext NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `author_id` bigint(20) NOT NULL,
  `post_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `core_communitycomment_author_id_ce2e5f56_fk_core_user_id` (`author_id`),
  KEY `core_communitycomment_post_id_88078292_fk_core_communitypost_id` (`post_id`),
  CONSTRAINT `core_communitycomment_author_id_ce2e5f56_fk_core_user_id` FOREIGN KEY (`author_id`) REFERENCES `core_user` (`id`),
  CONSTRAINT `core_communitycomment_post_id_88078292_fk_core_communitypost_id` FOREIGN KEY (`post_id`) REFERENCES `core_communitypost` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_communitycomment`
--

LOCK TABLES `core_communitycomment` WRITE;
/*!40000 ALTER TABLE `core_communitycomment` DISABLE KEYS */;
INSERT INTO `core_communitycomment` VALUES (1,'Wonderful strategy, Sarah! Empowering the child by letting them push the power button with your guidance also turns an unpredictable sensory threat into a predictable cause-and-effect action.','2026-10-06 20:23:23.087742',3,1);
/*!40000 ALTER TABLE `core_communitycomment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `core_communitypost`
--

DROP TABLE IF EXISTS `core_communitypost`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `core_communitypost` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `category` varchar(100) NOT NULL,
  `title` varchar(255) NOT NULL,
  `content` longtext NOT NULL,
  `moderation_status` varchar(20) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `author_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `core_communitypost_author_id_25b1c962_fk_core_user_id` (`author_id`),
  KEY `core_communitypost_category_7ad3ac53` (`category`),
  KEY `core_communitypost_moderation_status_bc3daf5f` (`moderation_status`),
  KEY `core_communitypost_created_at_e0582901` (`created_at`),
  CONSTRAINT `core_communitypost_author_id_25b1c962_fk_core_user_id` FOREIGN KEY (`author_id`) REFERENCES `core_user` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_communitypost`
--

LOCK TABLES `core_communitypost` WRITE;
/*!40000 ALTER TABLE `core_communitypost` DISABLE KEYS */;
INSERT INTO `core_communitypost` VALUES (1,'Sensory Regulation','Effective strategies for managing loud household noises?','Hello fellow parents! We recently started using a 3-minute visual timer before blending or vacuuming, and it has greatly lowered our son\'s distress. What sensory adaptations or routines have worked best in your homes?','APPROVED','2026-10-06 20:23:23.083810','2026-10-06 20:23:23.083835',2);
/*!40000 ALTER TABLE `core_communitypost` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `core_report`
--

DROP TABLE IF EXISTS `core_report`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `core_report` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `reporting_period` varchar(150) NOT NULL,
  `report_content` longtext NOT NULL,
  `summary_metrics` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`summary_metrics`)),
  `generated_at` datetime(6) NOT NULL,
  `child_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `core_report_child_i_aab116_idx` (`child_id`),
  KEY `core_report_generat_60c719_idx` (`generated_at`),
  KEY `core_report_generated_at_be6be3b6` (`generated_at`),
  CONSTRAINT `core_report_child_id_f4c4b330_fk_core_child_id` FOREIGN KEY (`child_id`) REFERENCES `core_child` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_report`
--

LOCK TABLES `core_report` WRITE;
/*!40000 ALTER TABLE `core_report` DISABLE KEYS */;
INSERT INTO `core_report` VALUES (1,'September 2026 Monthly Progress Summary','Rayan made commendable progress this month in communication autonomy, reaching an 85% success rate with the PECS picture request routine. Sensory distress episodes triggered by household sounds decreased from 4 instances per week to 1 instance following the proactive introduction of noise-reduction headphones and visual countdown cues. Continued collaborative therapy with Dr. Khalid is strongly recommended.','{\"period\": \"September 2026\", \"activities_assigned\": 18, \"activities_completed\": 15, \"completion_rate_pct\": 83.3, \"avg_activity_score\": 87.5, \"behavior_logs_recorded\": 6, \"avg_incident_intensity\": 2.1}','2026-10-06 20:23:23.081242',1);
/*!40000 ALTER TABLE `core_report` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `core_specialistchildassignment`
--

DROP TABLE IF EXISTS `core_specialistchildassignment`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `core_specialistchildassignment` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `is_approved` tinyint(1) NOT NULL,
  `granted_at` datetime(6) NOT NULL,
  `child_id` bigint(20) NOT NULL,
  `specialist_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `core_specialistchildassi_specialist_id_child_id_77fbc05e_uniq` (`specialist_id`,`child_id`),
  KEY `core_specialistchild_child_id_a222a477_fk_core_chil` (`child_id`),
  CONSTRAINT `core_specialistchild_child_id_a222a477_fk_core_chil` FOREIGN KEY (`child_id`) REFERENCES `core_child` (`id`),
  CONSTRAINT `core_specialistchild_specialist_id_bad98dae_fk_core_user` FOREIGN KEY (`specialist_id`) REFERENCES `core_user` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_specialistchildassignment`
--

LOCK TABLES `core_specialistchildassignment` WRITE;
/*!40000 ALTER TABLE `core_specialistchildassignment` DISABLE KEYS */;
INSERT INTO `core_specialistchildassignment` VALUES (1,1,'2026-10-06 20:23:23.040782',1,3);
/*!40000 ALTER TABLE `core_specialistchildassignment` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `core_user`
--

DROP TABLE IF EXISTS `core_user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `core_user` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `password` varchar(128) NOT NULL,
  `last_login` datetime(6) DEFAULT NULL,
  `is_superuser` tinyint(1) NOT NULL,
  `username` varchar(150) NOT NULL,
  `first_name` varchar(150) NOT NULL,
  `last_name` varchar(150) NOT NULL,
  `is_staff` tinyint(1) NOT NULL,
  `is_active` tinyint(1) NOT NULL,
  `date_joined` datetime(6) NOT NULL,
  `email` varchar(254) NOT NULL,
  `role` varchar(20) NOT NULL,
  `phone_number` varchar(30) DEFAULT NULL,
  `profile_metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`profile_metadata`)),
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`),
  UNIQUE KEY `email` (`email`),
  KEY `core_user_role_eb6b84c1` (`role`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_user`
--

LOCK TABLES `core_user` WRITE;
/*!40000 ALTER TABLE `core_user` DISABLE KEYS */;
INSERT INTO `core_user` VALUES (1,'pbkdf2_sha256$1000000$TrGl4dfL0jijafkXClZZMI$6LTyURdfYNVpC3Z19mF5pFKeKa1yd7jT9VU3so80v1w=',NULL,1,'admin','System','Administrator',1,1,'2026-10-06 20:23:20.464221','admin@socialassistant.org','ADMINISTRATOR',NULL,'{}','2026-10-06 20:23:20.464613','2026-10-06 20:23:21.370758'),(2,'pbkdf2_sha256$1000000$T3zEr2dTG2W68LUSqPbhIK$OSJU20Pz0MKBPXuQln2pQLt68pvJ6NlChamppKChMVo=',NULL,0,'sarah_p','Sarah','Al-Mansoor',0,1,'2026-10-06 20:23:21.425977','sarah.parent@example.com','PARENT','+966501234567','{\"preferred_language\": \"en\", \"support_group\": \"Riyadh ASD Family Circle\", \"contact_preference\": \"email\"}','2026-10-06 20:23:21.426220','2026-10-06 20:23:22.208124'),(3,'pbkdf2_sha256$1000000$kP4w2AcslVyw6LvuE3bWib$im/NbV3tAviH0uPPO04+cFWxabYGo7NgByFXHZwNv+0=',NULL,0,'dr_khalid','Dr. Khalid','Al-Ghamdi',0,1,'2026-10-06 20:23:22.211762','dr.khalid@example.com','SPECIALIST','+966509876543','{\"specialization\": \"Pediatric Behavioral Therapy & Sensory Integration\", \"license_number\": \"KSA-MED-84920\", \"clinic\": \"Center for Child Development & Early Intervention\"}','2026-10-06 20:23:22.212281','2026-10-06 20:23:23.027645');
/*!40000 ALTER TABLE `core_user` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `core_user_groups`
--

DROP TABLE IF EXISTS `core_user_groups`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `core_user_groups` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) NOT NULL,
  `group_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `core_user_groups_user_id_group_id_c82fcad1_uniq` (`user_id`,`group_id`),
  KEY `core_user_groups_group_id_fe8c697f_fk_auth_group_id` (`group_id`),
  CONSTRAINT `core_user_groups_group_id_fe8c697f_fk_auth_group_id` FOREIGN KEY (`group_id`) REFERENCES `auth_group` (`id`),
  CONSTRAINT `core_user_groups_user_id_70b4d9b8_fk_core_user_id` FOREIGN KEY (`user_id`) REFERENCES `core_user` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_user_groups`
--

LOCK TABLES `core_user_groups` WRITE;
/*!40000 ALTER TABLE `core_user_groups` DISABLE KEYS */;
/*!40000 ALTER TABLE `core_user_groups` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `core_user_user_permissions`
--

DROP TABLE IF EXISTS `core_user_user_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `core_user_user_permissions` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `user_id` bigint(20) NOT NULL,
  `permission_id` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `core_user_user_permissions_user_id_permission_id_73ea0daa_uniq` (`user_id`,`permission_id`),
  KEY `core_user_user_permi_permission_id_35ccf601_fk_auth_perm` (`permission_id`),
  CONSTRAINT `core_user_user_permi_permission_id_35ccf601_fk_auth_perm` FOREIGN KEY (`permission_id`) REFERENCES `auth_permission` (`id`),
  CONSTRAINT `core_user_user_permissions_user_id_085123d3_fk_core_user_id` FOREIGN KEY (`user_id`) REFERENCES `core_user` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_user_user_permissions`
--

LOCK TABLES `core_user_user_permissions` WRITE;
/*!40000 ALTER TABLE `core_user_user_permissions` DISABLE KEYS */;
/*!40000 ALTER TABLE `core_user_user_permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `django_admin_log`
--

DROP TABLE IF EXISTS `django_admin_log`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `django_admin_log` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `action_time` datetime(6) NOT NULL,
  `object_id` longtext DEFAULT NULL,
  `object_repr` varchar(200) NOT NULL,
  `action_flag` smallint(5) unsigned NOT NULL CHECK (`action_flag` >= 0),
  `change_message` longtext NOT NULL,
  `content_type_id` int(11) DEFAULT NULL,
  `user_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `django_admin_log_content_type_id_c4bce8eb_fk_django_co` (`content_type_id`),
  KEY `django_admin_log_user_id_c564eba6_fk_core_user_id` (`user_id`),
  CONSTRAINT `django_admin_log_content_type_id_c4bce8eb_fk_django_co` FOREIGN KEY (`content_type_id`) REFERENCES `django_content_type` (`id`),
  CONSTRAINT `django_admin_log_user_id_c564eba6_fk_core_user_id` FOREIGN KEY (`user_id`) REFERENCES `core_user` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `django_admin_log`
--

LOCK TABLES `django_admin_log` WRITE;
/*!40000 ALTER TABLE `django_admin_log` DISABLE KEYS */;
/*!40000 ALTER TABLE `django_admin_log` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `django_content_type`
--

DROP TABLE IF EXISTS `django_content_type`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `django_content_type` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `app_label` varchar(100) NOT NULL,
  `model` varchar(100) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `django_content_type_app_label_model_76bd3d3b_uniq` (`app_label`,`model`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `django_content_type`
--

LOCK TABLES `django_content_type` WRITE;
/*!40000 ALTER TABLE `django_content_type` DISABLE KEYS */;
INSERT INTO `django_content_type` VALUES (1,'admin','logentry'),(3,'auth','group'),(2,'auth','permission'),(4,'contenttypes','contenttype'),(6,'core','activity'),(11,'core','activitylog'),(10,'core','aiinteraction'),(9,'core','behaviorlog'),(8,'core','child'),(13,'core','communitycomment'),(12,'core','communitypost'),(14,'core','report'),(15,'core','specialistchildassignment'),(7,'core','user'),(5,'sessions','session');
/*!40000 ALTER TABLE `django_content_type` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `django_migrations`
--

DROP TABLE IF EXISTS `django_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `django_migrations` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `app` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `applied` datetime(6) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `django_migrations`
--

LOCK TABLES `django_migrations` WRITE;
/*!40000 ALTER TABLE `django_migrations` DISABLE KEYS */;
INSERT INTO `django_migrations` VALUES (1,'contenttypes','0001_initial','2026-10-06 20:22:22.941082'),(2,'contenttypes','0002_remove_content_type_name','2026-10-06 20:22:22.994257'),(3,'auth','0001_initial','2026-10-06 20:22:23.221847'),(4,'auth','0002_alter_permission_name_max_length','2026-10-06 20:22:23.283017'),(5,'auth','0003_alter_user_email_max_length','2026-10-06 20:22:23.289139'),(6,'auth','0004_alter_user_username_opts','2026-10-06 20:22:23.295253'),(7,'auth','0005_alter_user_last_login_null','2026-10-06 20:22:23.301786'),(8,'auth','0006_require_contenttypes_0002','2026-10-06 20:22:23.304313'),(9,'auth','0007_alter_validators_add_error_messages','2026-10-06 20:22:23.310825'),(10,'auth','0008_alter_user_username_max_length','2026-10-06 20:22:23.316701'),(11,'auth','0009_alter_user_last_name_max_length','2026-10-06 20:22:23.323712'),(12,'auth','0010_alter_group_name_max_length','2026-10-06 20:22:23.336120'),(13,'auth','0011_update_proxy_permissions','2026-10-06 20:22:23.343667'),(14,'auth','0012_alter_user_first_name_max_length','2026-10-06 20:22:23.349883'),(15,'core','0001_initial','2026-10-06 20:22:24.702026'),(16,'admin','0001_initial','2026-10-06 20:22:24.800784'),(17,'admin','0002_logentry_remove_auto_add','2026-10-06 20:22:24.815082'),(18,'admin','0003_logentry_add_action_flag_choices','2026-10-06 20:22:24.828534'),(19,'core','0002_child_relationship','2026-10-06 20:22:24.853647'),(20,'sessions','0001_initial','2026-10-06 20:22:24.882126');
/*!40000 ALTER TABLE `django_migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `django_session`
--

DROP TABLE IF EXISTS `django_session`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `django_session` (
  `session_key` varchar(40) NOT NULL,
  `session_data` longtext NOT NULL,
  `expire_date` datetime(6) NOT NULL,
  PRIMARY KEY (`session_key`),
  KEY `django_session_expire_date_a5c62663` (`expire_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `django_session`
--

LOCK TABLES `django_session` WRITE;
/*!40000 ALTER TABLE `django_session` DISABLE KEYS */;
/*!40000 ALTER TABLE `django_session` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-10-12 17:29:31
