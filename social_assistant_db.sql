-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: localhost    Database: social_assistant_db
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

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

--
-- Current Database: `social_assistant_db`
--

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `social_assistant_db` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */;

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
) ENGINE=InnoDB AUTO_INCREMENT=65 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_permission`
--

LOCK TABLES `auth_permission` WRITE;
/*!40000 ALTER TABLE `auth_permission` DISABLE KEYS */;
INSERT INTO `auth_permission` VALUES (1,'Can add log entry',1,'add_logentry'),(2,'Can change log entry',1,'change_logentry'),(3,'Can delete log entry',1,'delete_logentry'),(4,'Can view log entry',1,'view_logentry'),(5,'Can add permission',2,'add_permission'),(6,'Can change permission',2,'change_permission'),(7,'Can delete permission',2,'delete_permission'),(8,'Can view permission',2,'view_permission'),(9,'Can add group',3,'add_group'),(10,'Can change group',3,'change_group'),(11,'Can delete group',3,'delete_group'),(12,'Can view group',3,'view_group'),(13,'Can add content type',4,'add_contenttype'),(14,'Can change content type',4,'change_contenttype'),(15,'Can delete content type',4,'delete_contenttype'),(16,'Can view content type',4,'view_contenttype'),(17,'Can add session',5,'add_session'),(18,'Can change session',5,'change_session'),(19,'Can delete session',5,'delete_session'),(20,'Can view session',5,'view_session'),(21,'Can add Activity',6,'add_activity'),(22,'Can change Activity',6,'change_activity'),(23,'Can delete Activity',6,'delete_activity'),(24,'Can view Activity',6,'view_activity'),(25,'Can add User',7,'add_user'),(26,'Can change User',7,'change_user'),(27,'Can delete User',7,'delete_user'),(28,'Can view User',7,'view_user'),(29,'Can add Child',8,'add_child'),(30,'Can change Child',8,'change_child'),(31,'Can delete Child',8,'delete_child'),(32,'Can view Child',8,'view_child'),(33,'Can add Behavior Log',9,'add_behaviorlog'),(34,'Can change Behavior Log',9,'change_behaviorlog'),(35,'Can delete Behavior Log',9,'delete_behaviorlog'),(36,'Can view Behavior Log',9,'view_behaviorlog'),(37,'Can add AI Interaction',10,'add_aiinteraction'),(38,'Can change AI Interaction',10,'change_aiinteraction'),(39,'Can delete AI Interaction',10,'delete_aiinteraction'),(40,'Can view AI Interaction',10,'view_aiinteraction'),(41,'Can add Activity Log',11,'add_activitylog'),(42,'Can change Activity Log',11,'change_activitylog'),(43,'Can delete Activity Log',11,'delete_activitylog'),(44,'Can view Activity Log',11,'view_activitylog'),(45,'Can add Community Post',12,'add_communitypost'),(46,'Can change Community Post',12,'change_communitypost'),(47,'Can delete Community Post',12,'delete_communitypost'),(48,'Can view Community Post',12,'view_communitypost'),(49,'Can add Community Comment',13,'add_communitycomment'),(50,'Can change Community Comment',13,'change_communitycomment'),(51,'Can delete Community Comment',13,'delete_communitycomment'),(52,'Can view Community Comment',13,'view_communitycomment'),(53,'Can add Progress Report',14,'add_report'),(54,'Can change Progress Report',14,'change_report'),(55,'Can delete Progress Report',14,'delete_report'),(56,'Can view Progress Report',14,'view_report'),(57,'Can add Specialist Assignment',15,'add_specialistchildassignment'),(58,'Can change Specialist Assignment',15,'change_specialistchildassignment'),(59,'Can delete Specialist Assignment',15,'delete_specialistchildassignment'),(60,'Can view Specialist Assignment',15,'view_specialistchildassignment'),(61,'Can add Login Log',16,'add_loginlog'),(62,'Can change Login Log',16,'change_loginlog'),(63,'Can delete Login Log',16,'delete_loginlog'),(64,'Can view Login Log',16,'view_loginlog');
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
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_activity`
--

LOCK TABLES `core_activity` WRITE;
/*!40000 ALTER TABLE `core_activity` DISABLE KEYS */;
INSERT INTO `core_activity` VALUES (9,'ركن التهدئة الحسي واستخدام وسادة الضغط العميق (Sensory Calming Corner)','SENSORY','توجيه الطفل إلى ركن هادئ مع إضاءة خافتة مريحة، ووضع وسادة الضغط العميق على الساقين مع متابعة مؤقت الساعة الرملية الحسية لمدة 10-15 دقيقة والتنفس الهادئ المنظم.','EASY','التنظيم الذاتي الانفعالي، خفض معدل التوتر والهدوء التام عند التعرض لمحفزات حسية مفاجئة.','2026-10-18 21:32:49.518937','2026-10-18 21:32:49.518963'),(10,'استكشاف الرغوة الحسية والماء الدافئ (Textured Foam & Water Exploration)','SENSORY','تحضير ثلاثة أحواض ضحلة تحتوي على ماء دافئ، رغوة صابونية غير معطرة، وحصى ملساء. تشجيع الطفل على لمس الملامس بأطراف الأصابع ثم باستخدام ملاعق بلاستيكية.','MEDIUM','زيادة تقبل الملامس المتنوعة، تقليل التحسس اللمسي الدفاعي، والتآزر البصري الحركي.','2026-10-18 21:32:49.519819','2026-10-18 21:32:49.519842'),(11,'روتين بطاقات الاختيار البصرية (Visual Choice Cards - PECS)','COMMUNICATION','عرض بطاقتين مصورتين واضحتين على لوح فيلكرو (مثلاً: تفاحة vs ماء). تدريب الطفل على الإشارة باليد أو إعطاء البطاقة المرغوبة للأب للحصول على الشيء فوراً.','EASY','بناء القصدية في التواصل، التعبير عن الرغبات والاحتياجات الأساسية، والحد من نوبات الغضب الناتجة عن صعوبة التعبير.','2026-10-18 21:32:49.519861','2026-10-18 21:32:49.519871'),(12,'تركيب طلب ثنائي الكلمات (Two-Word Request Builder)','COMMUNICATION','دمج بطاقة فعل (أريد / Want) مع بطاقة اسم (عصير / كرة). تشجيع الطفل على نطق أو الإشارة إلى الكلمتين بتتابع سليم قبل تسليم المعزز.','MEDIUM','تطوير البنية اللغوية والتعبيرية، إطالة الجملة إلى كلمتين وظيفيتين، وتنمية التواصل الاجتماعي التبادلي.','2026-10-18 21:32:49.519889','2026-10-18 21:32:49.519898'),(13,'تدريب تحية اللقاء البسيطة (Practice Greeting Routine)','SOCIAL','الوقوف بجانب الباب واستخدام قصة اجتماعية مرئية توضح التلويح باليد والابتسام. ممارسة التلويح وقول \"مرحباً\" مع الأب أولاً ثم مع فرد آخر من الأسرة مع تعزيز إيجابي.','EASY','المبادرة بالتحية الاجتماعية البسيطة، التفاعل التبادلي عند الدخول والخروج، وتحفيز التواصل البصري اللحظي.','2026-10-18 21:32:49.519916','2026-10-18 21:32:49.519925'),(14,'دحرجة الكرة بالتبادل (Reciprocal Ball Rolling Play)','SOCIAL','الجلوس على الأرض متقابلين مع فتح الساقين. دحرجة كرة حسية ناعمة ذهاباً وإياباً مع قول \"دوري.. دورك\" والانتظار حتى يلتفت الطفل قبل الدحرجة.','MEDIUM','مفهوم تبادل الأدوار (Turn-Taking)، الانتباه المشترك (Joint Attention)، وتوقع استجابة الشريك في اللعب.','2026-10-18 21:32:49.519944','2026-10-18 21:32:49.519953'),(15,'لضم الخرز الخشبي الكبير (Large Bead Stringing)','MOTOR','توفير حبل سميك بطرف بلاستيكي صلب ومجموعة من الخرز الخشبي الملون ذي الثقوب الكبيرة. توجيه يد الطفل بالمسك الدقيق للخرزة وتمرير الخيط باليد الأخرى.','MEDIUM','تنمية المهارات الحركية الدقيقة، تقوية قبضة الكماشة (Pincer Grasp)، والتآزر بين كلتا اليدين.','2026-10-18 21:32:49.519970','2026-10-18 21:32:49.519980'),(16,'المشي على أحجار التوازن الإسفنجية (Balance Stepping Stones)','MOTOR','ترتيب 5 قباب توازن مانعة للانزلاق على السجاد بمسافة 30 سم. مسك يدي الطفل في البداية ثم تشجيعه على الانتقال خطوة بخطوة مع الثبات 3 ثوانٍ على كل حجر.','HARD','تطوير التوازن الحركي الكبير، التحفيز الدهليزي، والوعي المكاني بحدود الجسم.','2026-10-18 21:32:49.519997','2026-10-18 21:32:49.520006'),(17,'فرز الأشكال والألوان الأساسية (Color & Shape Sorting Bins)','COGNITIVE','وضع ثلاث سلال ملونة (أحمر، أزرق، أصفر). إعطاء الطفل مكعبات ملونة ليطابق كل مكعب في السلة المشابهة مع التسمية الشفهية لكل لون.','EASY','التمييز البصري، التصنيف المعرفي وفق معيار اللون، واستدامة التركيز والانتباه لمهمة منظمة.','2026-10-18 21:32:49.520024','2026-10-18 21:32:49.520032'),(18,'ترتيب بطاقات التسلسل الزمني اليومي (3-Step Daily Routine Sequencing)','COGNITIVE','عرض 3 بطاقات مصورة لروتين الصباح (1. الاستيقاظ، 2. غسل الوجه، 3. تناول الإفطار) بشكل غير مرتب، وتوجيه الطفل لترتيبها من اليمين إلى اليسار بالتتابع الصحيح.','HARD','التفكير المتسلسل، إدراك المفاهيم الزمنية (قبل/بعد)، وتهيئة الطفل ذهنياً للانتقال بين الأنشطة اليومية.','2026-10-18 21:32:49.520050','2026-10-18 21:32:49.520059'),(19,'خطوات غسل اليدين بالجدول البصري (Visual Handwashing Steps Chart)','DAILY_LIVING','متابعة بطاقة خطوات مصورة وملصقة بجانب المغسلة: 1. فتح الماء، 2. وضع الصابون، 3. فرك اليدين مع عد 10 ثوانٍ، 4. التجفيف بالمنشفة.','EASY','استقلالية العناية الذاتية والنظافة الشخصية، إتمام المهام اعتماداً على المؤشرات البصرية، وخفض الحساسية من ملمس الماء الجاري.','2026-10-18 21:32:49.520077','2026-10-18 21:32:49.520086'),(20,'تدريب إغلاق حذاء الفيلكرو ذاتياً (Shoe Velcro Fastening Practice)','DAILY_LIVING','استخدام حذاء رياضي مزود بأشرطة لاصقة عريضة. توجيه الطفل لسحب الشريط بإحكام والضغط عليه حتى يلتصق جيداً قبل الخروج.','MEDIUM','الاعتماد على النفس في ارتداء الملابس، تحسين التوافق العضلي البصري، والاستعداد للاستقلال المدرسي.','2026-10-18 21:32:49.520103','2026-10-18 21:32:49.520113');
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
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_activitylog`
--

LOCK TABLES `core_activitylog` WRITE;
/*!40000 ALTER TABLE `core_activitylog` DISABLE KEYS */;
INSERT INTO `core_activitylog` VALUES (7,'COMPLETED',1,90,'جلس ريان بهدوء لمدة 12 دقيقة مع وسادة الضغط العميق. انتظم تنفسه وانخفض التوتر بنجاح.','2026-10-18 21:32:49.524259','2026-10-18 18:32:46.010634',9,17,6);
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
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_aiinteraction`
--

LOCK TABLES `core_aiinteraction` WRITE;
/*!40000 ALTER TABLE `core_aiinteraction` DISABLE KEYS */;
INSERT INTO `core_aiinteraction` VALUES (5,'طفلي ريان عمره 7 سنوات يغطي أذنيه ويصاب بنوبة هلع عند سماع صوت الأجهزة المنزلية، كيف نبني روتين مسبق للتهدئة؟','أهلاً بك أبا ريان. الأطفال ذوو الحساسية الحسية يشعرون بألم حقيقي من الاهتزازات المفاجئة.\n\nالروتين العلاجي المقترح:\n1. تفعيل مؤقت بصري (ساعة رملية أو شاشة ملونة) قبل 3 دقائق من تشغيل أي جهاز في المنزل.\n2. ارتداء سماعات حماية الأذن العازلة للصوت مسبقاً برضا الطفل.\n3. تشجيع ريان على الضغط على زر التشغيل بيده معك ليتحول الصوت المفاجئ إلى حدث تحت سيطرته.\n\nتنويه طبي مهم: هذه التوجيهات للدعم التربوي والإرشادي الأسري فقط وليست بديلاً عن التشخيص الطبي أو الخطة العلاجية للأخصائي.','{\"child_name\": \"\\u0631\\u064a\\u0627\\u0646\", \"age\": 7, \"diagnosis\": \"Level 2 ASD\", \"primary_triggers\": \"\\u0627\\u0644\\u0623\\u0635\\u0648\\u0627\\u062a \\u0627\\u0644\\u0645\\u0641\\u0627\\u062c\\u0626\\u0629 \\u0648\\u0639\\u0627\\u0644\\u064a\\u0629 \\u0627\\u0644\\u062a\\u0631\\u062f\\u062f \\u0644\\u0644\\u0623\\u062c\\u0647\\u0632\\u0629 \\u0627\\u0644\\u0645\\u0646\\u0632\\u0644\\u064a\\u0629\"}','2026-10-18 21:32:49.528203',16,6);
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
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_behaviorlog`
--

LOCK TABLES `core_behaviorlog` WRITE;
/*!40000 ALTER TABLE `core_behaviorlog` DISABLE KEYS */;
INSERT INTO `core_behaviorlog` VALUES (7,'SENSORY_OVERLOAD','تغطية الأذنين وبكاء عند تشغيل الخلاط في المطبخ','قام ريان بتغطية أذنيه والجلوس على الأرض عند تشغيل الخلاط دون تنبيه بصري مسبق.','صوت محرك عالي ومفاجئ لجهاز المطبخ دون مؤقت عد تنازلي تحذيري.',3,'تم استخدام سماعات عازلة للصوت فوراً ونقله إلى ركن التهدئة مع مؤقت 3 دقائق.','2026-10-17 19:32:46.010634','2026-10-18 21:32:49.526416',6);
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
  UNIQUE KEY `core_child_parent_id_name_1dca0420_uniq` (`parent_id`,`name`),
  KEY `core_child_parent__e05faf_idx` (`parent_id`),
  KEY `core_child_parent__80c2a8_idx` (`parent_id`,`name`),
  CONSTRAINT `core_child_parent_id_182a588d_fk_core_user_id` FOREIGN KEY (`parent_id`) REFERENCES `core_user` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_child`
--

LOCK TABLES `core_child` WRITE;
/*!40000 ALTER TABLE `core_child` DISABLE KEYS */;
INSERT INTO `core_child` VALUES (6,'ريان أحمد المنصور','2019-04-12','LEVEL_2','نطق جزئي وتواصل عبر بطاقات الصور (PECS)، استجابة حسية عالية للأصوات المفاجئة','حساسية صوتية شديدة من الأجهزة الكهربائية المنزلية (الخلاط، المكنسة). يهدأ باستخدام وسادة الضغط العميق والمؤقت البصري.','2026-10-18 21:32:49.517189','2026-10-18 21:32:49.517211',16,'FATHER');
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
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_communitycomment`
--

LOCK TABLES `core_communitycomment` WRITE;
/*!40000 ALTER TABLE `core_communitycomment` DISABLE KEYS */;
INSERT INTO `core_communitycomment` VALUES (5,'خطوة ممتازة جداً أبا ريان ونهج سليم! جعل الطفل شريكاً في الخطوة والعد التنازلي يزيل عنصر المفاجأة ويمنحه الأمان والشعور بالتحكم، وهذا جوهر برامج التكامل الحسي والعلاج السلوكي.','2026-10-18 21:32:49.536952',17,5);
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
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_communitypost`
--

LOCK TABLES `core_communitypost` WRITE;
/*!40000 ALTER TABLE `core_communitypost` DISABLE KEYS */;
INSERT INTO `core_communitypost` VALUES (5,'Sensory Regulation / تنظيم الحواس','طريقة مجربة ومفيدة لتقليل انزعاج الطفل من أصوات الأجهزة المنزلية','السلام عليكم ورحمة الله وبركاته، أردت مشاركة تجربتنا مع ابننا ريان. بدأنا نستخدم مؤقت رملي 3 دقائق قبل تشغيل الخلاط أو المكنسة مع لبس سماعات عازلة، والحمد لله ساعدت جداً في تفادي نوبات البكاء المفاجئة. ما هي الطرق التي ساعدتكم في التعامل مع الحساسية الصوتية؟','APPROVED','2026-10-18 21:32:49.531868','2026-10-18 21:32:49.531892',16);
/*!40000 ALTER TABLE `core_communitypost` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `core_loginlog`
--

DROP TABLE IF EXISTS `core_loginlog`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `core_loginlog` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `ip_address` char(39) DEFAULT NULL,
  `user_agent` varchar(255) NOT NULL,
  `status` varchar(40) NOT NULL,
  `login_timestamp` datetime(6) NOT NULL,
  `user_id` bigint(20) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `core_loginlog_login_timestamp_bc27cd9b` (`login_timestamp`),
  KEY `core_loginl_user_id_589671_idx` (`user_id`,`login_timestamp`),
  CONSTRAINT `core_loginlog_user_id_b7276cd5_fk_core_user_id` FOREIGN KEY (`user_id`) REFERENCES `core_user` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_loginlog`
--

LOCK TABLES `core_loginlog` WRITE;
/*!40000 ALTER TABLE `core_loginlog` DISABLE KEYS */;
INSERT INTO `core_loginlog` VALUES (5,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36 (XAMPP Graduation Demo)','SUCCESS','2026-10-18 21:32:49.541354',16);
/*!40000 ALTER TABLE `core_loginlog` ENABLE KEYS */;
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
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_report`
--

LOCK TABLES `core_report` WRITE;
/*!40000 ALTER TABLE `core_report` DISABLE KEYS */;
INSERT INTO `core_report` VALUES (5,'تقرير المتابعة الشهري - أكتوبر 2026','أظهر الطفل ريان أحمد المنصور تحسناً ملحوظاً خلال هذا الشهر في الاستجابة للمؤقتات البصرية التحذيرية، حيث انخفضت نوبات الانزعاج الصوتي من 4 مرات أسبوعياً إلى نوبة واحدة بعد إدخال سماعات الأذن وركن التهدئة. حقق ريان نسبة إنجاز 90% في جلسات التهدئة بالضغط العميق بتوجيه من د. خالد الغامدي، ويوصى بمواصلة الروتين الموحد.','{\"reporting_period\": \"October 2026\", \"activities_assigned\": 1, \"activities_completed\": 1, \"completion_rate_pct\": 100.0, \"avg_activity_score\": 90.0, \"behavior_incidents_recorded\": 1, \"avg_incident_intensity\": 3.0, \"evaluated_by_specialist\": \"dr.khalid@example.com\"}','2026-10-18 21:32:49.529660',6);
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
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_specialistchildassignment`
--

LOCK TABLES `core_specialistchildassignment` WRITE;
/*!40000 ALTER TABLE `core_specialistchildassignment` DISABLE KEYS */;
INSERT INTO `core_specialistchildassignment` VALUES (5,1,'2026-10-18 21:32:49.518178',6,17);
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
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `core_user`
--

LOCK TABLES `core_user` WRITE;
/*!40000 ALTER TABLE `core_user` DISABLE KEYS */;
INSERT INTO `core_user` VALUES (16,'pbkdf2_sha256$1000000$eJWPsjqgHcKjoBLwuMuSco$tRVS9ycw0O/HB2EyqrLL4ag5RUkKCzLdGtXq74HFlxM=','2026-10-18 21:07:46.010634',0,'ahmed_father','أحمد','المنصور (الأب)',0,1,'2026-10-18 21:32:46.010902','ahmed.father@example.com','PARENT','+966501234567','{\"relationship\": \"FATHER\", \"role_title\": \"\\u0648\\u0644\\u064a \\u0623\\u0645\\u0631 \\u0648\\u0648\\u0627\\u0644\\u062f \\u0627\\u0644\\u0637\\u0641\\u0644 \\u0631\\u064a\\u0627\\u0646\", \"preferred_language\": \"ar\", \"support_group\": \"\\u0645\\u062c\\u0645\\u0648\\u0639\\u0629 \\u0623\\u0647\\u0627\\u0644\\u064a \\u0623\\u0637\\u0641\\u0627\\u0644 \\u0627\\u0644\\u062a\\u0648\\u062d\\u062f - \\u0627\\u0644\\u0631\\u064a\\u0627\\u0636\", \"contact_preference\": \"email\"}','2026-10-18 21:32:46.011728','2026-10-18 21:32:46.893179'),(17,'pbkdf2_sha256$1000000$scgYx6WgaxKkkOmHLl4034$Zor7ZAf0ott5L2jZvbotx2OaMC1PnjDvQD+jTk+yyD4=','2026-10-18 19:32:46.010634',0,'dr_khalid','د. خالد','الغامدي (الدكتور)',0,1,'2026-10-18 21:32:46.905694','dr.khalid@example.com','SPECIALIST','+966509876543','{\"role_title\": \"\\u0623\\u062e\\u0635\\u0627\\u0626\\u064a \\u0639\\u0644\\u0627\\u062c \\u0633\\u0644\\u0648\\u0643\\u064a \\u0648\\u062a\\u0623\\u0647\\u064a\\u0644 \\u0627\\u0636\\u0637\\u0631\\u0627\\u0628 \\u0637\\u064a\\u0641 \\u0627\\u0644\\u062a\\u0648\\u062d\\u062f\", \"specialization\": \"\\u0627\\u0644\\u0639\\u0644\\u0627\\u062c \\u0627\\u0644\\u0633\\u0644\\u0648\\u0643\\u064a \\u0648\\u0627\\u0644\\u062a\\u0643\\u0627\\u0645\\u0644 \\u0627\\u0644\\u062d\\u0633\\u064a \\u0644\\u0644\\u0623\\u0637\\u0641\\u0627\\u0644\", \"clinic\": \"\\u0645\\u0631\\u0643\\u0632 \\u0646\\u0645\\u0648 \\u0627\\u0644\\u0637\\u0641\\u0644 \\u0644\\u0644\\u0631\\u0639\\u0627\\u064a\\u0629 \\u0648\\u0627\\u0644\\u062a\\u0623\\u0647\\u064a\\u0644\", \"license_number\": \"KSA-MED-84920\"}','2026-10-18 21:32:46.906048','2026-10-18 21:32:47.831018'),(18,'pbkdf2_sha256$1000000$LnnOEe1abXuQ5pujKnuHpH$zT9FrXfMbUy/L+RdTvxz9wU0wMIeh1Do/SVuL2U+kVY=','2026-10-17 21:32:46.010634',1,'admin','System','Administrator',1,1,'2026-10-18 21:32:47.832781','admin@socialassistant.org','ADMINISTRATOR',NULL,'{\"role_title\": \"\\u0645\\u062f\\u064a\\u0631 \\u0645\\u0646\\u0635\\u0629 \\u0627\\u0644\\u0645\\u0633\\u0627\\u0639\\u062f \\u0627\\u0644\\u0627\\u062c\\u062a\\u0645\\u0627\\u0639\\u064a\"}','2026-10-18 21:32:47.833149','2026-10-18 21:32:48.700397'),(19,'pbkdf2_sha256$1000000$dnfMkRkR1FiBLi771SoyPZ$vv8QueCgSgrWbCvQjC0TKJxW4swiV3LpwKStUq0fLb4=','2026-10-16 21:32:46.010634',0,'sarah_p','سارة','المنصور',0,1,'2026-10-18 21:32:48.701888','sarah.parent@example.com','PARENT','+966501234568','{\"preferred_language\": \"ar\"}','2026-10-18 21:32:48.702215','2026-10-18 21:32:49.515853');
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
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `django_content_type`
--

LOCK TABLES `django_content_type` WRITE;
/*!40000 ALTER TABLE `django_content_type` DISABLE KEYS */;
INSERT INTO `django_content_type` VALUES (1,'admin','logentry'),(3,'auth','group'),(2,'auth','permission'),(4,'contenttypes','contenttype'),(6,'core','activity'),(11,'core','activitylog'),(10,'core','aiinteraction'),(9,'core','behaviorlog'),(8,'core','child'),(13,'core','communitycomment'),(12,'core','communitypost'),(16,'core','loginlog'),(14,'core','report'),(15,'core','specialistchildassignment'),(7,'core','user'),(5,'sessions','session');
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
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `django_migrations`
--

LOCK TABLES `django_migrations` WRITE;
/*!40000 ALTER TABLE `django_migrations` DISABLE KEYS */;
INSERT INTO `django_migrations` VALUES (1,'contenttypes','0001_initial','2026-10-06 20:22:22.941082'),(2,'contenttypes','0002_remove_content_type_name','2026-10-06 20:22:22.994257'),(3,'auth','0001_initial','2026-10-06 20:22:23.221847'),(4,'auth','0002_alter_permission_name_max_length','2026-10-06 20:22:23.283017'),(5,'auth','0003_alter_user_email_max_length','2026-10-06 20:22:23.289139'),(6,'auth','0004_alter_user_username_opts','2026-10-06 20:22:23.295253'),(7,'auth','0005_alter_user_last_login_null','2026-10-06 20:22:23.301786'),(8,'auth','0006_require_contenttypes_0002','2026-10-06 20:22:23.304313'),(9,'auth','0007_alter_validators_add_error_messages','2026-10-06 20:22:23.310825'),(10,'auth','0008_alter_user_username_max_length','2026-10-06 20:22:23.316701'),(11,'auth','0009_alter_user_last_name_max_length','2026-10-06 20:22:23.323712'),(12,'auth','0010_alter_group_name_max_length','2026-10-06 20:22:23.336120'),(13,'auth','0011_update_proxy_permissions','2026-10-06 20:22:23.343667'),(14,'auth','0012_alter_user_first_name_max_length','2026-10-06 20:22:23.349883'),(15,'core','0001_initial','2026-10-06 20:22:24.702026'),(16,'admin','0001_initial','2026-10-06 20:22:24.800784'),(17,'admin','0002_logentry_remove_auto_add','2026-10-06 20:22:24.815082'),(18,'admin','0003_logentry_add_action_flag_choices','2026-10-06 20:22:24.828534'),(19,'core','0002_child_relationship','2026-10-06 20:22:24.853647'),(20,'sessions','0001_initial','2026-10-06 20:22:24.882126'),(21,'core','0003_alter_child_unique_together_loginlog','2026-10-18 20:54:26.411630');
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

-- Dump completed on 2026-10-19  1:13:22
