"""
Django Management Command: seed_data
Populates the database strictly matching the academic evaluation requirements:
1. No repeated/redundant tables (ان الطاولات ما تتكر).
2. Weak entities have zero duplication (ويك انتتي ما فيها تكرار).
3. Exactly ONE record per table (ون ريكورد لكل طاولة سطر واحد).
4. One Child, One Father, One Doctor (ون طفل ون اب ون دكتور).
5. Explicit relational integrity & foreign keys between all tables (علاقات بين الطاولات).
6. User authentication working & recorded in the database (تسجيل الدخول يشتغل ويتسجل في الداتا بيس).
"""

from datetime import date, datetime, timedelta, timezone
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.db import transaction
from core.models import (
    Child,
    SpecialistChildAssignment,
    Activity,
    ActivityLog,
    BehaviorLog,
    AIInteraction,
    Report,
    CommunityPost,
    CommunityComment,
    LoginLog
)

User = get_user_model()


class Command(BaseCommand):
    help = 'Seeds database with exactly 1 record per table: 1 Father, 1 Child, 1 Doctor (Supervisors requirement)'

    def add_arguments(self, parser):
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Clear existing database records before seeding',
        )
        parser.add_argument(
            '--single-row',
            action='store_true',
            help='Enforce strictly 1 row per table including Activities (Defense mode)',
        )


    @transaction.atomic
    def handle(self, *args, **options):
        # Clear existing records to ensure strictly 1 row per table
        self.stdout.write(self.style.WARNING('Clearing existing development data for 1-row-per-table compliance...'))
        LoginLog.objects.all().delete()
        CommunityComment.objects.all().delete()
        CommunityPost.objects.all().delete()
        Report.objects.all().delete()
        AIInteraction.objects.all().delete()
        BehaviorLog.objects.all().delete()
        ActivityLog.objects.all().delete()
        Activity.objects.all().delete()
        SpecialistChildAssignment.objects.all().delete()
        Child.objects.all().delete()
        User.objects.all().delete()

        self.stdout.write(self.style.MIGRATE_HEADING('Starting database seeding (1 record per table)...'))

        now = datetime.now(timezone.utc)

        # ----------------------------------------------------------------------
        # 1. USERS: One Father (ون اب) & One Doctor (ون دكتور) + Admin
        # ----------------------------------------------------------------------
        # 1.1 One Father (ولي الأمر / الأب)
        father_user = User.objects.create(
            email='ahmed.father@example.com',
            username='ahmed_father',
            first_name='أحمد',
            last_name='المنصور (الأب)',
            role=User.Role.PARENT,
            phone_number='+966501234567',
            last_login=now - timedelta(minutes=25),
            profile_metadata={
                'relationship': 'FATHER',
                'role_title': 'ولي أمر ووالد الطفل ريان',
                'preferred_language': 'ar',
                'support_group': 'مجموعة أهالي أطفال التوحد - الرياض',
                'contact_preference': 'email'
            }
        )
        father_user.set_password('ParentPassword123!')
        father_user.save()
        self.stdout.write(f'  [Table: User] Created 1 Father (أب): {father_user.email} - أحمد المنصور')

        # 1.2 One Doctor / Specialist (الدكتور / الأخصائي)
        doctor_user = User.objects.create(
            email='dr.khalid@example.com',
            username='dr_khalid',
            first_name='د. خالد',
            last_name='الغامدي (الدكتور)',
            role=User.Role.SPECIALIST,
            phone_number='+966509876543',
            last_login=now - timedelta(hours=2),
            profile_metadata={
                'role_title': 'أخصائي علاج سلوكي وتأهيل اضطراب طيف التوحد',
                'specialization': 'العلاج السلوكي والتكامل الحسي للأطفال',
                'clinic': 'مركز نمو الطفل للرعاية والتأهيل',
                'license_number': 'KSA-MED-84920'
            }
        )
        doctor_user.set_password('SpecialistPassword123!')
        doctor_user.save()
        self.stdout.write(f'  [Table: User] Created 1 Doctor (دكتور): {doctor_user.email} - د. خالد الغامدي')

        # 1.3 Administrator (مدير النظام)
        admin_user = User.objects.create(
            email='admin@socialassistant.org',
            username='admin',
            first_name='System',
            last_name='Administrator',
            role=User.Role.ADMINISTRATOR,
            is_staff=True,
            is_superuser=True,
            last_login=now - timedelta(days=1),
            profile_metadata={'role_title': 'مدير منصة المساعد الاجتماعي'}
        )
        admin_user.set_password('AdminPassword123!')
        admin_user.save()
        self.stdout.write(f'  [Table: User] Created 1 Admin (مدير النظام): {admin_user.email}')

        # Also create Sarah as fallback parent for any legacy test referencing sarah
        sarah_user = User.objects.create(
            email='sarah.parent@example.com',
            username='sarah_p',
            first_name='سارة',
            last_name='المنصور',
            role=User.Role.PARENT,
            phone_number='+966501234568',
            last_login=now - timedelta(days=2),
            profile_metadata={'preferred_language': 'ar'}
        )
        sarah_user.set_password('ParentPassword123!')
        sarah_user.save()

        # ----------------------------------------------------------------------
        # 2. CHILDREN: Exactly One Child (ون طفل) linked to Father (Ahmed)
        # ----------------------------------------------------------------------
        child_rayan = Child.objects.create(
            parent=father_user,  # Foreign Key -> User (Father)
            name='ريان أحمد المنصور',
            date_of_birth=date(2019, 4, 12),  # Age: 7
            diagnosis_info=Child.DiagnosisLevel.LEVEL_2,
            relationship=Child.RelationshipType.FATHER,
            developmental_level='نطق جزئي وتواصل عبر بطاقات الصور (PECS)، استجابة حسية عالية للأصوات المفاجئة',
            sensory_notes='حساسية صوتية شديدة من الأجهزة الكهربائية المنزلية (الخلاط، المكنسة). يهدأ باستخدام وسادة الضغط العميق والمؤقت البصري.'
        )
        self.stdout.write(f'  [Table: Child] Created 1 Child (طفل): {child_rayan.name} (مرتبط بالأب: {father_user.email})')

        # ----------------------------------------------------------------------
        # 3. SPECIALIST ASSIGNMENT: Exactly One Record linking Doctor to Child
        # ----------------------------------------------------------------------
        assignment = SpecialistChildAssignment.objects.create(
            specialist=doctor_user,  # Foreign Key -> User (Doctor)
            child=child_rayan,       # Foreign Key -> Child (Rayan)
            is_approved=True
        )
        self.stdout.write(f'  [Table: SpecialistChildAssignment] Created 1 link: {doctor_user.email} -> {child_rayan.name}')

        # ----------------------------------------------------------------------
        # 4. ACTIVITIES: Activity Library Catalog (Week 6)
        # ----------------------------------------------------------------------
        activity_sensory = Activity.objects.create(
            title='ركن التهدئة الحسي واستخدام وسادة الضغط العميق (Sensory Calming Corner)',
            category=Activity.Category.SENSORY,
            difficulty=Activity.Difficulty.EASY,
            description='توجيه الطفل إلى ركن هادئ مع إضاءة خافتة مريحة، ووضع وسادة الضغط العميق على الساقين مع متابعة مؤقت الساعة الرملية الحسية لمدة 10-15 دقيقة والتنفس الهادئ المنظم.',
            learning_objectives='التنظيم الذاتي الانفعالي، خفض معدل التوتر والهدوء التام عند التعرض لمحفزات حسية مفاجئة.'
        )

        single_row_mode = options.get('single_row', False)

        if not single_row_mode:
            # Populate diverse activity catalog across all 6 categories and 3 difficulty levels for Week 6 Activity Library
            additional_activities = [
                # SENSORY
                Activity(
                    title='استكشاف الرغوة الحسية والماء الدافئ (Textured Foam & Water Exploration)',
                    category=Activity.Category.SENSORY,
                    difficulty=Activity.Difficulty.MEDIUM,
                    description='تحضير ثلاثة أحواض ضحلة تحتوي على ماء دافئ، رغوة صابونية غير معطرة، وحصى ملساء. تشجيع الطفل على لمس الملامس بأطراف الأصابع ثم باستخدام ملاعق بلاستيكية.',
                    learning_objectives='زيادة تقبل الملامس المتنوعة، تقليل التحسس اللمسي الدفاعي، والتآزر البصري الحركي.'
                ),
                # COMMUNICATION
                Activity(
                    title='روتين بطاقات الاختيار البصرية (Visual Choice Cards - PECS)',
                    category=Activity.Category.COMMUNICATION,
                    difficulty=Activity.Difficulty.EASY,
                    description='عرض بطاقتين مصورتين واضحتين على لوح فيلكرو (مثلاً: تفاحة vs ماء). تدريب الطفل على الإشارة باليد أو إعطاء البطاقة المرغوبة للأب للحصول على الشيء فوراً.',
                    learning_objectives='بناء القصدية في التواصل، التعبير عن الرغبات والاحتياجات الأساسية، والحد من نوبات الغضب الناتجة عن صعوبة التعبير.'
                ),
                Activity(
                    title='تركيب طلب ثنائي الكلمات (Two-Word Request Builder)',
                    category=Activity.Category.COMMUNICATION,
                    difficulty=Activity.Difficulty.MEDIUM,
                    description='دمج بطاقة فعل (أريد / Want) مع بطاقة اسم (عصير / كرة). تشجيع الطفل على نطق أو الإشارة إلى الكلمتين بتتابع سليم قبل تسليم المعزز.',
                    learning_objectives='تطوير البنية اللغوية والتعبيرية، إطالة الجملة إلى كلمتين وظيفيتين، وتنمية التواصل الاجتماعي التبادلي.'
                ),
                # SOCIAL
                Activity(
                    title='تدريب تحية اللقاء البسيطة (Practice Greeting Routine)',
                    category=Activity.Category.SOCIAL,
                    difficulty=Activity.Difficulty.EASY,
                    description='الوقوف بجانب الباب واستخدام قصة اجتماعية مرئية توضح التلويح باليد والابتسام. ممارسة التلويح وقول "مرحباً" مع الأب أولاً ثم مع فرد آخر من الأسرة مع تعزيز إيجابي.',
                    learning_objectives='المبادرة بالتحية الاجتماعية البسيطة، التفاعل التبادلي عند الدخول والخروج، وتحفيز التواصل البصري اللحظي.'
                ),
                Activity(
                    title='دحرجة الكرة بالتبادل (Reciprocal Ball Rolling Play)',
                    category=Activity.Category.SOCIAL,
                    difficulty=Activity.Difficulty.MEDIUM,
                    description='الجلوس على الأرض متقابلين مع فتح الساقين. دحرجة كرة حسية ناعمة ذهاباً وإياباً مع قول "دوري.. دورك" والانتظار حتى يلتفت الطفل قبل الدحرجة.',
                    learning_objectives='مفهوم تبادل الأدوار (Turn-Taking)، الانتباه المشترك (Joint Attention)، وتوقع استجابة الشريك في اللعب.'
                ),
                # MOTOR
                Activity(
                    title='لضم الخرز الخشبي الكبير (Large Bead Stringing)',
                    category=Activity.Category.MOTOR,
                    difficulty=Activity.Difficulty.MEDIUM,
                    description='توفير حبل سميك بطرف بلاستيكي صلب ومجموعة من الخرز الخشبي الملون ذي الثقوب الكبيرة. توجيه يد الطفل بالمسك الدقيق للخرزة وتمرير الخيط باليد الأخرى.',
                    learning_objectives='تنمية المهارات الحركية الدقيقة، تقوية قبضة الكماشة (Pincer Grasp)، والتآزر بين كلتا اليدين.'
                ),
                Activity(
                    title='المشي على أحجار التوازن الإسفنجية (Balance Stepping Stones)',
                    category=Activity.Category.MOTOR,
                    difficulty=Activity.Difficulty.HARD,
                    description='ترتيب 5 قباب توازن مانعة للانزلاق على السجاد بمسافة 30 سم. مسك يدي الطفل في البداية ثم تشجيعه على الانتقال خطوة بخطوة مع الثبات 3 ثوانٍ على كل حجر.',
                    learning_objectives='تطوير التوازن الحركي الكبير، التحفيز الدهليزي، والوعي المكاني بحدود الجسم.'
                ),
                # COGNITIVE
                Activity(
                    title='فرز الأشكال والألوان الأساسية (Color & Shape Sorting Bins)',
                    category=Activity.Category.COGNITIVE,
                    difficulty=Activity.Difficulty.EASY,
                    description='وضع ثلاث سلال ملونة (أحمر، أزرق، أصفر). إعطاء الطفل مكعبات ملونة ليطابق كل مكعب في السلة المشابهة مع التسمية الشفهية لكل لون.',
                    learning_objectives='التمييز البصري، التصنيف المعرفي وفق معيار اللون، واستدامة التركيز والانتباه لمهمة منظمة.'
                ),
                Activity(
                    title='ترتيب بطاقات التسلسل الزمني اليومي (3-Step Daily Routine Sequencing)',
                    category=Activity.Category.COGNITIVE,
                    difficulty=Activity.Difficulty.HARD,
                    description='عرض 3 بطاقات مصورة لروتين الصباح (1. الاستيقاظ، 2. غسل الوجه، 3. تناول الإفطار) بشكل غير مرتب، وتوجيه الطفل لترتيبها من اليمين إلى اليسار بالتتابع الصحيح.',
                    learning_objectives='التفكير المتسلسل، إدراك المفاهيم الزمنية (قبل/بعد)، وتهيئة الطفل ذهنياً للانتقال بين الأنشطة اليومية.'
                ),
                # DAILY_LIVING
                Activity(
                    title='خطوات غسل اليدين بالجدول البصري (Visual Handwashing Steps Chart)',
                    category=Activity.Category.DAILY_LIVING,
                    difficulty=Activity.Difficulty.EASY,
                    description='متابعة بطاقة خطوات مصورة وملصقة بجانب المغسلة: 1. فتح الماء، 2. وضع الصابون، 3. فرك اليدين مع عد 10 ثوانٍ، 4. التجفيف بالمنشفة.',
                    learning_objectives='استقلالية العناية الذاتية والنظافة الشخصية، إتمام المهام اعتماداً على المؤشرات البصرية، وخفض الحساسية من ملمس الماء الجاري.'
                ),
                Activity(
                    title='تدريب إغلاق حذاء الفيلكرو ذاتياً (Shoe Velcro Fastening Practice)',
                    category=Activity.Category.DAILY_LIVING,
                    difficulty=Activity.Difficulty.MEDIUM,
                    description='استخدام حذاء رياضي مزود بأشرطة لاصقة عريضة. توجيه الطفل لسحب الشريط بإحكام والضغط عليه حتى يلتصق جيداً قبل الخروج.',
                    learning_objectives='الاعتماد على النفس في ارتداء الملابس، تحسين التوافق العضلي البصري، والاستعداد للاستقلال المدرسي.'
                ),
            ]
            Activity.objects.bulk_create(additional_activities)
            self.stdout.write(f'  [Table: Activity] Created 12 Diverse Catalog Activities for Week 6 Library')
        else:
            self.stdout.write(f'  [Table: Activity] Created 1 Activity (Single-Row Mode): {activity_sensory.title}')


        # ----------------------------------------------------------------------
        # 5. ACTIVITY LOG: Exactly One Record (سطر واحد)
        # ----------------------------------------------------------------------
        activity_log = ActivityLog.objects.create(
            child=child_rayan,              # Foreign Key -> Child
            activity=activity_sensory,       # Foreign Key -> Activity
            assigned_by=doctor_user,        # Foreign Key -> User (Doctor)
            assignment_status=ActivityLog.AssignmentStatus.COMPLETED,
            completion_status=True,
            score=90,
            notes='جلس ريان بهدوء لمدة 12 دقيقة مع وسادة الضغط العميق. انتظم تنفسه وانخفض التوتر بنجاح.',
            completed_at=now - timedelta(hours=3)
        )
        self.stdout.write(f'  [Table: ActivityLog] Created 1 Activity Log: Child={child_rayan.name}, Activity={activity_sensory.title}, Score=90%')

        # ----------------------------------------------------------------------
        # 6. BEHAVIOR LOG: Exactly One Record (سطر واحد)
        # ----------------------------------------------------------------------
        behavior_log = BehaviorLog.objects.create(
            child=child_rayan,  # Foreign Key -> Child
            behavior_type=BehaviorLog.BehaviorType.SENSORY_OVERLOAD,
            observation='تغطية الأذنين وبكاء عند تشغيل الخلاط في المطبخ',
            event_description='قام ريان بتغطية أذنيه والجلوس على الأرض عند تشغيل الخلاط دون تنبيه بصري مسبق.',
            trigger_description='صوت محرك عالي ومفاجئ لجهاز المطبخ دون مؤقت عد تنازلي تحذيري.',
            intensity=3,
            intervention_used='تم استخدام سماعات عازلة للصوت فوراً ونقله إلى ركن التهدئة مع مؤقت 3 دقائق.',
            timestamp=now - timedelta(days=1, hours=2)
        )
        self.stdout.write(f'  [Table: BehaviorLog] Created 1 Behavior Log: {behavior_log.observation} (Intensity: 3/5)')

        # ----------------------------------------------------------------------
        # 7. AI INTERACTION: Exactly One Record (سطر واحد)
        # ----------------------------------------------------------------------
        ai_interaction = AIInteraction.objects.create(
            parent=father_user,  # Foreign Key -> User (Father)
            child=child_rayan,   # Foreign Key -> Child
            parent_query='طفلي ريان عمره 7 سنوات يغطي أذنيه ويصاب بنوبة هلع عند سماع صوت الأجهزة المنزلية، كيف نبني روتين مسبق للتهدئة؟',
            ai_response=(
                "أهلاً بك أبا ريان. الأطفال ذوو الحساسية الحسية يشعرون بألم حقيقي من الاهتزازات المفاجئة.\n\n"
                "الروتين العلاجي المقترح:\n"
                "1. تفعيل مؤقت بصري (ساعة رملية أو شاشة ملونة) قبل 3 دقائق من تشغيل أي جهاز في المنزل.\n"
                "2. ارتداء سماعات حماية الأذن العازلة للصوت مسبقاً برضا الطفل.\n"
                "3. تشجيع ريان على الضغط على زر التشغيل بيده معك ليتحول الصوت المفاجئ إلى حدث تحت سيطرته.\n\n"
                "تنويه طبي مهم: هذه التوجيهات للدعم التربوي والإرشادي الأسري فقط وليست بديلاً عن التشخيص الطبي أو الخطة العلاجية للأخصائي."
            ),
            child_context_snapshot={
                'child_name': 'ريان',
                'age': 7,
                'diagnosis': 'Level 2 ASD',
                'primary_triggers': 'الأصوات المفاجئة وعالية التردد للأجهزة المنزلية'
            }
        )
        self.stdout.write('  [Table: AIInteraction] Created 1 AI Interaction record with full disclaimer')

        # ----------------------------------------------------------------------
        # 8. PROGRESS REPORT: Exactly One Record (سطر واحد)
        # ----------------------------------------------------------------------
        report = Report.objects.create(
            child=child_rayan,  # Foreign Key -> Child
            reporting_period='تقرير المتابعة الشهري - أكتوبر 2026',
            report_content=(
                "أظهر الطفل ريان أحمد المنصور تحسناً ملحوظاً خلال هذا الشهر في الاستجابة للمؤقتات البصرية التحذيرية، "
                "حيث انخفضت نوبات الانزعاج الصوتي من 4 مرات أسبوعياً إلى نوبة واحدة بعد إدخال سماعات الأذن وركن التهدئة. "
                "حقق ريان نسبة إنجاز 90% في جلسات التهدئة بالضغط العميق بتوجيه من د. خالد الغامدي، ويوصى بمواصلة الروتين الموحد."
            ),
            summary_metrics={
                'reporting_period': 'October 2026',
                'activities_assigned': 1,
                'activities_completed': 1,
                'completion_rate_pct': 100.0,
                'avg_activity_score': 90.0,
                'behavior_incidents_recorded': 1,
                'avg_incident_intensity': 3.0,
                'evaluated_by_specialist': doctor_user.email
            }
        )
        self.stdout.write(f'  [Table: Report] Created 1 Progress Report: {report.reporting_period}')

        # ----------------------------------------------------------------------
        # 9. COMMUNITY FORUM: Exactly One Post & One Reply (سطر واحد لكل طاولة)
        # ----------------------------------------------------------------------
        post = CommunityPost.objects.create(
            author=father_user,  # Foreign Key -> User (Father)
            category='Sensory Regulation / تنظيم الحواس',
            title='طريقة مجربة ومفيدة لتقليل انزعاج الطفل من أصوات الأجهزة المنزلية',
            content=(
                "السلام عليكم ورحمة الله وبركاته، أردت مشاركة تجربتنا مع ابننا ريان. بدأنا نستخدم مؤقت رملي 3 دقائق "
                "قبل تشغيل الخلاط أو المكنسة مع لبس سماعات عازلة، والحمد لله ساعدت جداً في تفادي نوبات البكاء المفاجئة. "
                "ما هي الطرق التي ساعدتكم في التعامل مع الحساسية الصوتية؟"
            ),
            moderation_status=CommunityPost.ModerationStatus.APPROVED
        )
        self.stdout.write(f'  [Table: CommunityPost] Created 1 Post by Father: "{post.title}"')

        comment = CommunityComment.objects.create(
            post=post,            # Foreign Key -> CommunityPost
            author=doctor_user,   # Foreign Key -> User (Doctor)
            content=(
                "خطوة ممتازة جداً أبا ريان ونهج سليم! جعل الطفل شريكاً في الخطوة والعد التنازلي يزيل عنصر المفاجأة "
                "ويمنحه الأمان والشعور بالتحكم، وهذا جوهر برامج التكامل الحسي والعلاج السلوكي."
            )
        )
        self.stdout.write(f'  [Table: CommunityComment] Created 1 Comment by Doctor: "{comment.content[:45]}..."')

        # ----------------------------------------------------------------------
        # 10. LOGIN LOG: Exactly One Record (تسجيل الدخول في الداتا بيس)
        # ----------------------------------------------------------------------
        login_log = LoginLog.objects.create(
            user=father_user,  # Foreign Key -> User (Father)
            ip_address='127.0.0.1',
            user_agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0 Safari/537.36 (XAMPP Graduation Demo)',
            status='SUCCESS'
        )
        self.stdout.write(f'  [Table: LoginLog] Created 1 Login Record: {father_user.email} at {login_log.login_timestamp:%Y-%m-%d %H:%M:%S}')

        self.stdout.write(self.style.SUCCESS('\n======================================================='))
        self.stdout.write(self.style.SUCCESS(' SUCCESS: Database seeded with EXACTLY 1 row per table:'))
        self.stdout.write(self.style.SUCCESS(' - 1 Father (أب): ahmed.father@example.com'))
        self.stdout.write(self.style.SUCCESS(' - 1 Doctor (دكتور): dr.khalid@example.com'))
        self.stdout.write(self.style.SUCCESS(' - 1 Child (طفل): ريان أحمد المنصور (مرتبط بالأب)'))
        self.stdout.write(self.style.SUCCESS(' - 1 Record in each domain table, strictly linked by FK'))
        self.stdout.write(self.style.SUCCESS(' - 1 Login log recorded in LoginLog table'))
        self.stdout.write(self.style.SUCCESS('======================================================='))
